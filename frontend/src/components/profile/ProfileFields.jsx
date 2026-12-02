import { useEffect, useId, useState } from "react";
import api from "../../services/api";
import { USERNAME, canListProfile } from "../../utils/profile";

export const availabilityLabels = { open: "Open to collaborate", limited: "Limited availability", unavailable: "Not available" };
export const commitmentLabels = { exploring: "Exploring options", few_hours: "A few hours weekly", part_time: "Part-time", full_time: "Full-time" };
const interests = "open_source startups ai_ml web_platform mobile data devops design_systems accessibility developer_tools climate_tech education data_science hackathons saas cloud cybersecurity";
const roles = "builder designer product_lead project_lead reviewer mentor researcher data_specialist frontend_developer backend_developer full_stack_developer mobile_developer ml_engineer data_analyst ui_ux_designer devops_engineer qa_engineer product";
const labelOverrides = { ai_ml: "AI and ML", saas: "SaaS", devops: "DevOps", devops_engineer: "DevOps engineer", ml_engineer: "ML engineer", ui_ux_designer: "UI/UX designer", qa_engineer: "QA engineer", full_stack_developer: "Full-stack developer" };
export const profileLabel = (value) => labelOverrides[value] || value.charAt(0).toUpperCase() + value.slice(1).replaceAll("_", " ");
export const loadProfile = (signal) => api.get("/profile", { signal }).then(({ data }) => data.data);

export function ProfilePanel({ title, description, actions, children }) {
  return <section className="market-panel identity-panel">
    <header className="identity-panel-head"><div><h2>{title}</h2>{description && <p className="identity-section-copy">{description}</p>}</div>{actions}</header>
    <div className="identity-panel-body">{children}</div>
  </section>;
}

export function ProfileField({ label, value, onChange, hint, options, multiline, className = "", ...props }) {
  const labelId = useId();
  const hintId = useId();
  const inputName = label.toLowerCase().replace(/[^a-z0-9]+/g, "-");
  const handleChange = (event) => onChange(event.target.value);
  return <label className={`identity-field ${className}`}>
    <span id={labelId}>{label}</span>
    {options ? <select className="team-input" name={inputName} aria-labelledby={labelId} aria-describedby={hint ? hintId : undefined} value={value ?? ""} onChange={handleChange} {...props}>
      {Object.entries(options).map(([key, item]) => <option key={key} value={key}>{item}</option>)}
    </select> : multiline ? <textarea className="team-input" name={inputName} aria-labelledby={labelId} aria-describedby={hint ? hintId : undefined} value={value ?? ""} onChange={handleChange} {...props} />
      : <input autoComplete="off" className="team-input" name={inputName} aria-labelledby={labelId} aria-describedby={hint ? hintId : undefined} value={value ?? ""} onChange={handleChange} {...props} />}
    {hint && <small id={hintId} className="identity-section-copy">{hint}</small>}
  </label>;
}

export function UsernameField({ value = "", original, onChange, required }) {
  const [result, setResult] = useState(null);
  const valid = Boolean(value) && USERNAME.test(value);
  useEffect(() => {
    if (!valid || value === original) return undefined;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const { data } = await api.get("/profile/username", { params: { username: value }, signal: controller.signal });
        if (!controller.signal.aborted) setResult({ value, available: data.data.available });
      } catch {
        if (!controller.signal.aborted) setResult({ value, error: true });
      }
    }, 350);
    return () => { clearTimeout(timer); controller.abort(); };
  }, [original, valid, value]);
  const message = valid && value !== original && result?.value === value
    ? result.error ? "Availability will be checked when you save."
      : result.available ? "Username available." : "That username is already taken."
    : "";
  return <div className="identity-username">
    <ProfileField label="Username" value={value} onChange={(next) => onChange(next.toLowerCase())} required={required}
      maxLength={30} pattern={"[a-z][a-z0-9_\\-]{2,29}"} autoCapitalize="none" spellCheck={false} hint="3–30 characters. Start with a letter, then use letters, numbers, underscores or hyphens." />
    {(value || message) && <span className="identity-meta">/u/{value} <span role="status">{message}</span></span>}
  </div>;
}

function Choices({ name, label, values = [], options, limit, onChange }) {
  return <fieldset className="identity-fieldset identity-wide"><legend>{label} <small>({values.length}/{limit})</small></legend>
    <div className="identity-options">{options.split(" ").map((value) => {
      const selected = values.includes(value);
      return <button type="button" key={value} className="team-button-secondary" aria-pressed={selected}
        disabled={!selected && values.length >= limit}
        onClick={() => onChange(name, selected ? values.filter((item) => item !== value) : [...values, value])}>{profileLabel(value)}</button>;
    })}</div>
  </fieldset>;
}

export function CollaborationFields({ form, onChange }) {
  return <div className="identity-fields">
    <ProfileField label="Availability" value={form.availability} options={availabilityLabels} onChange={(value) => onChange("availability", value)} />
    <ProfileField label="Time commitment" value={form.collaborationCommitment} options={commitmentLabels} onChange={(value) => onChange("collaborationCommitment", value)} />
    <Choices name="interests" label="Interests" values={form.interests} options={interests} limit={12} onChange={onChange} />
    <Choices name="preferredRoles" label="Preferred collaboration roles" values={form.preferredRoles} options={roles} limit={8} onChange={onChange} />
  </div>;
}

export function PrivacyFields({ form, onChange }) {
  return <div className="identity-stack">
    <ProfileField label="Profile visibility" value={form.visibility} onChange={(value) => onChange("visibility", value)}
      options={{ private: "Private", public: "Public" }} hint="Anyone with the link can view a public profile." />
    <label className="identity-check">
      <input type="checkbox" checked={canListProfile(form) && Boolean(form.discoverable)} disabled={!canListProfile(form)}
        onChange={(event) => onChange("discoverable", event.target.checked)} />
      <span>Appear in People Discovery<small>Members can find you in search and send collaboration requests.</small></span>
    </label>
    {!canListProfile(form) && <p className="identity-section-copy">Discovery requires a public profile and open or limited availability.</p>}
    <p className="identity-section-copy">Email, phone, account details and marketplace settings stay private. Availability here applies to collaboration.</p>
  </div>;
}
