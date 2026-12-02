import { Briefcase as BriefcaseBusiness, Check, Edit3, Loader2, Search, Send, X } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import ProjectSkillPicker from "../projects/ProjectSkillPicker";
import { useWorkspaceLoader } from "../../hooks/useWorkspaceLoader";
import api from "../../services/api";
import { AVAILABILITY_LABELS, COMMITMENT_LABELS, ROLE_LABELS, apiError, labelFor } from "../../utils/discovery";

const emptyForm = { title: "", description: "", role: "backend_developer", requiredSkills: [], preferredSkills: [], commitment: "" };

const TeamOpeningsManager = ({ team, onPermissionChange }) => {
  const [form, setForm] = useState(emptyForm);
  const [editing, setEditing] = useState(null);
  const [busy, setBusy] = useState(false);
  const [candidates, setCandidates] = useState({});
  const pending = useRef(false);
  const fetchOpenings = useCallback(async (signal) => (await api.get(`/teams/${team.id}/openings`, { signal })).data.data || [], [team.id]);
  const openings = useWorkspaceLoader(fetchOpenings, { keepData: true, fallback: "Openings could not be loaded" });
  const items = openings.data || [];
  const load = openings.refresh;
  const begin = () => {
    if (pending.current) return false;
    pending.current = true;
    setBusy(true);
    return true;
  };
  const end = () => { pending.current = false; setBusy(false); };
  const fail = async (error) => {
    toast.error(apiError(error));
    if ([403, 404].includes(error.response?.status)) {
      setCandidates({});
      await load({ discard: true });
      onPermissionChange?.();
    }
  };
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  const reset = () => { setForm(emptyForm); setEditing(null); };
  const submit = async (event) => {
    event.preventDefault(); if (!begin()) return;
    const payload = { title: form.title, description: form.description, role: form.role, requiredSkillIds: form.requiredSkills.map((skill) => skill.id), preferredSkillIds: form.preferredSkills.map((skill) => skill.id), commitment: form.commitment || null };
    try { if (editing) await api.patch(`/team-openings/${editing}`, payload); else await api.post(`/teams/${team.id}/openings`, payload); toast.success(editing ? "Opening updated" : "Opening created"); reset(); await load(); }
    catch (error) { await fail(error); } finally { end(); }
  };
  const edit = (opening) => { setEditing(opening.id); setForm({ title: opening.title, description: opening.description || "", role: opening.role, requiredSkills: opening.required_skills, preferredSkills: opening.preferred_skills, commitment: opening.commitment || "" }); };
  const close = async (opening) => { if (!begin()) return; try { await api.post(`/team-openings/${opening.id}/close`); toast.success("Opening closed"); await load(); } catch (error) { await fail(error); } finally { end(); } };
  const findCandidates = async (opening) => { if (!begin()) return; try { const response = await api.get(`/team-openings/${opening.id}/candidates`, { params: { limit: 30 } }); setCandidates((current) => ({ ...current, [opening.id]: response.data.data || [] })); } catch (error) { await fail(error); } finally { end(); } };
  const invite = async (person) => { if (!begin()) return; try { await api.post(`/teams/${team.id}/invitations`, { userId: person.id, message: "Your profile matches an open role on our Team." }); toast.success("Team invitation sent"); } catch (error) { await fail(error); } finally { end(); } };
  return <div className="space-y-4">{openings.error && <div className="market-error"><p role="alert">{openings.error}</p><button type="button" className="market-button" onClick={load}>Try again</button></div>}<form onSubmit={submit} className="space-y-3"><div className="flex items-center justify-between gap-3"><h3 className="text-sm font-medium">{editing ? "Edit opening" : "Create an opening"}</h3>{editing ? <button type="button" onClick={reset} className="team-icon-button" aria-label="Cancel editing"><X className="h-4 w-4" /></button> : null}</div><div className="mt-4 grid gap-4 sm:grid-cols-2"><label><span className="team-label">Title</span><input required minLength={3} maxLength={120} value={form.title} onChange={(event) => set("title", event.target.value)} className="team-input" placeholder="Backend collaborator" /></label><label><span className="team-label">Role</span><select value={form.role} onChange={(event) => set("role", event.target.value)} className="team-input">{Object.entries(ROLE_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label><label className="sm:col-span-2"><span className="team-label">Description</span><textarea maxLength={2000} value={form.description} onChange={(event) => set("description", event.target.value)} className="team-input min-h-24 resize-y" /></label><div><ProjectSkillPicker value={form.requiredSkills} onChange={(skills) => set("requiredSkills", skills.slice(0, 8))} /><p className="mt-1 text-xs text-[var(--market-muted)]">Required skills</p></div><div><ProjectSkillPicker value={form.preferredSkills} onChange={(skills) => set("preferredSkills", skills.slice(0, 8))} /><p className="mt-1 text-xs text-[var(--market-muted)]">Preferred skills</p></div><label><span className="team-label">Commitment</span><select value={form.commitment} onChange={(event) => set("commitment", event.target.value)} className="team-input"><option value="">Not specified</option>{Object.entries(COMMITMENT_LABELS).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label></div><div className="mt-5 flex justify-end"><button disabled={busy} className="team-button-primary">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />} {editing ? "Save opening" : "Publish opening"}</button></div></form><div className="space-y-4">{items.map((opening) => <article key={opening.id} className="border-t border-[#303647] py-3"><div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-medium">{opening.title}</h3><span className="team-chip capitalize">{opening.status}</span></div><p className="mt-2 text-sm text-[#d0d6e0]">{labelFor(opening.role)}</p><p className="mt-2 text-xs text-[var(--market-muted)]">{opening.interested_count} expressions of interest</p></div>{opening.status === "open" ? <div className="flex flex-wrap gap-2"><button disabled={busy} onClick={() => edit(opening)} className="team-button-secondary"><Edit3 className="h-4 w-4" /> Edit</button><button disabled={busy} onClick={() => close(opening)} className="team-button-secondary"><X className="h-4 w-4" /> Close</button><button disabled={busy} onClick={() => findCandidates(opening)} className="team-button-primary"><Search className="h-4 w-4" /> Find candidates</button></div> : null}</div><div className="mt-4 grid gap-3 sm:grid-cols-2"><Skills label="Required" items={opening.required_skills} /><Skills label="Preferred" items={opening.preferred_skills} /></div>{candidates[opening.id] ? <div className="mt-5 border-t border-[#23252a] pt-5"><h4 className="text-sm font-medium">Eligible candidates</h4><p className="mt-1 text-xs text-[var(--market-muted)]">Every result matches all required skills and the preferred role. No score is calculated.</p><div className="mt-4 space-y-3">{candidates[opening.id].length ? candidates[opening.id].map((person) => <div key={person.id} className="team-row-card"><div><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium">{person.display_name}</span><span className="team-chip">{AVAILABILITY_LABELS[person.availability]}</span>{person.opening_interest ? <span className="team-chip text-[#b7bdf8]">Interest: {person.opening_interest.status}</span> : null}</div><p className="mt-1 text-xs text-[var(--market-muted)]">@{person.username} · {person.published_project_count} published projects</p><p className="mt-2 text-xs text-[#8a8f98]">Matches {person.match_context.matched_skills.map((skill) => skill.name).join(" · ") || labelFor(person.preferred_roles[0])}</p></div><button disabled={busy} onClick={() => invite(person)} className="team-button-primary"><Send className="h-4 w-4" /> Invite</button></div>) : <p className="text-sm text-[var(--market-muted)]">No discoverable non-members match every requirement.</p>}</div></div> : null}</article>)}{!items.length ? <div className="rounded-xl border border-dashed border-[#34343a] p-8 text-center"><BriefcaseBusiness className="mx-auto h-5 w-5 text-[var(--market-muted)]" /><p className="mt-3 text-sm text-[#8a8f98]">No Team openings yet.</p></div> : null}</div></div>;
};

const Skills = ({ label, items }) => <div><p className="text-xs text-[var(--market-muted)]">{label}</p><div className="mt-2 flex flex-wrap gap-2">{items.length ? items.map((skill) => <span key={skill.id} className="team-chip">{skill.name}</span>) : <span className="text-xs text-[var(--market-muted)]">None specified</span>}</div></div>;

export default TeamOpeningsManager;
