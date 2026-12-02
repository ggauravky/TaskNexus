import { useCallback, useRef, useState } from "react";
import { Compass } from "lucide-react";
import toast from "react-hot-toast";
import { Link, useLocation } from "react-router-dom";
import RoleOnboardingChecklist from "../components/onboarding/RoleOnboardingChecklist";
import WorkspaceSettingsDialog from "../components/dashboard/WorkspaceSettingsDialog";
import { DashboardFilters, DashboardMetrics, DashboardPagination, DashboardResult, DashboardSection, DashboardWorkspace } from "../components/dashboard/DashboardWorkspace";
import { financialValue, isTaskOverdue, MarketplaceTaskTable, PaymentRecords } from "../components/dashboard/MarketplaceRecords";
import { AssignmentQueue, AvailableWork, Reviews } from "../components/freelancer/DashboardLists";
import TaskDetailsModal from "../components/freelancer/TaskDetailsModal";
import { useAuth } from "../context/AuthContext";
import { useDashboardAutoRefresh, useDashboardResource, useDashboardSearch } from "../hooks/useDashboardResource";
import { usePreferences } from "../hooks/usePreferences";
import useRealtimeEvents from "../hooks/useRealtimeEvents";
import api from "../services/api";
import { TASK_STATUS } from "../utils/constants";
import { apiError } from "../utils/marketplace";
import { parseDashboardCommand } from "../utils/commandPalette";
import { dashboardViewSearch } from "../utils/dashboardViews";

const availabilityOptions = [["available", "Available"], ["part_time", "Limited"], ["busy", "Busy"]];
const workStatuses = [
  ["", "All statuses"], [TASK_STATUS.ASSIGNED, "Assigned"], [TASK_STATUS.IN_PROGRESS, "In progress"],
  [TASK_STATUS.DELIVERED, "Awaiting review"], [TASK_STATUS.CLIENT_REVISION, "Revision requested"], [TASK_STATUS.COMPLETED, "Completed"],
];
const events = ["task.updated", "task.status_changed", "task.progress.updated", "offer.new", "offer.updated", "payout.new", "review.new"];
const overviewOfferParams = { page: 1, limit: 4, sortBy: "updated_at", sortOrder: "desc" };

