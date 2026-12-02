import { useCallback, useRef, useState } from "react";
import { ArrowRight, Check, Loader2, X } from "lucide-react";
import toast from "react-hot-toast";
import Dialog from "../common/Dialog";
import api from "../../services/api";
import { apiError, TEAM_INTERESTS } from "../../utils/teams";
import "../layout/collaborationWorkspace.css";

const initialForm = {
  name: "", slug: "", tagline: "", description: "", visibility: "public", joinPolicy: "request", primaryInterests: [],
};

const CreateTeamDialog = ({ onClose, onCreated }) => {
  const [form, setForm] = useState(initialForm);
  const [saving, setSaving] = useState(false);
  const pending = useRef(false);
  const [error, setError] = useState("");
  const close = useCallback(() => { if (!pending.current) onClose(); }, [onClose]);
  const [slugEdited, setSlugEdited] = useState(false);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const updateName = (name) => {
    setForm((current) => ({ ...current, name, ...(!slugEdited ? { slug: name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") } : {}) }));
  };
  const toggleInterest = (value) => set("primaryInterests", form.primaryInterests.includes(value) ? form.primaryInterests.filter((item) => item !== value) : [...form.primaryInterests, value].slice(0, 12));
  const submit = async (event) => {
    event.preventDefault();
    if (pending.current) return;
    pending.current = true;
    setSaving(true);
    setError("");
    try { const response = await api.post("/teams", form); toast.success("Team created"); onCreated(response.data.data); }
    catch (error) { setError(apiError(error, "Team could not be created")); }
    finally { pending.current = false; setSaving(false); }
  };
  return <Dialog onClose={close} titleId="create-team-title" descriptionId="create-team-copy" panelClassName="market-dialog collab-dialog max-w-2xl">
    <form onSubmit={submit} className="market-dialog-fields">
      <div className="flex items-start justify-between gap-4"><div><h2 id="create-team-title" className="mt-1 text-2xl font-semibold tracking-[-0.03em] text-[#f7f8f8]">Create team</h2><p id="create-team-copy" className="mt-2 text-sm leading-6 text-[#8a8f98]">Set who can find the team and how members can join.</p></div><button type="button" onClick={close} className="team-icon-button" aria-label="Close"><X className="h-4 w-4" /></button></div>
      <div className="grid gap-4 sm:grid-cols-2">
        <TeamField required label="Team name" value={form.name} onChange={updateName} maxLength={80} />
        <TeamField required label="Slug" value={form.slug} onChange={(value) => { setSlugEdited(true); set("slug", value.toLowerCase().replace(/[^a-z0-9-]/g, "")); }} maxLength={60} prefix="/teams/" />
        <div className="sm:col-span-2"><TeamField label="Tagline" value={form.tagline} onChange={(value) => set("tagline", value)} maxLength={160} placeholder="What are you here to build?" /></div>
        <label className="sm:col-span-2"><span className="team-label">Description</span><textarea className="team-input min-h-28 resize-y" value={form.description} onChange={(event) => set("description", event.target.value)} maxLength={3000} placeholder="Purpose, technologies, and who would thrive here." /></label>
        <label><span className="team-label">Visibility</span><select className="team-input" value={form.visibility} onChange={(event) => set("visibility", event.target.value)}><option value="public">Public</option><option value="private">Private</option></select></label>
        <label><span className="team-label">Joining</span><select className="team-input" value={form.joinPolicy} onChange={(event) => set("joinPolicy", event.target.value)}><option value="open">Open</option><option value="request">Request approval</option><option value="invite_only">Invitation only</option></select></label>
      </div>
      <fieldset ><legend className="team-label">Primary interests</legend><div className="flex flex-wrap gap-2">{TEAM_INTERESTS.map(([value, label]) => <button key={value} type="button" aria-pressed={form.primaryInterests.includes(value)} onClick={() => toggleInterest(value)} className={`team-choice ${form.primaryInterests.includes(value) ? "is-active" : ""}`}>{form.primaryInterests.includes(value) ? <Check className="h-3.5 w-3.5" /> : null}{label}</button>)}</div></fieldset>
      {error && <p className="market-dialog-error" role="alert">{error}</p>}
      <div className="mt-3 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end"><button type="button" onClick={close} className="team-button-secondary">Cancel</button><button type="submit" disabled={saving} className="team-button-primary">{saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />} Create team</button></div>
    </form>
  </Dialog>;
};

const TeamField = ({ label, value, onChange, prefix, ...props }) => <label><span className="team-label">{label}</span>{prefix ? <span className="flex min-h-11 items-center overflow-hidden rounded-lg border border-[#34343a] bg-[#141516] focus-within:border-[#5e69d1] focus-within:ring-2 focus-within:ring-[#5e69d1]/30"><span className="hidden pl-3 text-xs text-[#62666d] sm:block">{prefix}</span><input {...props} value={value} onChange={(event) => onChange(event.target.value)} className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-[#f7f8f8] outline-none" /></span> : <input {...props} value={value} onChange={(event) => onChange(event.target.value)} className="team-input" />}</label>;

export default CreateTeamDialog;
