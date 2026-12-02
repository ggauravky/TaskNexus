import { useState } from "react";
import { Link } from "react-router-dom";
import { DashboardEmpty, DashboardMetrics, DashboardPagination, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import EvidenceRecord from "../components/proof/EvidenceRecord";
import { ProfileField } from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { evidenceTypeLabel, verificationLabel } from "../utils/proof";

const initial = { type: "", verification: "", from: "", to: "" };
const types = ["project_task_completion", "project_participation", "project_role", "github_commit", "github_pull_request", "external_link"];
const states = ["internal_verified", "external_verified", "unverified"];
const typeOptions = { "": "All evidence types", ...Object.fromEntries(types.map((type) => [type, evidenceTypeLabel(type)])) };
const verificationOptions = { "": "All verification states", ...Object.fromEntries(states.map((state) => [state, verificationLabel(state)])) };
const dayBoundary = (date, end = false) => date ? `${date}T${end ? "23:59:59.999" : "00:00:00.000"}Z` : undefined;

export default function ContributionsPage() {
  const [filters, setFilters] = useState(initial);
  const [page, setPage] = useState(1);
  const invalidRange = Boolean(filters.from && filters.to && filters.to < filters.from);
  const resource = useDashboardResource("/contributions/me", {
    enabled: !invalidRange,
    clearOnAccessLost: true,
    params: { page, type: filters.type || undefined, verification: filters.verification || undefined, from: dayBoundary(filters.from), to: dayBoundary(filters.to, true) },
    errorMessage: "Your contribution history could not be loaded.",
  });
  const change = (name, value) => { setPage(1); setFilters((current) => ({ ...current, [name]: value })); };
  return <main className="market-dashboard collab-page identity-page">
    <header className="market-heading"><div><h1>Contributions</h1><p>Review your work history and the evidence behind each contribution.</p></div>
      <Link to="/profile" className="team-button-secondary">Professional profile</Link>
    </header>
    <details className="identity-filter-panel"><summary>Filters {Object.values(filters).some(Boolean) ? "· Active" : ""}</summary>
      <div className="identity-panel-body identity-stack">
        <div className="identity-fields">
          <ProfileField label="Evidence type" value={filters.type} options={typeOptions} onChange={(value) => change("type", value)} />
          <ProfileField label="Verification" value={filters.verification} options={verificationOptions} onChange={(value) => change("verification", value)} />
          <ProfileField label="From (UTC)" type="date" value={filters.from} onChange={(value) => change("from", value)} />
          <ProfileField label="Through (UTC)" type="date" value={filters.to} onChange={(value) => change("to", value)} />
        </div>
        <div><button type="button" className="team-button-secondary" disabled={!Object.values(filters).some(Boolean)} onClick={() => { setPage(1); setFilters(initial); }}>Clear filters</button></div>
      </div>
    </details>
    {invalidRange ? <p role="alert" className="identity-error">The end date must be on or after the start date.</p> :
      <DashboardResult resource={resource} label="contributions">{({ data: items = [], meta = {} }) => <>
        <div className="identity-history-head"><h2>Contribution history</h2><p role="status">{meta.total === undefined ? "Newest first" : `${meta.total} ${meta.total === 1 ? "record" : "records"} · Newest first`}</p></div>
        {meta.summary?.by_verification && items.length > 0 && <div className="identity-evidence-summary"><p className="identity-section-copy">Verification on this page</p>
          <DashboardMetrics items={states.map((state) => [verificationLabel(state), meta.summary.by_verification[state] || 0])} /></div>}
        {items.length ? <ul className="market-section collab-list">{items.map((item) => <li key={item.id} className="identity-record-detail"><EvidenceRecord item={item} showProject /></li>)}</ul>
          : <DashboardEmpty title="No evidence matches these filters." description="Try a different date range or clear the filters." />}
        <DashboardPagination pagination={{ page: meta.page || page, totalPages: meta.totalPages || 0, hasPrevious: page > 1, hasNext: page < meta.totalPages }} onPage={setPage} loading={resource.loading} />
      </>}</DashboardResult>}
  </main>;
}
