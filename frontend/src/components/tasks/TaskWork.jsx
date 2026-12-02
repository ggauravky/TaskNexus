import { useState } from "react";
import { DashboardSection } from "../dashboard/DashboardWorkspace";
import TaskCollaborationPanel from "../common/TaskCollaborationPanel";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";
import { isWorkspaceActionAvailable } from "../../utils/taskWorkspacePermissions";

const WORK_SECTIONS = Object.freeze(["milestones"]);

export default function TaskWork({ workspace, pendingAction, onProgress, onReturnTask, onWorkspaceChanged, refreshKey }) {
  const { task, progress, permissions } = workspace;
  const [draft, setDraft] = useState(null);
  const [confirmReturn, setConfirmReturn] = useState(false);
  const canUpdate = isWorkspaceActionAvailable(workspace, "update_progress", "can_update_progress");
  const canReturn = isWorkspaceActionAvailable(workspace, "return_task", "can_return_task");
  const form = draft || { progress: progress.percentage, stage: progress.stage || "in_progress", note: progress.note || "" };
  const set = (key, value) => setDraft((current) => ({ ...(current || form), [key]: value }));
  const busy = Boolean(pendingAction);

  return <div className="collab-stack">
    <DashboardSection title="Work progress">
      <div className="collab-section-body">
        <div className="collab-member-line"><strong>{progress.percentage}% complete</strong>
          <progress className="collab-progress" value={progress.percentage} max="100" aria-label="Recorded task progress" />
        </div>
        {canUpdate ? <form className="collab-work-form" onSubmit={async (event) => {
          event.preventDefault();
          if (await onProgress({ ...form, note: form.note.trim() })) setDraft((current) => current === draft ? null : current);
        }}>
          <fieldset disabled={busy} className="grid gap-3">
            <label><span className="team-label">Progress percentage <strong>{form.progress}%</strong></span>
              <input name="progress" className="w-full accent-[#b1c0ff]" type="range" min="0" max="100" value={form.progress} onChange={(event) => set("progress", Number(event.target.value))} />
            </label>
            <label><span className="team-label">Current stage</span><select name="stage" className="team-input" value={form.stage} onChange={(event) => set("stage", event.target.value)}>
              <option value="in_progress">In progress</option><option value="blocked">Blocked</option><option value="ready_for_submission">Ready for submission</option>
            </select></label>
            <label><span className="team-label">Update for the client</span><textarea name="note" className="team-input min-h-24 resize-y" maxLength={1000} value={form.note} onChange={(event) => set("note", event.target.value)} /></label>
          </fieldset>
          <button type="submit" className="market-button market-primary" disabled={busy}>{pendingAction === "update_progress" ? "Saving…" : "Save progress"}</button>
        </form> : <>
          <p className="capitalize">{String(progress.stage || "Not started").replaceAll("_", " ")}</p>
          {progress.note && <p className="whitespace-pre-wrap">{progress.note}</p>}
          {progress.updated_at && <p className="collab-muted">Updated <time dateTime={progress.updated_at}>{new Date(progress.updated_at).toLocaleString()}</time></p>}
        </>}
      </div>
    </DashboardSection>
    <DashboardSection title="Subtasks and milestones">
      <div className="collab-section-body"><TaskCollaborationPanel task={task} sections={WORK_SECTIONS} workspaceStyle
        title="Subtask checklist" authoritativePermissions={permissions} onPermissionChange={onWorkspaceChanged} refreshKey={refreshKey} /></div>
    </DashboardSection>
    {canReturn && <DashboardSection title="Return task" action={<button type="button" disabled={busy} className="market-button" onClick={() => setConfirmReturn(true)}>Return to marketplace</button>}>
      <p className="collab-section-body">Returning this task removes your assignment and puts the task back into marketplace review.</p>
    </DashboardSection>}
    {canReturn && confirmReturn && <ConfirmActionDialog title="Return this task?" description="Your assignment will end and the task will return to marketplace review."
      confirmLabel="Return task" destructive busy={busy} onClose={() => { if (!busy) setConfirmReturn(false); }} onConfirm={onReturnTask} />}
  </div>;
}
