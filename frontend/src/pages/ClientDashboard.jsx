import { useCallback, useEffect, useState } from "react";
import { Plus } from "lucide-react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import CreateTaskModal from "../components/client/CreateTaskModal";
import RoleOnboardingChecklist from "../components/onboarding/RoleOnboardingChecklist";
import WorkspaceSettingsDialog from "../components/dashboard/WorkspaceSettingsDialog";
import {
  DashboardEmpty, DashboardFilters, DashboardMetrics, DashboardPagination, DashboardResult, DashboardSection, DashboardWorkspace,
} from "../components/dashboard/DashboardWorkspace";
import { financialValue, isTaskOverdue, MarketplaceTaskTable, PaymentRecords, TaskDeadline, TaskStatus, TaskWorkspaceLink } from "../components/dashboard/MarketplaceRecords";
import { useDashboardAutoRefresh, useDashboardResource, useDashboardSearch } from "../hooks/useDashboardResource";
import { usePreferences } from "../hooks/usePreferences";
import useRealtimeEvents from "../hooks/useRealtimeEvents";
import { TASK_STATUS } from "../utils/constants";
import { formatDate, taskTitle } from "../utils/marketplace";
import { parseDashboardCommand } from "../utils/commandPalette";
import { dashboardViewSearch } from "../utils/dashboardViews";

const statusOptions = [
  ["", "All statuses"],
  [TASK_STATUS.SUBMITTED, "Submitted"],
  [TASK_STATUS.UNDER_REVIEW, "Marketplace review"],
  [TASK_STATUS.ASSIGNED, "Assigned"],
  [TASK_STATUS.IN_PROGRESS, "In progress"],
  [TASK_STATUS.DELIVERED, "Delivered"],
  [TASK_STATUS.CLIENT_REVISION, "Revision in progress"],
  [TASK_STATUS.COMPLETED, "Completed"],
];

const events = ["task.created", "task.updated", "task.status_changed", "task.progress.updated", "submission.updated", "payout.new"];

function AttentionQueue({ tasks }) {
  if (!tasks.length) return <DashboardEmpty title="Nothing needs your attention." description="Deliveries awaiting review and overdue work appear here." />;
  return <ul className="market-queue">{tasks.map((task) => {
    const delivered = task.status === TASK_STATUS.DELIVERED;
    return <li key={task.id}>
      <div className="market-queue-title"><strong>{taskTitle(task)}</strong><small>{task.task_id}</small></div>
      <TaskStatus status={task.status} label={delivered ? "Ready for review" : undefined} />
      <TaskDeadline task={task} overdue={isTaskOverdue(task)} />
      <TaskWorkspaceLink task={task} role="client" />
    </li>;
  })}</ul>;
}

function DeliveryQueue({ submissions }) {
  if (!submissions.length) return <DashboardEmpty title="No deliveries awaiting review." description="New submissions appear here when they are ready for your decision." />;
  return <ul className="market-queue market-deliveries">{submissions.map((submission) => {
    const count = submission.content?.deliverables?.length ?? 0;
    return <li key={submission.id}>
      <div className="market-queue-title"><strong>{taskTitle(submission.task)}</strong>
        <small>Submitted {formatDate(submission.created_at)} · {count} {count === 1 ? "deliverable" : "deliverables"}</small>
      </div>
      <TaskStatus status={submission.task?.status} />
      {submission.task && <TaskWorkspaceLink task={submission.task} role="client" tab="delivery" label="Review delivery" />}
    </li>;
  })}</ul>;
}

