import { AlertCircle as CircleAlert, ArrowUpRight, Bookmark, Building2, CalendarClock, CheckCircle2, FileCheck2, Loader2, MapPin, X } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import { Link, useParams } from "react-router-dom";
import TeamShell from "../components/teams/TeamShell";
import Dialog from "../components/common/Dialog";
import ApplicationProofPicker from "../components/opportunities/ApplicationProofPicker";
import RelevantProofSection from "../components/proof/RelevantProofSection";
import { useAuth } from "../context/AuthContext";
import api from "../services/api";
import { APPLICATION_STATUS_LABELS, ELIGIBILITY_LABELS, NATIVE_APPLICATION_STAGE_LABELS, OPPORTUNITY_TYPE_LABELS, WORK_MODE_LABELS, apiError, compensationLabel, formatDate, locationLabel } from "../utils/opportunities";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import { usePortfolioMetadata } from "../components/profile/PortfolioLayout";
import "../components/layout/careerWorkspace.css";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";
import { proofSelectionError } from "../utils/proof";

export default function OpportunityDetailPage() {
  const { slug } = useParams();
  const { user, isAuthenticated } = useAuth();
  return <OpportunityDetail key={`${slug}/${user?.id || "guest"}`} slug={slug} isAuthenticated={isAuthenticated} />;
}

