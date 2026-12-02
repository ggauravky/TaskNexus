import { ArrowLeft, Briefcase as BriefcaseBusiness, ExternalLink, FolderKanban, Link2, Loader2, MapPin, Search, Send, UsersRound } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import CollaborationRequestDialog from "../components/discovery/CollaborationRequestDialog";
import PersonCard from "../components/discovery/PersonCard";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import TeamShell from "../components/teams/TeamShell";
import HackathonSubmissionWorkspace from "../components/teams/HackathonSubmissionWorkspace";
import HackathonTeamDetails from "../components/teams/HackathonTeamDetails";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { createDashboardRequest } from "../utils/dashboardRequest";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";
import "../components/layout/careerWorkspace.css";
import { ROLE_LABELS } from "../utils/discovery";
import { HACKATHON_MODE_LABELS, HACKATHON_STATUS_LABELS, apiError, formatHackathonDate, hackathonSubmissionsOpen, submissionHasEdits } from "../utils/hackathons";

const emptySubmission = { repositoryUrl: "", demoUrl: "", presentationUrl: "", videoUrl: "", submissionUrl: "", checklist: [], revision: 0 };

export default function HackathonDetailPage() {
  const { slug } = useParams();
  const { isAuthenticated, user } = useAuth();
  return <HackathonDetail key={`${slug}/${user?.id || "guest"}`} slug={slug} isAuthenticated={isAuthenticated} />;
}

