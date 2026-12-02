import { useEffect, useMemo, useRef, useState } from "react";
import { ExternalLink, Pencil, Plus } from "lucide-react";
import { Link } from "react-router-dom";
import Dialog from "../components/common/Dialog";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import SkillPicker from "../components/profile/SkillPicker";
import { ShareLinkButton } from "../components/profile/PortfolioLayout";
import {
  ProfilePanel, ProfileField, UsernameField, PrivacyFields, CollaborationFields,
  loadProfile, availabilityLabels, commitmentLabels, profileLabel,
} from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { apiError } from "../utils/marketplace";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";
import { toEditableProfile, changeProfileField, skillsPayload } from "../utils/profile";

const emptyEducation = { institution: "", degreeCourse: "", fieldOfStudy: "", startYear: "", endYear: "", currentlyStudying: false, description: "", position: 0 };
const profileOptions = { keepData: true, keepOnError: true, fallback: "Your profile could not be loaded." };
const links = { avatarUrl: "Avatar URL", githubUrl: "GitHub URL", linkedinUrl: "LinkedIn URL", portfolioUrl: "Portfolio URL" };

export default function ProfessionalProfile() {
  const { user, updateUser } = useAuth();
  return <ProfileEditor key={user?.id} user={user} updateUser={updateUser} />;
}

