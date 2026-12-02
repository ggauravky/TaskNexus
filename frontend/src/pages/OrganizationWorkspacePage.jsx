import { useCallback } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { DashboardMetrics, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import TeamShell from "../components/teams/TeamShell";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import ManagedOpportunities from "../components/opportunities/ManagedOpportunities";
import OrganizationApplicants from "../components/opportunities/OrganizationApplicants";
import OrganizationMembers from "../components/opportunities/OrganizationMembers";
import OrganizationSettings from "../components/opportunities/OrganizationSettings";
import "../components/layout/careerWorkspace.css";
import api from "../services/api";
import { NATIVE_APPLICATION_STAGE_LABELS, visibleOrganizationTabs } from "../utils/opportunities";

const labels = { overview: "Overview", opportunities: "Opportunities", applicants: "Applicants", members: "Members", settings: "Settings" };

export default function OrganizationWorkspacePage() {
  const { slug } = useParams();
  const { user } = useAuth();
  return <TeamShell><OrganizationWorkspace key={`${slug}/${user?.id}`} slug={slug} /></TeamShell>;
}

function OrganizationWorkspace({ slug }) {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const publicPath = `/organizations/${encodeURIComponent(slug)}`;
  const base = `${publicPath}/workspace`;
  const read = useCallback(async (signal) => {
    const organization = (await api.get(publicPath, { signal })).data.data;
    if (!organization.viewer_permissions?.view_workspace) return { denied: true };
    const workspace = (await api.get(`/organizations/${organization.id}/workspace`, { signal })).data.data;
    return { organization, workspace };
  }, [publicPath]);
  const resource = useWorkspaceLoader(read, { keepData: true, keepOnError: true, fallback: "Organization workspace could not be loaded." });
  const data = resource.data;
  const denied = data?.denied || [401, 403, 404].includes(resource.status);
  if (denied) return <main className="market-dashboard career-page"><header className="career-title"><h1>Workspace unavailable</h1>
    <p className="career-copy">Active organization membership is required.</p><div><Link className="team-button-secondary" to={publicPath}>Public organization profile</Link></div></header></main>;
  if (!data?.workspace) return <main className="market-dashboard career-page">
    <DashboardResult resource={resource} label="organization workspace">{() => null}</DashboardResult>
  </main>;
  const { workspace, organization } = data;
  const { membership, permissions, opportunities = [] } = workspace;
  const tabs = visibleOrganizationTabs(permissions);
  const requested = params.get("tab");
  const tab = tabs.includes(requested) ? requested : "overview";
  const tabPath = (value) => value === "overview" ? base : `${base}?tab=${value}`;
  const reload = () => resource.refresh();
  return <main className="market-dashboard collab-page career-page recruiter-page">
    <header className="market-heading">
      <div><h1>{workspace.organization.name}</h1><p className="career-copy">Organization workspace · <span className="capitalize">{membership.role}</span></p></div>
      <Link to={publicPath} className="team-button-secondary">Public profile</Link>
    </header>
    <nav className="market-tabs collab-tabs" aria-label="Organization workspace">{tabs.map((value) =>
      <Link key={value} to={tabPath(value)} aria-current={tab === value ? "page" : undefined}>{labels[value]}</Link>)}</nav>
    {resource.error && <p className="identity-error" role="alert">{resource.error} <button type="button" className="team-button-secondary" onClick={reload}>Retry</button></p>}
    {requested && !tabs.includes(requested) && <p className="career-copy" role="status">This view is unavailable to your organization role.</p>}
    {tab === "overview" && <Overview workspace={workspace} tabs={tabs} tabPath={tabPath} />}
    {tab === "opportunities" && <ManagedOpportunities organization={workspace.organization} permissions={permissions} items={opportunities} reload={reload} />}
    {tab === "applicants" && <OrganizationApplicants organization={workspace.organization} permissions={permissions} opportunities={opportunities} reloadWorkspace={reload} />}
    {tab === "members" && <OrganizationMembers organization={workspace.organization} permissions={permissions} currentUserId={membership.user_id} reloadWorkspace={reload} />}
    {tab === "settings" && <OrganizationSettings organization={organization} permissions={permissions} reload={reload} onArchived={() => navigate(publicPath)} />}
  </main>;
}

function Overview({ workspace, tabs, tabPath }) {
  const metrics = workspace.metrics || {};
  const stages = metrics.stages;
  return <div className="career-detail">
    <section className="career-section">
      <h2>Recruitment overview</h2>
      <DashboardMetrics items={[["Opportunities", metrics.opportunities], ["Applicants", metrics.applicants], ["Members", metrics.members]]} />
      {stages && <><h3 className="mt-5 font-semibold">Application pipeline</h3><dl className="recruiter-pipeline">
        {Object.entries(NATIVE_APPLICATION_STAGE_LABELS).map(([stage, label]) => <div key={stage}><dt>{label}</dt><dd>{stages[stage] || 0}</dd></div>)}
      </dl></>}
    </section>
    <section className="career-section"><h2>Workspace shortcuts</h2><ul className="career-timeline">
      {tabs.filter((key) => key !== "overview").map((key) => <li key={key}><Link className="market-section-link" to={tabPath(key)}>{labels[key]}</Link></li>)}
    </ul><p className="mt-3 career-copy">Your membership applies to this organization. Candidate review uses only submitted application snapshots.</p></section>
  </div>;
}
