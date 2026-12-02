import { CheckCircle2, Plus, Search } from "lucide-react";
import { useRef, useState } from "react";
import toast from "react-hot-toast";
import Dialog from "../common/Dialog";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";
import { useDashboardResource, useDashboardSearch } from "../../hooks/useDashboardResource";
import api from "../../services/api";
import { apiError } from "../../utils/opportunities";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

const noop = () => {};
const Field = ({ label, children }) => <label className="identity-field"><span>{label}</span>{children}</label>;
function Avatar({ person }) {
  const src = safeHttpsUrl(person?.avatar_url);
  return src ? <img className="collab-avatar" src={src} width="34" height="34" alt="" referrerPolicy="no-referrer" /> :
    <span className="collab-avatar" aria-hidden="true">{person?.display_name?.slice(0, 2).toUpperCase()}</span>;
}

export default function OrganizationMembers({ organization, permissions, currentUserId, reloadWorkspace }) {
  const [inviteOpen, setInviteOpen] = useState(false);
  const [selected, setSelected] = useState(null);
  const [role, setRole] = useState("recruiter");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [confirmation, setConfirmation] = useState(null);
  const lock = useRef(false);
  const { search, setSearch, query } = useDashboardSearch(noop);
  const base = `/organizations/${organization.id}`;
  const members = useDashboardResource(`${base}/members`, { params: { limit: 50 }, clearOnAccessLost: true });
  const invitationsResource = useDashboardResource(`${base}/invitations`, { enabled: permissions.manage_members, params: { limit: 50 }, clearOnAccessLost: true });
  const candidatesResource = useDashboardResource(`${base}/invitation-candidates`, {
    enabled: permissions.invite_members && inviteOpen && query.length >= 2 && query === search.trim(),
    params: { search: query }, clearOnAccessLost: true,
  });
  const { data: items = [] } = members.data || {};
  const invitations = invitationsResource.data?.data || [];
  const candidates = query === search.trim() && !candidatesResource.error ? candidatesResource.data?.data || [] : [];
  const loading = members.loading;
  const resetInvite = () => { setInviteOpen(false); setSelected(null); setRole("recruiter"); setSearch(""); setError(""); };
  const closeInvite = () => { if (!lock.current) resetInvite(); };
  async function work(action, success) {
    if (lock.current) return;
    lock.current = true; setBusy(true); setError("");
    try { await action(); success(); await Promise.all([members.refresh(), invitationsResource.refresh(), reloadWorkspace()]); }
    catch (exception) {
      setError(apiError(exception));
      if ([401, 403, 404].includes(exception.response?.status)) { resetInvite(); setConfirmation(null); await reloadWorkspace(); }
    } finally { lock.current = false; setBusy(false); }
  }
  const invite = () => {
    if (!permissions.invite_members || !selected || !candidates.some((person) => person.id === selected.id)) return;
    return work(() => api.post(`${base}/invitations`, { userId: selected.id, role }), () => { toast.success("Organization invitation sent"); resetInvite(); });
  };
  const mutate = (path, method, data, message) => {
    setError(""); setConfirmation({ path, method, data, message });
  };
  const confirm = () => work(() => api({ method: confirmation.method, url: confirmation.path, data: confirmation.data }),
    () => { toast.success(confirmation.message); setConfirmation(null); });
  return <><div className="flex flex-wrap items-end justify-between gap-4"><div><h2 className="text-xl font-semibold">Members</h2><p className="mt-2 text-sm text-[#8a8f98]">Organization authority is contextual and revocable.</p></div>{permissions.invite_members ? <button onClick={() => { setError(""); setInviteOpen(true); }} className="team-button-primary"><Plus className="h-4 w-4" /> Invite member</button> : null}</div>{members.error ? <p role="alert" className="identity-error">{members.error} <button type="button" onClick={members.refresh}>Retry members</button></p> : loading ? <p role="status">Loading members…</p> : !items.length ? <p className="career-copy">No members in this view.</p> : <div className="career-records mt-4">{items.map((item) => <article key={item.id} className="recruiter-record flex flex-wrap justify-between gap-4"><div className="flex min-w-0 items-center gap-3"><Avatar person={item.profile} /><div><h3 className="font-medium">{item.profile?.display_name || "TaskNexus member"}{item.user_id === currentUserId ? " (you)" : ""}</h3><p className="mt-1 text-sm text-[#8a8f98]">{item.profile?.headline || item.profile?.username || "Organization member"}</p></div></div><div className="flex flex-wrap items-center gap-2"><span className="career-state capitalize">{item.role}{item.status && ` · ${item.status}`}</span>{permissions.transfer_ownership && item.role !== "owner" ? <button disabled={busy} className="team-button-secondary" onClick={() => mutate(`/organizations/${organization.id}/transfer-ownership`, "post", { userId: item.user_id }, "Ownership transferred")}>Make owner</button> : null}{permissions.manage_members && item.role === "recruiter" && organization.owner_id === currentUserId ? <button disabled={busy} className="team-button-secondary" onClick={() => mutate(`/organizations/${organization.id}/members/${item.user_id}/role`, "patch", { role: "admin" }, "Role updated")}>Make admin</button> : null}{permissions.manage_members && item.role !== "owner" ? <button disabled={busy} className="team-button-secondary" onClick={() => mutate(`/organizations/${organization.id}/members/${item.user_id}`, "delete", null, "Member removed")}>Remove</button> : null}</div></article>)}</div>}{permissions.manage_members && invitationsResource.error && <p role="alert" className="identity-error">{invitationsResource.error} <button type="button" onClick={invitationsResource.refresh}>Retry invitations</button></p>}{permissions.manage_members && invitations.length ? <section className="mt-10"><h3 className="font-medium">Pending invitations</h3><div className="mt-4 space-y-2">{invitations.map((item) => <div key={item.id} className="flex items-center justify-between gap-4 rounded-lg border border-[#23252a] p-3 text-sm"><span className="truncate text-[#a8adb6]">{item.invited_user?.display_name || item.invited_user_id} · {item.role}</span><button disabled={busy} onClick={() => mutate(`/organizations/${organization.id}/invitations/${item.id}`, "delete", null, "Invitation cancelled")} className="text-[#8a8f98] hover:text-white">Cancel</button></div>)}</div></section> : null}
    {confirmation && <ConfirmActionDialog title="Confirm membership change" description={confirmation.message} confirmLabel="Confirm change" destructive={confirmation.method === "delete"} error={error} busy={busy} onClose={() => { if (!lock.current) setConfirmation(null); }} onConfirm={confirm} />}
    {inviteOpen && permissions.invite_members ? <Dialog onClose={closeInvite} titleId="invite-title" descriptionId="invite-description" panelClassName="market-dialog collab-dialog max-w-lg"><div className="border-b border-[#23252a] p-5"><h2 id="invite-title" className="text-lg font-semibold">Invite an Organization member</h2><p id="invite-description" className="mt-2 text-sm text-[#8a8f98]">Search discoverable TaskNexus profiles. Admins may invite recruiters; owners may invite either role.</p></div><div className="space-y-4 p-5"><Field label="Search people"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-[#62666d]" /><input disabled={busy} className="team-input pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setSelected(null); }} placeholder="Name, username, or skill" /></div></Field>{candidatesResource.error && query === search.trim() ? <p role="alert" className="identity-error">{candidatesResource.error} <button type="button" onClick={candidatesResource.refresh}>Retry search</button></p> : candidatesResource.loading || search.trim() !== query ? <p role="status">Searching profiles…</p> : candidates.length ? <div className="max-h-48 space-y-2 overflow-y-auto">{candidates.map((person) => <button type="button" key={person.id} disabled={busy} aria-pressed={selected?.id === person.id} onClick={() => setSelected(person)} className={`flex w-full items-center gap-3 rounded-lg border p-3 text-left ${selected?.id === person.id ? "border-[#5e6ad2] bg-[#18191a]" : "border-[#23252a]"}`}><Avatar person={person} /><span className="min-w-0"><span className="block truncate text-sm font-medium">{person.display_name}</span><span className="block truncate text-xs text-[#8a8f98]">@{person.username}</span></span>{selected?.id === person.id ? <CheckCircle2 className="ml-auto h-4 w-4 text-[#828fff]" /> : null}</button>)}</div> : search.length >= 2 ? <p className="text-sm text-[#62666d]">No eligible profiles found.</p> : null}<Field label="Organization role"><select value={role} onChange={(e) => setRole(e.target.value)} className="team-input"><option value="recruiter">Recruiter</option>{permissions.transfer_ownership ? <option value="admin">Admin</option> : null}</select></Field>{error && <p role="alert" className="identity-error">{error}</p>}</div><div className="flex justify-end gap-2 border-t border-[#23252a] p-5"><button disabled={busy} onClick={closeInvite} className="team-button-secondary">Cancel</button><button disabled={!selected || busy || !candidates.some((person) => person.id === selected.id)} onClick={invite} className="team-button-primary">Send invitation</button></div></Dialog> : null}
  </>;
}
