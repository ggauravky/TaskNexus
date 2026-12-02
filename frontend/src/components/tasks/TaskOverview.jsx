import { Link } from "react-router-dom";
import { DashboardEmpty, DashboardSection } from "../dashboard/DashboardWorkspace";
import { formatDate, taskDescription } from "../../utils/marketplace";
import { TASK_TYPE_LABELS } from "../../utils/constants";

const labels = {
  reviewedAt: "Marketplace reviewed", assignedAt: "Freelancer assigned", startedAt: "Work started",
  submittedWorkAt: "Work submitted", deliveredAt: "Delivery created", completedAt: "Task completed",
  cancelledAt: "Task cancelled", unassignedAt: "Returned to marketplace",
};

export default function TaskOverview({ workspace }) {
  const { task, progress } = workspace;
  const details = task.task_details || {};
  const skills = Array.isArray(details.skillsRequired) ? details.skillsRequired : [];
  const dates = Object.entries({ createdAt: task.created_at, ...task.workflow })
    .filter(([key, value]) => (labels[key] || key === "createdAt") && value)
    .sort(([, a], [, b]) => Date.parse(b) - Date.parse(a));
  return <div className="collab-split">
    <div className="collab-stack">
      <DashboardSection title="Task brief" action={<Link className="market-section-link" to="?tab=discussion">Discussion and attachments</Link>}><div className="collab-section-body">
        <p className="whitespace-pre-wrap leading-7">{taskDescription(task)}</p>
        {skills.length > 0 && <dl><dt className="collab-muted">Required skills</dt><dd>{skills.join(", ")}</dd></dl>}
        {(details.type || details.category || details.experienceLevel) && <dl className="collab-facts">
          {(details.type || details.category) && <div><dt>Category</dt><dd>{TASK_TYPE_LABELS[details.type || details.category] || details.type || details.category}</dd></div>}
          {details.experienceLevel && <div><dt>Experience</dt><dd className="capitalize">{details.experienceLevel}</dd></div>}
        </dl>}
      </div></DashboardSection>
      {progress?.note && <DashboardSection title="Latest progress note"><p className="collab-section-body whitespace-pre-wrap">{progress.note}</p></DashboardSection>}
    </div>
    <DashboardSection title="Recorded lifecycle">
      {dates.length ? <div className="collab-section-body"><ol className="collab-timeline">{dates.map(([key, value]) => <li key={key}>
        {labels[key] || "Task created"}<time dateTime={value}>{formatDate(value)}</time>
      </li>)}</ol></div> : <DashboardEmpty title="No lifecycle timestamps yet." />}
    </DashboardSection>
  </div>;
}
