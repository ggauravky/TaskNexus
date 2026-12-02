import { useRef, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import OpportunityCard from "../components/opportunities/OpportunityCard";
import ProjectSkillPicker from "../components/projects/ProjectSkillPicker";
import TeamShell from "../components/teams/TeamShell";
import { DashboardEmpty, DashboardPagination, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import { ProfileField } from "../components/profile/ProfileFields";
import "../components/layout/careerWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource, useDashboardSearch } from "../hooks/useDashboardResource";
import api from "../services/api";
import { apiError, OPPORTUNITY_TYPE_LABELS, WORK_MODE_LABELS } from "../utils/opportunities";

const defaults = { type: "", workMode: "", skills: [], location: "", freshersAllowed: false, compensationDisclosed: false, sortBy: "published_at" };
const sortOptions = { published_at: "Newest", application_deadline: "Deadline soon", last_verified_at: "Recently verified" };

export default function OpportunitiesPage() {
  const { isAuthenticated, user } = useAuth();
  return <TeamShell><OpportunityCatalog key={user?.id || "guest"} isAuthenticated={isAuthenticated} /></TeamShell>;
}

function OpportunityCatalog({ isAuthenticated }) {
  const [filters, setFilters] = useState(defaults);
  const [page, setPage] = useState(1);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const lock = useRef(false);
  const { search, setSearch, query } = useDashboardSearch(setPage);
  const { search: location, setSearch: setLocation, query: locationQuery } = useDashboardSearch(setPage);
  const resource = useDashboardResource("/opportunities", { clearOnAccessLost: true, errorMessage: "Opportunities could not be loaded.", params: {
    page, limit: 24, search: query || undefined, type: filters.type || undefined, workMode: filters.workMode || undefined,
    skills: filters.skills.map((skill) => skill.id).join(",") || undefined, location: locationQuery || undefined,
    freshersAllowed: filters.freshersAllowed || undefined, compensationDisclosed: filters.compensationDisclosed || undefined, sortBy: filters.sortBy,
  } });
  const active = [
    filters.type && OPPORTUNITY_TYPE_LABELS[filters.type], filters.workMode && WORK_MODE_LABELS[filters.workMode],
    ...filters.skills.map((skill) => skill.name), locationQuery, filters.freshersAllowed && "Freshers allowed",
    filters.compensationDisclosed && "Compensation disclosed",
  ].filter(Boolean);
  function set(key, value) { setPage(1); setFilters((current) => ({ ...current, [key]: value })); }
  function reset() { setFilters(defaults); setPage(1); setSearch(""); setLocation(""); }
  async function save(item) {
    if (!isAuthenticated || lock.current) return;
    lock.current = true; setBusy(item.id); setNotice("");
    try {
      const url = `/opportunities/${item.id}/save`;
      if (item.viewer_state?.saved) await api.delete(url); else await api.post(url);
      setNotice(item.viewer_state?.saved ? "Removed from saved roles." : "Opportunity saved.");
      await resource.refresh();
    } catch (error) { toast.error(apiError(error)); }
    finally { lock.current = false; setBusy(""); }
  }

  return <main className="market-dashboard collab-page career-page">
    <header className="career-title"><h1>Opportunities</h1><p className="career-copy">Explore internships and entry-level roles.</p>
      {isAuthenticated && <div><Link to="/applications" className="team-button-secondary">View applications</Link></div>}</header>
    <div className="career-toolbar">
      <ProfileField label="Search opportunities" type="search" value={search} onChange={setSearch} placeholder="Role, organization or skill" maxLength={200} />
      <ProfileField label="Sort by" options={sortOptions} value={filters.sortBy} onChange={(value) => set("sortBy", value)} />
    </div>
    <details className="identity-filter-panel"><summary>Filters {active.length ? `· ${active.length} active` : ""}</summary>
      <div className="identity-panel-body identity-stack">
        <div className="identity-fields">
          <ProfileField label="Opportunity type" options={{ "": "Internships and jobs", ...OPPORTUNITY_TYPE_LABELS }} value={filters.type} onChange={(value) => set("type", value)} />
          <ProfileField label="Work mode" options={{ "": "Any work mode", ...WORK_MODE_LABELS }} value={filters.workMode} onChange={(value) => set("workMode", value)} />
          <ProfileField label="Location" value={location} onChange={setLocation} placeholder="City, state or country" maxLength={100} />
          <ProjectSkillPicker value={filters.skills} onChange={(skills) => set("skills", skills.slice(0, 8))} />
          <label className="identity-check"><input type="checkbox" checked={filters.freshersAllowed} onChange={(event) => set("freshersAllowed", event.target.checked)} /> Freshers allowed</label>
          <label className="identity-check"><input type="checkbox" checked={filters.compensationDisclosed} onChange={(event) => set("compensationDisclosed", event.target.checked)} /> Compensation disclosed</label>
        </div>
        <div><button type="button" onClick={reset} className="team-button-secondary">Clear filters</button></div>
      </div>
    </details>
    {!!active.length && <ul aria-label="Active opportunity filters" className="identity-filter-tags">{active.map((label, index) => <li key={`${index}-${label}`}>{label}</li>)}</ul>}
    {notice && <p className="identity-status" role="status">{notice}</p>}
    <DashboardResult resource={resource} label="opportunities">{({ data: items = [], meta }) => <>
      {Number.isInteger(meta?.total) && <p className="career-count" role="status">{meta.total} {meta.total === 1 ? "opportunity" : "opportunities"}</p>}
      {items.length ? <ul className="career-records">{items.map((item) => <li key={item.id}><OpportunityCard opportunity={item} onSave={isAuthenticated ? save : undefined} busy={!!busy} /></li>)}</ul>
        : <DashboardEmpty title="No opportunities match these filters." description="Try clearing a filter or searching for a broader role." />}
      {meta && <DashboardPagination pagination={meta} onPage={setPage} loading={resource.loading} />}
    </>}</DashboardResult>
  </main>;
}