export default function ClientDashboard() {
  const location = useLocation();
  const navigate = useNavigate();
  const { view, action } = parseDashboardCommand(location.search, "client");
  const viewTo = (next) => ({ pathname: location.pathname, search: dashboardViewSearch(location.search, next) });
  const preferenceState = usePreferences();
  const { preferences, loadingPreferences, setPreference } = preferenceState;
  const hideFinancials = loadingPreferences || preferences.hideFinancials;
  const sort = preferences.defaultTaskSort === "oldest" ? "oldest" : "newest";
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState("");
  const { search, setSearch, query } = useDashboardSearch(setPage);
  const [showCreate, setShowCreate] = useState(false);
  const closeCreate = useCallback(() => setShowCreate(false), []);
  const [showSettings, setShowSettings] = useState(false);
  const closeSettings = useCallback(() => setShowSettings(false), []);
  const [refreshing, setRefreshing] = useState(false);

  const overview = useDashboardResource("/client/dashboard", { enabled: view === "overview" });
  const tasks = useDashboardResource("/client/tasks", {
    enabled: view === "tasks",
    params: { page, limit: 10, status: status || undefined, search: query || undefined, sortBy: "created_at", sortOrder: sort === "oldest" ? "asc" : "desc" },
  });
  const deliveries = useDashboardResource("/client/submissions", { enabled: view === "deliveries", params: { status: "pending" } });
  const payments = useDashboardResource("/client/payments", { enabled: view === "payments" });
  const { refresh: refreshOverview } = overview;
  const { refresh: refreshTasks } = tasks;
  const { refresh: refreshDeliveries } = deliveries;
  const { refresh: refreshPayments } = payments;
  const refreshView = { overview: refreshOverview, tasks: refreshTasks, deliveries: refreshDeliveries, payments: refreshPayments }[view];

  useEffect(() => {
    if (action === "create-task") {
      setShowCreate(true);
      const params = new URLSearchParams(location.search);
      params.delete("action");
      navigate({ pathname: location.pathname, search: params.toString() }, { replace: true });
    }
  }, [action, location.pathname, location.search, navigate]);

  useDashboardAutoRefresh(preferences.autoRefresh, preferences.autoRefreshSeconds, refreshView);
  useRealtimeEvents(useCallback(({ type }) => {
    if (type.startsWith("task.")) {
      refreshOverview();
      refreshTasks();
    }
    if (type === "submission.updated" || type === "task.status_changed") refreshDeliveries();
    if (type === "payout.new" || type === "task.status_changed") refreshPayments();
  }, [refreshDeliveries, refreshOverview, refreshPayments, refreshTasks]), events);

  async function refresh() {
    setRefreshing(true);
    const success = await refreshView();
    setRefreshing(false);
    if (success === true) toast.success("Workspace refreshed");
  }

  function setSort(value) {
    setPage(1);
    setPreference("defaultTaskSort", value);
  }

  const dashboard = overview.data?.data;
  const recent = dashboard?.recentTasks || [];
  const active = recent.filter((task) => ![TASK_STATUS.COMPLETED, TASK_STATUS.CANCELLED].includes(task.status));
  const completed = recent.filter((task) => task.status === TASK_STATUS.COMPLETED);
  const table = { role: "client", hideFinancials, showProgressBars: preferences.showProgressBars };

  return (
    <>
      <DashboardWorkspace role="client" view={view} viewTo={viewTo} compact={preferences.compactCards} refreshing={refreshing} onRefresh={refresh}
        onSettings={() => setShowSettings(true)}
        actions={<button type="button" className="market-button market-primary" onClick={() => setShowCreate(true)}><Plus size={16} aria-hidden="true" /> Create task</button>}>
        {view === "overview" && <DashboardResult resource={overview} label="Workspace overview">{() => (
          <>
            <DashboardMetrics items={[
              ["Active tasks", dashboard?.activeTasks], ["Awaiting review", dashboard?.pendingReview],
              ["Completed", dashboard?.completedTasks], ["Recorded spend", financialValue(dashboard?.totalSpent, hideFinancials)],
            ]} />
            <DashboardSection title="Needs attention" tone="attention"
              action={dashboard?.pendingReview > 0 && <Link className="market-section-link" to={viewTo("deliveries")}>Delivery queue</Link>}>
              <AttentionQueue tasks={dashboard?.attentionTasks || []} />
            </DashboardSection>
            <RoleOnboardingChecklist onboarding={dashboard?.onboarding} />
            <DashboardSection title="Active work" action={active.length > 0 && <Link className="market-section-link" to={viewTo("tasks")}>All tasks</Link>}>
              <MarketplaceTaskTable {...table} tasks={active} label="Active work" empty={dashboard?.totalTasks ? "No active tasks in recent work." : "Create a task to get started."} />
            </DashboardSection>
            {completed.length > 0 && <DashboardSection title="Recently completed"><MarketplaceTaskTable {...table} tasks={completed} label="Recent completed work" /></DashboardSection>}
          </>
        )}</DashboardResult>}
        {view === "tasks" && <DashboardSection title="My tasks">
          <DashboardFilters search={search} onSearch={setSearch} statuses={statusOptions} status={status}
            onStatus={(value) => { setStatus(value); setPage(1); }} sort={sort} onSort={setSort}
            onClear={() => { setStatus(""); setSearch(""); setPage(1); }} />
          <DashboardResult resource={tasks} label="Tasks">{(payload) => <>
            <MarketplaceTaskTable {...table} tasks={payload.data?.tasks || []} label="My tasks" empty="No tasks match these filters." />
            <DashboardPagination pagination={payload.meta?.pagination} onPage={setPage} loading={tasks.loading} />
          </>}</DashboardResult>
        </DashboardSection>}
        {view === "deliveries" && <DashboardSection title="Delivery queue">
          <DashboardResult resource={deliveries} label="Deliveries">{(payload) => <DeliveryQueue submissions={payload.data || []} />}</DashboardResult>
        </DashboardSection>}
        {view === "payments" && <DashboardSection title="Payment records">
          <DashboardResult resource={payments} label="Payments">{(payload) => <PaymentRecords payments={payload.data || []} role="client" hideFinancials={hideFinancials} />}</DashboardResult>
        </DashboardSection>}
      </DashboardWorkspace>
      <CreateTaskModal isOpen={showCreate} hideFinancials={hideFinancials} onClose={closeCreate} onTaskCreated={() => {
        setShowCreate(false);
        refreshOverview();
        refreshTasks();
      }} />
      <WorkspaceSettingsDialog open={showSettings} onClose={closeSettings} role="client" settings={preferenceState} />
    </>
  );
}
