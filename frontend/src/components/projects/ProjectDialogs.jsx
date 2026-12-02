import { Check, Plus, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import Dialog from "../common/Dialog";
import { DashboardEmpty, DashboardResult } from "../dashboard/DashboardWorkspace";
import { CONTRACT_VALUES } from "../../contracts/domain";
import { useDashboardResource } from "../../hooks/useDashboardResource";
import api from "../../services/api";
import { TASK_STATUS_LABELS } from "../../utils/projects";
import { apiError } from "../../utils/teams";
import { ProjectPerson } from "./ProjectWorkspaceViews";

export const TaskDialog = ({ project, milestones, task, editable, onClose, onCreated, onConflict, onPermissionChange }) => {
  const editing = Boolean(task);
  const canEditMetadata = editable && (!editing || project.viewer_permissions.manage_tasks);
  const [form, setForm] = useState({ title: task?.title || "", description: task?.description || "", priority: task?.priority || "medium", dueDate: task?.due_date?.slice(0, 10) || "", milestoneId: task?.milestone_id || "", assigneeIds: task?.assignee_ids || [] });
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const close = useCallback(() => { if (!pending.current) onClose(); }, [onClose]);
  const toggle = (id) => setForm((current) => ({ ...current, assigneeIds: current.assigneeIds.includes(id) ? current.assigneeIds.filter((item) => item !== id) : [...current.assigneeIds, id] }));
  const submit = async (event) => {
    event.preventDefault();
    if (!canEditMetadata || pending.current || conflict) return;
    pending.current = true;
    setError("");
    setSaving(true);
    let savedMetadata = false;
    try {
      if (editing) {
        const updated = await api.patch(`/project-tasks/${task.id}`, { title: form.title, description: form.description, priority: form.priority, dueDate: form.dueDate || null, milestoneId: form.milestoneId || null, revision: task.revision });
        savedMetadata = true;
        if (project.viewer_permissions.manage_tasks && JSON.stringify([...form.assigneeIds].sort()) !== JSON.stringify([...(task.assignee_ids || [])].sort())) {
          await api.post(`/project-tasks/${task.id}/assignees`, { assigneeIds: form.assigneeIds, revision: updated.data.data.revision });
        }
        toast.success("Task updated");
      } else {
        await api.post(`/projects/${project.id}/tasks`, form);
        toast.success("Task created");
      }
      onCreated();
    } catch (error) {
      const status = error.response?.status;
      if (status === 409 || savedMetadata) {
        setConflict(true);
        setError(savedMetadata ? "Task details were saved, but assignments were not. Close and reopen this task to review the latest version." : "This task changed. Close and reopen it to review the latest version.");
        onConflict();
      } else {
        setError(apiError(error));
      }
      if ([403, 404].includes(status)) onPermissionChange();
    } finally {
      pending.current = false;
      setSaving(false);
    }
  };
  return <Dialog onClose={close} titleId="task-dialog-title" descriptionId="task-dialog-copy" panelClassName="market-dialog collab-dialog max-w-2xl"><form onSubmit={submit} className="p-5 sm:p-7"><DialogHead title={editing ? task.title : "Create project task"} copy={canEditMetadata ? "Status: " + TASK_STATUS_LABELS[task?.status || "todo"] : "Task details are read-only for contributors."} id="task-dialog" onClose={close} /><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field required disabled={!canEditMetadata} label="Title" value={form.title} onChange={(value) => setForm({ ...form, title: value })} className="sm:col-span-2" /><label className="sm:col-span-2"><span className="team-label">Description</span><textarea disabled={!canEditMetadata} className="team-input min-h-28 resize-y" value={form.description} onChange={(event) => setForm({ ...form, description: event.target.value })} /></label><label><span className="team-label">Priority</span><select disabled={!canEditMetadata} className="team-input" value={form.priority} onChange={(event) => setForm({ ...form, priority: event.target.value })}>{CONTRACT_VALUES.taskPriorities.map((value) => <option key={value} value={value}>{value}</option>)}</select></label><Field disabled={!canEditMetadata} label="Due date" type="date" value={form.dueDate} onChange={(value) => setForm({ ...form, dueDate: value })} /><label className="sm:col-span-2"><span className="team-label">Milestone</span><select disabled={!canEditMetadata} className="team-input" value={form.milestoneId} onChange={(event) => setForm({ ...form, milestoneId: event.target.value })}><option value="">No milestone</option>{milestones.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>{canEditMetadata && project.viewer_permissions.manage_tasks && task?.status !== "done" ? <fieldset className="sm:col-span-2"><legend className="team-label">Assignees</legend><div className="grid gap-2 sm:grid-cols-2">{project.participants.map((item) => <label key={item.user_id} className="flex min-h-11 items-center gap-3 rounded-lg border border-[#34343a] bg-[#141516] px-3 text-sm"><input type="checkbox" checked={form.assigneeIds.includes(item.user_id)} onChange={() => toggle(item.user_id)} className="accent-[#5e6ad2]" /><span className="truncate">{item.profile?.display_name || "Participant"}</span></label>)}</div></fieldset> : null}</div>{error && <p className="market-dialog-error mt-3" role="alert">{error}</p>}{canEditMetadata ? <DialogActions blocked={conflict} saving={saving} onClose={close} label={editing ? "Save task" : "Create task"} /> : <div className="mt-7 flex justify-end"><button type="button" onClick={close} className="team-button-secondary">Close</button></div>}</form></Dialog>;
};

export function MemberDialog({ project, onClose, onChanged, onPermissionChange }) {
  const resource = useDashboardResource(`/projects/${project.id}/participant-candidates`);
  const [saving, setSaving] = useState(null);
  const pending = useRef(false);
  const close = useCallback(() => { if (!pending.current) onClose(); }, [onClose]);

  async function add(candidate) {
    if (pending.current) return;
    pending.current = true;
    setSaving(candidate.user_id);
    try {
      await api.post(`/projects/${project.id}/participants`, { userId: candidate.user_id, role: "contributor" });
      toast.success("Participant added");
      onChanged();
    } catch (error) {
      toast.error(apiError(error));
      if ([403, 404].includes(error.response?.status)) onPermissionChange();
    } finally { pending.current = false; setSaving(null); }
  }

  return <Dialog onClose={close} titleId="member-dialog-title" descriptionId="member-dialog-copy" panelClassName="market-dialog collab-dialog max-w-xl">
    <div className="market-dialog-fields">
      <DialogHead id="member-dialog" title="Add participant" copy="Select an active member of the parent team." onClose={close} />
      <DashboardResult resource={resource} label="Eligible members">{({ data }) => data?.length ? <ul className="collab-list">
        {data.map((item) => <li key={item.user_id} className="collab-section-body collab-member-line">
          <ProjectPerson item={{ profile: item.profile, role: item.team_role }} />
          <button type="button" disabled={saving !== null} onClick={() => add(item)} className="market-button market-primary"><Plus size={15} aria-hidden="true" /> Add</button>
        </li>)}
      </ul> : <DashboardEmpty title="No eligible team members." />}</DashboardResult>
    </div>
  </Dialog>;
}

export function MilestoneDialog({ project, onClose, onCreated, onPermissionChange }) {
  const [form, setForm] = useState({ name: "", description: "", targetDate: "" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const close = useCallback(() => { if (!pending.current) onClose(); }, [onClose]);
  const set = (key, value) => setForm((previous) => ({ ...previous, [key]: value }));
  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      await api.post(`/projects/${project.id}/milestones`, { ...form, targetDate: form.targetDate || null });
      toast.success("Milestone created");
      onCreated();
    } catch (error) {
      setError(apiError(error));
      if ([403, 404].includes(error.response?.status)) onPermissionChange();
    } finally { pending.current = false; setSaving(false); }
  }
  return <Dialog onClose={close} titleId="milestone-dialog-title" descriptionId="milestone-dialog-copy" panelClassName="market-dialog collab-dialog max-w-xl">
    <form onSubmit={submit} className="market-dialog-fields">
      <DialogHead id="milestone-dialog" title="Create milestone" copy="Set a name and an optional target date." onClose={close} />
      <Field required label="Name" value={form.name} onChange={(value) => set("name", value)} />
      <label>Description<textarea className="team-input" value={form.description} onChange={(event) => set("description", event.target.value)} /></label>
      <Field label="Target date" type="date" value={form.targetDate} onChange={(value) => set("targetDate", value)} />
      {error && <p role="alert" className="market-dialog-error">{error}</p>}
      <DialogActions saving={saving} onClose={close} label="Create milestone" />
    </form>
  </Dialog>;
}

function DialogHead({ id, title, copy, onClose }) {
  return <header className="collab-member-line">
    <div className="min-w-0"><h2 className="break-words text-xl font-semibold" id={id + "-title"}>{title}</h2><p className="collab-muted mt-1" id={id + "-copy"}>{copy}</p></div>
    <button type="button" onClick={onClose} className="market-button market-icon-button" aria-label="Close dialog"><X size={16} aria-hidden="true" /></button>
  </header>;
}

function DialogActions({ saving, onClose, label, blocked }) {
  return <div className="flex flex-wrap justify-end gap-2">
    <button type="button" onClick={onClose} disabled={saving} className="market-button">Cancel</button>
    <button type="submit" disabled={saving || blocked} className="market-button market-primary">
      <Check size={15} aria-hidden="true" />{saving ? "Saving…" : label}
    </button>
  </div>;
}

function Field({ label, value, onChange, className = "", ...props }) {
  return <label className={className}><span>{label}</span><input {...props} className="team-input" value={value} onChange={(event) => onChange(event.target.value)} /></label>;
}