function ProfileEditor({ user, updateUser }) {
  const resource = useWorkspaceLoader(loadProfile, profileOptions);
  const bundle = resource.data;
  const saved = useMemo(() => bundle && toEditableProfile(bundle), [bundle]);
  const [draft, setDraft] = useState(null);
  const [skillDraft, setSkillDraft] = useState(null);
  const [education, setEducation] = useState(null);
  const [removeEducation, setRemoveEducation] = useState(null);
  const [busy, setBusy] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [preview, setPreview] = useState(false);
  const lock = useRef(false);
  const firstField = useRef(null);
  const form = draft || saved;
  const skills = skillDraft || bundle?.skills || [];
  const dirty = Boolean(draft && (JSON.stringify(draft) !== JSON.stringify(saved)
    || JSON.stringify(skills) !== JSON.stringify(bundle?.skills || [])));
  const editing = !!draft;
  useEffect(() => { if (editing) firstField.current?.querySelector("input")?.focus(); }, [editing]);
  useEffect(() => {
    if (!dirty) return undefined;
    const beforeUnload = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", beforeUnload);
    return () => window.removeEventListener("beforeunload", beforeUnload);
  }, [dirty]);
  const change = (name, value) => setDraft((current) => changeProfileField(current, name, value));
  const start = (action) => {
    if (lock.current) return false;
    lock.current = true;
    setBusy(action); setNotice(""); setError("");
    return true;
  };
  const finish = () => { lock.current = false; setBusy(""); };
  const clearIfDenied = async (requestError) => {
    if (![401, 403, 404].includes(requestError.response?.status)) return false;
    setDraft(null); setSkillDraft(null); setEducation(null); setRemoveEducation(null); setPreview(false);
    await resource.refresh({ discard: true });
    return true;
  };
  async function save(event) {
    event.preventDefault();
    if (!start("profile")) return;
    let profileSaved = false;
    try {
      if (JSON.stringify(draft) !== JSON.stringify(saved)) {
        const { data } = await api.put("/profile", changeProfileField(draft, "discoverable", draft.discoverable));
        profileSaved = true;
        const next = toEditableProfile(data.data);
        if (user) updateUser({ ...user, profile: { ...user.profile, firstName: next.firstName, lastName: next.lastName, location: next.location, avatar: next.avatarUrl } });
        setDraft(next);
      }
      if (JSON.stringify(skills) !== JSON.stringify(bundle.skills || [])) await api.put("/profile/skills", skillsPayload(skills));
      await resource.refresh();
      setDraft(null); setSkillDraft(null); setNotice("Profile saved.");
    } catch (requestError) {
      const accessLost = await clearIfDenied(requestError);
      if (profileSaved && !accessLost) await resource.refresh();
      setError(`${profileSaved ? "Profile details saved. " : ""}${apiError(requestError, profileSaved ? "Your skill changes could not be saved." : "Your profile could not be saved.")}`);
    } finally { finish(); }
  }
  async function persistEducation(event) {
    event.preventDefault();
    if (!start("education")) return;
    const { id, ...fields } = education;
    const payload = { ...fields, startYear: Number(fields.startYear), endYear: fields.currentlyStudying || !fields.endYear ? null : Number(fields.endYear) };
    try {
      if (id) await api.put(`/profile/education/${encodeURIComponent(id)}`, payload);
      else await api.post("/profile/education", payload);
      setEducation(null); await resource.refresh(); setNotice("Education saved.");
    } catch (requestError) { await clearIfDenied(requestError); setError(apiError(requestError, "Education could not be saved.")); }
    finally { finish(); }
  }
  async function deleteEducation() {
    if (!start("remove")) return;
    try {
      await api.delete(`/profile/education/${encodeURIComponent(removeEducation.id)}`);
      setRemoveEducation(null); await resource.refresh(); setNotice("Education removed.");
    } catch (requestError) { await clearIfDenied(requestError); setError(apiError(requestError, "Education could not be removed.")); }
    finally { finish(); }
  }
  const closeEducation = () => { if (!lock.current) { setEducation(null); setError(""); } };
  const closeRemove = () => { if (!lock.current) { setRemoveEducation(null); setError(""); } };

  if (!form) return <main className="market-dashboard collab-page identity-page">
    <header className="market-heading"><h1>Professional profile</h1></header>
    {resource.error ? <><p role="alert">{resource.error}</p><button className="team-button-secondary" onClick={() => resource.refresh()}>Try again</button></> : <p role="status">Loading your profile…</p>}
  </main>;
  const publicUrl = saved?.visibility === "public" && saved.username ? `/u/${encodeURIComponent(saved.username)}` : null;
  const completion = bundle?.completeness;
  const avatar = safeHttpsUrl(saved?.avatarUrl);
  const initials = `${saved?.firstName?.[0] || ""}${saved?.lastName?.[0] || ""}`.toUpperCase();
  const savedLinks = Object.entries(links).filter(([name]) => name !== "avatarUrl").map(([name, label]) => [label.replace(" URL", ""), safeHttpsUrl(saved?.[name])]).filter(([, href]) => href);
  return <main className="market-dashboard collab-page identity-page">
    <header className="market-heading">
      <div><h1>Professional profile</h1><p>Manage the identity, skills and links people can see on your portfolio.</p></div>
      <div className="market-heading-actions">
        {publicUrl && <Link className="team-button-secondary" to={publicUrl} target="_blank" rel="noreferrer">View public profile <ExternalLink size={14} aria-hidden="true" /></Link>}
        {!draft && <button className="team-button-primary" onClick={() => setDraft({ ...saved })}><Pencil size={15} aria-hidden="true" /> Edit profile</button>}
      </div>
    </header>
    <div className="identity-status" role="status">{notice}</div>
    {resource.error && <p role="alert" className="identity-error">{resource.error} <button onClick={() => resource.refresh()} className="team-button-secondary">Try again</button></p>}
    {error && !education && !removeEducation && <p role="alert" className="identity-error">{error}</p>}
    <div className="identity-editor-preview">
      <div className="identity-stack">
        {draft ? <form id="edit-profile" className="identity-stack" onSubmit={save}>
          <fieldset disabled={!!busy} className="identity-stack identity-fieldset">
            <ProfilePanel title="Identity">
              <div className="identity-fields" ref={firstField}>
                <ProfileField label="First name" value={form.firstName} maxLength={50} onChange={(value) => change("firstName", value)} />
                <ProfileField label="Last name" value={form.lastName} maxLength={50} onChange={(value) => change("lastName", value)} />
                <UsernameField value={form.username} original={saved?.username} onChange={(value) => change("username", value)} />
                <ProfileField label="Headline" value={form.headline} maxLength={120} onChange={(value) => change("headline", value)} />
                <ProfileField label="Bio" multiline rows={4} maxLength={2000} className="identity-wide" value={form.bio} onChange={(value) => change("bio", value)} />
                <ProfileField label="Location" maxLength={120} value={form.location} onChange={(value) => change("location", value)} />
                <ProfileField label="Timezone" maxLength={80} value={form.timezone} placeholder="Asia/Kolkata" onChange={(value) => change("timezone", value)} />
              </div>
            </ProfilePanel>
            <ProfilePanel title="Collaboration"><CollaborationFields form={form} onChange={change} /></ProfilePanel>
            <ProfilePanel title="Skills" description="Proficiency is self-reported. Evidence appears separately on your public profile."><SkillPicker value={skills} onChange={setSkillDraft} disabled={!!busy} /></ProfilePanel>
            <ProfilePanel title="Links"><div className="identity-fields">{Object.entries(links).map(([name, label]) => <ProfileField key={name} label={label} type="url" placeholder="https://" value={form[name]} onChange={(value) => change(name, value)} />)}</div></ProfilePanel>
            <ProfilePanel title="Privacy"><PrivacyFields form={form} onChange={change} /></ProfilePanel>
          </fieldset>
          <div className="identity-actions">
            <button className="team-button-primary" disabled={!dirty || !!busy} type="submit">{busy === "profile" ? "Saving…" : "Save profile"}</button>
            <button className="team-button-secondary" disabled={!!busy} type="button" onClick={() => { setDraft(null); setSkillDraft(null); setError(""); }}>{dirty ? "Discard changes" : "Close editor"}</button>
            {dirty && <span className="identity-section-copy">Unsaved changes</span>}
          </div>
        </form> : <>
          <ProfilePanel title="Identity"><div className="collab-record-title identity-account">
            {avatar ? <img src={avatar} alt="" className="collab-avatar" width="52" height="52" referrerPolicy="no-referrer" /> : <span className="collab-avatar" aria-hidden="true">{initials}</span>}
            <div><h3>{`${form.firstName} ${form.lastName}`.trim() || "Your profile"}</h3>{form.username && <p className="collab-muted">@{form.username}</p>}</div></div>
            {form.headline && <p className="identity-headline">{form.headline}</p>}
            <p className="identity-wrap">{form.bio || "Add a short bio so people can understand your work."}</p>
            {(form.location || form.timezone) && <p className="identity-meta">{[form.location, form.timezone].filter(Boolean).join(" · ")}</p>}
          </ProfilePanel>
          <ProfilePanel title="Collaboration">
            <p>{availabilityLabels[form.availability]} · {commitmentLabels[form.collaborationCommitment]}</p>
            {!!form.preferredRoles?.length && <p className="identity-meta">{form.preferredRoles.map(profileLabel).join(" · ")}</p>}
            {!!form.interests?.length && <p className="identity-meta">{form.interests.map(profileLabel).join(" · ")}</p>}
          </ProfilePanel>
          <ProfilePanel title="Skills" description="Self-reported proficiency">
            {skills.length ? <ul className="identity-inline-list">{[...skills].sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary)).map((skill) =>
              <li key={skill.id}>{skill.name} <span>{skill.proficiency}{skill.isPrimary ? " · Primary" : ""}</span></li>)}</ul> : <p>No skills added.</p>}
          </ProfilePanel>
        </>}
        <ProfilePanel title="Education" actions={<button className="team-button-secondary" type="button" disabled={!!busy} onClick={() => setEducation({ ...emptyEducation })}><Plus size={15} aria-hidden="true" /> Add education</button>}>
          {bundle?.education?.length ? <ul className="identity-records">{bundle.education.map((item) => <li key={item.id} className="identity-record-detail">
            <strong>{item.degreeCourse}</strong><p>{item.institution}{item.fieldOfStudy ? `, ${item.fieldOfStudy}` : ""}</p>
            <p className="identity-section-copy">{item.startYear}{item.currentlyStudying ? " – Present" : item.endYear ? ` – ${item.endYear}` : ""}</p>
            {item.description && <p className="identity-wrap">{item.description}</p>}
            <div className="identity-actions"><button type="button" className="team-button-secondary" onClick={() => setEducation(item)} disabled={!!busy} aria-label={`Edit ${item.degreeCourse}`}>Edit</button><button type="button" className="team-button-secondary" onClick={() => setRemoveEducation(item)} disabled={!!busy} aria-label={`Remove ${item.degreeCourse}`}>Remove</button></div>
          </li>)}</ul> : <p className="identity-section-copy">No education entries yet.</p>}
        </ProfilePanel>
      </div>
      <aside className="identity-stack">
        {completion && <ProfilePanel title="Profile progress"><div className="identity-stat">
          <strong>{completion.percentage}% complete</strong><progress aria-label="Profile completeness" max="100" value={completion.percentage} />
          {!!completion.missing?.length && <p>Still to add: {completion.missing.map((item) => item.replaceAll("_", " ")).join(", ")}.</p>}
        </div>{!form.onboardingCompleted && user?.role === "freelancer" && <Link className="market-section-link" to="/profile/onboarding">Continue guided setup</Link>}</ProfilePanel>}
        <ProfilePanel title="Public portfolio">
          <div className="identity-stack">
            <p>{saved?.visibility === "public" ? "Public profile" : "Private profile"} · {saved?.discoverable ? "Listed in discovery" : "Hidden from discovery"}</p>
            {publicUrl && <ShareLinkButton path={publicUrl} />}
            <Link to="/contributions" className="market-section-link">Review contribution evidence</Link>
            <button type="button" className="team-button-secondary" onClick={() => setPreview(true)}>Preview identity</button>
          </div>
        </ProfilePanel>
        {!editing && <ProfilePanel title="Professional links">{savedLinks.length ? <ul className="identity-inline-list">{savedLinks.map(([label, href]) =>
          <li key={label}><a className="market-section-link" href={href} target="_blank" rel="noreferrer">{label} ↗</a></li>)}</ul> : <p className="identity-section-copy">No professional links added.</p>}</ProfilePanel>}
      </aside>
    </div>
    {education && <EducationDialog value={education} onChange={setEducation} onClose={closeEducation} onSubmit={persistEducation} busy={!!busy} error={error} />}
    {removeEducation && <ConfirmActionDialog title="Remove education?" error={error} description={`Remove ${removeEducation.degreeCourse} from your profile.`} confirmLabel="Remove" destructive busy={!!busy} onClose={closeRemove} onConfirm={deleteEducation} />}
    {preview && <Dialog titleId="identity-preview" onClose={() => setPreview(false)} panelClassName="collab-dialog identity-modal max-w-lg">
      <div className="identity-stack"><h2 id="identity-preview">Identity preview</h2>
        <p className="identity-section-copy">{editing ? "Previewing your edits. Save to update your profile." : "Previewing your saved identity."}</p>
        <div className="portfolio-preview"><div className="portfolio-page"><p className="portfolio-kicker">{form.username && `@${form.username}`}</p>
          <h3 className="portfolio-lead">{form.firstName} {form.lastName}</h3>{form.headline && <p>{form.headline}</p>}{form.bio && <p className="portfolio-copy">{form.bio}</p>}</div></div>
        <button type="button" className="team-button-secondary" onClick={() => setPreview(false)}>Close preview</button>
      </div>
    </Dialog>}
  </main>;
}

