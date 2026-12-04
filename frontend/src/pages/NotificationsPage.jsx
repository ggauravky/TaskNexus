import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { CheckCheck, Loader2, RefreshCw } from "lucide-react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { WorkspaceHeader, Pagination, SectionCard } from "../components/dashboard/WorkspacePrimitives";
import NotificationRow from "../components/notifications/NotificationRow";
import { useNotifications } from "../context/NotificationContext";
import { api } from "../services/api";
import {
  buildNotificationSearchParams,
  NOTIFICATION_PAGE_SIZE,
  parseNotificationFilters,
  withNotificationFilter,
} from "../utils/notificationFilters";
import { createLatestRequestGuard } from "../utils/latestRequestGuard";
import { apiError } from "../utils/marketplace";
import { openNotificationTarget } from "../utils/notificationState";

const EMPTY_PAGINATION = {
  page: 1,
  limit: NOTIFICATION_PAGE_SIZE,
  total: 0,
  totalPages: 0,
  hasNext: false,
  hasPrevious: false,
};

const NotificationsPage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const filters = useMemo(() => parseNotificationFilters(searchParams), [searchParams]);
  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState(EMPTY_PAGINATION);
  const [unreadCount, setUnreadCount] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionError, setActionError] = useState("");
  const [loadedScope, setLoadedScope] = useState("");
  const [pendingId, setPendingId] = useState("");
  const [markingAll, setMarkingAll] = useState(false);
  const actionLock = useRef(false);
  const latestLoad = useRef(null);
  const recentSnapshot = useRef(null);
  const scope = `${filters.filter}:${filters.page}`;
  const historyRequestGuardRef = useRef(null);
  if (!historyRequestGuardRef.current) historyRequestGuardRef.current = createLatestRequestGuard();
  const {
    markRead,
    markAllRead,
    notifications: recent,
  } = useNotifications();

  const load = useCallback(async () => {
    const requestGeneration = historyRequestGuardRef.current.begin();
    setLoading(true);
    setLoadError("");
    try {
      const response = await api.get("/notifications", {
        params: {
          page: filters.page,
          limit: NOTIFICATION_PAGE_SIZE,
          unreadOnly: filters.filter === "unread" ? true : undefined,
        },
      });
      if (!historyRequestGuardRef.current.isCurrent(requestGeneration)) return;
      const data = response.data?.data || {};
      const nextPagination = response.data?.meta?.pagination || EMPTY_PAGINATION;
      const lastPage = Math.max(1, nextPagination.totalPages || 1);
      if (filters.page > lastPage) {
        setSearchParams(buildNotificationSearchParams({ filter: filters.filter, page: lastPage }), { replace: true });
        return;
      }
      setItems(data.notifications || []);
      setUnreadCount(Number(data.unreadCount || 0));
      setPagination(nextPagination);
      setLoadedScope(scope);
    } catch (requestError) {
      if (!historyRequestGuardRef.current.isCurrent(requestGeneration)) return;
      setLoadError(apiError(requestError, "Notifications could not be loaded"));
      if ([401, 403, 404].includes(requestError.response?.status)) {
        setItems([]);
        setLoadedScope("");
        setUnreadCount(null);
        setPagination(EMPTY_PAGINATION);
      }
    } finally {
      if (historyRequestGuardRef.current.isCurrent(requestGeneration)) setLoading(false);
    }
  }, [filters.filter, filters.page, scope, setSearchParams]);

  useEffect(() => () => {
    historyRequestGuardRef.current.invalidate();
  }, []);

  useEffect(() => {
    latestLoad.current = load;
    const canonical = buildNotificationSearchParams(filters).toString();
    if (searchParams.toString() !== canonical) {
      setSearchParams(canonical, { replace: true });
      return;
    }
    load();
    return () => {
      historyRequestGuardRef.current.invalidate();
      latestLoad.current = null;
    };
  }, [filters, load, searchParams, setSearchParams]);

  useEffect(() => {
    const snapshot = recent.map(({ id, status }) => `${id}:${status}`).join(",");
    const previous = recentSnapshot.current;
    recentSnapshot.current = snapshot;
    if (previous !== null && previous !== snapshot && !actionLock.current) latestLoad.current?.();
  }, [recent]);

  const openRow = async (notification) => {
    if (actionLock.current) return;
    actionLock.current = true;
    setPendingId(notification.id);
    setActionError("");
    const target = await openNotificationTarget(notification, markRead);
    setPendingId("");
    actionLock.current = false;
    if (!target) {
      setActionError("Notification could not be opened. Please try again.");
      return;
    }
    navigate(target);
  };

  const markAll = async () => {
    if (!unreadCount || actionLock.current) return;
    actionLock.current = true;
    setMarkingAll(true);
    setActionError("");
    const updated = await markAllRead();
    if (!updated) {
      setActionError("Notifications could not be updated. Please try again.");
      setMarkingAll(false);
      actionLock.current = false;
      return;
    }
    await latestLoad.current?.();
    setMarkingAll(false);
    actionLock.current = false;
  };

  const setFilter = (filter) => {
    setSearchParams(withNotificationFilter(searchParams, filter));
  };

  const setPage = (page) => {
    setSearchParams(buildNotificationSearchParams({ filter: filters.filter, page }));
  };

  const visibleItems = loadedScope === scope ? items : [];
  const showLoading = !loadError && (loading || loadedScope !== scope);

  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-10">
      <WorkspaceHeader
        title="Notifications"
        actions={(
          <>
            <button type="button" onClick={markAll} disabled={!unreadCount || markingAll || Boolean(pendingId)} className="team-button-secondary">
              {markingAll ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCheck className="h-4 w-4" />}
              Mark all read
            </button>
            <button type="button" onClick={load} disabled={loading} className="team-button-secondary">
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
            </button>
          </>
        )}
      />

      <section className="mt-7 flex flex-wrap items-center justify-between gap-3" aria-label="Notification filters">
        <div className="inline-flex rounded-lg border border-[#34343a] bg-[#0f1011] p-1">
          {[
            ["all", "All"],
            ["unread", "Unread"],
          ].map(([value, label]) => (
            <button
              key={value}
              type="button"
              onClick={() => setFilter(value)}
              aria-pressed={filters.filter === value}
              className={`min-h-11 rounded-md px-3 py-2 text-sm ${filters.filter === value ? "bg-[var(--tn-surface-hover)] font-semibold text-[var(--tn-text)] ring-1 ring-inset ring-[var(--tn-accent-hover)]" : "text-[var(--tn-text-secondary)] hover:text-white"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <p className="text-sm text-[#8a8f98]" aria-live="polite">
          {unreadCount === null ? "" : `${unreadCount} unread`}
        </p>
      </section>

      <SectionCard
        className="mt-5"
        title={filters.filter === "unread" ? "Unread notifications" : "Notification history"}
      >
        {loadError || actionError ? (
          <div role="alert" className="mb-4 flex flex-col gap-3 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-100 sm:flex-row sm:items-center sm:justify-between">
            <span>{loadError || actionError}</span>
            {loadError && <button type="button" onClick={load} className="team-button-secondary shrink-0">Try again</button>}
          </div>
        ) : null}

        {showLoading && !visibleItems.length ? (
          <div role="status" className="flex min-h-32 items-center justify-center text-sm text-[var(--tn-text-muted)]">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading notifications
          </div>
        ) : visibleItems.length ? (
          <div aria-busy={showLoading} className="overflow-hidden rounded-lg border border-[var(--tn-border)]">
            {visibleItems.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                pending={pendingId === notification.id}
                onOpen={openRow}
              />
            ))}
          </div>
        ) : !loadError && (
          <p className="px-4 py-10 text-center text-sm text-[var(--tn-text-secondary)]">
            {filters.filter === "unread" ? "You’re all caught up." : "No notifications yet."}
          </p>
        )}

        {loadedScope === scope && <Pagination pagination={pagination} onPage={setPage} disabled={showLoading || Boolean(pendingId)} />}
      </SectionCard>
    </main>
  );
};

export default NotificationsPage;

