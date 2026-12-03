import { Link } from "react-router-dom";
import { AdminHeading } from "../components/admin/AdminWorkspace";
import { DashboardEmpty, DashboardMetrics, DashboardResult, DashboardSection, DashboardTable } from "../components/dashboard/DashboardWorkspace";
import { TaskStatus } from "../components/dashboard/MarketplaceRecords";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { adminTaskPath, numberLabel, queueCount } from "../utils/adminOperations";
import { formatDate, personName, taskTitle } from "../utils/marketplace";

export default function AdminDashboard() {
  const { user } = useAuth();
  return <Operations key={user?.id} />;
}

function Operations() {
  const resource = useDashboardResource("/admin/dashboard", { clearOnAccessLost: true, errorMessage: "Operations could not be loaded." });

  return <main className="market-dashboard collab-page admin-page">
    <AdminHeading title="Marketplace operations" description="Administration overview" resource={resource} />
    <DashboardResult resource={resource} label="operations overview">{({ data }) => {
      if (!data) return <DashboardEmpty title="No operations summary was returned." />;
      const submitted = queueCount(data.tasks?.byStatus, "submitted");
      const disputed = queueCount(data.tasks?.byStatus, "disputed");
      const recent = data.recentTasks || [];
      return <div className="identity-stack">
        <div className="admin-operations">
          <DashboardSection title="Needs attention">
            <ul className="admin-queue">
              <li><div><strong><span className="admin-attention-value">{numberLabel(submitted)}</span> pending reviews</strong><small>Marketplace submissions awaiting a decision</small></div>
                <Link className="market-button market-primary" to="/admin/tasks?status=submitted">Review tasks</Link></li>
              <li><div><strong><span className="admin-attention-value">{numberLabel(disputed)}</span> open disputes</strong><small>Tasks marked as disputed</small></div>
                <Link className="market-button" to="/admin/tasks?status=disputed">Inspect disputes</Link></li>
            </ul>
          </DashboardSection>
          <div className="admin-overview-aside">
            <DashboardMetrics items={[
              ["Platform users", numberLabel(data.users?.total)], ["Assigned or in progress", numberLabel(queueCount(data.tasks?.byStatus, "assigned", "in_progress"))],
              ["Completed tasks", numberLabel(queueCount(data.tasks?.byStatus, "completed"))], ["Total tasks", numberLabel(data.tasks?.total)],
            ]} />
            <div className="admin-links"><Link className="market-button" to="/admin/users">Manage users</Link><Link className="market-button" to="/admin/analytics">View analytics</Link></div>
          </div>
        </div>
        <DashboardSection title="Recent marketplace tasks">
          <p className="admin-section-note">A preview of the latest task records. Use the queue links above for all matching tasks.</p>
          {recent.length ? <DashboardTable label="Recent marketplace tasks" columns={[
            ["task", "Task"], ["person", "Participants"], ["status", "Status"], ["updated", "Updated"], ["action", "Action"],
          ]} rows={recent.map((task) => ({
            key: task.id,
            values: {
              task: <><strong>{taskTitle(task)}</strong>{task.task_id && <small>{task.task_id}</small>}</>,
              person: [task.client && personName(task.client, "Client"), task.freelancer && personName(task.freelancer, "Freelancer")].filter(Boolean).join(" · ") || "—",
              status: <TaskStatus status={task.status} />, updated: formatDate(task.updated_at),
              action: adminTaskPath(task.id) && (task.status === "submitted"
                ? <Link className="market-record-link" to={`/admin/tasks?status=submitted&task=${task.id}`} aria-label={`Review ${taskTitle(task)}`}>Review</Link>
                : <Link className="market-record-link" to={adminTaskPath(task.id)} aria-label={`Open ${taskTitle(task)}`}>Open task</Link>),
            },
          }))} /> : <DashboardEmpty title="No recent task records." />}
        </DashboardSection>
      </div>;
    }}</DashboardResult>
  </main>;
}
