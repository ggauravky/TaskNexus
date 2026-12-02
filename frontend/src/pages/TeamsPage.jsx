import { useCallback, useRef, useState } from "react";
import { Plus } from "lucide-react";
import { useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import { DashboardEmpty, DashboardResult, DashboardSection } from "../components/dashboard/DashboardWorkspace";
import { WorkspaceViews } from "../components/layout/WorkspaceViews";
import CreateTeamDialog from "../components/teams/CreateTeamDialog";
import TeamCard from "../components/teams/TeamCard";
import TeamShell from "../components/teams/TeamShell";
import { useDashboardResource } from "../hooks/useDashboardResource";
import api from "../services/api";
import { apiError, TEAM_INTERESTS } from "../utils/teams";
import { workspaceSection } from "../utils/workspaceSection";

const views = [["mine", "My teams"], ["discover", "Discover teams"], ["invitations", "Invitations"], ["requests", "Join requests"]];

function TeamList({ items, discover }) {
  return items.length
    ? <><div className="collab-record collab-record-head" aria-hidden="true"><span>Team</span><span>Access</span><span>Membership</span></div><ul className="collab-list">{items.map((team) => <li key={team.id}><TeamCard team={team} /></li>)}</ul></>
    : <DashboardEmpty title={discover ? "No teams match your search." : "You haven’t joined a team yet."}
        description={discover ? "Try another name or interest." : "Create a team or browse the Discover teams tab."} />;
}

export default function TeamsPage() {
  const navigate = useNavigate();
  const { search: locationSearch } = useLocation();
  const view = workspaceSection(locationSearch, views, "mine");
  const [search, setSearch] = useState("");
  const [interest, setInterest] = useState("");
  const [filters, setFilters] = useState({ search: "", interest: "" });
  const [createOpen, setCreateOpen] = useState(false);
  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const [actingId, setActingId] = useState(null);
  const activeMutation = useRef(false);

  const myTeams = useDashboardResource("/teams", { params: { scope: "mine", limit: 30 }, enabled: view === "mine" });
  const discover = useDashboardResource("/teams", { params: { ...filters, limit: 24 }, enabled: view === "discover" });
  const invitations = useDashboardResource("/team-invitations", { params: { limit: 20 }, enabled: view === "invitations" });
  const requests = useDashboardResource("/team-join-requests", { params: { limit: 20 }, enabled: view === "requests" });

  async function act(id, action) {
    if (activeMutation.current) return;
    activeMutation.current = true;
    setActingId(id);
    try {
      if (action === "cancel") {
        await api.delete(`/team-join-requests/${id}`);
        toast.success("Join request cancelled");
        await requests.refresh();
      } else {
        const response = await api.post(`/team-invitations/${id}/${action}`);
        toast.success(response.data.message || (action === "accept" ? "Invitation accepted" : "Invitation declined"));
        const slug = response.data.data?.team_slug;
        if (action === "accept" && slug) navigate(`/teams/${slug}`);
        else await invitations.refresh();
      }
    } catch (error) { toast.error(apiError(error)); }
    finally { activeMutation.current = false; setActingId(null); }
  }

  function applyFilters(event) {
    event.preventDefault();
    if (filters.search === search.trim() && filters.interest === interest) discover.refresh();
    else setFilters({ search: search.trim(), interest });
  }

  return <TeamShell>
    <main className="market-dashboard collab-page">
      <header className="market-heading">
        <h1>Teams</h1>
        <button type="button" className="market-button market-primary" onClick={() => setCreateOpen(true)}><Plus size={16} aria-hidden="true" /> Create team</button>
      </header>
      <WorkspaceViews sections={views} current={view} fallback="mine" label="Team directory views" />
      {view === "mine" && <DashboardSection title="Your memberships">
        <DashboardResult resource={myTeams} label="Your teams">{({ data }) => <TeamList items={data || []} />}</DashboardResult>
      </DashboardSection>}
      {view === "discover" && <DashboardSection title="Public teams">
        <form className="market-filters" onSubmit={applyFilters}>
          <label className="market-search">Team name<input type="search" name="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name" /></label>
          <label>Interest<select value={interest} onChange={(event) => setInterest(event.target.value)}>
            <option value="">All interests</option>{TEAM_INTERESTS.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select></label>
          <button type="submit" className="market-button">Apply filters</button>
        </form>
        <DashboardResult resource={discover} label="Public teams">{({ data }) => <TeamList items={data || []} discover />}</DashboardResult>
      </DashboardSection>}
      {view === "invitations" && <DashboardSection title="Pending invitations">
        <DashboardResult resource={invitations} label="Invitations">{({ data }) => data?.length ? (
          <ul className="collab-list">{data.map((item) => <li className="collab-record" key={item.id}>
            <div className="collab-record-content"><strong>{item.team?.name || "Team invitation"}</strong>
              {item.invited_by_user?.display_name && <p className="collab-muted">From {item.invited_by_user.display_name}</p>}
              {item.message && <p>{item.message}</p>}
            </div><p className="collab-status">Invited</p><div className="collab-record-actions">
              <button type="button" className="market-button" disabled={actingId !== null} onClick={() => act(item.id, "decline")}>Decline</button>
              <button type="button" className="market-button market-primary" disabled={actingId !== null} onClick={() => act(item.id, "accept")}>Accept</button>
            </div>
          </li>)}</ul>
        ) : <DashboardEmpty title="No pending invitations." />}</DashboardResult>
      </DashboardSection>}
      {view === "requests" && <DashboardSection title="Your join requests">
        <DashboardResult resource={requests} label="Join requests">{({ data }) => data?.length ? (
          <ul className="collab-list">{data.map((item) => <li className="collab-record" key={item.id}>
            <strong>{item.team?.name || "Team join request"}</strong><p className="collab-status">Awaiting review</p>
            <div className="collab-record-actions"><button type="button" className="market-button" disabled={actingId !== null} onClick={() => act(item.id, "cancel")}>Cancel request</button></div>
          </li>)}</ul>
        ) : <DashboardEmpty title="No pending join requests." />}</DashboardResult>
      </DashboardSection>}
    </main>
    {createOpen && <CreateTeamDialog onClose={closeCreate} onCreated={(team) => navigate(`/teams/${team.slug}`)} />}
  </TeamShell>;
}
