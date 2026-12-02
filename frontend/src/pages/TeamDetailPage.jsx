import { useCallback, useRef, useState } from "react";
import { Check, Clock3, Loader2, LockKeyhole, Plus, Settings2, UserPlus, X } from "lucide-react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { DashboardEmpty, DashboardResult, DashboardSection } from "../components/dashboard/DashboardWorkspace";
import Dialog from "../components/common/Dialog";
import CreateProjectDialog from "../components/projects/CreateProjectDialog";
import ProjectCard from "../components/projects/ProjectCard";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import { joinPolicyLabel, MemberAvatar } from "../components/teams/TeamCard";
import TeamShell from "../components/teams/TeamShell";
import "../components/layout/collaborationWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { apiError, interestLabel } from "../utils/teams";
import { labelFor } from "../utils/discovery";

export default function TeamDetailPage() {
  const { slug } = useParams();
  const { user, isAuthenticated } = useAuth();
  return <TeamDetail key={slug + ":" + (user?.id || "guest")} slug={slug} isAuthenticated={isAuthenticated} />;
}

function TeamDetail({ slug, isAuthenticated }) {
  const navigate = useNavigate();
  const [acting, setActing] = useState(false);
  const pending = useRef(false);
  const [requestOpen, setRequestOpen] = useState(false);
  const [leaveOpen, setLeaveOpen] = useState(false);
  const [projectOpen, setProjectOpen] = useState(false);
  const closeRequest = useCallback(() => setRequestOpen(false), []);

  const load = useCallback(async (signal) => {
    const { data: { data: team } } = await api.get(`/teams/${slug}`, { signal });
    const [members, projects, activity] = await Promise.all([
      api.get(`/teams/${team.id}/members`, { params: { limit: 50 }, signal }),
      api.get(`/teams/${team.id}/projects`, { params: { limit: 30 }, signal }),
      team.viewer_permissions?.view_activity ? api.get(`/teams/${team.id}/activity`, { params: { limit: 20 }, signal }) : null,
    ]);
    return { team, members: members?.data.data || team.members_preview || [], projects: projects.data.data || [],
      activity: activity?.data.data || [] };
  }, [slug]);
  const resource = useWorkspaceLoader(load, { keepData: false, fallback: "Team could not be loaded" });
  const { refresh } = resource;

  async function run(request, success, after) {
    if (pending.current) return;
    pending.current = true;
    setActing(true);
    try {
      const response = await request();
      toast.success(response.data.message || success);
      if (after) after();
      else await refresh();
    } catch (error) {
      toast.error(apiError(error));
      if ([403, 404].includes(error.response?.status)) await refresh();
    } finally { pending.current = false; setActing(false); }
  }

  const current = resource.data;
  const team = current?.team;
  const permission = team?.viewer_permissions || {};
  const teamOpenings = useDashboardResource(`/teams/${team?.id}/openings`, { enabled: Boolean(isAuthenticated && team), params: { status: "open" } });
  return <TeamShell>
    <main className="market-dashboard collab-page">
      <Link to={isAuthenticated ? "/teams" : "/"} className="market-section-link">{isAuthenticated ? "All teams" : "TaskNexus home"}</Link>
      {!team && <h1 className="collab-settings-title">{resource.loading ? "Team workspace" : "Team unavailable"}</h1>}
      <DashboardResult resource={resource} label="Team workspace">{({ team, members, projects, activity }) => (
        <div className="collab-stack">
          {team.cover_url && <img src={team.cover_url} alt="" width="1200" height="122" className="collab-cover" />}
          <header className="market-heading">
            <div className="collab-record-title">
              <MemberAvatar name={team.name} src={team.avatar_url} />
              <div><h1>{team.name}</h1>{team.tagline && <p className="collab-muted">{team.tagline}</p>}</div>
            </div>
            <div className="market-heading-actions">
              <ViewerActions team={team} isAuthenticated={isAuthenticated} acting={acting}
                onJoin={() => run(() => api.post(`/teams/${team.id}/join`), "Joined team")}
                onInvitation={(action) => run(() => api.post(`/team-invitations/${team.viewer_relationship.invitation_id}/${action}`), action === "accept" ? "Invitation accepted" : "Invitation declined")}
                onRequest={() => setRequestOpen(true)} onLeave={() => setLeaveOpen(true)} />
            </div>
          </header>
          <dl className="collab-facts">
            <div><dt>Visibility</dt><dd className="capitalize">{team.visibility}</dd></div>
            <div><dt>Joining</dt><dd>{joinPolicyLabel[team.join_policy]}</dd></div>
            {team.viewer_relationship?.role && <div><dt>Your role</dt><dd className="capitalize">{team.viewer_relationship.role}</dd></div>}
            {Number.isFinite(team.member_count) && <div><dt>Members</dt><dd>{team.member_count}</dd></div>}
            {team.owner?.display_name && <div><dt>Owner</dt><dd>{team.owner.display_name}</dd></div>}
          </dl>
          {team.description && <p className="whitespace-pre-wrap break-words">{team.description}</p>}
          {team.primary_interests?.length > 0 && <p className="collab-muted">{team.primary_interests.map(interestLabel).join(", ")}</p>}
          <div className="collab-split">
            <div className="collab-stack">
              <DashboardSection title="Projects" action={permission.create_projects && <button type="button" className="market-button" onClick={() => setProjectOpen(true)}><Plus size={15} aria-hidden="true" /> Create project</button>}>
                {projects.length ? <ul className="collab-list">{projects.map((project) => <li key={project.id}><ProjectCard project={project} /></li>)}</ul> : <DashboardEmpty title="No visible projects." />}
              </DashboardSection>
              {isAuthenticated && <DashboardSection title="Openings" action={permission.manage_openings && <Link className="market-section-link" to={`/teams/${slug}/settings#openings`}>Manage openings</Link>}>
                <DashboardResult resource={teamOpenings} label="Openings">{({ data }) => data?.some(({ status }) => status === "open") ? <ul className="collab-list">{data.filter(({ status }) => status === "open").map((opening) => <li className="collab-section-body" key={opening.id}>
                  <h3 className="font-semibold">{opening.title}</h3><p className="collab-muted">{labelFor(opening.role)}</p>
                  {opening.description && <p className="whitespace-pre-wrap">{opening.description}</p>}
                </li>)}</ul> : <DashboardEmpty title="No open roles." />}</DashboardResult>
              </DashboardSection>}
            </div>
            <div className="collab-stack">
              <DashboardSection title={permission.view_members ? "Members" : "Public member profiles"}>
                {members.some(({ profile }) => profile) ? <ul className="collab-list">{members.filter(({ profile }) => profile).map(({ id, profile, role }) => (
                  <li key={id} className="collab-section-body"><div className="collab-record-title">
                    <MemberAvatar name={profile.display_name} src={profile.avatar_url} />
                    <div><p>{profile.display_name}</p>{role && <p className="collab-muted capitalize">{role}</p>}</div>
                  </div></li>
                ))}</ul> : <DashboardEmpty title="No visible profiles." />}
              </DashboardSection>
              {permission.view_activity && <DashboardSection title="Recent activity">
                {activity.length ? <div className="collab-section-body"><ol className="collab-timeline">
                  {activity.map((item) => <li key={item.id}>{item.actor?.display_name && <strong>{item.actor.display_name} </strong>}
                    {String(item.type).replaceAll("_", " ")}{item.created_at && <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>}
                  </li>)}</ol></div> : <DashboardEmpty title="No activity yet." />}
              </DashboardSection>}
            </div>
          </div>
        </div>
      )}</DashboardResult>
    </main>
    {team && requestOpen && <JoinRequestDialog team={team} onClose={closeRequest} onSent={() => { closeRequest(); refresh(); }} />}
    {team && leaveOpen && <ConfirmActionDialog title="Leave this team?" description="Your membership will become inactive. You can return through the team’s current join policy."
      confirmLabel="Leave team" destructive busy={acting} onClose={() => { if (!pending.current) setLeaveOpen(false); }}
      onConfirm={() => run(() => api.post(`/teams/${team.id}/leave`), "Left team", () => navigate("/teams"))} />}
    {team && permission.create_projects && projectOpen && <CreateProjectDialog team={team} onClose={() => setProjectOpen(false)}
      onCreated={(project) => navigate(`/teams/${team.slug}/projects/${project.slug}`)} />}
  </TeamShell>;
}

