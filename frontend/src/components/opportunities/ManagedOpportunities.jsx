import { Briefcase as BriefcaseBusiness, Loader2, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import Dialog from "../common/Dialog";
import { ProfileField } from "../profile/ProfileFields";
import EmptyState from "../common/EmptyState";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";
import api from "../../services/api";
import { createDashboardRequest } from "../../utils/dashboardRequest";
import { apiError, formatDate, OPPORTUNITY_TYPE_LABELS } from "../../utils/opportunities";

const emptyOpportunity = { title: "", slug: "", type: "internship", summary: "", description: "", workMode: "remote", locationDisplay: "", applicationMode: "tasknexus", applicationUrl: "", compensationCurrency: "", compensationMin: "", compensationMax: "", compensationPeriod: "", freshersAllowed: false, finalYearAllowed: false, eligibilityNotes: "" };
const Field = ({ label, children }) => <label className="identity-field"><span>{label}</span>{children}</label>;

export default function ManagedOpportunities({ organization, permissions, items, reload }) {
  const [selection] = useState(createDashboardRequest);
  const lock = useRef(false);
  const [pending, setPending] = useState(null);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => selection.cancel, [selection]);
  const openCreate = () => { selection.cancel(); setError(""); setConflict(false); setEditing({ mode: "create", form: { ...emptyOpportunity } }); };
  const openEdit = (item) => {
    if (!permissions.edit_opportunities || lock.current) return;
    setError("");
    return selection.run(async (signal) => (await api.get(`/opportunities/${encodeURIComponent(item.slug)}`, { signal })).data.data,
      (detail) => { setConflict(false); setEditing({ mode: "edit", id: item.id, revision: detail.revision, locations: detail.locations || [], eligibility: detail.eligibility_rules || {}, form: {
        title: detail.title, slug: detail.slug, type: detail.type, summary: detail.summary || "", description: detail.description || "",
        workMode: detail.work_mode, locationDisplay: detail.locations?.[0]?.display || "", applicationMode: detail.application_mode,
        applicationUrl: detail.application_url || "", compensationCurrency: detail.compensation?.currency || "",
        compensationMin: detail.compensation?.min_amount ?? "", compensationMax: detail.compensation?.max_amount ?? "", compensationPeriod: detail.compensation?.period || "",
        freshersAllowed: Boolean(detail.eligibility_rules?.freshers_allowed), finalYearAllowed: Boolean(detail.eligibility_rules?.final_year_allowed), eligibilityNotes: detail.eligibility_rules?.custom_notes || "",
      } }); }, (exception) => setError(apiError(exception, "The opportunity could not be loaded.")));
  };
  async function write(work, onSuccess) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await work(); onSuccess(); await reload(); }
    catch (exception) {
      setError(apiError(exception, "The opportunity could not be updated."));
      if (exception.response?.status === 409) { setConflict(editing?.mode === "edit"); setPending(null); await reload(); }
      if ([401, 403, 404].includes(exception.response?.status)) {
        setEditing(null); setPending(null); await reload();
      }
    } finally { lock.current = false; setBusy(false); }
  }
  const save = (event) => {
    event.preventDefault();
    if (!editing || conflict || !(editing.mode === "create" ? permissions.create_opportunities : permissions.edit_opportunities)) return;
    const { locationDisplay, compensationCurrency, compensationMin, compensationMax, compensationPeriod, freshersAllowed, finalYearAllowed, eligibilityNotes, ...fields } = editing.form;
    const locations = editing.locations || [];
    const priorEligibility = editing.eligibility || {};
    const payload = { ...fields,
      locations: fields.workMode === "remote" && !locations.length ? [] : locationDisplay ? [{ ...locations[0], display: locationDisplay }, ...locations.slice(1)] : locations,
      compensation: compensationCurrency || compensationMin !== "" || compensationMax !== "" || compensationPeriod ? {
        currency: compensationCurrency, minAmount: compensationMin === "" ? null : Number(compensationMin), maxAmount: compensationMax === "" ? null : Number(compensationMax), period: compensationPeriod || null,
      } : null,
      eligibility: {
        eligibleDegrees: priorEligibility.eligible_degrees, eligibleFields: priorEligibility.eligible_fields,
        graduationYearMin: priorEligibility.graduation_year_min, graduationYearMax: priorEligibility.graduation_year_max,
        experienceMinMonths: priorEligibility.experience_min_months, experienceMaxMonths: priorEligibility.experience_max_months,
        minimumCgpa: priorEligibility.minimum_cgpa, allowedCountries: priorEligibility.allowed_countries,
        workAuthorizationNotes: priorEligibility.work_authorization_notes, freshersAllowed, finalYearAllowed, customNotes: eligibilityNotes,
      },
      applicationUrl: fields.applicationMode === "external" ? fields.applicationUrl : null };
    const base = `/organizations/${organization.id}/opportunities`;
    return write(() => editing.mode === "create" ? api.post(base, payload) : api.patch(`${base}/${editing.id}`, { ...payload, revision: editing.revision }),
      () => { toast.success(editing.mode === "create" ? "Opportunity draft created" : "Opportunity updated"); setEditing(null); });
  };
  const transition = () => {
    if (!pending || !permissions.publish_opportunities) return;
    const { item, action } = pending;
    return write(() => api.post(`/organizations/${organization.id}/opportunities/${item.id}/${action}`, { revision: item.revision }),
      () => { toast.success(`Opportunity ${action === "publish" ? "published" : `${action}d`}`); setPending(null); });
  };
  const change = (name, value) => setEditing((current) => ({ ...current, form: { ...current.form, [name]: value } }));
  const ask = (item, action) => { setError(""); setConflict(false); setPending({ item, action }); };
  return <><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-semibold">Organization Opportunities</h2><p className="mt-2 text-sm text-[#8a8f98]">Only Organization-owned listings can be managed here.</p></div>{permissions.create_opportunities && <button type="button" onClick={openCreate} className="team-button-primary"><Plus className="h-4 w-4" aria-hidden="true" /> New opportunity</button>}</div>
    {error && !editing && !pending && <p className="identity-error" role="alert">{error}</p>}
    {items.length ? <div className="career-records mt-4">{items.map((item) => <article key={item.id} className="recruiter-record"><div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center"><div className="min-w-0"><div className="flex flex-wrap gap-2"><span className="team-chip">{OPPORTUNITY_TYPE_LABELS[item.type]}</span><span className="team-chip">{item.application_mode === "tasknexus" ? "TaskNexus apply" : "External apply"}</span><span className="team-chip">{item.status}</span></div><h3 className="mt-2 text-lg font-medium">{item.title}</h3><p className="mt-1 text-sm text-[#8a8f98]">{item.applicant_count} applicant{item.applicant_count === 1 ? "" : "s"} · Updated {formatDate(item.updated_at)}</p></div><div className="flex flex-wrap gap-2">{item.status === "published" && <Link to={`/opportunities/${encodeURIComponent(item.slug)}`} className="team-button-secondary">View</Link>}{permissions.edit_opportunities && <button type="button" disabled={busy || item.status === "archived"} onClick={() => openEdit(item)} className="team-button-secondary">Edit</button>}{permissions.publish_opportunities && item.status === "draft" ? <button disabled={busy} onClick={() => ask(item, "publish")} className="team-button-primary">Publish</button> : null}{permissions.publish_opportunities && item.status === "published" ? <button disabled={busy} onClick={() => ask(item, "close")} className="team-button-secondary">Close</button> : null}{permissions.publish_opportunities && item.status !== "archived" ? <button disabled={busy} onClick={() => ask(item, "archive")} className="team-button-secondary">Archive</button> : null}</div></div></article>)}</div> : <EmptyState icon={BriefcaseBusiness} title="No Organization Opportunities" description="Create the first recruiter-managed Opportunity as a draft." />}
    {pending && <ConfirmActionDialog title={`${pending.action[0].toUpperCase()}${pending.action.slice(1)} this opportunity?`} description={pending.item.title} confirmLabel={`${pending.action[0].toUpperCase()}${pending.action.slice(1)} opportunity`} destructive={pending.action !== "publish"} error={error} busy={busy} onClose={() => { if (!lock.current) setPending(null); }} onConfirm={transition} />}
    {editing ? <Dialog onClose={() => { if (!lock.current) setEditing(null); }} titleId="opportunity-form-title" descriptionId="opportunity-form-description" panelClassName="market-dialog collab-dialog max-w-2xl">
      <form onSubmit={save}>
        <div className="border-b border-[#23252a] p-5">
          <h2 id="opportunity-form-title" className="text-lg font-semibold">{editing.mode === "create" ? "New Opportunity" : "Edit Opportunity"}</h2>
          <p id="opportunity-form-description" className="mt-2 text-sm text-[#8a8f98]">Choose where candidates will apply, then add the role details.</p>
        </div>
        <fieldset className="identity-fields p-5" disabled={busy}>
          <h3 className="identity-wide font-semibold">Role details</h3>
          <Field label="Title"><input required maxLength={180} className="team-input" value={editing.form.title} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, title: e.target.value } })} /></Field>
          <Field label="URL slug"><input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" className="team-input" value={editing.form.slug} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, slug: e.target.value.toLowerCase() } })} /></Field>
          <Field label="Type"><select className="team-input" value={editing.form.type} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, type: e.target.value } })}><option value="internship">Internship</option><option value="entry_level_job">Entry-level job</option></select></Field>
          <h3 className="identity-wide font-semibold">Work mode and location</h3>
          <Field label="Work mode"><select className="team-input" value={editing.form.workMode} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, workMode: e.target.value } })}><option value="remote">Remote</option><option value="hybrid">Hybrid</option><option value="onsite">On-site</option></select></Field>
          {editing.form.workMode !== "remote" ? <Field label="Location"><input required maxLength={180} className="team-input" placeholder="City, region, or country" value={editing.form.locationDisplay} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, locationDisplay: e.target.value } })} /></Field> : null}
          <h3 className="identity-wide font-semibold">Application process</h3>
          <Field label="Application mode"><select className="team-input" value={editing.form.applicationMode} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, applicationMode: e.target.value } })}><option value="tasknexus">TaskNexus native</option><option value="external">External URL</option></select></Field>
          {editing.form.applicationMode === "external" ? <Field label="Application URL"><input required type="url" pattern="https://.*" className="team-input" value={editing.form.applicationUrl} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, applicationUrl: e.target.value } })} /></Field> : null}
          <h3 className="identity-wide font-semibold">Description</h3>
          <div className="identity-wide"><Field label="Summary"><textarea maxLength={320} className="team-input min-h-20" value={editing.form.summary} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, summary: e.target.value } })} /></Field></div>
          <div className="identity-wide"><Field label="Description"><textarea maxLength={8000} className="team-input min-h-32" value={editing.form.description} onChange={(e) => setEditing({ ...editing, form: { ...editing.form, description: e.target.value } })} /></Field></div>
          <h3 className="identity-wide font-semibold">Compensation and eligibility</h3>
          <ProfileField label="Currency code" value={editing.form.compensationCurrency} maxLength={3} pattern="[A-Za-z]{3}" onChange={(value) => change("compensationCurrency", value.toUpperCase())} placeholder="USD" />
          <ProfileField label="Compensation period" value={editing.form.compensationPeriod} onChange={(value) => change("compensationPeriod", value)} options={{ "": "Choose a period", hour: "Per hour", month: "Per month", year: "Per year", fixed: "Fixed amount" }} />
          <ProfileField label="Minimum amount" type="number" min="0" step="any" value={editing.form.compensationMin} onChange={(value) => change("compensationMin", value)} />
          <ProfileField label="Maximum amount" type="number" min="0" step="any" value={editing.form.compensationMax} onChange={(value) => change("compensationMax", value)} />
          <label className="identity-check"><input type="checkbox" checked={editing.form.freshersAllowed} onChange={(event) => change("freshersAllowed", event.target.checked)} /> Freshers allowed</label>
          <label className="identity-check"><input type="checkbox" checked={editing.form.finalYearAllowed} onChange={(event) => change("finalYearAllowed", event.target.checked)} /> Final-year students allowed</label>
          <ProfileField label="Eligibility notes" className="identity-wide" multiline maxLength={2000} rows={3} value={editing.form.eligibilityNotes} onChange={(value) => change("eligibilityNotes", value)} />
        </fieldset>
        {error && <p className="identity-error mx-5" role="alert">{error}</p>}
        {conflict && <div className="mx-5"><button type="button" className="team-button-secondary" disabled={busy} onClick={() => { if (window.confirm("Load the latest saved opportunity and replace this draft?")) openEdit({ ...editing.form, id: editing.id, slug: items.find((item) => item.id === editing.id)?.slug || editing.form.slug }); }}>Load latest saved opportunity</button></div>}
        <div className="flex justify-end gap-2 border-t border-[#23252a] p-5"><button type="button" disabled={busy} onClick={() => setEditing(null)} className="team-button-secondary">Cancel</button><button disabled={busy || conflict} className="team-button-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} {editing.mode === "create" ? "Save draft" : "Save changes"}</button></div>
      </form>
    </Dialog> : null}
  </>;
}
