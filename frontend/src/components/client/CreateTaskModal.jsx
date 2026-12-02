import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { TASK_TYPES, TASK_TYPE_LABELS } from "../../utils/constants";
import { apiError } from "../../utils/marketplace";
import Dialog from "../common/Dialog";
import { financialValue } from "../dashboard/MarketplaceRecords";

const emptyForm = { title: "", description: "", category: "", budget: "", deadline: "", skillsRequired: "", experienceLevel: "intermediate" };
const templates = [
  { name: "Landing page refresh", title: "Landing page refresh", description: "Redesign an existing landing page with responsive layouts, accessible interactions, and documented handoff requirements.", category: "design", budget: 900, skillsRequired: "UI Design, Figma, Responsive Design" },
  { name: "API integration", title: "API integration and QA", description: "Integrate a third-party API into an existing application and deliver tested flows with documented edge-case coverage.", category: "web-development", budget: 1400, skillsRequired: "React, Node.js, API Integration, Testing" },
  { name: "Content campaign", title: "Content campaign package", description: "Create a multi-channel content package with long-form copy, social posts, and clear campaign messaging.", category: "writing", budget: 700, skillsRequired: "Copywriting, Content Strategy, SEO" },
];

const categories = Object.values(TASK_TYPES).map((value) => [value, TASK_TYPE_LABELS[value]]);

export default function CreateTaskModal({ isOpen, onClose, onTaskCreated, hideFinancials }) {
  const [form, setForm] = useState(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const pending = useRef(false);
  const errorRef = useRef(null);
  const close = useCallback(() => {
    if (pending.current) return;
    setForm(emptyForm);
    setError("");
    onClose();
  }, [onClose]);

  useEffect(() => {
    if (!isOpen || form === emptyForm) return undefined;
    const protectDraft = (event) => {
      event.preventDefault();
      event.returnValue = true;
    };
    window.addEventListener("beforeunload", protectDraft);
    return () => window.removeEventListener("beforeunload", protectDraft);
  }, [form, isOpen]);

  useEffect(() => { if (error) errorRef.current?.focus(); }, [error]);

  if (!isOpen) return null;
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function submit(event) {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try {
      const response = await api.post("/tasks", {
        ...form,
        title: form.title.trim(),
        description: form.description.trim(),
        budget: Number(form.budget),
        skillsRequired: form.skillsRequired.split(",").map((skill) => skill.trim()).filter(Boolean),
      });
      toast.success("Task created and sent for marketplace review");
      setForm(emptyForm);
      await onTaskCreated?.(response.data.data);
    } catch (requestError) {
      setError(apiError(requestError, "Task could not be created"));
    } finally {
      pending.current = false;
      setSaving(false);
    }
  }

  const tomorrow = new Date(Date.now() + 86400000).toISOString().slice(0, 10);
  return <Dialog onClose={close} titleId="create-task-title" panelClassName="market-dialog max-w-2xl">
    <header className="market-dialog-heading">
      <h2 id="create-task-title">Create task</h2>
      <button type="button" onClick={close} disabled={saving} className="market-button market-icon-button" aria-label="Close create task"><X size={17} aria-hidden="true" /></button>
    </header>
    <form onSubmit={submit} autoComplete="off">
      <div className="market-dialog-fields">
        <label>Use a template (optional)
          <select name="template" value="" onChange={(event) => {
            const template = templates.find(({ name }) => name === event.target.value);
            if (template) {
              const fields = { ...template };
              delete fields.name;
              setForm((current) => ({ ...current, ...fields }));
            }
          }} disabled={saving}>
            <option value="">Choose a template</option>
            {templates.map(({ name, budget }) => <option key={name} value={name}>{name}{hideFinancials ? "" : ` · ${financialValue(budget, false)}`}</option>)}
          </select>
        </label>
        <fieldset disabled={saving}>
          <legend>Task brief</legend>
          <label>Title<input name="title" required minLength={5} maxLength={200} value={form.title} onChange={(event) => set("title", event.target.value)} placeholder="e.g. Audit the checkout flow" /></label>
          <label>Description<textarea name="description" required minLength={20} maxLength={5000} value={form.description} onChange={(event) => set("description", event.target.value)} placeholder="Describe the outcome and how you will review it" /></label>
        </fieldset>
        <fieldset disabled={saving}>
          <legend>Scope and deadline</legend>
          <div className="market-dialog-grid">
            <label>Category<select name="category" required value={form.category} onChange={(event) => set("category", event.target.value)}>
              <option value="">Choose category</option>{categories.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select></label>
            <label>Experience level<select name="experienceLevel" value={form.experienceLevel} onChange={(event) => set("experienceLevel", event.target.value)}>
              <option value="beginner">Beginner</option><option value="intermediate">Intermediate</option><option value="expert">Expert</option>
            </select></label>
            <label>Budget (USD)<input name="budget" required type="number" min="10" max="100000" step="0.01" value={form.budget} onChange={(event) => set("budget", event.target.value)} /></label>
            <label>Deadline<input name="deadline" required type="date" min={tomorrow} value={form.deadline} onChange={(event) => set("deadline", event.target.value)} /></label>
          </div>
          <label>Skills (comma separated)<input name="skillsRequired" value={form.skillsRequired} onChange={(event) => set("skillsRequired", event.target.value)} placeholder="React, accessibility, testing" /></label>
        </fieldset>
        {error && <p ref={errorRef} className="market-dialog-error" role="alert" tabIndex={-1}>{error}</p>}
      </div>
      <footer className="market-dialog-footer">
        <button type="button" onClick={close} disabled={saving} className="market-button">Cancel</button>
        <button type="submit" disabled={saving} className="market-button market-primary">
          {saving && <Loader2 size={16} className="market-spinning" aria-hidden="true" />}{saving ? "Creating…" : "Create task"}
        </button>
      </footer>
    </form>
  </Dialog>;
}
