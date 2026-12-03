import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import Dialog from "../common/Dialog";
import { DashboardResult } from "../dashboard/DashboardWorkspace";
import { TaskDeadline, TaskStatus, financialValue } from "../dashboard/MarketplaceRecords";
import { useDashboardResource } from "../../hooks/useDashboardResource";
import api from "../../services/api";
import { adminTaskPath, canReviewTask, isAdminAccessLost } from "../../utils/adminOperations";
import { apiError, taskDescription, taskTitle } from "../../utils/marketplace";

export default function TaskReviewPanel({ id, lock, onClose, onAccessLost, onChanged }) {
  const path = adminTaskPath(id);
  const resource = useDashboardResource(`${path}/workspace`, { enabled: !!path, clearOnAccessLost: true, errorMessage: "The task could not be loaded." });
  const data = resource.data?.data;
  const adminProjection = data?.viewer?.relationship === "admin";
  const task = adminProjection && data.task?.id === id.toLowerCase() ? data.task : null;
  const reasonRef = useRef(null);
  const actionRef = useRef(null);
  const approveRef = useRef(null);
  const rejectRef = useRef(null);
  const closeRef = useRef(null);
  const returnTo = useRef("");
  const [action, setAction] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const canReview = canReviewTask(task) && !resource.loading && !resource.error && !notice;

  useEffect(() => { if (isAdminAccessLost(resource.status) || (data?.viewer && !adminProjection)) onAccessLost(); }, [adminProjection, data?.viewer, onAccessLost, resource.status]);
  useEffect(() => {
    if (busy) return;
    if (canReview && action === "reject") reasonRef.current?.focus();
    else if (canReview && action === "approve") actionRef.current?.focus();
    else if (returnTo.current) {
      const button = returnTo.current === "approve" ? approveRef.current : rejectRef.current;
      (button || closeRef.current)?.focus();
      returnTo.current = "";
    }
  }, [action, busy, canReview]);
  function begin(next) { returnTo.current = next; setAction(next); }
  const close = () => { if (!lock.current) onClose(); };

  async function review(event) {
    event.preventDefault();
    if (lock.current || !canReview || !["approve", "reject"].includes(action) || (action === "reject" && !reason.trim())) return;
    lock.current = true; setBusy(true); setError("");
    try {
      await api.post(`/admin/tasks/${task.id}/review`, { action, ...(action === "reject" ? { reason: reason.trim() } : {}) });
      setNotice(action === "approve" ? "Task approved." : "Task rejected.");
      setAction(""); setReason("");
      await Promise.all([onChanged(), resource.refresh()]);
    } catch (exception) {
      const status = exception.response?.status;
      if (isAdminAccessLost(status)) onAccessLost();
      else {
        setError(apiError(exception, "The task review could not be completed."));
        if ([400, 404, 409].includes(status)) await Promise.all([onChanged(), resource.refresh()]);
      }
    } finally { lock.current = false; setBusy(false); }
  }

  return <Dialog onClose={close} titleId="admin-task-title" panelClassName="market-dialog collab-dialog admin-dialog max-w-2xl">
    <header><h2 id="admin-task-title" className="text-xl font-semibold">{task ? taskTitle(task) : "Task inspection"}</h2>
      {task?.task_id && <p className="admin-muted">{task.task_id}</p>}</header>
    <div className="admin-dialog-body">
      {notice && <p role="status" className="identity-status">{notice}</p>}
      {error && <p role="alert" className="identity-error">{error}</p>}
      <DashboardResult resource={resource} label="task details">{() => task ? <>
        <div className="identity-actions mb-4"><TaskStatus status={task.status} /><Link className="market-section-link" to={path}>Open task workspace</Link></div>
        <dl className="admin-facts mb-4">
          <div><dt>Client</dt><dd>{data.participants?.client?.name || "Unavailable"}</dd></div>
          <div><dt>Freelancer</dt><dd>{data.participants?.freelancer?.name || "Unassigned"}</dd></div>
          <div><dt>Budget</dt><dd>{financialValue(task.task_details?.budget)}</dd></div>
          <div><dt>Deadline</dt><dd><TaskDeadline task={task} /></dd></div>
        </dl>
        <section><h3>Description</h3><p className="admin-muted whitespace-pre-wrap">{taskDescription(task)}</p></section>
        {task.task_details?.requirements?.length > 0 && <section className="mt-4"><h3>Requirements</h3>
          {Array.isArray(task.task_details.requirements) ? <ul className="list-disc pl-5">{task.task_details.requirements.filter((item) => typeof item === "string").map((item, index) =>
            <li key={index}>{item}</li>)}</ul> : <p className="admin-muted whitespace-pre-wrap">{task.task_details.requirements}</p>}
        </section>}
      </> : <p role="alert">The task response was unavailable.</p>}</DashboardResult>
      {canReview && action && <form onSubmit={review} className="identity-stack">
        <h3>{action === "approve" ? "Confirm approval" : "Confirm rejection"}</h3>
        <p className="admin-muted">{action === "approve" ? "The task will move to Under review and become available for assignment." : "The task will be cancelled and the client will receive the reason."}</p>
        {action === "reject" && <label className="identity-field"><span>Rejection reason</span><textarea ref={reasonRef} className="team-input" rows={3} required disabled={busy} value={reason} onChange={(event) => setReason(event.target.value)} /></label>}
        <div className="identity-actions">
          <button ref={actionRef} type="submit" className={action === "approve" ? "market-button market-primary" : "team-button-danger"} disabled={busy || (action === "reject" && !reason.trim())}>{busy ? "Submitting…" : action === "approve" ? "Confirm approval" : "Confirm rejection"}</button>
          <button type="button" className="market-button" disabled={busy} onClick={() => { setAction(""); setError(""); }}>Back to review</button>
        </div>
      </form>}
    </div>
    <footer className="identity-actions justify-end">
      {canReview && !action && <>
        <button ref={rejectRef} type="button" className="team-button-danger" disabled={busy} onClick={() => begin("reject")}>Reject</button>
        <button ref={approveRef} type="button" className="market-button market-primary" disabled={busy} onClick={() => begin("approve")}>Approve</button>
      </>}
      <button ref={closeRef} type="button" className="market-button" disabled={busy} onClick={close}>Close</button>
    </footer>
  </Dialog>;
}
