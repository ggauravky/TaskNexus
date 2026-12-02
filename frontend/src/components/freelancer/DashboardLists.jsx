import { formatDate, taskDeadline, taskTitle } from "../../utils/marketplace";
import { DashboardEmpty } from "../dashboard/DashboardWorkspace";
import { financialValue, isTaskOverdue, TaskDeadline, TaskStatus, TaskWorkspaceLink } from "../dashboard/MarketplaceRecords";

export function AvailableWork({ tasks, onPreview, onAccept, busyAction, hideFinancials }) {
  if (!tasks.length) return <DashboardEmpty title="No available tasks." description="Newly approved marketplace work will appear here." />;
  return <ul className="market-offers">{tasks.map((task) => {
    const details = task.task_details;
    return <li key={task.id}>
      <div className="market-offer-summary">
        <h3>{taskTitle(task)}</h3>
        {details?.description && <p>{details.description}</p>}
        {details?.skillsRequired?.length > 0 && <small>{details.skillsRequired.slice(0, 4).join(", ")}</small>}
      </div>
      <dl className="market-offer-facts">
        <div><dt>Budget</dt><dd>{financialValue(details?.budget, hideFinancials)}</dd></div>
        {taskDeadline(task) && <div><dt>Deadline</dt><dd><TaskDeadline task={task} /></dd></div>}
      </dl>
      <div className="market-offer-actions">
        <button type="button" className="market-button" onClick={() => onPreview(task)} aria-label={`View details: ${taskTitle(task)}`}>View details</button>
        <button type="button" className="market-button market-primary" disabled={Boolean(busyAction)} onClick={() => onAccept(task)} aria-label={`Accept: ${taskTitle(task)}`}>
          {busyAction === `accept-${task.id}` ? "Accepting…" : "Accept"}
        </button>
      </div>
    </li>;
  })}</ul>;
}

export function AssignmentQueue({ tasks }) {
  if (!tasks.length) return <DashboardEmpty title="No assignments need action." description="New assignments and requested revisions appear here." />;
  return <ul className="market-queue">{tasks.map((task) => <li key={task.id}>
    <div className="market-queue-title"><strong>{taskTitle(task)}</strong><small>{task.task_id}</small></div>
    <TaskStatus status={task.status} />
    <TaskDeadline task={task} overdue={isTaskOverdue(task)} />
    <TaskWorkspaceLink task={task} role="freelancer" />
  </li>)}</ul>;
}

export function Reviews({ reviews }) {
  if (!reviews.length) return <DashboardEmpty title="No reviews yet." description="Ratings and feedback appear here after completed work is reviewed." />;
  return <ul className="market-reviews">{reviews.map((review) => <li key={review.id}>
    <header><strong>{review.rating} / 5</strong>{review.created_at && <time dateTime={review.created_at}>{formatDate(review.created_at)}</time>}</header>
    {review.feedback && <p>{review.feedback}</p>}
  </li>)}</ul>;
}
