import { useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { DashboardEmpty, DashboardPagination, DashboardResult } from "../components/dashboard/DashboardWorkspace";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import { ProfileField } from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useDashboardResource } from "../hooks/useDashboardResource";
import api from "../services/api";
import { apiError, labelFor } from "../utils/discovery";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

const views = { incoming: "Incoming", outgoing: "Outgoing", history: "History", blocked: "Blocked" };
const historyStatus = { accepted: "Accepted", declined: "Declined", cancelled: "Cancelled" };
const actions = {
  accept: ["Accept request?", "Acceptance records your interest in collaborating. Team and project permissions stay the same.", "Accept", "Request accepted."],
  decline: ["Decline request?", "The request will move to your history.", "Decline", "Request declined."],
  cancel: ["Cancel request?", "The recipient will no longer be able to accept this request.", "Cancel request", "Request cancelled."],
  block: ["Block this person?", "Blocking cancels pending requests between you. You can reverse the block from this inbox.", "Block", "Person blocked."],
  unblock: ["Unblock this person?", "You can receive new collaboration requests from this person again.", "Unblock", "Person unblocked."],
};

export default function CollaborationPage() {
  const [params] = useSearchParams();
  const selected = params.get("view");
  const view = Object.hasOwn(views, selected) ? selected : "incoming";
  return <main className="market-dashboard collab-page identity-page">
    <header className="market-heading">
      <div><h1>Collaboration requests</h1><p>Review requests, track your messages and manage blocked people.</p></div>
      <Link to="/people" className="team-button-secondary">Discover people</Link>
    </header>
    <nav className="market-tabs collab-tabs" aria-label="Request views">
      {Object.entries(views).map(([id, text]) => <Link key={id} to={id === "incoming" ? "/collaboration" : `/collaboration?view=${id}`} aria-current={view === id ? "page" : undefined}>{text}</Link>)}
    </nav>
    <InboxView key={view} view={view} />
  </main>;
}

function InboxView({ view }) {
  const [direction, setDirection] = useState("incoming");
  const [history, setHistory] = useState("accepted");
  const [page, setPage] = useState(1);
  const [confirmation, setConfirmation] = useState(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const lock = useRef(false);
  const blocked = view === "blocked";
  const scope = view === "history" ? direction : view;
  const status = view === "history" ? history : "pending";
  const resource = useDashboardResource(blocked ? "/user-blocks" : "/collaboration-requests", {
    clearOnAccessLost: true, params: blocked ? undefined : { scope, status, limit: 50, page }, errorMessage: "Requests could not be loaded.",
  });
  const open = (item, action) => { setNotice(""); setError(""); setConfirmation({ item, action }); };
  const close = () => { if (!lock.current) { setError(""); setConfirmation(null); } };
  async function perform() {
    if (lock.current) return;
    lock.current = true;
    const { item, action } = confirmation;
    const request = `/collaboration-requests/${encodeURIComponent(item.id)}`;
    const person = scope === "incoming" ? item.sender : item.recipient;
    setBusy(true); setError("");
    try {
      if (action === "block") await api.post("/user-blocks", { userId: person.id });
      else if (action === "unblock") await api.delete(`/user-blocks/${encodeURIComponent(item.user.id)}`);
      else if (action === "cancel") await api.delete(request);
      else await api.post(`${request}/${action}`);
      setNotice(actions[action][3]); setConfirmation(null);
      await resource.refresh();
    } catch (requestError) { setError(apiError(requestError, "This request could not be updated.")); }
    finally { lock.current = false; setBusy(false); }
  }
  return <>
    {view === "history" && <div className="identity-fields">
      <ProfileField label="Direction" value={direction} options={{ incoming: "Incoming requests", outgoing: "Outgoing requests" }} onChange={(next) => { setDirection(next); setPage(1); }} />
      <ProfileField label="Status" value={history} options={historyStatus} onChange={(next) => { setHistory(next); setPage(1); }} />
    </div>}
    <div className="identity-status" role="status">{notice}</div>
    <DashboardResult resource={resource} label={blocked ? "blocked people" : "collaboration requests"}>{({ data: items = [], meta }) => <>
      {items.length ? <ul className="market-section collab-list identity-results">{items.map((item) => <li key={item.id}>
        {blocked ? <article className="collab-record identity-inbox-record"><RequestPerson person={item.user} /><div className="collab-record-actions">
          <button type="button" className="team-button-secondary" onClick={() => open(item, "unblock")}>Unblock</button>
        </div></article> : <RequestRecord item={item} scope={scope} onAction={open} />}
      </li>)}</ul> : <DashboardEmpty title={blocked ? "No blocked people." : `No ${status === "pending" ? "pending" : status} ${scope} requests.`}
        description={blocked ? "People you block are listed here." : "Collaboration requests appear here when they match this view."} />}
      {meta && <DashboardPagination pagination={{ page: meta.page || page, totalPages: meta.totalPages || 0, hasPrevious: page > 1, hasNext: page < meta.totalPages }} onPage={setPage} loading={resource.loading} />}
    </>}</DashboardResult>
    {confirmation && <ConfirmActionDialog title={actions[confirmation.action][0]} error={error} description={actions[confirmation.action][1]}
      destructive={["block", "cancel", "decline"].includes(confirmation.action)} confirmLabel={actions[confirmation.action][2]} onClose={close} onConfirm={perform} busy={busy} />}
  </>;
}

function RequestPerson({ person }) {
  const avatar = safeHttpsUrl(person.avatar_url);
  return <div className="collab-record-title">
    {avatar ? <img className="collab-avatar" width="34" height="34" loading="lazy" src={avatar} alt="" referrerPolicy="no-referrer" /> : <span className="collab-avatar" aria-hidden="true">{person.display_name.slice(0, 2).toUpperCase()}</span>}
    <div><h2>{person.username ? <Link to={`/u/${encodeURIComponent(person.username)}`}>{person.display_name}</Link> : person.display_name}</h2>
      <p className="collab-muted">{person.username ? `@${person.username}` : "TaskNexus member"}</p></div>
  </div>;
}
function RequestRecord({ item, scope, onAction }) {
  const person = scope === "incoming" ? item.sender : item.recipient;
  const context = item.opening ? `Team opening · ${item.opening.title} · ${labelFor(item.opening.role)}`
    : item.team ? `Team · ${item.team.name}` : item.project ? `Project · ${item.project.name}` : "General collaboration";
  const date = new Date(item.created_at);
  const pending = item.status === "pending";
  return <article className="collab-record identity-inbox-record">
    <div className="identity-record-main">
      <RequestPerson person={person} />
      <p className="identity-match">{context}</p>
      <p className="identity-wrap">{item.message || "No message attached."}</p>
      <p className="collab-muted"><span className="capitalize">{item.status}</span>{!Number.isNaN(date.getTime()) && <> · <time dateTime={date.toISOString()}>{date.toLocaleDateString()}</time></>}</p>
    </div>
    <div className="collab-record-actions">
      {pending && scope === "incoming" && <>
        <button type="button" className="team-button-primary" onClick={() => onAction(item, "accept")}>Accept</button>
        <button type="button" className="team-button-secondary" onClick={() => onAction(item, "decline")}>Decline</button>
      </>}
      {pending && scope === "outgoing" && <button type="button" className="team-button-secondary" onClick={() => onAction(item, "cancel")}>Cancel request</button>}
      <button type="button" className="team-button-secondary identity-danger" onClick={() => onAction(item, "block")}>Block</button>
    </div>
  </article>;
}