function OpportunityDetail({ slug, isAuthenticated }) {
  const reader = useRef(null);
  const notesEdited = useRef(false);
  const lock = useRef(false);
  const [actionError, setActionError] = useState("");
  const [trackingConflict, setTrackingConflict] = useState(false);
  const [confirmWithdraw, setConfirmWithdraw] = useState(false);
  const [item, setItem] = useState(null);
  const [state, setState] = useState("loading");
  const [busy, setBusy] = useState(false);
  const [notes, setNotes] = useState("");
  const [applyOpen, setApplyOpen] = useState(false);
  const [eligibleProjects, setEligibleProjects] = useState([]);
  const [applicationForm, setApplicationForm] = useState({ coverNote: "", selectedProjectIds: [], selectedEvidenceIds: [], consent: false });
  const selectionError = proofSelectionError(eligibleProjects, applicationForm);
  const load = useCallback(async () => {
    reader.current?.abort();
    const controller = new AbortController();
    reader.current = controller;
    try {
      const response = await api.get(`/opportunities/${encodeURIComponent(slug)}`, { signal: controller.signal });
      if (controller.signal.aborted) return;
      const next = response.data.data;
      setItem(next);
      if (!notesEdited.current) setNotes(next.viewer_state?.notes || "");
      setState("ready");

    } catch (error) {
      if (controller.signal.aborted) return;
      setItem(null);
      setState([401, 403, 404].includes(error.response?.status) ? "missing" : "error");
    }
  }, [slug]);
  useEffect(() => { load(); return () => reader.current?.abort(); }, [load]);
  usePortfolioMetadata({ title: item ? `${item.title} at ${item.organization.name} | TaskNexus` : undefined, description: item?.summary,
    path: item ? `/opportunities/${encodeURIComponent(item.slug)}` : undefined, unavailable: state === "missing" });
  function begin() { if (lock.current) return false; lock.current = true; setBusy(true); setActionError(""); return true; }
  function done() { lock.current = false; setBusy(false); }
  const save = async () => {
    if (!isAuthenticated) return toast.error("Sign in to save Opportunities");
    if (!begin()) return;
    try {
      if (item.viewer_state?.saved) await api.delete(`/opportunities/${item.id}/save`);
      else await api.post(`/opportunities/${item.id}/save`);
      toast.success(item.viewer_state?.saved ? "Removed from saved" : "Opportunity saved");
      await load();
    } catch (error) {
      toast.error(apiError(error));
    } finally {
      done();
    }
    return undefined;
  };
  const track = async (status) => {
    if (!isAuthenticated || trackingConflict) return;
    if (!begin()) return;
    try {
      const payload = { status, notes, ...(item.viewer_state ? { revision: item.viewer_state.revision } : {}) };
      await api.put(`/opportunities/${item.id}/application`, payload);
      notesEdited.current = false;
      setTrackingConflict(false);
      toast.success(`Application marked ${APPLICATION_STATUS_LABELS[status]}`);
      await load();
    } catch (error) {
      setActionError(apiError(error, "Tracking details could not be saved."));
      if (error.response?.status === 409) { setTrackingConflict(true); await load(); }
    } finally {
      done();
    }
    return undefined;
  };
  const openNativeApplication = async () => {
    if (!isAuthenticated) return toast.error("Sign in to apply with TaskNexus");
    if (!item.is_open) return undefined;
    if (!begin()) return;
    try {
      const response = await api.get("/native-applications/eligible-projects");
      setEligibleProjects(response.data.data || []);
      setApplicationForm({ coverNote: "", selectedProjectIds: [], selectedEvidenceIds: [], consent: false });
      setApplyOpen(true);
    } catch (error) { toast.error(apiError(error)); }
    finally { done(); }
    return undefined;
  };
  const closeNativeApplication = () => { if (!lock.current) { setApplyOpen(false); setActionError(""); } };
  const submitNativeApplication = async (event) => {
    event.preventDefault();
    if (!item.is_open || !applicationForm.consent || selectionError || !begin()) return;
    try {
      await api.post(`/opportunities/${item.id}/applications`, applicationForm);
      toast.success("TaskNexus application submitted"); setApplyOpen(false); await load();
    } catch (error) {
      setActionError(apiError(error, "The application was not submitted."));
      if (error.response?.status === 409) await load();
    } finally { done(); }
  };
  const withdrawNativeApplication = async () => {
    if (!begin()) return;
    try {
      await api.post(`/native-applications/${item.viewer_native_application.id}/withdraw`, { revision: item.viewer_native_application.revision });
      setConfirmWithdraw(false); toast.success("Application withdrawn"); await load();
    } catch (error) { toast.error(apiError(error)); }
    finally { done(); }
  };
  const sourceUrl = safeHttpsUrl(item?.source?.url);
  const applyUrl = safeHttpsUrl(item?.application_url);
  if (state === "loading") return <TeamShell><div className="flex min-h-[70dvh] items-center justify-center"><Loader2 className="h-7 w-7 animate-spin text-[#828fff]" /></div></TeamShell>;
  if (state === "error") return <TeamShell><main className="mx-auto max-w-3xl px-4 py-24 text-center"><CircleAlert className="mx-auto h-8 w-8 text-amber-300" /><h1 className="mt-4 text-2xl font-semibold">Could not load this Opportunity</h1><p className="mt-3 text-sm text-[#8a8f98]">The request failed without a not-found response. You can retry safely.</p><button type="button" onClick={load} className="team-button-primary mt-6">Retry</button></main></TeamShell>;
  if (state === "missing" || !item) return <TeamShell><main className="mx-auto max-w-3xl px-4 py-24 text-center"><CircleAlert className="mx-auto h-8 w-8 text-[#62666d]" /><h1 className="mt-4 text-2xl font-semibold">Opportunity not found</h1><Link to="/opportunities" className="team-button-primary mt-6">Browse open Opportunities</Link></main></TeamShell>;
  return <TeamShell><main className="market-dashboard collab-page career-page">
    <Link to="/opportunities" className="text-sm text-[#828fff] hover:text-[#b7bdf8]">← All Opportunities</Link>
    <header className="career-title">
      <h1>{item.title}</h1>
      <p className="career-copy">{OPPORTUNITY_TYPE_LABELS[item.type]} · {WORK_MODE_LABELS[item.work_mode]}{!item.is_open ? " · Closed" : ""}</p>
      <Link to={`/organizations/${item.organization.slug}`} className="mt-4 inline-flex items-center gap-2 text-[#b7bdf8] hover:text-white"><Building2 className="h-4 w-4" /> {item.organization.name}</Link>
      <p className="career-copy">{item.summary}</p>
    </header>
    <div className="career-detail opportunity-detail">
        <section id="application-details" className="opportunity-apply rounded-xl border border-[#23252a] bg-[#0f1011] p-5">
          <h2 className="mb-4 text-lg font-semibold">Application details</h2><dl className="space-y-4 text-sm"><Fact icon={MapPin} label="Location" value={item.work_mode === "remote" ? "Remote" : (item.locations || []).map(locationLabel).join(" · ")} /><Fact icon={CalendarClock} label="Deadline" value={formatDate(item.application_deadline)} /><Fact icon={CheckCircle2} label="Compensation" value={compensationLabel(item.compensation)} /></dl>
          {item.application_mode === "external" ? applyUrl ? <a href={applyUrl} target="_blank" rel="noopener noreferrer" className="team-button-primary mt-5 w-full">{item.is_open ? "Apply on organization site" : "View employer listing"} <ArrowUpRight className="h-4 w-4" /></a> : <p className="mt-4 career-copy">The employer application link is unavailable.</p> : item.viewer_native_application ? <div className="mt-5 rounded-lg border border-[#34343a] bg-[#141516] p-4"><p className="text-xs text-[#62666d]">TaskNexus application</p><p className="mt-1 font-medium">{NATIVE_APPLICATION_STAGE_LABELS[item.viewer_native_application.stage]}</p><p className="mt-2 text-xs text-[#8a8f98]">Submitted {formatDate(item.viewer_native_application.submitted_at)}</p>{["submitted", "reviewing", "shortlisted", "assessment", "interview"].includes(item.viewer_native_application.stage) ? <button disabled={busy} onClick={() => setConfirmWithdraw(true)} className="team-button-secondary mt-4 w-full">Withdraw application</button> : null}</div> : !isAuthenticated && item.is_open ? <Link to="/login" className="team-button-primary mt-5 w-full">Sign in to apply</Link> : <button disabled={!item.is_open || busy} onClick={openNativeApplication} className="team-button-primary mt-5 w-full"><FileCheck2 className="h-4 w-4" /> Apply with TaskNexus</button>}
          {isAuthenticated && <button disabled={busy} type="button" onClick={save} className="team-button-secondary mt-2 w-full"><Bookmark className={`h-4 w-4 ${item.viewer_state?.saved ? "fill-current" : ""}`} />{item.viewer_state?.saved ? "Saved" : "Save Opportunity"}</button>}
          <p className="mt-4 text-xs leading-5 text-[#62666d]">{item.application_mode === "external" ? "TaskNexus does not receive or submit this application. Verify details on the organization’s site." : "Your application shares only the reviewed snapshot shown before submission. Email, phone, private Projects, and private tracking are excluded."}</p>
        </section>
      <article className="min-w-0 opportunity-story">
        <Section title="About the role"><Text value={item.description} /></Section>
        <Section title="Responsibilities"><List values={item.responsibilities} /></Section>
        <Section title="Requirements"><List values={item.requirements} /></Section>
        {Boolean(item.required_skills?.length || item.preferred_skills?.length) && <Section title="Skills"><div className="flex flex-wrap gap-2">{(item.required_skills || []).map((skill) => <span className="team-chip" key={skill.id}>Required · {skill.name}</span>)}{(item.preferred_skills || []).map((skill) => <span className="team-chip" key={skill.id}>Preferred · {skill.name}</span>)}</div></Section>}
        <PublishedEligibility rules={item.eligibility_rules} />
        {item.relevant_proof ? <RelevantProofSection proof={item.relevant_proof} /> : null}
        <Section title="Source and provenance">
          <p className="text-sm leading-6 text-[#a8adb6]">{sourceLabel(item.source?.type)} {item.source?.type === "organization_owned" ? "This listing is managed by authorized Organization members." : "TaskNexus displays this external role and does not represent itself as the employer."}</p>
          <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><SourceFact label="Published at source" value={formatDate(item.source?.published_at)} /><SourceFact label="Last verified" value={formatDate(item.source?.last_verified_at)} /></dl>
          {sourceUrl ? <a href={sourceUrl} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 text-sm text-[#828fff] hover:text-[#b7bdf8]">View original source <ArrowUpRight className="h-4 w-4" /></a> : null}
        </Section>
      </article>
      <aside className="career-stack opportunity-context">
        {item.eligibility ? <section className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5" aria-labelledby="eligibility-heading"><h2 id="eligibility-heading" className="mt-2 text-lg font-semibold">{ELIGIBILITY_LABELS[item.eligibility.result]}</h2><div className="mt-4 space-y-3">{(item.eligibility.checks || []).map((check) => <div key={check.key} className="border-l border-[#34343a] pl-3"><p className="text-xs font-medium capitalize text-[#d0d6e0]">{check.key.split(":")[0].replaceAll("_", " ")} · {check.result}</p><p className="mt-1 text-xs leading-5 text-[#8a8f98]">{check.reason}</p></div>)}</div><p className="mt-4 text-xs leading-5 text-[#62666d]">{item.eligibility.disclaimer}</p></section> : <section className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5 text-sm text-[#8a8f98]">Sign in to compare published requirements with your structured profile.</section>}
        {isAuthenticated && item.application_mode === "external" ? <section className="rounded-xl border border-[#23252a] bg-[#0f1011] p-5"><h2 className="font-medium">Track your application</h2><p className="mt-2 text-xs leading-5 text-[#8a8f98]">Private notes and status are owned by you. They are not sent to the organization.</p><label className="mt-4 block"><span className="team-label">Status</span><select disabled={busy || trackingConflict} className="team-input" value={item.viewer_state?.application_status || "interested"} onChange={(event) => track(event.target.value)}>{Object.entries(APPLICATION_STATUS_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="mt-4 block"><span className="team-label">Private notes</span><textarea className="team-input min-h-24 resize-y" maxLength={2000} value={notes} onChange={(event) => { notesEdited.current = true; setNotes(event.target.value); }} /></label>{actionError && <p role="alert" className="identity-error">{actionError}</p>}{trackingConflict && <button type="button" className="team-button-secondary mt-3" onClick={() => { setTrackingConflict(false); setActionError(""); }}>Review latest status and keep my notes</button>}<button disabled={busy || trackingConflict} onClick={() => track(item.viewer_state?.application_status || "interested")} className="team-button-secondary mt-3 w-full">Save tracking details</button></section> : null}
      </aside>
    </div>
    {confirmWithdraw && <ConfirmActionDialog title="Withdraw this application?" description="The employer will see a withdrawn application. Your submitted snapshot is preserved." confirmLabel="Withdraw application" destructive busy={busy} onClose={() => { if (!lock.current) setConfirmWithdraw(false); }} onConfirm={withdrawNativeApplication} />}
    {applyOpen && item.is_open && !item.viewer_native_application ? <Dialog onClose={closeNativeApplication} titleId="native-application-title" descriptionId="native-application-description" panelClassName="market-dialog collab-dialog max-w-2xl"><form onSubmit={submitNativeApplication}><div className="flex items-start justify-between gap-4 border-b border-[#23252a] p-5"><div><h2 id="native-application-title" className="text-lg font-semibold">Apply with TaskNexus</h2><p id="native-application-description" className="mt-2 text-sm leading-6 text-[#8a8f98]">Review exactly what will be shared with {item.organization.name}.</p></div><button type="button" aria-label="Close application" onClick={closeNativeApplication} disabled={busy} className="team-icon-button"><X className="h-4 w-4" /></button></div><div className="space-y-6 p-5"><section className="rounded-lg border border-[#34343a] bg-[#141516] p-4"><h3 className="text-sm font-medium">Shared at submission</h3><ul className="mt-3 space-y-2 text-xs leading-5 text-[#8a8f98]"><li>Display name, username, headline, and avatar</li><li>Education summary and skills</li><li>Only the public evidence-backed Projects and specific evidence you select below</li><li>Your optional cover note</li></ul><p className="mt-3 text-xs font-medium text-[#d0d6e0]">Never shared: email, phone, private Projects, Teams, saved Opportunities, private notes, blocks, sessions, or security data.</p></section><label className="block"><span className="team-label">Cover note <span className="text-[#62666d]">optional</span></span><textarea maxLength={2000} className="team-input mt-2 min-h-32" value={applicationForm.coverNote} onChange={(event) => setApplicationForm({ ...applicationForm, coverNote: event.target.value })} /><span className="mt-1 block text-right text-xs text-[#62666d]">{applicationForm.coverNote.length}/2000</span></label><ApplicationProofPicker projects={eligibleProjects} selectedProjectIds={applicationForm.selectedProjectIds} selectedEvidenceIds={applicationForm.selectedEvidenceIds} onChange={({ selectedProjectIds, selectedEvidenceIds }) => setApplicationForm({ ...applicationForm, selectedProjectIds, selectedEvidenceIds })} disabled={busy} /><label className="flex gap-3 rounded-lg border border-[#34343a] p-4"><input required type="checkbox" checked={applicationForm.consent} onChange={(event) => setApplicationForm({ ...applicationForm, consent: event.target.checked })} /><span className="text-sm leading-6 text-[#a8adb6]">I consent to share the bounded application snapshot listed above with this Organization and understand it is preserved as submitted.</span></label></div>{actionError && <p role="alert" className="identity-error mx-5">{actionError}</p>}{selectionError && <p role="status" className="identity-error mx-5">{selectionError}</p>}<div className="flex justify-end gap-2 border-t border-[#23252a] p-5"><button type="button" onClick={() => setApplyOpen(false)} className="team-button-secondary">Cancel</button><button disabled={busy || !applicationForm.consent || Boolean(selectionError)} className="team-button-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <FileCheck2 className="h-4 w-4" />} Submit application</button></div></form></Dialog> : null}
  </main></TeamShell>;
}
const Section = ({ title, children }) => <section className="career-section"><h2 className="text-xl font-semibold tracking-[-0.02em]">{title}</h2><div className="mt-4">{children}</div></section>;
const Text = ({ value }) => <p className="whitespace-pre-line text-sm leading-7 text-[#a8adb6]">{value || "No additional description was published."}</p>;
const List = ({ values = [] }) => values.length ? <ul className="space-y-3 text-sm leading-6 text-[#a8adb6]">{values.map((value) => <li key={value} className="flex gap-3"><span aria-hidden="true" className="text-[#828fff]">•</span><span>{value}</span></li>)}</ul> : <p className="text-sm text-[#62666d]">No structured items were published.</p>;
const Fact = ({ icon: Icon, label, value }) => <div><dt className="flex items-center gap-2 career-copy"><Icon size={14} aria-hidden="true" />{label}</dt><dd className="ml-6">{value || "Not specified"}</dd></div>;
const SourceFact = ({ label, value }) => <div><dt className="text-xs text-[#62666d]">{label}</dt><dd className="mt-1 text-[#d0d6e0]">{value}</dd></div>;
const sourceLabel = (type) => ({ official: "Official organization listing.", admin_curated: "Admin-curated catalog listing.", external: "External listing.", organization_owned: "Organization-owned listing." }[type] || "Catalog source not specified.");

function PublishedEligibility({ rules }) {
  if (!rules) return null;
  const checks = [
    rules.eligible_degrees?.length ? ["Degrees", rules.eligible_degrees.join(", ")] : null,
    rules.eligible_fields?.length ? ["Fields of study", rules.eligible_fields.join(", ")] : null,
    rules.allowed_countries?.length ? ["Countries", rules.allowed_countries.join(", ")] : null,
    rules.graduation_year_min != null ? ["Earliest graduation year", rules.graduation_year_min] : null,
    rules.graduation_year_max != null ? ["Latest graduation year", rules.graduation_year_max] : null,
    rules.experience_min_months != null ? ["Minimum experience", `${rules.experience_min_months} months`] : null,
    rules.experience_max_months != null ? ["Maximum experience", `${rules.experience_max_months} months`] : null,
    rules.minimum_cgpa != null ? ["Minimum CGPA", rules.minimum_cgpa] : null,
    rules.freshers_allowed && ["Freshers", "May apply"],
    rules.final_year_allowed && ["Final-year students", "May apply"],
  ].filter(Boolean);
  if (!checks.length && !rules.custom_notes && !rules.work_authorization_notes) return null;
  return <Section title="Published eligibility">
    {!!checks.length && <dl className="grid gap-3 sm:grid-cols-2">{checks.map(([label, value]) => <SourceFact key={label} label={label} value={value} />)}</dl>}
    {rules.work_authorization_notes && <Text value={rules.work_authorization_notes} />}
    {rules.custom_notes && <Text value={rules.custom_notes} />}
  </Section>;
}