const ViewerActions = ({ team, isAuthenticated, acting, onJoin, onRequest, onInvitation, onLeave }) => {
  const relationship = team.viewer_relationship?.kind;
  if (!isAuthenticated && team.join_policy === "invite_only") return <span className="collab-status">Invitation required</span>;
  if (!isAuthenticated) return <Link to="/login" className="team-button-primary">Sign in to join</Link>;
  if (relationship === "invited") return <><button disabled={acting} onClick={() => onInvitation("decline")} className="team-button-secondary">Decline</button><button disabled={acting} onClick={() => onInvitation("accept")} className="team-button-primary"><Check className="h-4 w-4" /> Accept invitation</button></>;
  if (relationship === "pending_request") return <Link to="/teams?tab=requests" className="team-button-secondary"><Clock3 className="h-4 w-4" aria-hidden="true" /> Request pending</Link>;
  if (relationship === "member") return <>{team.viewer_permissions?.edit_team ? <Link to={`/teams/${team.slug}/settings`} className="team-button-primary"><Settings2 className="h-4 w-4" /> Manage team</Link> : null}{team.viewer_relationship.role !== "owner" ? <button disabled={acting} onClick={onLeave} className="team-button-secondary">Leave team</button> : null}</>;
  if (team.join_policy === "open") return <button disabled={acting} onClick={onJoin} className="team-button-primary"><UserPlus className="h-4 w-4" /> Join team</button>;
  if (team.join_policy === "request") return <button disabled={acting} onClick={onRequest} className="team-button-primary"><UserPlus className="h-4 w-4" /> Request to join</button>;
  return <button type="button" disabled className="team-button-secondary"><LockKeyhole className="h-4 w-4" /> Invitation required</button>;
};

