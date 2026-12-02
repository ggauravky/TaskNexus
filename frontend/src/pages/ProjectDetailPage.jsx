import { Plus, Settings2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { DashboardResult } from "../components/dashboard/DashboardWorkspace";
import { WorkspaceViews } from "../components/layout/WorkspaceViews";
import ContributionsPanel from "../components/projects/ContributionsPanel";
import { MemberDialog, MilestoneDialog, TaskDialog } from "../components/projects/ProjectDialogs";
import { ProjectActivity, ProjectMembers, ProjectMilestones, ProjectOverview, ProjectTasks } from "../components/projects/ProjectWorkspaceViews";
import TeamShell from "../components/teams/TeamShell";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { apiError } from "../utils/teams";
import { formatDate, PROJECT_STATUS_LABELS } from "../utils/projects";
import { projectWorkspaceTabs } from "../utils/projectWorkspace";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";
import { safeProofTarget } from "../utils/proof";
import { workspaceSection, workspaceSectionSearch } from "../utils/workspaceSection";

export default function ProjectDetailPage() {
  const { teamSlug, projectSlug } = useParams();
  const auth = useAuth();
  return <ProjectWorkspace key={[teamSlug, projectSlug, auth.user?.id].join(":")} {...{ teamSlug, projectSlug, auth }} />;
}

function ProjectWorkspace({ teamSlug, projectSlug, auth }) {
  const location = useLocation();
  const navigate = useNavigate();
  const [dialog, setDialog] = useState(null);
  const close = useCallback(() => setDialog(null), []);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);

  const fetchWorkspace = useCallback(async (signal) => {
    const { data: { data: project } } = await api.get(`/projects/by-slug/${teamSlug}/${projectSlug}`, { signal });
    const permission = project.viewer_permissions;
    if (!permission?.view_workspace) return { project };
    const [tasks, milestones, activity, contributions] = await Promise.all([
      api.get(`/projects/${project.id}/tasks`, { params: { limit: 100 }, signal }),
      api.get(`/projects/${project.id}/milestones`, { signal }),
      permission.view_activity ? api.get(`/projects/${project.id}/activity`, { params: { limit: 50 }, signal }) : null,
      permission.view_contributions ? api.get(`/projects/${project.id}/contributions`, { params: { limit: 100 }, signal }) : null,
    ]);
    return { project, tasks: tasks.data.data || [], milestones: milestones.data.data || [], activity: activity?.data.data || [],
      contributions: contributions?.data.data || [], summary: contributions?.data.meta?.summary || {} };
  }, [projectSlug, teamSlug]);
  const resource = useWorkspaceLoader(fetchWorkspace, { keepData: true, fallback: "Project could not be loaded" });
  const { refresh } = resource;
  const { project, tasks = [], milestones = [], activity = [], contributions = [], summary = {} } = resource.data || {};
  const permission = project?.viewer_permissions || {};
  const editable = ["planning", "active"].includes(project?.status);
  const taskPermissions = editable ? permission : {};
  const sections = projectWorkspaceTabs(permission);
  const tab = workspaceSection(location.search, sections, "overview");

  async function run(request, success) {
    if (pending.current) return null;
    pending.current = true;
    setBusy(true);
    try {
      const response = await request();
      toast.success(response.data.message || success);
      await refresh();
      return response;
    } catch (error) {
      const status = error.response?.status;
      toast.error(status === 409 ? "The task changed. The latest version is being loaded." : apiError(error));
      if ([403, 404, 409].includes(status)) await refresh();
      return null;
    } finally { pending.current = false; setBusy(false); }
  }

  function reconcilePermission() { close(); refresh(); }

  const showcase = project?.showcase_path?.startsWith("/showcase/") ? safeProofTarget(project.showcase_path) : null;
  const repository = safeHttpsUrl(project?.repository_url);
  const demo = safeHttpsUrl(project?.demo_url);
  const openedTask = typeof dialog === "object" && dialog;
  return <TeamShell>
    <main className="market-dashboard collab-page">
      <Link to={`/teams/${teamSlug}`} className="market-section-link">{project?.team?.name || "Back to team"}</Link>
      {!project && <h1 className="collab-settings-title">{resource.loading ? "Project workspace" : "Project unavailable"}</h1>}
      {project && <>
        <header className="market-heading">
          <div><h1>{project.name}</h1>{project.tagline && <p className="collab-muted mt-1">{project.tagline}</p>}</div>
          <div className="market-heading-actions">
            {showcase && <Link to={showcase} className="market-button">View showcase</Link>}
            {editable && permission.create_task && tab !== "tasks" && <button type="button" className="market-button market-primary" onClick={() => setDialog("task")}><Plus size={16} aria-hidden="true" /> New task</button>}
            {permission.view_settings && <Link to={`/teams/${teamSlug}/projects/${projectSlug}/settings`} className="market-button"><Settings2 size={16} aria-hidden="true" /> Settings</Link>}
            {!auth.isAuthenticated && <Link to="/login" className="market-button">Sign in</Link>}
          </div>
        </header>
        <dl className="collab-facts">
          <div><dt>Status</dt><dd>{PROJECT_STATUS_LABELS[project.status]}</dd></div>
          <div><dt>Visibility</dt><dd>{project.effective_visibility === "public" ? "Public summary" : "Team only"}</dd></div>
          {project.viewer_relationship?.role && <div><dt>Your role</dt><dd className="capitalize">{project.viewer_relationship.role}</dd></div>}
          {project.start_date && <div><dt>Started</dt><dd>{formatDate(project.start_date)}</dd></div>}
          {project.target_date && <div><dt>Target date</dt><dd>{formatDate(project.target_date)}</dd></div>}
          {repository && <div><dt>Code</dt><dd><a href={repository} target="_blank" rel="noreferrer" className="market-section-link">Repository</a></dd></div>}
          {demo && <div><dt>Demo</dt><dd><a href={demo} target="_blank" rel="noreferrer" className="market-section-link">Open demo</a></dd></div>}
        </dl>
        <WorkspaceViews sections={sections} current={tab} fallback="overview" label="Project sections" />
      </>}
      <DashboardResult resource={resource} label="Project workspace">{() => <>
        {tab === "overview" && <ProjectOverview {...{ project, tasks, milestones, activity }} />}
        {tab === "tasks" && <ProjectTasks tasks={tasks} permissions={taskPermissions} busy={busy} viewerId={auth.user?.id} onCreate={() => setDialog("task")} onSelect={setDialog}
          onStatus={(task, status) => run(() => api.post(`/project-tasks/${task.id}/status`, { status, revision: task.revision }), "Task status updated")} />}
        {tab === "milestones" && <ProjectMilestones items={milestones} canManage={editable && permission.manage_milestones} busy={busy} onCreate={() => setDialog("milestone")}
          onStatus={(item, status) => run(() => api.patch(`/project-milestones/${item.id}`, { status }), "Milestone updated")} />}
        {tab === "members" && <ProjectMembers {...{ project, run, busy, editable }} onManage={() => setDialog("member")} />}
        {tab === "contributions" && <ContributionsPanel project={project} items={contributions} summary={summary} onChanged={refresh} />}
        {tab === "activity" && <ProjectActivity items={activity} />}
      </>}</DashboardResult>
    </main>
    {project && permission.view_workspace && (openedTask || (dialog === "task" && editable && permission.create_task)) && <TaskDialog project={project}
      task={openedTask || undefined} editable={editable} milestones={milestones} onClose={close} onConflict={refresh} onPermissionChange={reconcilePermission} onCreated={() => {
        close();
        if (!openedTask) navigate({ pathname: location.pathname, search: workspaceSectionSearch(location.search, "tasks", "overview") });
        refresh();
      }} />}
    {project && editable && permission.manage_participants && dialog === "member" && <MemberDialog project={project} onClose={close} onPermissionChange={reconcilePermission} onChanged={() => { close(); refresh(); }} />}
    {project && editable && permission.manage_milestones && dialog === "milestone" && <MilestoneDialog project={project} onClose={close} onPermissionChange={reconcilePermission} onCreated={() => { close(); refresh(); }} />}
  </TeamShell>;
}
