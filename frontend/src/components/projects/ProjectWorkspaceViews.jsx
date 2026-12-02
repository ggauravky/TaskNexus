import { Plus, UserPlus } from "lucide-react";
import { useState } from "react";
import { DashboardEmpty, DashboardMetrics, DashboardSection } from "../dashboard/DashboardWorkspace";
import { MemberAvatar } from "../teams/TeamCard";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";
import { CONTRACT_VALUES } from "../../contracts/domain";
import api from "../../services/api";
import { formatDate, MILESTONE_STATUS_LABELS, progressPercent, TASK_STATUS_LABELS } from "../../utils/projects";
import { projectTaskMoves } from "../../utils/projectWorkspace";

export function ProjectPerson({ item }) {
  return <div className="collab-record-title"><MemberAvatar name={item.profile?.display_name} src={item.profile?.avatar_url} />
    <div><p>{item.profile?.display_name || "Participant"}</p><p className="collab-muted capitalize">{item.role}</p></div></div>;
}

export function ProjectActivity({ items }) {
  return <DashboardSection title="Project activity">
    {items.length ? <div className="collab-section-body"><ol className="collab-timeline">{items.map((item) => <li key={item.id}>
      {item.actor?.display_name && <strong>{item.actor.display_name} </strong>}{String(item.type).replaceAll("_", " ")}
      {item.created_at && <time dateTime={item.created_at}>{new Date(item.created_at).toLocaleString()}</time>}
    </li>)}</ol></div> : <DashboardEmpty title="No project activity yet." />}
  </DashboardSection>;
}

export function ProjectOverview({ project, tasks, milestones, activity }) {
  const summary = project.task_summary;
  const permission = project.viewer_permissions;
  const upcoming = tasks.filter(({ status }) => status !== "done").slice(0, 5);
  return <div className="collab-stack">
    <DashboardMetrics items={[
      ["Tasks complete", summary ? (summary.done ?? 0) + " / " + summary.total : null],
      ["Blocked", summary?.blocked],
      ["Milestones complete", project.milestone_summary ? project.milestone_summary.completed + " / " + project.milestone_summary.total : null],
      ["Participants", project.participant_count],
    ]} />
    <div className="collab-split">
      <div className="collab-stack">
        <DashboardSection title="Project brief"><div className="collab-section-body">
          {project.description ? <p className="whitespace-pre-wrap">{project.description}</p> : <p className="collab-muted">No project description.</p>}
          {project.skills?.length > 0 && <p className="collab-muted">{project.skills.map(({ name }) => name).join(", ")}</p>}
        </div></DashboardSection>
        {permission?.view_workspace && <DashboardSection title="Recent open tasks">
          {upcoming.length ? <ul className="collab-list">{upcoming.map((task) => <li className="collab-record" key={task.id}>
            <strong>{task.title}</strong><span className="collab-status">{TASK_STATUS_LABELS[task.status]}</span>
            <span className="collab-muted">{task.due_date && formatDate(task.due_date)}</span>
          </li>)}</ul> : <DashboardEmpty title="No open tasks in the loaded results." />}
        </DashboardSection>}
        {permission?.view_activity && <ProjectActivity items={activity.slice(0, 4)} />}
      </div>
      <div className="collab-stack">
        {summary?.total > 0 && <DashboardSection title="Task progress"><div className="collab-section-body">
          <progress className="collab-progress" value={progressPercent(summary)} max="100" aria-label="Project tasks complete" />
          <p>{progressPercent(summary)}% complete</p>
        </div></DashboardSection>}
        {permission?.view_workspace && <ProjectMilestones items={milestones.slice(0, 4)} />}
        {project.participants?.length > 0 && <DashboardSection title="Participants"><ul className="collab-list">
          {project.participants.slice(0, 6).map((item) => <li className="collab-section-body" key={item.id}><ProjectPerson item={item} /></li>)}
        </ul></DashboardSection>}
      </div>
    </div>
  </div>;
}

function ProjectTaskRecord({ task, permissions, viewerId, onSelect, onStatus, busy }) {
  const moves = projectTaskMoves(task, permissions, viewerId, CONTRACT_VALUES.projectTaskTransitions);
  const assignees = (task.assignees || []).map(({ display_name }) => display_name).filter(Boolean);
  return <article className="collab-record collab-task-record">
    <div className="collab-record-content">
      <button type="button" className="collab-task-title" onClick={() => onSelect(task)}>{task.title}</button>
      {task.description && <p className="collab-muted line-clamp-2">{task.description}</p>}
      {task.milestone?.name && <p className="collab-muted">{task.milestone.name}</p>}
    </div>
    <div className="collab-record-content"><span className="collab-status">{TASK_STATUS_LABELS[task.status]}</span>
      <span className="collab-muted capitalize">{task.priority} priority</span></div>
    <div className="collab-record-content">{assignees.length ? <span>{assignees.join(", ")}</span> : <span className="collab-muted">{task.assignee_ids?.length ? "Assigned" : "Unassigned"}</span>}
      {task.due_date && <span className="collab-muted">Due {formatDate(task.due_date)}</span>}</div>
    {moves.length > 0 && <select name="status" aria-label={`Change status for ${task.title}`} disabled={busy} value=""
      onChange={(event) => { if (event.target.value) onStatus(task, event.target.value); }}>
      <option value="">Move task…</option>{moves.map((status) => <option key={status} value={status}>{TASK_STATUS_LABELS[status]}</option>)}
    </select>}
  </article>;
}