const JoinRequestDialog = ({ team, onClose, onSent }) => {
  const [message, setMessage] = useState(""); const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const close = useCallback(() => { if (!pending.current) onClose(); }, [onClose]);
  const submit = async (event) => { event.preventDefault(); if (pending.current) return; pending.current = true; setSaving(true); try { await api.post(`/teams/${team.id}/join-requests`, { message }); toast.success("Join request sent"); onSent(); } catch (error) { toast.error(apiError(error)); } finally { pending.current = false; setSaving(false); } };
  return <Dialog onClose={close} titleId="join-request-title" descriptionId="join-request-copy" panelClassName="market-dialog collab-dialog max-w-lg"><form onSubmit={submit} className="p-5 sm:p-6"><div className="flex items-start justify-between gap-3"><div><h2 id="join-request-title" className="text-xl font-semibold text-[#f7f8f8]">Request to join {team.name}</h2><p id="join-request-copy" className="mt-2 text-sm leading-6 text-[#8a8f98]">Add a short note about how you hope to contribute. It is optional.</p></div><button type="button" onClick={close} className="team-icon-button" aria-label="Close"><X className="h-4 w-4" /></button></div><label className="mt-5 block"><span className="team-label">Message</span><textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} className="team-input min-h-28 resize-y" /></label><div className="mt-5 flex justify-end gap-2"><button type="button" onClick={close} className="team-button-secondary">Cancel</button><button disabled={saving} className="team-button-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Send request</button></div></form></Dialog>;
};