function HackathonDetail({ slug, isAuthenticated }) {
  const loadRef = useRef(null);
  const operation = useRef(false);
  const [hackathon, setHackathon] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedTeam, setSelectedTeam] = useState("");
  const [selectedProject, setSelectedProject] = useState("");
  const [showPeople, setShowPeople] = useState(false);
  const [showTeamDetails, setShowTeamDetails] = useState(false);
  const [availability, setAvailability] = useState("");
  const [personDialog, setPersonDialog] = useState(null);
  const [submission, setSubmission] = useState(null);
  const [loadedSubmissionId, setLoadedSubmissionId] = useState(null);
  const [submissionForm, setSubmissionForm] = useState(emptySubmission);
  const [submissionError, setSubmissionError] = useState("");
  const [submissionConflict, setSubmissionConflict] = useState(false);
  const [submitOpen, setSubmitOpen] = useState(false);
  const [opening, setOpening] = useState({ title: "", role: "backend_developer", description: "" });

  const eventPath = `/hackathons/${encodeURIComponent(slug)}`;
  const load = useCallback(async () => {
    loadRef.current?.abort();
    const controller = new AbortController();
    loadRef.current = controller;
    try {
      const { data } = await api.get(eventPath, { signal: controller.signal });
      if (!controller.signal.aborted) { setHackathon(data.data); setError(""); }
    } catch (requestError) {
      if (!controller.signal.aborted) {
        if ([401, 403, 404].includes(requestError.response?.status)) setHackathon(null);
        setError(apiError(requestError, "Hackathon unavailable"));
      }
    }
  }, [eventPath]);
  useEffect(() => { load(); return () => loadRef.current?.abort(); }, [load]);
  const team = hackathon?.viewer_team;
  const canRegister = hackathon?.status === "registration_open" && (!hackathon.registration_deadline || Date.parse(hackathon.registration_deadline) >= Date.now());
  const canDiscover = !!hackathon?.viewer_participation && hackathon.viewer_participation.status !== "withdrawn";
  const teamPath = `/teams/${team?.team?.id}`;
  const memberResource = useDashboardResource(`${teamPath}/members`, { enabled: !!team?.team?.id && showTeamDetails, params: { limit: 30 }, clearOnAccessLost: true });
  const openingResource = useDashboardResource(`${teamPath}/openings`, { enabled: !!team?.team?.id && showTeamDetails, clearOnAccessLost: true });
  const teamsResource = useDashboardResource("/teams", { enabled: canRegister && isAuthenticated && !team && !!hackathon.viewer_permissions?.participate,
    params: { scope: "mine", limit: 30 }, clearOnAccessLost: true });
  const teams = (teamsResource.data?.data || []).filter((item) => ["owner", "admin"].includes(item.viewer_relationship?.role));
  const projectsResource = useDashboardResource(`/teams/${team?.team?.id}/projects`, { enabled: !!team?.team?.id && !!team.viewer_permissions?.link_project && !team.project,
    params: { limit: 30 }, clearOnAccessLost: true });
  const projects = projectsResource.data?.data || [];
  const peopleResource = useDashboardResource(`/hackathons/${hackathon?.id}/people`, {
    enabled: canDiscover && isAuthenticated && showPeople,
    params: { limit: 30, availability: availability || "open,limited" }, clearOnAccessLost: true,
  });
  const people = peopleResource.data?.data || [];
  const [submissionRequest] = useState(createDashboardRequest);
  const submissionId = team?.project ? team.id : null;
  const loadSubmission = useCallback((discard = false) => {
    if (!submissionId) return;
    setLoadedSubmissionId(null);
    return submissionRequest.run(async (signal) => (await api.get(`/hackathon-teams/${submissionId}/submission`, { signal })).data.data,
      (item) => {
        setSubmission(item);
        setLoadedSubmissionId(submissionId);
        setSubmissionConflict(false);
        setSubmissionError("");
        setSubmissionForm(item ? { repositoryUrl: item.repository_url || "", demoUrl: item.demo_url || "", presentationUrl: item.presentation_url || "", videoUrl: item.video_url || "", submissionUrl: item.submission_url || "", checklist: item.checklist || [], revision: item.revision } : emptySubmission);
      }, (requestError) => {
        if ([401, 403, 404].includes(requestError.response?.status)) { setSubmission(null); setSubmissionForm(emptySubmission); }
        setSubmissionConflict(true);
        setSubmissionError(apiError(requestError, discard ? "Could not reload the submission. Try again." : "Submission could not be loaded."));
      });
  }, [submissionId, submissionRequest]);
  useEffect(() => { loadSubmission(); return submissionRequest.cancel; }, [loadSubmission, submissionRequest]);

  async function act(work, success, { submissionAction = false } = {}) {
    if (operation.current) return false;
    operation.current = true;
    setBusy(true);
    try {
      await work();
      toast.success(success);
      await load();
      return true;
    } catch (requestError) {
      const status = requestError.response?.status;
      if (submissionAction) {
        setSubmissionError(apiError(requestError, "The submission could not be updated."));
        if (status === 409) { setSubmitOpen(false); setSubmissionConflict(true); }
      } else toast.error(apiError(requestError));
      if ([401, 403, 404].includes(status)) await load();
      return false;
    } finally { operation.current = false; setBusy(false); }
  }
  const join = () => act(() => api.post(`/hackathons/${hackathon.id}/participation`, { status: "participating", lookingForTeam: false, visibleOnHackathon: false }), "You are participating");
  const toggleLooking = () => act(() => api.patch(`/hackathons/${hackathon.id}/participation`, { lookingForTeam: !hackathon.viewer_participation.looking_for_team, visibleOnHackathon: !hackathon.viewer_participation.looking_for_team }), hackathon.viewer_participation.looking_for_team ? "Looking for Team disabled" : "Looking for Team enabled");
  const register = () => act(() => api.post(`/hackathons/${hackathon.id}/teams`, { teamId: selectedTeam }), "Team registered for this Hackathon");
  const linkProject = () => act(() => api.post(`/hackathon-teams/${team.id}/project`, { projectId: selectedProject, revision: team.revision }), "Project linked");
  const loadPeople = () => { if (showPeople) peopleResource.refresh(); else setShowPeople(true); };
  const invite = (person) => act(() => api.post(`/teams/${team.team.id}/invitations`, { userId: person.id, message: `Join our Team for ${hackathon.name}.` }), "Team invitation sent");
  const createOpening = async (event) => { event.preventDefault(); if (await act(() => api.post(`/teams/${team.team.id}/openings`, { title: opening.title, role: opening.role, description: opening.description, hackathonId: hackathon.id, hackathonTeamId: team.id }), "Hackathon Team opening published")) { setOpening({ title: "", role: "backend_developer", description: "" }); if (showTeamDetails) await openingResource.refresh(); } };
  const setSubmissionValue = (key, value) => setSubmissionForm((current) => ({ ...current, [key]: value }));
  const toggleChecklist = (type) => setSubmissionForm((current) => ({ ...current, checklist: [...current.checklist.filter((item) => item.type !== type), { type, completed: !current.checklist.find((item) => item.type === type)?.completed }] }));
  const saveSubmission = (event) => {
    event.preventDefault();
    if (loadedSubmissionId !== submissionId || submissionConflict || !hackathonSubmissionsOpen(hackathon)) return;
    return act(async () => {
      setSubmissionError("");
      const { data } = await api.put(`/hackathon-teams/${team.id}/submission`, submissionForm);
      setSubmission(data.data);
      setSubmissionForm((current) => ({ ...current, revision: data.data.revision, checklist: data.data.checklist }));
    }, "Submission saved", { submissionAction: true });
  };
  const finalSubmit = () => {
    if (submissionConflict) return;
    return act(async () => {
      setSubmissionError("");
      const { data } = await api.post(`/hackathon-teams/${team.id}/submission/submit`, { revision: submission.revision, confirm: true });
      setSubmission(data.data); setSubmitOpen(false);
    }, "Hackathon entry submitted", { submissionAction: true });
  };
  const dirtySubmission = submissionHasEdits(submissionForm, submission);
  useEffect(() => {
    if (!dirtySubmission) return undefined;
    const warn = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirtySubmission]);
  const canManageSubmission = hackathon && hackathonSubmissionsOpen(hackathon);
  const cover = safeHttpsUrl(hackathon?.cover_url);
  const organizerRegistration = safeHttpsUrl(hackathon?.registration_url);

  if (error && !hackathon) return <TeamShell><main className="mx-auto max-w-3xl px-4 py-24 text-center"><h1 className="text-2xl font-semibold">Hackathon unavailable</h1><p className="mt-3 text-[#8a8f98]">{error}</p><Link to="/hackathons" className="team-button-primary mt-6">Browse Hackathons</Link><button type="button" onClick={load} className="team-button-secondary mt-3">Retry</button></main></TeamShell>;
  if (!hackathon) return <TeamShell><main className="flex min-h-[70dvh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#828fff]" aria-label="Loading Hackathon" /></main></TeamShell>;

  return <TeamShell><main className="market-dashboard collab-page career-page">
    <Link to="/hackathons" className="inline-flex items-center gap-2 text-sm text-[#8a8f98] hover:text-white"><ArrowLeft className="h-4 w-4" /> All Hackathons</Link>
    <header className="career-title">
      <h1>{hackathon.name}</h1>
      <p className="career-copy">{hackathon.organizer_name} · {HACKATHON_MODE_LABELS[hackathon.mode]} · {HACKATHON_STATUS_LABELS[hackathon.status]}</p>
      {hackathon.tagline && <p className="career-copy">{hackathon.tagline}</p>}
      <div className="identity-actions"><PrimaryAction isAuthenticated={isAuthenticated} hackathon={hackathon} join={join} toggleLooking={toggleLooking} busy={busy} />
        {organizerRegistration && <a className="team-button-secondary" href={organizerRegistration} target="_blank" rel="noreferrer">Organizer registration <ExternalLink size={14} aria-hidden="true" /></a>}</div>
      {organizerRegistration && <p className="career-disclosure career-copy">TaskNexus participation and organizer registration are separate.</p>}
    </header>
    {error && <p className="identity-error" role="alert">{error} <button type="button" onClick={load}>Refresh</button></p>}
    {cover && <img src={cover} className="career-cover" alt="" width="1200" height="390" referrerPolicy="no-referrer" />}
    <div className="career-detail"><div className="career-stack"><section className="career-section" aria-labelledby="overview-heading"><Heading id="overview-heading" title="Overview" /><p className="mt-4 whitespace-pre-line text-sm leading-7 text-[#8a8f98]">{hackathon.description || "No event description has been published."}</p><div className="mt-5 flex flex-wrap gap-2">{hackathon.themes.map((theme) => <span key={theme} className="team-chip">{theme}</span>)}</div></section><Timeline hackathon={hackathon} /><Requirements hackathon={hackathon} />
      {isAuthenticated && canDiscover ? <section className="career-section" aria-labelledby="teammates-heading"><div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"><Heading id="teammates-heading" title="Find teammates" copy="Only visible, discoverable participants who opted into Looking for Team appear." /><button type="button" onClick={loadPeople} disabled={peopleResource.loading} className="team-button-secondary"><Search className="h-4 w-4" /> Find teammates</button></div>{showPeople && <label className="identity-field mt-3"><span>Availability</span><select className="team-input" value={availability} onChange={(event) => setAvailability(event.target.value)}><option value="">Open or limited</option><option value="open">Open</option><option value="limited">Limited</option></select></label>}{peopleResource.error ? <p className="identity-error" role="alert">{peopleResource.error}</p> : peopleResource.loading ? <LoaderBlock label="Loading Hackathon teammates" /> : people.length ? <div className="mt-5 grid gap-4 xl:grid-cols-2">{people.map((person) => <PersonCard key={person.id} person={person} onCollaborate={() => setPersonDialog(person)} onInvite={team?.viewer_permissions?.manage_registration ? invite : null} />)}</div> : <p className="mt-4 text-sm text-[#62666d]">{showPeople ? "No visible participants match this availability." : "Search to see participants who opted in."}</p>}</section> : null}
      {team ? <Workspace hackathon={hackathon} team={team} projects={projects} selectedProject={selectedProject} setSelectedProject={setSelectedProject} linkProject={linkProject} opening={opening} setOpening={setOpening} createOpening={createOpening} submission={submission} submissionForm={submissionForm} setSubmissionValue={setSubmissionValue} toggleChecklist={toggleChecklist} saveSubmission={saveSubmission} setSubmitOpen={setSubmitOpen} busy={busy} projectsResource={projectsResource} submissionError={submissionError} submissionConflict={submissionConflict} reloadSubmission={() => loadSubmission(true)} dirtySubmission={dirtySubmission} submissionsOpen={canManageSubmission && loadedSubmissionId === submissionId} teamDetails={<HackathonTeamDetails open={showTeamDetails} setOpen={setShowTeamDetails} memberResource={memberResource} openingResource={openingResource} teamId={team.id} />} /> : null}
    </div><aside className="career-sidebar career-stack"><EventFacts hackathon={hackathon} />{isAuthenticated && !team && canRegister && hackathon.viewer_permissions?.participate ? <TeamRegistration teams={teams} resource={teamsResource} selectedTeam={selectedTeam} setSelectedTeam={setSelectedTeam} register={register} busy={busy} /> : null}</aside></div>
  </main>{personDialog ? <CollaborationRequestDialog person={personDialog} hackathon={hackathon} onClose={() => setPersonDialog(null)} onSent={loadPeople} /> : null}{submitOpen ? <ConfirmActionDialog title="Submit this Team’s Hackathon entry?" description="You are submitting this Team's Hackathon entry. Final submissions are immutable in TaskNexus, including before the deadline." confirmLabel="Submit final entry" error={submissionError} busy={busy} onClose={() => { if (!operation.current) setSubmitOpen(false); }} onConfirm={finalSubmit} /> : null}</TeamShell>;
}

const PrimaryAction = ({ isAuthenticated, hackathon, join, toggleLooking, busy }) => !isAuthenticated ? <Link to="/login" className="team-button-primary shrink-0">Sign in to participate</Link> : !hackathon.viewer_participation || hackathon.viewer_participation.status === "withdrawn" ? <button type="button" onClick={join} disabled={busy || !hackathon.viewer_permissions?.participate} className="team-button-primary shrink-0">Join Hackathon</button> : <div className="identity-actions"><p className="career-state capitalize">{hackathon.viewer_participation.status.replaceAll("_", " ")}</p><button type="button" role="switch" aria-label="Looking for team" aria-checked={hackathon.viewer_participation.looking_for_team} onClick={toggleLooking} disabled={busy} className="team-button-secondary">{hackathon.viewer_participation.looking_for_team ? "Looking for Team: On" : "I need teammates"}</button></div>;
const Heading = ({ id, title, copy }) => <div><h2 id={id}>{title}</h2>{copy ? <p className="mt-2 text-sm leading-6 text-[#8a8f98]">{copy}</p> : null}</div>;
const Timeline = ({ hackathon }) => <section className="career-section" aria-labelledby="timeline-heading"><Heading id="timeline-heading" title="Timeline" /><ol className="career-timeline" aria-label="Hackathon timeline"><TimelineItem label="Registration deadline" value={hackathon.registration_deadline} /><TimelineItem label="Event starts" value={hackathon.event_start} /><TimelineItem label="Event ends" value={hackathon.event_end} /><TimelineItem label="Submission deadline" value={hackathon.submission_deadline} /></ol></section>;
const TimelineItem = ({ label, value }) => <li><p className="career-copy">{label}</p><time dateTime={value || undefined}>{formatHackathonDate(value)}</time></li>;
const Requirements = ({ hackathon }) => <section className="career-section" aria-labelledby="requirements-heading"><Heading id="requirements-heading" title="Requirements" /><div className="mt-5 grid gap-4 sm:grid-cols-2"><div className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><p className="text-xs text-[#62666d]">Team size</p><p className="mt-2 text-sm text-[#d0d6e0]">{hackathon.team_size.min || 1} to {hackathon.team_size.max || "any number of"} active members</p></div><div className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><p className="text-xs text-[#62666d]">Recommended skills</p><div className="mt-2 flex flex-wrap gap-2">{hackathon.recommended_skills.length ? hackathon.recommended_skills.map((skill) => <span key={skill.id} className="team-chip">{skill.name}</span>) : <span className="text-sm text-[#8a8f98]">No fixed skill list</span>}</div></div></div><ul className="mt-4 divide-y divide-[#23252a] rounded-xl border border-[#23252a] bg-[#0f1011]">{hackathon.submission_requirements.map((item) => <li key={item.type} className="flex items-center justify-between gap-3 px-4 py-3 text-sm"><span>{item.label}</span><span className="team-chip">{item.required ? "Required" : "Optional"}</span></li>)}</ul></section>;
const EventFacts = ({ hackathon }) => <section className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><h2 className="font-medium">Event facts</h2><dl className="mt-4 space-y-4 text-sm"><Fact icon={MapPin} term="Mode" value={`${HACKATHON_MODE_LABELS[hackathon.mode]}${hackathon.location?.city ? ` · ${hackathon.location.city}` : ""}`} />{Number.isInteger(hackathon.registered_team_count) && <Fact icon={UsersRound} term="Registered teams" value={hackathon.registered_team_count} />}</dl>{safeHttpsUrl(hackathon.website_url) ? <a href={safeHttpsUrl(hackathon.website_url)} target="_blank" rel="noreferrer" className="team-button-secondary mt-5 w-full">Official website <ExternalLink className="h-4 w-4" /></a> : null}</section>;
const Fact = ({ icon: Icon, term, value }) => <div><dt className="flex items-center gap-2 career-copy"><Icon size={14} aria-hidden="true" />{term}</dt><dd className="ml-6">{value}</dd></div>;
const TeamRegistration = ({ teams, resource, selectedTeam, setSelectedTeam, register, busy }) => <section className="rounded-xl border border-[#34343a] bg-[#0f1011] p-5"><h2 className="font-medium">Register a team</h2><p className="mt-2 text-sm leading-6 text-[#8a8f98]">Choose a team where you are an owner or admin.</p><label className="mt-4 block"><span className="team-label">Eligible Team</span><select className="team-input" disabled={resource.loading} value={selectedTeam} onChange={(event) => setSelectedTeam(event.target.value)}><option value="">Choose a Team</option>{teams.map((team) => <option key={team.id} value={team.id}>{team.name} · {team.viewer_relationship?.role}</option>)}</select></label>{resource.error && <p role="alert" className="identity-error">{resource.error} <button type="button" onClick={resource.refresh}>Retry</button></p>}<button type="button" disabled={busy || !teams.some((item) => item.id === selectedTeam)} onClick={register} className="team-button-primary mt-4 w-full">Register existing Team</button><Link to="/teams" className="team-button-secondary mt-2 w-full">Create or manage Teams</Link></section>;
const Workspace = ({ hackathon, team, projects, selectedProject, setSelectedProject, linkProject, opening, setOpening, createOpening, submission, submissionForm, setSubmissionValue, toggleChecklist, saveSubmission, setSubmitOpen, busy, projectsResource, submissionError, submissionConflict, reloadSubmission, dirtySubmission, submissionsOpen, teamDetails }) => <section className="career-section" aria-labelledby="workspace-heading"><Heading id="workspace-heading" title="My Hackathon workspace" copy="Manage your team, linked project, and entry." /><div className="mt-5 grid gap-4 md:grid-cols-2"><div className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-[#62666d]">Registered Team</p><h3 className="mt-2 font-medium">{team.team.name}</h3><p className="mt-1 text-xs text-[#8a8f98]">{team.team.member_count} active members · {team.team.viewer_relationship.role}</p></div><span className={`team-chip ${team.eligibility.eligible ? "text-[#7ee2b8]" : "text-[#f4b860]"}`}>{team.eligibility.eligible ? "Eligible" : "Review size"}</span></div>{team.eligibility.warning ? <p className="mt-3 text-xs leading-5 text-[#f4b860]">{team.eligibility.warning}</p> : null}<Link to={`/teams/${team.team.slug}`} className="team-button-secondary mt-4 w-full">Open Team</Link></div><div className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><p className="text-xs text-[#62666d]">Primary Project</p>{team.project ? <><h3 className="mt-2 font-medium">{team.project.name}</h3><p className="mt-1 text-xs capitalize text-[#8a8f98]">{team.project.status}</p><Link to={`/teams/${team.team.slug}/projects/${team.project.slug}`} className="team-button-secondary mt-4 w-full">Open Project</Link></> : team.viewer_permissions.link_project ? <><label className="mt-3 block"><span className="team-label">Team Project</span><select className="team-input" value={selectedProject} onChange={(event) => setSelectedProject(event.target.value)}><option value="">Choose a Project</option>{projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}</select></label>{projectsResource.error && <p role="alert" className="identity-error">{projectsResource.error} <button type="button" onClick={projectsResource.refresh}>Retry</button></p>}<button type="button" disabled={busy || !projects.some((item) => item.id === selectedProject)} onClick={linkProject} className="team-button-primary mt-3 w-full"><Link2 className="h-4 w-4" /> Link Project</button></> : <p className="mt-3 text-sm text-[#8a8f98]">Ask a Team owner or admin to link the Project.</p>}<Link to={`/teams/${team.team.slug}`} className="mt-3 block text-xs text-[#828fff]">Manage team projects</Link></div></div>
  {teamDetails}
  {team.viewer_permissions.manage_registration ? <form onSubmit={createOpening} className="mt-5 rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><div className="flex items-center gap-2"><BriefcaseBusiness className="h-4 w-4 text-[#828fff]" /><h3 className="font-medium">Create a team opening</h3></div><p className="mt-2 text-xs leading-5 text-[#8a8f98]">Advertise an open role for this event.</p><div className="mt-4 grid gap-3 sm:grid-cols-2"><label><span className="team-label">Opening title</span><input required minLength={3} maxLength={120} className="team-input" value={opening.title} onChange={(event) => setOpening({ ...opening, title: event.target.value })} /></label><label><span className="team-label">Role</span><select className="team-input" value={opening.role} onChange={(event) => setOpening({ ...opening, role: event.target.value })}>{Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="sm:col-span-2"><span className="team-label">Description</span><textarea maxLength={2000} className="team-input min-h-20 resize-y" value={opening.description} onChange={(event) => setOpening({ ...opening, description: event.target.value })} /></label></div><button disabled={busy} className="team-button-secondary mt-4"><Send className="h-4 w-4" /> Publish Team Opening</button></form> : null}
  {team.project ? <HackathonSubmissionWorkspace hackathon={hackathon} submission={submission} form={submissionForm} setValue={setSubmissionValue} toggleChecklist={toggleChecklist} save={saveSubmission} finalSubmit={() => setSubmitOpen(true)} busy={busy} canEdit={submissionsOpen && team.viewer_permissions.edit_submission} canSubmit={submissionsOpen && team.viewer_permissions.submit} issue={submissionError} conflict={submissionConflict} reload={reloadSubmission} dirty={dirtySubmission} /> : <div className="mt-5 rounded-xl border border-dashed border-[#34343a] p-8 text-center"><FolderKanban className="mx-auto h-6 w-6 text-[#62666d]" /><p className="mt-3 text-sm text-[#8a8f98]">Link the primary Team Project to open the submission workspace.</p></div>}
</section>;
const LoaderBlock = ({ label }) => <div className="mt-5 flex min-h-40 items-center justify-center rounded-xl border border-[#23252a]"><Loader2 className="h-6 w-6 animate-spin text-[#828fff]" aria-label={label} /></div>;
