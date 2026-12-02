import { useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import TeamShell from "../components/teams/TeamShell";
import { DashboardEmpty, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import "../components/layout/careerWorkspace.css";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import api from "../services/api";
import { apiError, formatDate } from "../utils/opportunities";
import { safeApplicationTarget } from "../utils/proof";

export default function OrganizationInvitationsPage() {
  const { user } = useAuth();
  return <TeamShell><InvitationInbox key={user?.id} /></TeamShell>;
}

function InvitationInbox() {
  const navigate = useNavigate();
  const lock = useRef(false);
  const [busy, setBusy] = useState("");
  const [feedback, setFeedback] = useState(null);
  const resource = useDashboardResource("/organization-invitations", { params: { limit: 50 }, clearOnAccessLost: true,
    errorMessage: "Organization invitations could not be loaded." });

  async function respond(item, action) {
    if (lock.current || item.status !== "pending") return;
    lock.current = true; setBusy(item.id); setFeedback(null);
    try {
      const { data } = await api.post(`/organization-invitations/${encodeURIComponent(item.id)}/${action}`);
      const target = safeApplicationTarget(`/organizations/${data.data?.organization_slug || ""}`);
      if (action === "accept" && target) { navigate(`${target}/workspace`); return; }
      setFeedback({ message: action === "accept" ? "Invitation accepted." : "Invitation declined." });
      await resource.refresh();
    } catch (exception) {
      setFeedback({ error: true, message: apiError(exception, "This invitation could not be updated.") });
      if ([401, 403, 404, 409].includes(exception.response?.status)) await resource.refresh();
    } finally { lock.current = false; setBusy(""); }
  }

  return <main className="market-dashboard collab-page career-page">
    <header className="career-title"><h1>Organization invitations</h1><p className="career-copy">Accepting grants a role within that organization. Your TaskNexus account role stays the same.</p></header>
    {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "identity-error" : "identity-status"}>{feedback.message}</p>}
    <DashboardResult resource={resource} label="organization invitations">{({ data: items = [] }) =>
      items.length ? <ul className="career-records">{items.map((item) => {
        const expired = item.status === "pending" && item.expires_at && new Date(item.expires_at).getTime() <= Date.now();
        const actionable = item.status === "pending" && !expired;
        const target = safeApplicationTarget(`/organizations/${item.organization?.slug || ""}`);
        return <li key={item.id}><article className="career-record">
          <div><h2>{target ? <Link to={target}>{item.organization.name}</Link> : item.organization?.name || "Organization invitation"}</h2>
            <p className="career-meta">Invited as <strong className="capitalize">{item.role}</strong>{item.invited_by_user?.display_name && ` by ${item.invited_by_user.display_name}`}</p>
            {item.message && <p className="career-copy">{item.message}</p>}
          </div>
          <div className="career-record-date"><span className="career-state capitalize">{expired ? "Expired" : item.status}</span>
            {item.created_at && <p className="career-meta">Sent {formatDate(item.created_at)}</p>}
            {item.expires_at && <p className="career-meta">Expires {formatDate(item.expires_at)}</p>}</div>
          {actionable && <div className="identity-actions"><button type="button" className="team-button-primary" disabled={!!busy} onClick={() => respond(item, "accept")}>Accept</button>
            <button type="button" className="team-button-secondary" disabled={!!busy} onClick={() => respond(item, "decline")}>Decline</button></div>}
        </article></li>;
      })}</ul> : <DashboardEmpty title="No organization invitations." description="New invitations also appear in Notifications." />}
    </DashboardResult>
  </main>;
}
