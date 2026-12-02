import { RefreshCw } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import api from "../services/api";
import { DashboardResult } from "../components/dashboard/DashboardWorkspace";
import { financialValue, TaskStatus } from "../components/dashboard/MarketplaceRecords";
import "../components/layout/collaborationWorkspace.css";
import { useAuth } from "../context/AuthContext";
import useRealtimeEvents from "../hooks/useRealtimeEvents";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import TaskWorkspaceTabs from "../components/tasks/TaskWorkspaceTabs";
import TaskOverview from "../components/tasks/TaskOverview";
import TaskWork from "../components/tasks/TaskWork";
import TaskDelivery from "../components/tasks/TaskDelivery";
import TaskDiscussion from "../components/tasks/TaskDiscussion";
import TaskActivity from "../components/tasks/TaskActivity";
import { apiError, formatDate, taskDeadline, taskTitle } from "../utils/marketplace";
import { dashboardFor } from "../utils/teams";
import { shouldClearWorkspaceForStatus } from "../utils/taskWorkspacePermissions";

const TABS = Object.freeze([
  { id: "overview", label: "Overview" }, { id: "work", label: "Work" }, { id: "delivery", label: "Delivery" },
  { id: "discussion", label: "Discussion" }, { id: "activity", label: "Activity" },
]);
const TAB_IDS = new Set(TABS.map((tab) => tab.id));
const TASK_EVENTS = Object.freeze([
  "task.updated", "task.status_changed", "task.progress.updated", "task.comment.created",
  "task.subtask.created", "task.subtask.updated", "task.subtask.deleted", "review.new",
]);
const PRIMARY_ACTIONS = new Map([
  ["start_work", { label: "Start work" }], ["update_progress", { label: "Update progress", tab: "work" }],
  ["submit_work", { label: "Submit work", tab: "delivery" }], ["resubmit_work", { label: "Submit revision", tab: "delivery" }],
  ["approve_delivery", { label: "Review delivery", tab: "delivery" }], ["request_revision", { label: "Review delivery", tab: "delivery" }],
  ["rate_freelancer", { label: "Rate freelancer", tab: "delivery" }],
]);

export default function TaskWorkspacePage() {
  const { taskId } = useParams();
  const { user } = useAuth();
  return <TaskWorkspace key={taskId + ":" + user?.id} taskId={taskId} role={user?.role} />;
}

