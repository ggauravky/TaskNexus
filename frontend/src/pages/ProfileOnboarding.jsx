import { useEffect, useRef, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import SkillPicker from "../components/profile/SkillPicker";
import {
  ProfilePanel, ProfileField, UsernameField, CollaborationFields, PrivacyFields,
  loadProfile,
} from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { apiError } from "../utils/marketplace";
import { toEditableProfile, changeProfileField, skillsPayload } from "../utils/profile";

const steps = ["Identity", "Practice", "Skills", "Preferences"];

export default function ProfileOnboarding() {
  const { user } = useAuth();
  const navigate = useNavigate();
  useEffect(() => {
    if (user?.role === "client") navigate("/client/dashboard", { replace: true });
  }, [navigate, user?.role]);
  if (!user || user.role === "client") return null;
  if (user.role !== "freelancer") return <Navigate to="/admin/dashboard" replace />;
  return <GuidedSetup key={user.id} />;
}

function GuidedSetup() {
  const navigate = useNavigate();
  const resource = useWorkspaceLoader(loadProfile, { fallback: "Guided setup could not be loaded." });
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState(null);
  const [skillDraft, setSkillDraft] = useState(null);
  const [original, setOriginal] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const lock = useRef(false);
  const heading = useRef(null);
  const saved = resource.data ? toEditableProfile(resource.data) : null;
  const form = draft || saved;
  const skills = skillDraft || resource.data?.skills || [];
  useEffect(() => { if (step > 0) heading.current?.focus(); }, [step]);
  const change = (name, value) => setDraft((current) => changeProfileField(current || saved, name, value));
  async function next(event) {
    event.preventDefault();
    if (lock.current) return;
    lock.current = true;
    setSaving(true); setError("");
    let preferencesSaved = false;
    try {
      if (step === 2) await api.put("/profile/skills", skillsPayload(skills));
      else {
        const payload = changeProfileField(form, "discoverable", form.discoverable);
        const { data } = await api.put("/profile", payload);
        setOriginal(data.data.profile.username);
        if (step === 3) {
          preferencesSaved = true;
          await api.put("/profile/onboarding", payload);
        }
      }
      if (step === 3) navigate("/freelancer/dashboard");
      else setStep(step + 1);
    } catch (requestError) {
      setError(`${preferencesSaved ? "Preferences saved. Setup is still incomplete. " : ""}${apiError(requestError, "Your entries are still here. Try again.")}`);
    } finally { lock.current = false; setSaving(false); }
  }
  return <main className="market-dashboard collab-page identity-page identity-onboarding">
    <header className="market-heading"><div><h1 ref={heading} tabIndex="-1">Set up your profile</h1><p>Each step saves your progress. You can finish later from your profile.</p></div>
      {saving ? null : <Link to="/profile" className="team-button-secondary">Exit setup</Link>}
    </header>
    <ol className="identity-steps" aria-label="Setup progress">{steps.map((label, index) => <li key={label} aria-current={index === step ? "step" : undefined}>
      <span aria-hidden="true">{index < step ? "✓" : index + 1}</span> {label}
    </li>)}</ol>
    {!form ? (resource.error ? <><p role="alert">{resource.error}</p><button className="team-button-secondary" onClick={() => resource.refresh()}>Try again</button></> : <p role="status">Loading setup…</p>) :
      <form className="identity-stack" onSubmit={next}>
        <fieldset className="identity-fieldset" disabled={saving}>
          {step === 0 && <ProfilePanel title="Your name and profile address" description="Your username is unique and becomes part of your profile link.">
            <div className="identity-fields">
              <ProfileField label="First name" value={form.firstName} maxLength={50} onChange={(value) => change("firstName", value)} />
              <ProfileField label="Last name" value={form.lastName} maxLength={50} onChange={(value) => change("lastName", value)} />
              <UsernameField required value={form.username} original={original ?? saved.username} onChange={(value) => change("username", value)} />
            </div>
          </ProfilePanel>}
          {step === 1 && <ProfilePanel title="Describe your practice" description="Give collaborators a sense of what you work on.">
            <div className="identity-fields">
              <ProfileField className="identity-wide" label="Headline" value={form.headline} maxLength={120} onChange={(value) => change("headline", value)} />
              <ProfileField className="identity-wide" label="Bio" multiline rows={5} value={form.bio} maxLength={2000} onChange={(value) => change("bio", value)} />
              <ProfileField label="Location" value={form.location} maxLength={120} onChange={(value) => change("location", value)} />
              <ProfileField label="Timezone" value={form.timezone} maxLength={80} placeholder="Asia/Kolkata" onChange={(value) => change("timezone", value)} />
            </div>
          </ProfilePanel>}
          {step === 2 && <ProfilePanel title="Choose your skills" description="Add skills from the shared catalog. Proficiency is self-reported.">
            <SkillPicker value={skills} onChange={setSkillDraft} disabled={saving} />
          </ProfilePanel>}
          {step === 3 && <div className="identity-stack">
            <ProfilePanel title="Collaboration preferences"><CollaborationFields form={form} onChange={change} /></ProfilePanel>
            <ProfilePanel title="Privacy and optional links"><div className="identity-stack">
              <PrivacyFields form={form} onChange={change} />
              <div className="identity-fields">
                <ProfileField label="GitHub URL" type="url" value={form.githubUrl} onChange={(value) => change("githubUrl", value)} />
                <ProfileField label="Portfolio URL" type="url" value={form.portfolioUrl} onChange={(value) => change("portfolioUrl", value)} />
              </div>
            </div></ProfilePanel>
          </div>}
        </fieldset>
        {error && <p className="identity-error" role="alert">{error}</p>}
        <div className="identity-actions">
          <button type="submit" className="team-button-primary" disabled={saving}>{saving ? "Saving…" : step === 3 ? "Finish setup" : "Save and continue"}</button>
          {step > 0 && <button type="button" className="team-button-secondary" disabled={saving} onClick={() => { setError(""); setStep(step - 1); }}>Back</button>}
        </div>
      </form>}
  </main>;
}
