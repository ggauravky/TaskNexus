import { useCallback, useRef, useState } from "react";
import Dialog from "../components/common/Dialog";
import { AdminFilters, AdminHeading } from "../components/admin/AdminWorkspace";
import { DashboardEmpty, DashboardPagination, DashboardResult, DashboardSection, DashboardTable } from "../components/dashboard/DashboardWorkspace";
import { ProfileField } from "../components/profile/ProfileFields";
import { useAuth } from "../context/AuthContext";
import { useAdminQuery } from "../hooks/useAdminQuery";
import { useDashboardResource, useDashboardSearch } from "../hooks/useDashboardResource";
import api from "../services/api";
import { ACCOUNT_ROLES, ACCOUNT_STATUS, canChangeAccount, isAdminAccessLost, numberLabel } from "../utils/adminOperations";
import { apiError, formatDate, personName } from "../utils/marketplace";

const roleOptions = { "": "All roles", ...ACCOUNT_ROLES };
const statusOptions = { "": "All statuses", ...ACCOUNT_STATUS };
const sorts = { created_at: "Date joined", updated_at: "Last updated", email: "Email", role: "Role", status: "Status" };
const columns = [["task", "Account"], ["role", "Global role"], ["status", "Status"], ["joined", "Joined"], ["action", "Account access"]];

export default function AdminUsers() {
  const { user } = useAuth();
  return <AccountOperations key={user?.id} viewerId={user?.id} />;
}

