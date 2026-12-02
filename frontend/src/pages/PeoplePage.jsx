import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import CollaborationRequestDialog from "../components/discovery/CollaborationRequestDialog";
import { DashboardEmpty, DashboardPagination, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import ProjectSkillPicker from "../components/projects/ProjectSkillPicker";
import { ProfileField } from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { AVAILABILITY_LABELS, COMMITMENT_LABELS, INTEREST_LABELS, ROLE_LABELS, labelFor } from "../utils/discovery";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

const defaultPeople = { search: "", skills: [], skillMode: "all", role: "", interest: "", availability: "", hasPublishedProjects: false, hasExternalEvidence: false };
const defaultOpenings = { role: "", interest: "", skills: [] };

export default function PeoplePage() {
  const [params] = useSearchParams();
  const view = params.get("view") === "openings" ? "openings" : "people";
  const [people, setPeople] = useState({ filters: defaultPeople, page: 1 });
  const [openings, setOpenings] = useState({ filters: defaultOpenings, page: 1 });
  return <main className="market-dashboard collab-page identity-page">
    <header className="market-heading">
      <div><h1>People discovery</h1><p>Find collaborators or explore roles in open teams.</p></div>
      <Link to="/collaboration" className="team-button-secondary">Request inbox</Link>
    </header>
    <nav className="market-tabs collab-tabs" aria-label="Discovery views">
      <Link to="/people" aria-current={view === "people" ? "page" : undefined}>People</Link>
      <Link to="/people?view=openings" aria-current={view === "openings" ? "page" : undefined}>Open team roles</Link>
    </nav>
    <DiscoveryView key={view} view={view} value={view === "people" ? people : openings} onChange={view === "people" ? setPeople : setOpenings} />
  </main>;
}

function DiscoveryView({ view, value, onChange }) {
  const isPeople = view === "people";
  const defaults = isPeople ? defaultPeople : defaultOpenings;
  const { filters, page } = value;
  const [search, setSearch] = useState(filters.search || "");
  const [dialog, setDialog] = useState(null);
  const query = filters.search || "";
  useEffect(() => {
    if (!isPeople || search.trim() === query) return undefined;
    const timer = setTimeout(() => onChange((previous) => ({ page: 1, filters: { ...previous.filters, search: search.trim() } })), 230);
    return () => clearTimeout(timer);
  }, [isPeople, onChange, query, search]);
  const setFilter = (name, next) => onChange((previous) => ({ page: 1, filters: { ...previous.filters, [name]: next } }));
  const reset = () => { setSearch(""); onChange({ filters: defaults, page: 1 }); };
  const params = isPeople ? {
    page, limit: 18, search: query || undefined, skills: filters.skills.map((skill) => skill.id).join(",") || undefined,
    skillMode: filters.skillMode, roles: filters.role || undefined, interests: filters.interest || undefined,
    availability: filters.availability || "open,limited", hasPublishedProjects: filters.hasPublishedProjects || undefined,
    hasExternalEvidence: filters.hasExternalEvidence || undefined,
  } : {
    page, limit: 18, role: filters.role || undefined, interest: filters.interest || undefined, skill: filters.skills[0]?.id,
  };
  const label = isPeople ? "people" : "open roles";
  const resource = useDashboardResource(isPeople ? "/people" : "/team-openings", { params, clearOnAccessLost: true, errorMessage: "Discovery could not be loaded." });
  const active = [
    filters.role && labelFor(filters.role), filters.interest && labelFor(filters.interest),
    filters.availability && AVAILABILITY_LABELS[filters.availability],
    filters.skills.length && `${isPeople ? `${filters.skillMode === "all" ? "All" : "Any"}: ` : ""}${filters.skills.map((skill) => skill.name).join(", ")}`,
    filters.hasPublishedProjects && "Published projects", filters.hasExternalEvidence && "Verified external evidence",
  ].filter(Boolean);
  return <>
    {isPeople && <div className="identity-discovery-search"><ProfileField label="Search people" type="search" maxLength={80} value={search} onChange={setSearch} placeholder="Name, headline or skill" /></div>}
    <details className="identity-filter-panel"><summary>Filters {active.length ? `· ${active.length} active` : ""}</summary>
      <div className="identity-panel-body identity-stack">
        <div className="identity-fields">
          <FilterSelect label={isPeople ? "Preferred role" : "Role"} value={filters.role} onChange={(next) => setFilter("role", next)} options={ROLE_LABELS} empty="Any role" />
          <FilterSelect label={isPeople ? "Interest" : "Team interest"} value={filters.interest} onChange={(next) => setFilter("interest", next)} options={INTEREST_LABELS} empty="Any interest" />
          {isPeople && <FilterSelect label="Availability" value={filters.availability} onChange={(next) => setFilter("availability", next)} options={{ open: AVAILABILITY_LABELS.open, limited: AVAILABILITY_LABELS.limited }} empty="Open or limited" />}
          {isPeople && <ProfileField label="Match selected skills" value={filters.skillMode} options={{ all: "All selected skills", any: "Any selected skill" }} onChange={(next) => setFilter("skillMode", next)} />}
          <div className="identity-wide"><ProjectSkillPicker value={filters.skills} onChange={(skills) => setFilter("skills", isPeople ? skills.slice(0, 8) : skills.slice(-1))} />
            <p className="identity-section-copy">{isPeople ? "Choose up to eight skills." : "Choose one required or preferred skill."}</p></div>
          {isPeople && <><CheckFilter label="Has published projects" value={filters.hasPublishedProjects} onChange={(next) => setFilter("hasPublishedProjects", next)} />
            <CheckFilter label="Has verified external evidence" value={filters.hasExternalEvidence} onChange={(next) => setFilter("hasExternalEvidence", next)} /></>}
        </div>
        <div><button type="button" className="team-button-secondary" onClick={reset} disabled={!active.length && !search && filters.skillMode !== "any"}>Clear filters</button></div>
      </div>
    </details>
    {!!active.length && <ul aria-label="Active filters" className="identity-filter-tags">{active.map((item, index) => <li key={`${index}-${item}`}>{item}</li>)}</ul>}
    <DashboardResult resource={resource} label={label}>{({ data: items = [], meta = {} }) => <>
      <p className="identity-results-count" role="status">{meta.total === undefined ? (isPeople ? "People" : "Open roles") : `${meta.total} ${isPeople ? meta.total === 1 ? "person" : "people" : meta.total === 1 ? "open role" : "open roles"}`}{isPeople && filters.skills.length ? ` · Matching ${filters.skillMode} selected skills` : ""}</p>
      {items.length ? <ul className="market-section collab-list identity-results">{items.map((item) => <li key={item.id}>
        {isPeople ? <PersonRecord person={item} onContact={() => setDialog({ person: item })} /> : <OpeningRecord opening={item} onContact={() => setDialog({ opening: item })} />}
      </li>)}</ul> : <DashboardEmpty title={isPeople ? "No people match these filters." : "No open roles match these filters."} description="Try clearing a skill, role or interest." />}
      <DashboardPagination pagination={{ page: meta.page || page, totalPages: meta.totalPages || 0, hasPrevious: page > 1, hasNext: page < meta.totalPages }} loading={resource.loading}
        onPage={(next) => onChange((current) => ({ ...current, page: next }))} />
    </>}</DashboardResult>
    {dialog && <CollaborationRequestDialog {...dialog} onClose={() => setDialog(null)} onSent={resource.refresh} />}
  </>;
}

function FilterSelect({ options, empty, ...props }) {
  return <ProfileField {...props} options={{ "": empty, ...options }} />;
}
function CheckFilter({ label, value, onChange }) {
  return <label className="identity-check"><input type="checkbox" checked={value} onChange={(event) => onChange(event.target.checked)} /> {label}</label>;
}
function PersonRecord({ person, onContact }) {
  const avatar = safeHttpsUrl(person.avatar_url);
  const path = `/u/${encodeURIComponent(person.username)}`;
  const match = person.match_context || {};
  const matches = [
    ...(match.matched_skills || []).map((skill) => skill.name),
    ...(match.matched_roles || []).map(labelFor),
    ...(match.matched_interests || []).map(labelFor),
    ...(match.availability ? [AVAILABILITY_LABELS[match.availability]] : []),
  ];
  const primary = (person.skills || []).filter((skill) => skill.is_primary);
  return <article className="collab-record identity-person">
    <div className="identity-record-main"><div className="collab-record-title">
      {avatar ? <img className="collab-avatar" width="34" height="34" loading="lazy" src={avatar} referrerPolicy="no-referrer" alt="" /> : <span className="collab-avatar" aria-hidden="true">{person.display_name.slice(0, 2).toUpperCase()}</span>}
      <div><h2><Link to={path}>{person.display_name}</Link></h2><p className="collab-muted">@{person.username}{person.location && ` · ${person.location}`}</p></div>
    </div>
      <p>{person.headline || "TaskNexus collaborator"}</p>
      {(primary.length > 0 || person.skills?.length > 0) && <p className="collab-muted">{primary.length ? "Primary skills" : "Skills"} · {(primary.length ? primary : person.skills).slice(0, 6).map((skill) => skill.name).join(" · ")}</p>}
      {!!person.preferred_roles?.length && <p className="collab-muted">Roles · {person.preferred_roles.map(labelFor).join(", ")}</p>}
      {!!matches.length && <p className="identity-match"><strong>Matched</strong> {matches.filter(Boolean).join(" · ")}</p>}
    </div>
    <div className="identity-record-main">
      <p>{AVAILABILITY_LABELS[person.availability]}</p>
      {person.collaboration_commitment && <p className="collab-muted">{COMMITMENT_LABELS[person.collaboration_commitment]}</p>}
      <p className="collab-muted">{person.published_project_count || 0} published projects · {person.evidence_summary?.internal_task_contributions || 0} task proofs · {person.evidence_summary?.verified_github_pull_requests || 0} verified PRs</p>
    </div>
    <div className="collab-record-actions"><button type="button" className="team-button-primary" onClick={onContact}>Collaborate</button></div>
  </article>;
}
function OpeningRecord({ opening, onContact }) {
  return <article className="collab-record identity-person">
    <div className="identity-record-main"><p className="collab-muted">{opening.team.name}</p><h2>{opening.title}</h2>
      {opening.description && <p className="identity-wrap">{opening.description}</p>}
      <OpeningSkills label="Required skills" skills={opening.required_skills} />
      <OpeningSkills label="Preferred skills" skills={opening.preferred_skills} />
    </div>
    <div className="identity-record-main"><p>{labelFor(opening.role)}</p>{opening.commitment && <p className="collab-muted">{COMMITMENT_LABELS[opening.commitment]}</p>}</div>
    <div className="collab-record-actions">
      <Link to={`/teams/${encodeURIComponent(opening.team.slug)}`} className="team-button-secondary">View team</Link>
      <button type="button" className="team-button-primary" onClick={onContact}>I’m interested</button>
    </div>
  </article>;
}
function OpeningSkills({ label, skills }) {
  return <p className="collab-muted"><strong>{label}</strong> {skills?.length ? skills.map((skill) => skill.name).join(", ") : "None listed"}</p>;
}