export default function FreelancerDashboard() {
  const location = useLocation();
  const { view } = parseDashboardCommand(location.search, "freelancer");
  const viewTo = (next) => ({ pathname: location.pathname, search: dashboardViewSearch(location.search, next) });
  const { user, updateUser } = useAuth();
  const preferenceState = usePreferences();
  const { preferences, loadingPreferences, setPreference } = preferenceState;
  const hideFinancials = loadingPreferences || preferences.hideFinancials;
  const sort = preferences.defaultTaskSort === "oldest" ? "oldest" : "newest";
  const sortOrder = sort === "oldest" ? "asc" : "desc";
  const [myPage, setMyPage] = useState(1);
  const [availablePage, setAvailablePage] = useState(1);
  const [status, setStatus] = useState("");
  const workSearch = useDashboardSearch(setMyPage);
  const offerSearch = useDashboardSearch(setAvailablePage);
  const [showSettings, setShowSettings] = useState(false);
  const closeSettings = useCallback(() => setShowSettings(false), []);
  const [selectedTask, setSelectedTask] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const mutationPending = useRef(false);
  const closePreview = useCallback(() => { if (!mutationPending.current) setSelectedTask(null); }, []);
  const [refreshing, setRefreshing] = useState(false);

  const overview = useDashboardResource("/freelancer/dashboard", { enabled: view === "overview" });
  const overviewOffers = useDashboardResource("/freelancer/available-tasks", { enabled: view === "overview", params: overviewOfferParams });
  const assignments = useDashboardResource("/freelancer/my-tasks", {
    enabled: view === "work",
    params: { page: myPage, limit: 10, status: status || undefined, search: workSearch.query || undefined, sortBy: "created_at", sortOrder },
  });
  const marketplace = useDashboardResource("/freelancer/available-tasks", {
    enabled: view === "available",
    params: { page: availablePage, limit: 10, search: offerSearch.query || undefined, sortBy: "created_at", sortOrder },
  });
  const earnings = useDashboardResource("/freelancer/earnings", { enabled: view === "earnings" });
  const reviews = useDashboardResource("/freelancer/reviews", { enabled: view === "reviews" });

  const { refresh: refreshOverview } = overview;
  const { refresh: refreshOffers } = overviewOffers;
  const { refresh: refreshAssignments } = assignments;
  const { refresh: refreshMarketplace } = marketplace;
  const { refresh: refreshEarnings } = earnings;
  const { refresh: refreshReviews } = reviews;
  const refreshOverviewView = useCallback(() => Promise.all([refreshOverview(), refreshOffers()]), [refreshOverview, refreshOffers]);
  const refreshView = { overview: refreshOverviewView, work: refreshAssignments, available: refreshMarketplace, earnings: refreshEarnings, reviews: refreshReviews }[view];

  useDashboardAutoRefresh(preferences.autoRefresh, preferences.autoRefreshSeconds, refreshView);
  useRealtimeEvents(useCallback(({ type }) => {
    if (type.startsWith("task.")) {
      refreshOverview();
      refreshAssignments();
    }
    if (type.startsWith("offer.") || type === "task.status_changed") {
      refreshOffers();
      refreshMarketplace();
    }
    if (type === "payout.new") {
      refreshOverview();
      refreshEarnings();
    }
    if (type === "review.new") {
      refreshOverview();
      refreshReviews();
    }
  }, [refreshAssignments, refreshEarnings, refreshMarketplace, refreshOffers, refreshOverview, refreshReviews]), events);

  async function refresh() {
    setRefreshing(true);
    const outcomes = [await refreshView()].flat();
    setRefreshing(false);
    if (outcomes.length && outcomes.every((outcome) => outcome === true)) toast.success("Workspace refreshed");
    else if (outcomes.includes(true) && outcomes.includes(false)) toast.error("Some workspace data could not be refreshed.");
  }

  async function mutateTask(key, request, message) {
    if (mutationPending.current) return false;
    mutationPending.current = true;
    setBusyAction(key);
    try {
      await request();
      toast.success(message);
      setSelectedTask(null);
      await Promise.all([refreshOverview(), refreshOffers(), refreshAssignments(), refreshMarketplace()]);
      return true;
    } catch (error) {
      if (key.startsWith("accept-") && error?.response?.status === 409) {
        toast.error("This task is no longer available.");
        setSelectedTask(null);
        await Promise.all([refreshOffers(), refreshMarketplace()]);
      } else {
        toast.error(apiError(error, "The task could not be updated"));
      }
      return false;
    } finally {
      mutationPending.current = false;
      setBusyAction("");
    }
  }

  const accept = (task) => mutateTask(`accept-${task.id}`, () => api.post(`/freelancer/tasks/${task.id}/accept`), "Task accepted");
  const start = (task) => mutateTask(`start-${task.id}`, () => api.put(`/freelancer/tasks/${task.id}/start`), "Work started");
  const cancel = (task) => mutateTask(`cancel-${task.id}`, () => api.put(`/freelancer/tasks/${task.id}/cancel`), "Task returned to the marketplace");
  const progress = (task, payload) => mutateTask(`progress-${task.id}`, () => api.put(`/freelancer/tasks/${task.id}/progress`, payload), "Progress updated");
  const submit = (task, payload) => mutateTask(`submit-${task.id}`, () => api.post(`/tasks/${task.id}/submit`, payload), "Work submitted for review");
  const revise = (task, payload) => mutateTask(`revision-${task.id}`, () => api.put(`/freelancer/submissions/${task.active_submission.id}`, payload), "Revision submitted for review");

  async function updateAvailability(availability) {
    if (mutationPending.current) return;
    mutationPending.current = true;
    setBusyAction("availability");
    try {
      const response = await api.put("/freelancer/profile", { availability });
      updateUser({ ...user, freelancer_profile: response.data.data.freelancerProfile });
      toast.success("Availability updated");
    } catch (error) {
      toast.error(apiError(error, "Availability could not be updated"));
    } finally {
      mutationPending.current = false;
      setBusyAction("");
    }
  }

  function setSort(value) {
    setMyPage(1);
    setAvailablePage(1);
    setPreference("defaultTaskSort", value);
  }

  const dashboard = overview.data?.data;
  const currentWork = dashboard?.currentWork || [];
  const actionable = currentWork
    .filter((task) => [TASK_STATUS.ASSIGNED, TASK_STATUS.CLIENT_REVISION].includes(task.status) || isTaskOverdue(task))
    .sort((left, right) => Number(isTaskOverdue(right)) - Number(isTaskOverdue(left)));
  const table = { role: "freelancer", hideFinancials, showProgressBars: preferences.showProgressBars };
  const offerActions = { onPreview: setSelectedTask, onAccept: accept, busyAction, hideFinancials };

  return (
    <>
      <DashboardWorkspace role="freelancer" view={view} viewTo={viewTo} compact={preferences.compactCards} refreshing={refreshing} onRefresh={refresh} onSettings={() => setShowSettings(true)}
        actions={<>
          <label className="market-availability">
            <span>Marketplace task availability</span>
            <select name="marketplaceAvailability" value={user?.freelancer_profile?.availability || ""} onChange={(event) => updateAvailability(event.target.value)} disabled={Boolean(busyAction)}>
              {!user?.freelancer_profile?.availability && <option value="" disabled>Not set</option>}
              {availabilityOptions.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
          {view !== "available" && <Link className="market-button market-primary" to={viewTo("available")}><Compass size={16} aria-hidden="true" /> Explore work</Link>}
        </>}>
        {view === "overview" && <>
          <DashboardResult resource={overview} label="Workspace overview">{() => <>
            <DashboardMetrics items={[
              ["Active assignments", dashboard?.activeTasks], ["Awaiting review", dashboard?.pendingTasks],
              ["Recorded earnings", financialValue(dashboard?.totalEarnings, hideFinancials)], ["Rating", dashboard?.totalReviews ? `${dashboard.rating} / 5` : "No reviews"],
            ]} />
            <DashboardSection title="Next actions" tone="attention"><AssignmentQueue tasks={actionable} /></DashboardSection>
            <RoleOnboardingChecklist onboarding={dashboard?.onboarding} />
            <DashboardSection title="Current assignments" action={currentWork.length > 0 && <Link className="market-section-link" to={viewTo("work")}>All assignments</Link>}>
              <MarketplaceTaskTable {...table} label="Current assignments" tasks={currentWork} empty="No current assignments." />
            </DashboardSection>
          </>}</DashboardResult>
          <DashboardSection title="Available marketplace work">
            <DashboardResult resource={overviewOffers} label="Available work">{(payload) => <AvailableWork {...offerActions} tasks={payload.data?.tasks || []} />}</DashboardResult>
          </DashboardSection>
        </>}
        {view === "work" && <DashboardSection title="My work">
          <DashboardFilters search={workSearch.search} onSearch={workSearch.setSearch} statuses={workStatuses} status={status}
            onStatus={(value) => { setStatus(value); setMyPage(1); }} sort={sort} onSort={setSort}
            onClear={() => { workSearch.setSearch(""); setStatus(""); setMyPage(1); }} />
          <DashboardResult resource={assignments} label="Assignments">{(payload) => <>
            <MarketplaceTaskTable {...table} tasks={payload.data?.tasks || []} label="My work" empty="No assignments match these filters." />
            <DashboardPagination pagination={payload.meta?.pagination} onPage={setMyPage} loading={assignments.loading} />
          </>}</DashboardResult>
        </DashboardSection>}
        {view === "available" && <DashboardSection title="Available marketplace work">
          <DashboardFilters search={offerSearch.search} onSearch={offerSearch.setSearch} sort={sort} onSort={setSort}
            onClear={() => { offerSearch.setSearch(""); setAvailablePage(1); }} />
          <DashboardResult resource={marketplace} label="Available work">{(payload) => <>
            <AvailableWork {...offerActions} tasks={payload.data?.tasks || []} />
            <DashboardPagination pagination={payload.meta?.pagination} onPage={setAvailablePage} loading={marketplace.loading} />
          </>}</DashboardResult>
        </DashboardSection>}
        {view === "earnings" && <DashboardSection title="Earnings records">
          <DashboardResult resource={earnings} label="Earnings">{(payload) => <PaymentRecords payments={payload.data?.payments || []} role="freelancer" hideFinancials={hideFinancials} />}</DashboardResult>
        </DashboardSection>}
        {view === "reviews" && <DashboardSection title="Reviews">
          <DashboardResult resource={reviews} label="Reviews">{(payload) => <Reviews reviews={payload.data || []} />}</DashboardResult>
        </DashboardSection>}
      </DashboardWorkspace>
      <TaskDetailsModal isOpen={Boolean(selectedTask)} onClose={closePreview}
        task={selectedTask} busyAction={busyAction} hideFinancials={hideFinancials} onAccept={accept} onStart={start}
        onCancel={cancel} onProgress={progress} onSubmit={submit} onRevise={revise} />
      <WorkspaceSettingsDialog open={showSettings} onClose={closeSettings} role="freelancer" settings={preferenceState} />
    </>
  );
}
