import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Dialog from "../components/common/Dialog";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import ApplicationSnapshot from "../components/opportunities/ApplicationSnapshot";
import OpportunityCard from "../components/opportunities/OpportunityCard";
import TeamShell from "../components/teams/TeamShell";
import { DashboardEmpty, DashboardPagination, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import "../components/layout/careerWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import api from "../services/api";
import { APPLICATION_STATUS_LABELS, NATIVE_APPLICATION_STAGE_LABELS, apiError, formatDate } from "../utils/opportunities";
import { safeApplicationTarget } from "../utils/proof";

const externalSections = { saved: "Saved", interested: "Interested", applied: "Applied", assessment: "Assessment", interview: "Interview",
  offer: "Offers", rejected: "Rejected", withdrawn: "Withdrawn", closed: "Closed history" };
const withdrawableStages = new Set(["submitted", "reviewing", "shortlisted", "assessment", "interview"]);

export default function ApplicationsPage() {
  const [params] = useSearchParams();
  const mode = params.get("mode") === "external" ? "external" : "native";
  const requested = params.get("view");
  const view = mode === "external" && Object.hasOwn(externalSections, requested) ? requested : "saved";
  const { user } = useAuth();
  return <TeamShell><main className="market-dashboard collab-page career-page">
    <header className="career-title"><h1>Applications</h1></header>
    <nav className="market-tabs collab-tabs" aria-label="Application source">
      <Link to="/applications" aria-current={mode === "native" ? "page" : undefined}>TaskNexus Applications</Link>
      <Link to="/applications?mode=external" aria-current={mode === "external" ? "page" : undefined}>External Applications</Link>
    </nav>
    <p className="career-copy">{mode === "external" ? "Your external statuses and notes are private to you." : "Employers manage the stage of applications submitted through TaskNexus."}</p>
    {mode === "external" && <nav className="market-tabs collab-tabs" aria-label="External application stages">
      {Object.entries(externalSections).map(([name, label]) => <Link key={name} to={`/applications?mode=external&view=${name}`}
        aria-current={view === name ? "page" : undefined}>{label}</Link>)}
    </nav>}
    <ApplicationList key={`${user?.id}/${mode}/${view}`} mode={mode} view={view} />
  </main></TeamShell>;
}

function ApplicationList({ mode, view }) {
  const native = mode === "native";
  const [page, setPage] = useState(1);
  const [detailId, setDetailId] = useState("");
  const [notice, setNotice] = useState("");
  const path = native ? "/native-applications/me" : view === "saved" ? "/opportunities/me/saved" : "/applications";
  const resource = useDashboardResource(path, { clearOnAccessLost: true, errorMessage: "Applications could not be loaded.", params: {
    page, limit: 50, ...(!native && view !== "closed" && view !== "saved" ? { status: view } : {}),
  } });
  return <>
    {notice && <p className="identity-status" role="status">{notice}</p>}
    <DashboardResult resource={resource} label={native ? "TaskNexus applications" : view === "saved" ? "saved roles" : "external applications"}>
      {({ data: rows = [], meta }) => {
        const items = view === "closed" && !native ? rows.filter((row) => row.opportunity?.is_open === false) : rows;
        return <>
          {items.length ? <ul className="career-records">{items.map((row) => <li key={row.id || row.opportunity?.id}>
            {native ? <article className="career-record">
              <div><h2>{row.opportunity?.title || "Opportunity unavailable"}</h2><p className="career-meta">{row.organization?.name}</p></div>
              <div className="career-record-date"><span className="career-state">{NATIVE_APPLICATION_STAGE_LABELS[row.stage]}</span><time dateTime={row.submitted_at}>{formatDate(row.submitted_at)}</time></div>
              <div><button type="button" className="team-button-secondary" onClick={() => setDetailId(row.id)}>View application</button></div>
            </article> : row.opportunity && <OpportunityCard opportunity={row.opportunity} context={<>
              <p className="career-meta">{row.application_status ? `Private status · ${APPLICATION_STATUS_LABELS[row.application_status]}` : "Saved"}</p>
              {row.notes && <p className="career-copy whitespace-pre-wrap">{row.notes}</p>}
            </>} />}
          </li>)}</ul> : <DashboardEmpty title={native ? "You haven’t submitted a TaskNexus application." : view === "closed" ? "No closed applications on this page." : "Nothing in this view yet."} />}
          {meta && <DashboardPagination pagination={meta} onPage={setPage} loading={resource.loading} />}
        </>;
      }}
    </DashboardResult>
    {detailId && <NativeApplicationDialog key={detailId} id={detailId} onClose={() => setDetailId("")}
      onWithdrawn={() => { setDetailId(""); setNotice("Application withdrawn."); resource.refresh(); }} />}
  </>;
}

function NativeApplicationDialog({ id, onClose, onWithdrawn }) {
  const resource = useDashboardResource(`/native-applications/${encodeURIComponent(id)}`, { clearOnAccessLost: true, errorMessage: "Application details could not be loaded." });
  const detail = resource.data?.data;
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  async function withdraw() {
    if (lock.current || !withdrawableStages.has(detail?.stage)) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await api.post(`/native-applications/${encodeURIComponent(detail.id)}/withdraw`, { revision: detail.revision });
      onWithdrawn();
    } catch (e) {
      setError(apiError(e, "Could not withdraw the application."));
      if ([401, 403, 404, 409].includes(e.response?.status)) { setConfirm(false); await resource.refresh(); }
    } finally { lock.current = false; setBusy(false); }
  }
  if (confirm && detail) return <ConfirmActionDialog title="Withdraw this application?" description="Your employer-visible stage will become Withdrawn. The original snapshot will be preserved."
    confirmLabel="Withdraw application" error={error} destructive busy={busy} onClose={() => { if (!lock.current) setConfirm(false); }} onConfirm={withdraw} />;
  const opportunityPath = detail && detail.opportunity?.slug ? safeApplicationTarget(`/opportunities/${detail.opportunity.slug}`) : null;
  const organizationPath = detail && detail.organization?.slug ? safeApplicationTarget(`/organizations/${detail.organization.slug}`) : null;

  return <Dialog onClose={onClose} titleId="candidate-application-title" panelClassName="market-dialog collab-dialog max-w-2xl">
    <header className="border-b border-[#303647] p-5"><h2 id="candidate-application-title" className="text-xl font-semibold">{detail?.opportunity?.title || "TaskNexus application"}</h2></header>
    <div className="career-stack p-5">
      {error && <p className="identity-error" role="alert">{error}</p>}
      <DashboardResult resource={resource} label="application details">{() => detail && <>
        <p className="career-state">{NATIVE_APPLICATION_STAGE_LABELS[detail.stage]} · Submitted {formatDate(detail.submitted_at)}</p>
        <div className="identity-actions">{opportunityPath && <Link className="market-section-link" to={opportunityPath}>View opportunity</Link>}{organizationPath && <Link className="market-section-link" to={organizationPath}>View organization</Link>}</div>
        {detail.cover_note && <section className="mt-4"><h3 className="font-medium">Cover note</h3><p className="career-copy whitespace-pre-wrap">{detail.cover_note}</p></section>}
        <ApplicationSnapshot snapshot={detail.shared_snapshot} />
        {detail.activity?.length > 0 && <section><h3 className="font-semibold">Application timeline</h3>
          <ol className="career-timeline">{detail.activity.map((entry) => <li key={entry.id}><span>{NATIVE_APPLICATION_STAGE_LABELS[entry.to_stage] || entry.type}</span><time dateTime={entry.created_at}>{formatDate(entry.created_at)}</time></li>)}</ol></section>}
      </>}</DashboardResult>
    </div>
    <div className="identity-actions justify-end border-t border-[#303647] p-5">
      <button type="button" className="team-button-secondary" onClick={onClose}>Close</button>
      {withdrawableStages.has(detail?.stage) && <button type="button" className="team-button-primary" onClick={() => { setError(""); setConfirm(true); }}>Withdraw application</button>}
    </div>
  </Dialog>;
}
