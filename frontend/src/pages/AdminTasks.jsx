import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { AdminFilters, AdminHeading } from "../components/admin/AdminWorkspace";
import TaskReviewPanel from "../components/admin/TaskReviewPanel";
import { DashboardEmpty, DashboardPagination, DashboardResult, DashboardSection, DashboardTable } from "../components/dashboard/DashboardWorkspace";
import { financialValue, TaskDeadline, TaskStatus } from "../components/dashboard/MarketplaceRecords";
import { ProfileField } from "../components/profile/ProfileFields";
import { useAuth } from "../context/AuthContext";
import { useAdminQuery } from "../hooks/useAdminQuery";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { adminStatusLabel, adminTaskPath, canReviewTask, isAdminAccessLost, numberLabel, validAdminId } from "../utils/adminOperations";
import { personName, taskTitle } from "../utils/marketplace";

const statuses = ["submitted", "under_review", "assigned", "in_progress", "submitted_work", "qa_review", "revision_requested", "delivered", "client_revision", "completed", "cancelled", "disputed"];
const statusLabels = { "": "All statuses", ...Object.fromEntries(statuses.map((status) => [status, adminStatusLabel(status)])) };
const sorts = { updated_at: "Last updated", created_at: "Date created", status: "Status", priority: "Priority" };
const columns = [["task", "Task"], ["person", "Participants"], ["status", "Status"], ["amount", "Budget"], ["due", "Deadline"], ["action", "Action"]];

export default function AdminTasks() {
  const { user } = useAuth();
  return <TaskOperations key={user?.id} />;
}

function TaskOperations() {
  const { params, change, select, page } = useAdminQuery();
  const status = select("status", statusLabels);
  const sort = select("sort", sorts, "updated_at");
  const taskId = params.get("task");
  const query = (params.get("q") || "").slice(0, 100).trim();
  const [searchDraft, setSearchDraft] = useState({ query, text: query });
  const search = searchDraft.query === query ? searchDraft.text : query;
  if (searchDraft.query !== query) setSearchDraft({ query, text: query });
  const setSearch = (text) => setSearchDraft({ query, text });
  useEffect(() => {
    const next = search.trim();
    if (next === query) return undefined;
    const timer = setTimeout(() => change({ q: next, page: 1 }, { replace: true }), 250);
    return () => clearTimeout(timer);
  }, [change, query, search]);
  const reviewLock = useRef(false);
  const [accessLost, setAccessLost] = useState(false);
  const resource = useDashboardResource("/admin/tasks", {
    clearOnAccessLost: true, enabled: !accessLost, errorMessage: "Tasks could not be loaded.",
    params: { page, limit: 15, status: status || undefined, search: query || undefined, sortBy: sort, sortOrder: "desc" },
  });
  const denied = accessLost || isAdminAccessLost(resource.status);
  const active = [search && ["search", `Title contains “${search}”`], status && ["status", statusLabels[status]],
    sort !== "updated_at" && ["sort", sorts[sort]]].filter(Boolean);
  const open = (id) => change({ task: id });
  const close = () => change({ task: "" }, { replace: true });

  return <main className="market-dashboard collab-page admin-page admin-tasks">
    <AdminHeading title="Task moderation" description="Review marketplace submissions and inspect task records." resource={resource} />
    {accessLost ? <section className="market-error" role="alert"><p>Administrator access could not be verified.</p>
      <button type="button" className="market-button" onClick={() => setAccessLost(false)}>Check access</button></section> : <>
      <AdminFilters search={search} label="Search task title" onSearch={setSearch} active={active}
        onClear={() => { setSearchDraft({ query: "", text: "" }); change({ q: "", status: "", sort: "", page: 1 }); }}>
        <ProfileField label="Task status" value={status} options={statusLabels}
          onChange={(value) => change({ status: value, page: 1 })} />
        <ProfileField label="Sort by" value={sort} options={sorts}
          onChange={(value) => change({ sort: value === "updated_at" ? "" : value, page: 1 })} />
      </AdminFilters>
      {taskId && !validAdminId(taskId) && <section className="market-error"><p role="alert">This task link contains an invalid identifier.</p>
        <button type="button" className="market-button" onClick={close}>Dismiss</button></section>}
      <DashboardSection title="Marketplace tasks">
        <DashboardResult resource={resource} label="marketplace tasks">{({ data, meta }) => <>
          {Number.isInteger(meta?.pagination?.total) && <p className="admin-section-note" role="status">{numberLabel(meta.pagination.total)} matching tasks</p>}
          {data?.tasks?.length ? <DashboardTable label="Marketplace moderation queue" columns={columns}
            rows={data.tasks.map((task) => ({
              key: task.id,
              values: {
                task: <><strong>{taskTitle(task)}</strong>{task.task_id && <small>{task.task_id}</small>}</>,
                person: <><span>{personName(task.client, "Client unavailable")}</span><small>{personName(task.freelancer, "Unassigned")}</small></>,
                status: <TaskStatus status={task.status} />,
                amount: financialValue(task.task_details?.budget), due: <TaskDeadline task={task} />,
                action: adminTaskPath(task.id) && (canReviewTask(task)
                  ? <button type="button" className="market-button market-primary" onClick={() => open(task.id)} aria-label={`Review ${taskTitle(task)}`}>Review</button>
                  : <Link className="market-record-link" to={adminTaskPath(task.id)} aria-label={`Inspect ${taskTitle(task)}`}>Inspect</Link>),
              },
            }))} /> : <DashboardEmpty title={active.length ? "No tasks match these filters." : "No marketplace tasks."}
              description={active.length ? "Clear a filter or try another title." : undefined} />}
          <DashboardPagination pagination={meta?.pagination} onPage={(value) => change({ page: value })} loading={resource.loading} />
        </>}</DashboardResult>
      </DashboardSection>
    </>}
    {!denied && validAdminId(taskId) && <TaskReviewPanel key={taskId} id={taskId} lock={reviewLock} onClose={close}
      onAccessLost={() => setAccessLost(true)} onChanged={resource.refresh} />}
  </main>;
}