function EducationDialog({ value, onChange, onClose, onSubmit, busy, error }) {
  const change = (name, next) => onChange({ ...value, [name]: next });
  return <Dialog titleId="education-title" onClose={onClose} panelClassName="collab-dialog identity-modal max-w-xl">
    <form className="identity-stack" onSubmit={onSubmit}>
      <h2 id="education-title">{value.id ? "Edit education" : "Add education"}</h2>
      <fieldset className="identity-fields identity-fieldset" disabled={busy}>
        <ProfileField required label="Institution" value={value.institution} onChange={(next) => change("institution", next)} maxLength={160} />
        <ProfileField required label="Degree or course" value={value.degreeCourse} onChange={(next) => change("degreeCourse", next)} maxLength={160} />
        <ProfileField label="Field of study" className="identity-wide" value={value.fieldOfStudy} onChange={(next) => change("fieldOfStudy", next)} maxLength={160} />
        <ProfileField label="Start year" required type="number" min="1900" max="2100" value={value.startYear} onChange={(next) => change("startYear", next)} />
        <ProfileField label="End year" type="number" min={value.startYear || 1900} max="2100" disabled={value.currentlyStudying} value={value.endYear} onChange={(next) => change("endYear", next)} />
        <label className="identity-check identity-wide"><input type="checkbox" checked={value.currentlyStudying} onChange={(event) => change("currentlyStudying", event.target.checked)} /> I currently study here</label>
        <ProfileField label="Description" className="identity-wide" multiline rows={3} value={value.description} onChange={(next) => change("description", next)} maxLength={800} />
      </fieldset>
      {error && <p className="identity-error" role="alert">{error}</p>}
      <div className="identity-actions"><button type="submit" className="team-button-primary" disabled={busy}>{busy ? "Saving…" : "Save education"}</button><button type="button" className="team-button-secondary" onClick={onClose} disabled={busy}>Cancel</button></div>
    </form>
  </Dialog>;
}
