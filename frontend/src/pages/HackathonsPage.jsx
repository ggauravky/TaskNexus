import { Link, useSearchParams } from "react-router-dom";
import TeamShell from "../components/teams/TeamShell";
import { DashboardEmpty, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import { ProfileField } from "../components/profile/ProfileFields";
import "../components/layout/careerWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource, useDashboardSearch } from "../hooks/useDashboardResource";
import { HACKATHON_MODE_LABELS, HACKATHON_STATUS_LABELS, formatHackathonDate } from "../utils/hackathons";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

const tabs = { explore: "Explore", upcoming: "Upcoming", registration_open: "Registration open", active: "Active", my: "My Hackathons" };
const modes = { "": "Any mode", ...HACKATHON_MODE_LABELS };
const noop = () => {};

export default function HackathonsPage() {
  const { isAuthenticated, user } = useAuth();
  return <TeamShell><Catalog key={user?.id || "guest"} signedIn={isAuthenticated} /></TeamShell>;
}

function Catalog({ signedIn }) {
  const [url, setUrl] = useSearchParams();
  const view = url.get("view");
  const tab = Object.hasOwn(tabs, view) && (view !== "my" || signedIn) ? view : "explore";
  const selectedMode = url.get("mode");
  const mode = Object.hasOwn(modes, selectedMode) ? selectedMode : "";
  const { search, setSearch, query } = useDashboardSearch(noop);
  const resource = useDashboardResource("/hackathons", {
    clearOnAccessLost: true, errorMessage: "Hackathons could not be loaded.",
    params: { limit: 30, sortBy: "event_start", sortOrder: "asc", search: query || undefined, mode: mode || undefined,
      ...(tab === "my" ? { my: true } : tab === "explore" ? {} : { status: tab }) },
  });
  function changeMode(value) {
    const next = new URLSearchParams(url);
    if (value) next.set("mode", value);
    else next.delete("mode");
    setUrl(next);
  }
  return <main className="market-dashboard collab-page career-page">
    <header className="career-title"><h1>Hackathons</h1><p className="career-copy">Find an event, bring your team, and prepare your entry.</p></header>
    <nav className="market-tabs collab-tabs" aria-label="Hackathon views">{Object.entries(tabs)
      .filter(([value]) => value !== "my" || signedIn)
      .map(([value, label]) => {
        const next = new URLSearchParams(url);
        if (value === "explore") next.delete("view"); else next.set("view", value);
        return <Link key={value} to={`/hackathons${next.size ? `?${next}` : ""}`} aria-current={tab === value ? "page" : undefined}>{label}</Link>;
      })}</nav>
    <div className="career-toolbar">
      <ProfileField label="Search hackathons" type="search" maxLength={200} placeholder="Event or theme" value={search} onChange={setSearch} />
      <ProfileField label="Participation mode" value={mode} onChange={changeMode} options={modes} />
    </div>
    <DashboardResult resource={resource} label="hackathons">{({ data: items = [], meta }) => <>
      {Number.isInteger(meta?.total) && <p className="career-count" role="status">{meta.total} {meta.total === 1 ? "event" : "events"}</p>}
      {items.length ? <ul className="career-records">{items.map((event) => <li key={event.id}><EventRecord event={event} /></li>)}</ul> :
        <DashboardEmpty title={tab === "my" ? "You haven’t joined a hackathon in this view." : "No events match this view."} description="Try another view, participation mode or search term." />}
    </>}</DashboardResult>
  </main>;
}

function EventRecord({ event }) {
  const logo = safeHttpsUrl(event.logo_url);
  const start = formatHackathonDate(event.event_start, { dateOnly: true });
  const end = formatHackathonDate(event.event_end, { dateOnly: true });
  const { min, max } = event.team_size || {};
  const size = min && max ? `${min}–${max} people` : min ? `At least ${min} people` : max ? `Up to ${max} people` : "";
  return <article className="career-record">
    <div>
      <div className="collab-record-title">
        {logo && <img src={logo} className="career-logo" width="40" height="40" loading="lazy" referrerPolicy="no-referrer" alt="" />}
        <div><p className="career-meta">{event.organizer_name}</p><h2><Link to={`/hackathons/${encodeURIComponent(event.slug)}`}>{event.name}</Link></h2></div>
      </div>
      {event.tagline && <p className="career-copy">{event.tagline}</p>}
      {!!event.themes?.length && <p className="career-meta">{event.themes.slice(0, 4).join(" · ")}</p>}
    </div>
    <div className="career-record-date"><strong>{start}{event.event_end && end !== start ? ` – ${end}` : ""}</strong>
      <p className="career-meta">{[HACKATHON_MODE_LABELS[event.mode], event.location?.city, size].filter(Boolean).join(" · ")}</p></div>
    <div className="career-record-date"><span className="career-state">{HACKATHON_STATUS_LABELS[event.status]}</span>
      {event.registration_deadline && <p className="career-meta">Register by <time dateTime={event.registration_deadline}>{formatHackathonDate(event.registration_deadline)}</time></p>}
      {event.viewer_participation && <p className="career-meta capitalize">{event.viewer_participation.status.replaceAll("_", " ")}{event.viewer_participation.looking_for_team ? " · Looking for team" : ""}</p>}
    </div>
  </article>;
}