function TaskWorkspace({ taskId, role }) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const [pendingAction, setPendingAction] = useState("");
  const pending = useRef(false);
  const [collaborationVersion, setCollaborationVersion] = useState(0);
  const leaving = useRef(false);
  const load = useCallback(async (signal) => (await api.get(`/tasks/${taskId}/workspace`, { signal })).data.data, [taskId]);
  const resource = useWorkspaceLoader(load, { keepData: true, keepOnError: true, fallback: "Task workspace could not be loaded" });
  const { data: workspace, refresh, status } = resource;
  const verifyAccess = useCallback(() => refresh({ discard: true }), [refresh]);
  const requested = searchParams.get("tab");
  const activeTab = TAB_IDS.has(requested) ? requested : "overview";

  useRealtimeEvents(useCallback((event) => {
    const eventTaskId = event?.payload?.taskId || event?.payload?.task_id;
    if (eventTaskId === taskId && !leaving.current && !shouldClearWorkspaceForStatus(status)) {
      refresh();
      setCollaborationVersion((version) => version + 1);
    }
  }, [refresh, status, taskId]), TASK_EVENTS);

  function changeTab(tab) {
    if (tab === activeTab || !TAB_IDS.has(tab)) return;
    setSearchParams((previous) => {
      const query = new URLSearchParams(previous);
      if (tab === "overview") query.delete("tab");
      else query.set("tab", tab);
      return query;
    });
  }

  async function mutate(key, request, success) {
    if (pending.current || !workspace?.available_actions?.includes(key)) return false;
    pending.current = true;
    setPendingAction(key);
    try {
      await request();
      toast.success(success);
      if (key === "return_task") {
        leaving.current = true;
        resource.cancel();
        navigate(dashboardFor(role), { replace: true });
      } else await refresh();
      return true;
    } catch (error) {
      toast.error(apiError(error));
      if (shouldClearWorkspaceForStatus(error.response?.status)) await verifyAccess();
      return false;
    } finally { pending.current = false; setPendingAction(""); }
  }

  const primaryKey = workspace?.available_actions?.find((action) => PRIMARY_ACTIONS.has(action));
  const primary = PRIMARY_ACTIONS.get(primaryKey);
  const task = workspace?.task;
  return <main className="market-dashboard collab-page marketplace-task">
    <Link to={dashboardFor(role)} className="market-section-link">Back to workspace</Link>
    {!task && <h1 className="collab-settings-title">{status === 403 ? "Workspace access denied" : status === 404 ? "Task not found" : "Task workspace"}</h1>}
    {task && <>
      <header className="market-heading">
        <div><p className="collab-muted" translate="no">{task.task_id}</p><h1>{taskTitle(task)}</h1></div>
        <div className="market-heading-actions">
          {primary && primary.tab !== activeTab && <button type="button" className="market-button market-primary" disabled={Boolean(pendingAction)}
            onClick={() => primary.tab ? changeTab(primary.tab) : mutate("start_work", () => api.put(`/freelancer/tasks/${taskId}/start`), "Work started")}>
            {pendingAction === primaryKey ? "Starting…" : primary.label}
          </button>}
          <button type="button" className="market-button market-icon-button" aria-label="Refresh task workspace" title="Refresh task workspace" disabled={resource.loading} onClick={refresh}>
            <RefreshCw size={16} aria-hidden="true" className={resource.loading ? "market-spinning" : undefined} />
          </button>
        </div>
      </header>
      <dl className="collab-facts">
        <div><dt>Status</dt><dd><TaskStatus status={task.status} /></dd></div>
        {taskDeadline(task) && <div><dt>Deadline</dt><dd><time dateTime={taskDeadline(task)}>{formatDate(taskDeadline(task))}</time></dd></div>}
        {task.task_details?.budget != null && <div><dt>Budget</dt><dd>{financialValue(task.task_details.budget, false)}</dd></div>}
        {workspace.progress?.percentage != null && <div><dt>Progress</dt><dd>{workspace.progress.percentage}%</dd></div>}
        {workspace.participants?.client?.name && <div><dt>Client</dt><dd>{workspace.participants.client.name}</dd></div>}
        {workspace.participants?.freelancer?.name && <div><dt>Freelancer</dt><dd>{workspace.participants.freelancer.name}</dd></div>}
      </dl>
      <TaskWorkspaceTabs tabs={TABS} activeTab={activeTab} onChange={changeTab} />
    </>}
    <DashboardResult resource={resource} label="Task workspace">{(current) => (
      <div role="tabpanel" id={`task-workspace-panel-${activeTab}`} aria-labelledby={`task-workspace-tab-${activeTab}`} tabIndex={0}>
        {activeTab === "overview" && <TaskOverview workspace={current} />}
        {activeTab === "work" && <TaskWork workspace={current} pendingAction={pendingAction} onWorkspaceChanged={refresh} refreshKey={collaborationVersion}
          onProgress={(payload) => mutate("update_progress", () => api.put(`/freelancer/tasks/${taskId}/progress`, payload), "Progress updated")}
          onReturnTask={() => mutate("return_task", () => api.put(`/freelancer/tasks/${taskId}/cancel`), "Task returned to marketplace")} />}
        {activeTab === "delivery" && <TaskDelivery workspace={current} onWorkspaceChanged={refresh} onPermissionChange={refresh} />}
        {activeTab === "discussion" && <TaskDiscussion workspace={current} onWorkspaceChanged={refresh} refreshKey={collaborationVersion} />}
        {activeTab === "activity" && <TaskActivity workspace={current} onWorkspaceChanged={refresh} refreshKey={collaborationVersion} />}
      </div>
    )}</DashboardResult>
  </main>;
}
