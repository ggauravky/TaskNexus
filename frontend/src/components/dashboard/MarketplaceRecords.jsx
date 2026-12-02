import { Link } from "react-router-dom";
import { TASK_STATUS, TASK_STATUS_LABELS } from "../../utils/constants";
import { formatDate, personName, taskDeadline, taskTitle } from "../../utils/marketplace";
import { DashboardEmpty, DashboardTable } from "./DashboardWorkspace";

export const financialValue = (value, hidden) => {
  if (hidden) return "Hidden";
  if (value == null || !Number.isFinite(Number(value))) return "—";
  return Number(value).toLocaleString("en-US", { style: "currency", currency: "USD", minimumFractionDigits: 0, maximumFractionDigits: 2 });
};

export function TaskStatus({ status, label }) {
  const text = label || (status === TASK_STATUS.CLIENT_REVISION ? "Revision requested" : TASK_STATUS_LABELS[status]) || String(status || "Unknown").replaceAll("_", " ");
  return <span className="market-status" data-status={status}>{text}</span>;
}

export function isTaskOverdue(task) {
  return [TASK_STATUS.ASSIGNED, TASK_STATUS.IN_PROGRESS, TASK_STATUS.CLIENT_REVISION].includes(task.status)
    && Boolean(taskDeadline(task)) && Date.parse(taskDeadline(task)) < Date.now();
}

export function TaskDeadline({ task, overdue = false }) {
  const value = taskDeadline(task);
  return <span className={overdue ? "market-overdue" : undefined}>
    {value ? <time dateTime={value}>{formatDate(value)}</time> : "—"}
    {overdue && <small>Overdue</small>}
  </span>;
}

function TaskProgress({ task, showBar }) {
  const value = task.metrics?.progress;
  if (value == null || !Number.isFinite(Number(value))) return "—";
  const percent = Math.max(0, Math.min(100, Number(value)));
  return <span className="market-progress">{showBar && <progress value={percent} max="100" aria-label={`${taskTitle(task)} progress`} />}<span>{percent}%</span></span>;
}

export function taskWorkspaceTarget(task, tab) {
  return task?.id ? `/tasks/${encodeURIComponent(task.id)}${tab ? `?tab=${tab}` : ""}` : null;
}

export function taskAction(task, role) {
  switch (task.status) {
    case TASK_STATUS.DELIVERED: return { tab: "delivery", label: role === "client" ? "Review delivery" : "View submission" };
    case TASK_STATUS.CLIENT_REVISION: return { tab: "delivery", label: role === "freelancer" ? "Open revision" : "View revision" };
    case TASK_STATUS.ASSIGNED: return { tab: "work", label: role === "freelancer" ? "Start work" : "Open task" };
    case TASK_STATUS.IN_PROGRESS: return { tab: "work", label: role === "freelancer" ? "Continue work" : "Open task" };
    default: return { label: "Open task" };
  }
}

export function TaskWorkspaceLink({ task, role, tab, label }) {
  const action = taskAction(task, role);
  const target = taskWorkspaceTarget(task, tab || action.tab);
  return target && <Link className="market-record-link" to={target} aria-label={`${label || action.label}: ${taskTitle(task)}`}>{label || action.label}</Link>;
}

export function MarketplaceTaskTable({ tasks, role, hideFinancials, showProgressBars, label, empty }) {
  if (!tasks.length) return <DashboardEmpty title={empty || "No tasks to show."} />;
  const client = role === "client";
  const columns = [["task", "Task"], ["person", client ? "Freelancer" : "Client"], ["status", "Status"], ["due", "Deadline"], ["progress", "Progress"], ["amount", "Budget"], ["action", "Action"]];
  const rows = tasks.map((task) => ({
    key: task.id,
    values: {
      task: <><strong>{taskTitle(task)}</strong><small>{task.task_id}</small></>,
      person: personName(client ? task.freelancer : task.client, client ? (task.freelancer_id ? "Assigned" : "Unassigned") : "—"),
      status: <TaskStatus status={task.status} />,
      due: <TaskDeadline task={task} overdue={isTaskOverdue(task)} />,
      progress: <TaskProgress task={task} showBar={showProgressBars} />,
      amount: financialValue(task.task_details?.budget, hideFinancials),
      action: <TaskWorkspaceLink task={task} role={role} />,
    },
  }));
  return <DashboardTable label={label} columns={columns} rows={rows} />;
}

export function PaymentRecords({ payments, role, hideFinancials }) {
  const client = role === "client";
  const columns = [["reference", "Reference"], ["status", "Status"], ["amount", "Recorded amount"], ["due", "Recorded on"]];
  return (
    <>
      <p className="market-record-note">These records track the TaskNexus workflow. Payments and escrow are handled outside TaskNexus.</p>
      {payments.length ? <DashboardTable label={client ? "Payment records" : "Earnings records"} columns={columns} rows={payments.map((payment) => ({
        key: payment.id,
        values: {
          reference: <strong>{payment.payment_id || payment.id}</strong>,
          status: <TaskStatus status={payment.status} />,
          amount: financialValue(client ? payment.amounts?.taskBudget : payment.amounts?.freelancerPayout, hideFinancials),
          due: formatDate(payment.created_at),
        },
      }))} /> : <DashboardEmpty title={client ? "No payment records yet." : "No earnings records yet."} />}
    </>
  );
}
