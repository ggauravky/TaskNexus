import { useCallback, useRef, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { DashboardResult, DashboardSection } from "../components/dashboard/DashboardWorkspace";
import "../components/layout/collaborationWorkspace.css";
import ProjectSkillPicker from "../components/projects/ProjectSkillPicker";
import RepositorySettings from "../components/projects/RepositorySettings";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import TeamShell from "../components/teams/TeamShell";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { PROJECT_STATUS_LABELS } from "../utils/projects";
import { apiError } from "../utils/teams";

export default function ProjectSettingsPage() {
  const { teamSlug, projectSlug } = useParams();
  const { user } = useAuth();
  return <ProjectSettings key={[teamSlug, projectSlug, user?.id].join(":")} {...{ teamSlug, projectSlug }} />;
}

const formFor = (item) => ({
  name: item.name, slug: item.slug, tagline: item.tagline || "", description: item.description || "", visibility: item.visibility,
  startDate: item.start_date?.slice(0, 10) || "", targetDate: item.target_date?.slice(0, 10) || "", demoUrl: item.demo_url || "",
  tags: (item.tags || []).join(", "), skills: item.skills || [],
});

function ProjectSettings({ teamSlug, projectSlug }) {
  const navigate = useNavigate();
  const projectPath = `/teams/${teamSlug}/projects/${projectSlug}`;
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [archiveOpen, setArchiveOpen] = useState(false);
  const pending = useRef(false);
  const closeArchive = useCallback(() => { if (!pending.current) setArchiveOpen(false); }, []);
  const fetchSettings = useCallback(async (signal) => {
    const { data: { data } } = await api.get(`/projects/by-slug/${teamSlug}/${projectSlug}`, { signal });
    return data.viewer_permissions?.view_settings ? data : { restricted: true };
  }, [projectSlug, teamSlug]);
  const resource = useWorkspaceLoader(fetchSettings, { keepData: true, fallback: "Project settings could not be loaded" });
  const project = resource.data;
  const form = draft || (project && !project.restricted ? formFor(project) : null);

  function set(key, value) {
    setDraft((current) => ({ ...(current || form), [key]: value }));
  }
  async function run(request, message, onSuccess) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      const response = await request();
      toast.success(response.data.message || message);
      if (onSuccess) await onSuccess(response.data.data);
      else await resource.refresh();
    } catch (error) {
      toast.error(apiError(error));
      if ([403, 404].includes(error.response?.status)) {
        setDraft(null);
        setArchiveOpen(false);
        await resource.refresh();
      }
    } finally { pending.current = false; setBusy(false); }
  }
  function save(event) {
    event.preventDefault();
    const { skills, ...values } = form;
    run(() => api.patch(`/projects/${project.id}`, {
      ...values, startDate: values.startDate || null, targetDate: values.targetDate || null, demoUrl: values.demoUrl || null,
      tags: values.tags.split(",").map((item) => item.trim()).filter(Boolean), skillIds: skills.map((skill) => skill.id),
    }), "Project updated", async (updated) => {
      setDraft((current) => current === draft ? null : current);
      if (updated.slug !== projectSlug) navigate(`/teams/${teamSlug}/projects/${updated.slug}/settings`, { replace: true });
      else await resource.refresh();
    });
  }

  return <TeamShell><main className="market-dashboard collab-page">
    <Link to={projectPath} className="market-section-link">Back to project</Link>
    <header><h1 className="collab-settings-title">Project settings</h1>{project?.name && <p className="collab-muted">{project.name}</p>}</header>
    <DashboardResult resource={resource} label="Project settings">{(item) => {
      if (item.restricted) return <p role="alert">Project management access is required.</p>;
      const permissions = item.viewer_permissions;
      const privateTeam = item.team?.visibility === "private";
      return <div className="collab-settings">
        <nav className="collab-subnav" aria-label="Project settings sections">
          {permissions.edit_project && <a href="#metadata">Project information</a>}
          {permissions.manage_repositories && <a href="#repositories">Repositories</a>}
          {permissions.manage_showcase && <a href="#showcase">Showcase</a>}
          <a href="#lifecycle">Lifecycle</a>
        </nav>
        {permissions.edit_project && <section id="metadata" aria-label="Project information"><DashboardSection title="Project information">
          <form className="collab-section-body" onSubmit={save}>
            <fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
              <Field label="Project name" value={form.name} required onChange={(value) => set("name", value)} />
              <Field label="Slug" value={form.slug} required onChange={(value) => set("slug", value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} />
              <div className="sm:col-span-2"><Field label="Tagline" value={form.tagline} onChange={(value) => set("tagline", value)} /></div>
              <label className="sm:col-span-2"><span className="team-label">Description</span><textarea className="team-input min-h-28 resize-y" value={form.description} onChange={(event) => set("description", event.target.value)} /></label>
              <label><span className="team-label">Visibility</span><select className="team-input" disabled={privateTeam} value={privateTeam ? "team" : form.visibility} onChange={(event) => set("visibility", event.target.value)}>
                <option value="team">Team only</option><option value="public">Public summary</option>
              </select>{privateTeam && <small className="collab-muted">This project belongs to a private team.</small>}</label>
              <Field label="Demo URL" type="url" value={form.demoUrl} onChange={(value) => set("demoUrl", value)} />
              <Field label="Start date" type="date" value={form.startDate} onChange={(value) => set("startDate", value)} />
              <Field label="Target date" type="date" value={form.targetDate} onChange={(value) => set("targetDate", value)} />
              <div className="sm:col-span-2"><ProjectSkillPicker value={form.skills} onChange={(value) => set("skills", value)} disabled={busy} /></div>
              <div className="sm:col-span-2"><Field label="Tags" value={form.tags} onChange={(value) => set("tags", value)} /></div>
            </fieldset>
            <button type="submit" className="market-button market-primary" disabled={busy}>{busy ? "Saving…" : "Save changes"}</button>
          </form>
        </DashboardSection></section>}
        {permissions.manage_repositories && <section id="repositories" aria-label="Repositories"><RepositorySettings projectId={item.id} onPermissionChange={resource.refresh} /></section>}
        {permissions.manage_showcase && <section id="showcase" aria-label="Showcase"><DashboardSection title="Public showcase" action={<Link to={projectPath + "/showcase"} className="market-button">Open editor</Link>}>
          <p className="collab-section-body">Manage the published case study for this project.</p>
        </DashboardSection></section>}
        <section id="lifecycle" aria-label="Lifecycle"><DashboardSection title="Project lifecycle">
          <div className="collab-section-body">
            <p>Status <strong>{PROJECT_STATUS_LABELS[item.status]}</strong></p>
            <div className="market-heading-actions">
              {permissions.complete_project && item.status === "planning" && <button type="button" disabled={busy} className="market-button market-primary" onClick={() => run(() => api.post(`/projects/${item.id}/status`, { status: "active" }), "Project started")}>Start project</button>}
              {permissions.complete_project && ["active", "completed"].includes(item.status) && <button type="button" disabled={busy} className="market-button" onClick={() => run(() => api.post(`/projects/${item.id}/status`, { status: item.status === "active" ? "completed" : "active" }), "Project status updated")}>{item.status === "active" ? "Complete project" : "Reopen project"}</button>}
              {permissions.archive_project && <button type="button" disabled={busy} className="team-button-danger" onClick={() => setArchiveOpen(true)}>Archive project</button>}
            </div>
          </div>
        </DashboardSection></section>
      </div>;
    }}</DashboardResult>
  </main>
  {archiveOpen && project?.viewer_permissions?.archive_project && <ConfirmActionDialog title="Archive this project?"
    description="The project workspace will become unavailable. Its history will be retained." destructive busy={busy} onClose={closeArchive}
    confirmLabel="Archive project" onConfirm={() => run(() => api.post(`/projects/${project.id}/archive`), "Project archived", () => navigate(`/teams/${teamSlug}`))} />}
  </TeamShell>;
}

function Field({ label, value, onChange, ...props }) {
  return <label><span className="team-label">{label}</span><input {...props} className="team-input" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