export function ProjectTasks({ tasks, permissions, viewerId, onCreate, onSelect, onStatus, busy }) {
  const [layout, setLayout] = useState("list");
  const record = (task) => <li key={task.id}><ProjectTaskRecord {...{ task, permissions, viewerId, onSelect, onStatus, busy }} /></li>;
  return <DashboardSection title="Project tasks" action={<div className="market-heading-actions">
    <label className="collab-layout-control"><span>View</span><select value={layout} onChange={(event) => setLayout(event.target.value)}><option value="list">List</option><option value="board">Board</option></select></label>
    {permissions.create_task && <button type="button" className="market-button market-primary" onClick={onCreate}><Plus size={16} aria-hidden="true" /> Add task</button>}
  </div>}>
    {!tasks.length ? <DashboardEmpty title="No project tasks yet." /> : layout === "list"
      ? <ul className="collab-list">{tasks.map(record)}</ul>
      : <div className="collab-project-board">{CONTRACT_VALUES.projectTaskStatuses.map((status) => {
        const group = tasks.filter((task) => task.status === status);
        return <section key={status}><h3>{TASK_STATUS_LABELS[status]} <span>{group.length}</span></h3>
          {group.length ? <ul className="collab-list">{group.map(record)}</ul> : <p className="collab-muted">No tasks</p>}
        </section>;
      })}</div>}
  </DashboardSection>;
}

export function ProjectMilestones({ items, canManage, onCreate, onStatus, busy }) {
  return <DashboardSection title="Milestones" action={canManage && <button type="button" className="market-button" onClick={onCreate}><Plus size={15} aria-hidden="true" /> Add milestone</button>}>
    {items.length ? <ul className="collab-list">{items.map((item) => <li className="collab-record" key={item.id}>
      <div><strong>{item.name}</strong>{item.description && <p className="collab-muted">{item.description}</p>}</div>
      <div><p className="collab-status">{MILESTONE_STATUS_LABELS[item.status]}</p>{item.target_date && <p className="collab-muted">Target {formatDate(item.target_date)}</p>}</div>
      {canManage && <div className="collab-record-actions"><button type="button" className="market-button" disabled={busy}
        onClick={() => onStatus(item, item.status === "completed" ? "in_progress" : "completed")}>{item.status === "completed" ? "Reopen" : "Complete"}</button></div>}
    </li>)}</ul> : <DashboardEmpty title="No milestones yet." />}
  </DashboardSection>;
}

export function ProjectMembers({ project, onManage, run, busy, editable }) {
  const [remove, setRemove] = useState(null);
  const canManage = editable && project.viewer_permissions?.manage_participants;
  return <DashboardSection title="Project participants" action={canManage && <button type="button" className="market-button market-primary" onClick={onManage}><UserPlus size={15} aria-hidden="true" /> Add participant</button>}>
    {project.participants?.length ? <ul className="collab-list">{project.participants.map((item) => <li className="collab-section-body" key={item.id}>
      <div className="collab-member-line"><ProjectPerson item={item} />
        {canManage && <div className="collab-record-actions">
          <select value={item.role} aria-label={`Role for ${item.profile?.display_name || "participant"}`} disabled={busy}
            onChange={(event) => {
              const role = event.target.value;
              run(() => api.patch(`/projects/${project.id}/participants/${item.user_id}/role`, { role }), "Project role updated");
            }}><option value="lead">Lead</option><option value="contributor">Contributor</option></select>
          <button type="button" className="market-button" disabled={busy} onClick={() => setRemove(item)}>Remove</button>
        </div>}
      </div>
    </li>)}</ul> : <DashboardEmpty title="No visible participants." />}
    {canManage && remove && <ConfirmActionDialog title="Remove project participant?" description="They will lose access granted by project participation. Their team membership and contribution history are preserved."
      confirmLabel="Remove participant" destructive busy={busy} onClose={() => { if (!busy) setRemove(null); }}
      onConfirm={async () => {
        const result = await run(() => api.delete(`/projects/${project.id}/participants/${remove.user_id}`), "Participant removed");
        if (result) setRemove(null);
      }} />}
  </DashboardSection>;
}