function AccountOperations({ viewerId }) {
  const { page, select, change } = useAdminQuery();
  const role = select("role", roleOptions);
  const status = select("status", statusOptions);
  const sort = select("sort", sorts, "created_at");
  const resetPage = useCallback(() => { if (page !== 1) change({ page: 1 }, { replace: true }); }, [page, change]);
  const { search, setSearch, query } = useDashboardSearch(resetPage);
  const resource = useDashboardResource("/admin/users", {
    clearOnAccessLost: true, errorMessage: "Platform accounts could not be loaded.",
    params: { page, limit: 20, role: role || undefined, status: status || undefined, search: query || undefined,
      sortBy: sort, sortOrder: sort === "email" ? "asc" : "desc" },
  });
  const [selectedId, setSelectedId] = useState("");
  const [next, setNext] = useState("");
  const [busy, setBusy] = useState(false);
  const [checkingAccess, setCheckingAccess] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const account = resource.data?.data?.users?.find((candidate) => candidate.id === selectedId);
  const active = [search && ["search", `Matches “${search}”`], role && ["role", roleOptions[role]],
    status && ["status", statusOptions[status]], sort !== "created_at" && ["sort", sorts[sort]]].filter(Boolean);
  const authorized = !checkingAccess && !isAdminAccessLost(resource.status);

  function open(id) {
    if (lock.current) return;
    setNotice(null); setError(""); setNext(""); setSelectedId(id);
  }
  function close() {
    if (!lock.current) { setSelectedId(""); setNext(""); setError(""); }
  }
  async function save(event) {
    event.preventDefault();
    if (lock.current || !authorized || resource.loading || resource.error || !canChangeAccount(account, viewerId, next)) return;
    lock.current = true; setBusy(true); setError("");
    const target = account;
    try {
      await api.patch(`/admin/users/${target.id}/status`, { status: next });
      setNotice({ message: `${personName(target, "Account")} is now ${ACCOUNT_STATUS[next].toLowerCase()}.` });
      setSelectedId(""); setNext("");
      await resource.refresh();
    } catch (exception) {
      const statusCode = exception.response?.status;
      if (isAdminAccessLost(statusCode)) {
        setCheckingAccess(true); setSelectedId(""); setNext("");
        setNotice({ error: true, message: "Account access could not be updated." });
        await resource.refresh();
      } else {
        setError(apiError(exception, "Account status could not be updated."));
        if ([404, 409].includes(statusCode)) { setNext(""); await resource.refresh(); }
      }
    } finally { lock.current = false; setBusy(false); setCheckingAccess(false); }
  }

  return <main className="market-dashboard collab-page admin-page admin-users">
    <AdminHeading title="User management" description="Manage sign-in access and review global account roles." resource={resource} />
    <AdminFilters search={search} label="Search name or email" onSearch={setSearch} active={active}
      onClear={() => { setSearch(""); change({ role: "", status: "", sort: "", page: 1 }); }}>
      <ProfileField label="Global role" value={role} options={roleOptions} onChange={(value) => change({ role: value, page: 1 })} />
      <ProfileField label="Account status" value={status} options={statusOptions} onChange={(value) => change({ status: value, page: 1 })} />
      <ProfileField label="Sort by" value={sort} options={sorts} onChange={(value) => change({ sort: value === "created_at" ? "" : value, page: 1 })} />
    </AdminFilters>
    {notice && <p className={notice.error ? "identity-error" : "identity-status"} role={notice.error ? "alert" : "status"}>{notice.message}</p>}
    <DashboardSection title="Platform accounts">
      {checkingAccess ? <p className="admin-section-note" role="status">Checking administrator access…</p> :
        <DashboardResult resource={resource} label="platform accounts">{({ data, meta }) => <>
          {Number.isInteger(meta?.pagination?.total) && <p className="admin-section-note" role="status">{numberLabel(meta.pagination.total)} matching accounts</p>}
          {data?.users?.length ? <DashboardTable label="Platform accounts" columns={columns} rows={data.users.map((item) => ({
            key: item.id,
            values: {
              task: <><strong>{personName(item, "TaskNexus user")}</strong>{item.email && <small>{item.email}</small>}</>,
              role: ACCOUNT_ROLES[item.role] || "Unknown",
              status: <span className="admin-status" data-status={item.status}>{ACCOUNT_STATUS[item.status] || "Unknown"}</span>,
              joined: formatDate(item.created_at),
              action: canChangeAccount(item, viewerId) ? <button type="button" className="market-button" disabled={busy || !!resource.error}
                onClick={() => open(item.id)} aria-label={`Change status for ${item.email || personName(item)}`}>Change status</button>
                : <span className="admin-muted">{item.role === "admin" || item.id === viewerId ? "Protected administrator" : "Unavailable"}</span>,
            },
          }))} /> : <DashboardEmpty title={active.length ? "No accounts match these filters." : "No platform accounts found."} />}
          <DashboardPagination pagination={meta?.pagination} onPage={(value) => change({ page: value })} loading={resource.loading} />
        </>}</DashboardResult>}
    </DashboardSection>
    {authorized && selectedId && <Dialog onClose={close} titleId="account-status-title" panelClassName="market-dialog collab-dialog admin-dialog max-w-lg">
      <header><h2 id="account-status-title" className="text-xl font-semibold">Change account status</h2>
        {account && <p className="admin-muted">{personName(account, "Platform account")}{account.email && ` · ${account.email}`}</p>}</header>
      <form onSubmit={save}>
        <div className="admin-dialog-body">
          {error && <p role="alert" className="identity-error">{error}</p>}
          {resource.error && <div role="alert"><p>{resource.error}</p><button className="market-button" type="button" onClick={resource.refresh}>Refresh accounts</button></div>}
          {account && canChangeAccount(account, viewerId) ? <>
            <dl className="admin-facts">
              <div><dt>Current status</dt><dd>{ACCOUNT_STATUS[account.status] || "Unknown"}</dd></div>
              <div><dt>Proposed status</dt><dd>{ACCOUNT_STATUS[next] || "Choose a status"}</dd></div>
            </dl>
            <ProfileField label="New account status" value={next} onChange={(value) => { setNext(value); setError(""); }}
              options={{ "": "Choose a status", ...Object.fromEntries(Object.entries(ACCOUNT_STATUS).filter(([value]) => value !== account.status)) }} disabled={busy || resource.loading || !!resource.error} />
            {next && <p className="admin-muted">{next === "active" ? "An active account can sign in again if it meets the existing authentication requirements."
              : "This account cannot sign in or use authenticated features while suspended or blocked. Its current session cannot be renewed."}</p>}
          </> : <p role="status">This account is unavailable for status changes.</p>}
        </div>
        <div className="admin-dialog-actions identity-actions justify-end">
          <button type="button" className="market-button" disabled={busy} onClick={close}>Cancel</button>
          <button type="submit" className={next === "active" ? "market-button market-primary" : "team-button-danger"}
            disabled={busy || resource.loading || !!resource.error || !canChangeAccount(account, viewerId, next)}>{busy ? "Updating…" : "Confirm status change"}</button>
        </div>
      </form>
    </Dialog>}
  </main>;
}
