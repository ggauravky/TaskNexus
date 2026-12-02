import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import OpportunityCard from "../components/opportunities/OpportunityCard";
import TeamShell from "../components/teams/TeamShell";
import { DashboardEmpty, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import { usePortfolioMetadata } from "../components/profile/PortfolioLayout";
import "../components/layout/careerWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { locationLabel } from "../utils/opportunities";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

export default function OrganizationPage() {
  const { slug } = useParams();
  const { user } = useAuth();
  return <TeamShell><PublicOrganization key={`${slug}/${user?.id || "guest"}`} slug={slug} /></TeamShell>;
}

function PublicOrganization({ slug }) {
  const path = `/organizations/${encodeURIComponent(slug)}`;
  const read = useCallback((signal) => api.get(path, { signal }).then(({ data }) => data.data), [path]);
  const resource = useWorkspaceLoader(read, { fallback: "This organization could not be loaded." });
  const data = resource.data;
  const missing = [403, 404].includes(resource.status);
  usePortfolioMetadata({ title: data ? `${data.name} | TaskNexus` : undefined, description: data?.tagline, path: data ? path : null, unavailable: missing });
  const logo = safeHttpsUrl(data?.logo_url);
  const website = safeHttpsUrl(data?.website_url);
  if (missing) return <main className="market-dashboard career-page"><header className="career-title"><h1>Organization unavailable</h1><div><Link className="team-button-secondary" to="/opportunities">Browse opportunities</Link></div></header></main>;
  return <main className="market-dashboard collab-page career-page">
    <DashboardResult resource={resource} label="the organization">{() => data && <>
      <header className="career-title">
        <div className="collab-record-title">{logo && <img width="56" height="56" src={logo} className="career-logo" alt="" referrerPolicy="no-referrer" />}
          <h1>{data.name}</h1></div>
        {[data.organization_type && data.organization_type.replaceAll("_", " "), data.industry, locationLabel(data.headquarters), data.company_size && `${data.company_size} people`].filter(Boolean).length > 0 &&
          <p className="career-copy">{[data.organization_type && data.organization_type.replaceAll("_", " "), data.industry, locationLabel(data.headquarters), data.company_size && `${data.company_size} people`].filter(Boolean).join(" · ")}</p>}
        {data.tagline && <p className="career-copy">{data.tagline}</p>}
        <div className="identity-actions">
          {data.verification_status === "verified" && <span className="career-state">Verified catalog identity</span>}
          {website && <a href={website} target="_blank" rel="noreferrer" className="team-button-secondary">Organization website</a>}
          {data.viewer_permissions?.view_workspace && <Link to={`${path}/workspace`} className="team-button-primary">Open workspace</Link>}
        </div>
      </header>
      {(data.description || data.locations?.length > 0) && <div className="career-detail">
        {data.description && <section className="career-section"><h2>About</h2><p className="career-copy whitespace-pre-wrap mt-3">{data.description}</p></section>}
        {!!data.locations?.length && <section className="career-section"><h2>Locations</h2><ul className="mt-3">{data.locations.map((place, i) => <li key={i} className="career-copy">{locationLabel(place)}</li>)}</ul></section>}
      </div>}
      <section className="career-section"><h2>Open opportunities</h2>
        {Number.isInteger(data.active_opportunity_count) && <p className="career-count">{data.active_opportunity_count} open {data.active_opportunity_count === 1 ? "role" : "roles"}</p>}
        {data.opportunities?.length ? <ul className="career-records mt-3">{data.opportunities.map((item) => <li key={item.id}><OpportunityCard opportunity={item} /></li>)}</ul>
          : <DashboardEmpty title="No open opportunities are listed." />}
      </section>
    </>}</DashboardResult>
  </main>;
}
