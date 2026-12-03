import { AdminHeading } from "../components/admin/AdminWorkspace";
import { DashboardEmpty, DashboardMetrics, DashboardResult, DashboardSection } from "../components/dashboard/DashboardWorkspace";
import { financialValue } from "../components/dashboard/MarketplaceRecords";
import { useAuth } from "../context/AuthContext";
import { useDashboardResource } from "../hooks/useDashboardResource";
import { adminStatusLabel, metricNumber, numberLabel } from "../utils/adminOperations";

const RoleLabels = { clients: "Clients", freelancers: "Freelancers", admins: "Administrators" };
const percent = new Intl.NumberFormat(undefined, { style: "percent", maximumFractionDigits: 1 });
const decimal = new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 });
const rateLabel = (value) => metricNumber(value) === null ? "Unavailable" : percent.format(value / 100);
const amountLabel = (amount) => metricNumber(amount) === null ? "Unavailable" : financialValue(amount);

export default function AdminAnalytics() {
  const { user } = useAuth();
  return <Analytics key={user?.id} />;
}

function Analytics() {
  const resource = useDashboardResource("/admin/statistics", { clearOnAccessLost: true, errorMessage: "Platform statistics could not be loaded." });
  return <main className="market-dashboard collab-page admin-page">
    <AdminHeading title="Operational analytics" description="Platform-wide task, account and financial workflow records." resource={resource} />
    <DashboardResult resource={resource} label="platform statistics">{({ data }) => {
      if (!data) return <DashboardEmpty title="No analytics summary was returned." />;
      return <div className="identity-stack">
        <DashboardMetrics items={[
          ["Total users", numberLabel(data.totalUsers)], ["Active users", numberLabel(data.activeUsers)], ["Total tasks", numberLabel(data.totalTasks)],
          ["Task completion rate", rateLabel(data.completionRate)],
        ]} />
        <div className="admin-analysis-grid">
          <DashboardSection title="Tasks by status"><Distribution rows={data.tasksByStatus} total={data.totalTasks} labelFor={adminStatusLabel} unit="tasks" /></DashboardSection>
          <DashboardSection title="Users by global role"><Distribution rows={data.usersByRole} total={data.totalUsers} labelFor={(key) => RoleLabels[key] || key} unit="accounts" /></DashboardSection>
        </div>
        <DashboardSection title="Financial workflow records">
          <p className="admin-section-note">These entries record internal workflow steps. TaskNexus has no production payment gateway or real escrow.</p>
          <dl className="admin-financial">
            <FinancialValue label="Released records" amount={data.paymentStats?.completed} count={data.paymentStats?.completedCount} />
            <FinancialValue label="Pending or escrow-marked records" amount={data.paymentStats?.pending} count={data.paymentStats?.pendingCount} />
            <FinancialValue label="Platform fees in released records" amount={data.platformRevenue} />
          </dl>
        </DashboardSection>
        <DashboardSection title="Activity and review summary">
          <DashboardMetrics items={[
            ["New users this month", numberLabel(data.growth?.newUsers)], ["New tasks this month", numberLabel(data.growth?.newTasks)],
            ["Reported average completion time", metricNumber(data.averageCompletionTime) === null ? "Unavailable" : `${decimal.format(data.averageCompletionTime)} days`],
            ["Rating-based satisfaction", rateLabel(data.satisfactionRate)],
          ]} />
        </DashboardSection>
      </div>;
    }}</DashboardResult>
  </main>;
}

function Distribution({ rows, total, labelFor, unit }) {
  if (!rows || typeof rows !== "object") return <DashboardEmpty title="Distribution unavailable." />;
  const values = Object.entries(rows);
  if (!values.length || total === 0) return <DashboardEmpty title={total === 0 ? `No ${unit} recorded.` : "No distribution entries were returned."} />;
  return <>
    <p className="admin-section-note">{metricNumber(total) !== null ? `Share of ${numberLabel(total)} platform ${unit}` : "Platform-wide counts"}</p>
    <ul className="admin-distribution">{values.map(([key, count]) => {
      const label = labelFor(key);
      return <li key={key}>
        <span>{label}</span><strong>{numberLabel(count)}</strong>
        {metricNumber(count) !== null && total > 0 && <meter min="0" max={total} value={Math.min(total, count)} aria-label={`${label}, ${count} of ${total} ${unit}`} />}
      </li>;
    })}</ul>
  </>;
}

function FinancialValue({ label, amount, count }) {
  return <div><dt>{label}</dt><dd>{amountLabel(amount)}</dd>{count !== undefined && <dd className="admin-muted">{numberLabel(count)} records</dd>}</div>;
}
