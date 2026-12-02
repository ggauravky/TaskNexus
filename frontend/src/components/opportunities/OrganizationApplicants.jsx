import { useRef, useState } from "react";
import Dialog from "../common/Dialog";
import { DashboardEmpty, DashboardPagination, DashboardResult } from "../dashboard/DashboardWorkspace";
import { ProfileField } from "../profile/ProfileFields";
import ApplicationSnapshot from "./ApplicationSnapshot";
import { useDashboardResource } from "../../hooks/useDashboardResource";
import api from "../../services/api";
import { apiError, formatDate, NATIVE_APPLICATION_STAGE_LABELS, NATIVE_APPLICATION_TRANSITIONS } from "../../utils/opportunities";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

const stages = NATIVE_APPLICATION_STAGE_LABELS;

export default function OrganizationApplicants({ organization, permissions, opportunities, reloadWorkspace }) {
  const [opportunity, setOpportunity] = useState("");
  const [stage, setStage] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState("");
  const [notice, setNotice] = useState("");
  const base = `/organizations/${organization.id}`;
  const resource = useDashboardResource(opportunity ? `${base}/opportunities/${opportunity}/applications` : `${base}/applications`,
    { clearOnAccessLost: true, params: { limit: 50, page, stage: stage || undefined }, errorMessage: "Applicants could not be loaded." });

  return <section className="career-stack">
    <header><h2 className="text-xl font-semibold">Applicants</h2><p className="career-copy">Review the applications candidates submitted through TaskNexus.</p></header>
    <div className="identity-fields">
      <ProfileField label="Opportunity" value={opportunity} options={{ "": "All opportunities", ...Object.fromEntries(opportunities.map((item) => [item.id, item.title])) }}
        onChange={(value) => { setSelected(""); setOpportunity(value); setPage(1); }} />
      <ProfileField label="Stage" value={stage} options={{ "": "All stages", ...stages }}
        onChange={(value) => { setSelected(""); setStage(value); setPage(1); }} />
    </div>
    {notice && <p className="identity-status" role="status">{notice}</p>}
    <DashboardResult resource={resource} label="applicants">{({ data: items = [], meta }) => <>
      {items.length ? <ul className="career-records">{items.map((item) => <li key={item.id}><article className="career-record">
        <div className="collab-record-title"><ApplicantAvatar candidate={item.candidate} /><div><h3 className="text-base font-semibold">{item.candidate.display_name}</h3>
          {item.candidate.headline && <p className="career-meta">{item.candidate.headline}</p>}</div></div>
        <div className="career-record-date"><span className="career-state">{stages[item.stage]}</span><time dateTime={item.submitted_at}>{formatDate(item.submitted_at)}</time></div>
        <div><button className="team-button-secondary" type="button" onClick={() => setSelected(item.id)}>Review application</button></div>
      </article></li>)}</ul> : <DashboardEmpty title="No applicants in this view." description="Applications appear here after candidates apply through TaskNexus." />}
      {meta && <DashboardPagination pagination={meta} onPage={setPage} loading={resource.loading} />}
    </>}</DashboardResult>
    {selected && <ApplicantDialog key={selected} base={base} id={selected} canMove={permissions.change_application_stage}
      onClose={() => setSelected("")} onAccessLost={reloadWorkspace}
      onChanged={(next) => { setNotice(`Application moved to ${stages[next]}.`); resource.refresh(); }} />}
  </section>;
}

function ApplicantAvatar({ candidate }) {
  const source = safeHttpsUrl(candidate?.avatar_url);
  return source ? <img className="collab-avatar" width="34" height="34" src={source} alt="" referrerPolicy="no-referrer" /> :
    <span className="collab-avatar" aria-hidden="true">{candidate?.display_name?.slice(0, 2).toUpperCase()}</span>;
}

function ApplicantDialog({ base, id, canMove, onClose, onChanged, onAccessLost }) {
  const resource = useDashboardResource(`${base}/applications/${encodeURIComponent(id)}`, { clearOnAccessLost: true, errorMessage: "This application could not be loaded." });
  const detail = resource.data?.data;
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const allowed = canMove ? NATIVE_APPLICATION_TRANSITIONS[detail?.stage] || [] : [];
  async function move(event) {
    event.preventDefault();
    if (lock.current || !allowed.includes(next)) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await api.post(`/native-applications/${encodeURIComponent(detail.id)}/stage`, { stage: next, revision: detail.revision });
      setNext(""); onChanged(next); await resource.refresh();
    } catch (exception) {
      const status = exception.response?.status;
      setError(apiError(exception, "The application stage could not be updated."));
      if (status === 409) { setNext(""); await resource.refresh(); }
      if ([401, 403, 404].includes(status)) { onClose(); await onAccessLost(); }
    } finally { lock.current = false; setBusy(false); }
  }
  return <Dialog onClose={() => { if (!lock.current) onClose(); }} titleId="applicant-title" panelClassName="market-dialog collab-dialog max-w-3xl">
    <header className="border-b border-[#303647] p-5 collab-record-title"><ApplicantAvatar candidate={detail?.candidate} />
      <div><h2 id="applicant-title" className="text-xl font-semibold">{detail?.candidate?.display_name || "Applicant review"}</h2><p className="career-copy">{detail?.opportunity?.title}</p></div>
    </header>
    <div className="career-stack p-5">
      {error && <p className="identity-error" role="alert">{error}</p>}
      <DashboardResult resource={resource} label="applicant details">{() => detail && <>
        <p className="career-state">{stages[detail.stage]} · Submitted {formatDate(detail.submitted_at)}</p>
        <ApplicationSnapshot snapshot={detail.candidate} />
        {detail.cover_note && <section className="career-section"><h3 className="font-semibold">Cover note</h3><p className="career-copy whitespace-pre-wrap">{detail.cover_note}</p></section>}
        {!!detail.activity?.length && <section className="career-section"><h3 className="font-semibold">Application activity</h3><ol className="career-timeline">
          {detail.activity.map((item) => <li key={item.id}><span>{stages[item.to_stage] || item.type}</span><time dateTime={item.created_at}>{formatDate(item.created_at)}</time></li>)}
        </ol></section>}
        {!!allowed.length && <form className="career-toolbar" onSubmit={move}>
          <ProfileField label="Next stage" value={next} disabled={busy || resource.loading} onChange={setNext}
            options={{ "": "Choose a stage", ...Object.fromEntries(allowed.map((stage) => [stage, stages[stage]])) }} />
          <button type="submit" className="team-button-primary" disabled={busy || resource.loading || !allowed.includes(next)}>Update stage</button>
        </form>}
      </>}</DashboardResult>
    </div>
    <div className="border-t border-[#303647] p-5"><button type="button" className="team-button-secondary" disabled={busy} onClick={onClose}>Close</button></div>
  </Dialog>;
}
