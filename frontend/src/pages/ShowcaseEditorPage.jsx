import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useParams } from "react-router-dom";
import ConfirmActionDialog from "../components/teams/ConfirmActionDialog";
import { ProfileField, ProfilePanel } from "../components/profile/ProfileFields";
import ShowcaseNarrative from "../components/proof/ShowcaseNarrative";
import { EvidenceStatus } from "../components/proof/EvidenceRecord";
import "../components/profile/identity.css";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { apiError } from "../utils/marketplace";
import { projectShowcaseEvidencePreview } from "../utils/showcasePreview";
import { evidenceTypeLabel } from "../utils/proof";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

const required = { headline: 180, summary: 1000, problem: 3000, solution: 3000, outcome: 3000 };
const statuses = { draft: "Draft", published: "Published", unpublished: "Unpublished" };
const fieldLabel = (key) => key[0].toUpperCase() + key.slice(1);
const empty = { headline: "", summary: "", problem: "", solution: "", outcome: "", featuredSkills: "", heroImageUrl: "", featuredEvidenceIds: [] };
const editable = (show) => show ? {
  ...Object.fromEntries(Object.keys(required).map((key) => [key, show[key] || ""])),
  featuredSkills: (show.featured_skills || []).join(", "), heroImageUrl: show.hero_image_url || "", featuredEvidenceIds: show.featured_evidence_ids || [],
} : empty;

export default function ShowcaseEditorPage() {
  const { teamSlug, projectSlug } = useParams();
  const { user } = useAuth();
  const slugPath = `${encodeURIComponent(teamSlug)}/${encodeURIComponent(projectSlug)}`;
  return <ShowcaseEditor key={`${user?.id}/${slugPath}`} slugPath={slugPath} />;
}

function ShowcaseEditor({ slugPath }) {
  const load = useCallback(async (signal) => {
    const { data: projectResponse } = await api.get(`/projects/by-slug/${slugPath}`, { signal });
    const project = projectResponse.data;
    if (!project.viewer_permissions?.manage_showcase) return { forbidden: true };
    const base = `/projects/${encodeURIComponent(project.id)}`;
    const [showcase, contributions] = await Promise.all([
      api.get(`${base}/showcase`, { signal }), api.get(`${base}/contributions`, { params: { limit: 100 }, signal }),
    ]);
    return { project, base, showcase: showcase.data.data, evidence: contributions.data.data || [], total: contributions.data.meta?.total };
  }, [slugPath]);
  const resource = useWorkspaceLoader(load, { keepData: true, keepOnError: true, fallback: "The showcase editor could not be loaded." });
  const [savedOverride, setSavedOverride] = useState(null);
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const [conflict, setConflict] = useState(false);
  const lock = useRef(false);
  const saved = savedOverride || resource.data?.showcase;
  const form = draft || editable(saved);
  const dirty = !!draft && JSON.stringify(draft) !== JSON.stringify(editable(saved));
  useEffect(() => {
    if (!dirty) return undefined;
    const protect = (event) => { event.preventDefault(); event.returnValue = true; };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [dirty]);
  const project = resource.data?.project;
  const evidence = resource.data?.evidence || [];
  const status = saved?.status || "draft";
  const published = status === "published";
  const publicPath = `/showcase/${slugPath}`;
  const skills = form.featuredSkills.split(",").map((item) => item.trim()).filter(Boolean);
  const change = (key, value) => setDraft((current) => ({ ...(current || editable(saved)), [key]: value }));
  const toggle = (id) => change("featuredEvidenceIds", form.featuredEvidenceIds.includes(id)
    ? form.featuredEvidenceIds.filter((item) => item !== id)
    : [...form.featuredEvidenceIds, id].slice(0, 12));

  let publishBlocker = Object.keys(required).some((key) => !form[key].trim()) ? "Add a headline, summary, problem, solution and outcome to publish." : "";
  if (project?.status && project.status !== "completed") publishBlocker = "Complete the project before publishing.";
  else if ((project?.visibility && project.visibility !== "public") || (project?.team?.visibility && project.team.visibility !== "public")) publishBlocker = "Set the team and project to public before publishing.";

  const evidenceById = new Map(evidence.map((item) => [item.id, item]));
  const previewEvidence = projectShowcaseEvidencePreview(form.featuredEvidenceIds, evidenceById);

  function ask(action) { setError(""); setNotice(""); setConfirmation(action); }
  async function run(action) {
    if (lock.current || (conflict && action !== "reload")) return;
    lock.current = true;
    setBusy(action); setError(""); setNotice("");
    let wroteDraft = false;
    try {
      if (action === "reload") {
        const result = await resource.refresh();
        if (result) {
          setSavedOverride(null); setDraft(null); setConflict(false); setConfirmation("");
          setNotice("Latest showcase loaded.");
        } else setError("The latest showcase could not be loaded. Your edits are still here.");
        return;
      }
      const endpoint = `${resource.data.base}/showcase`;
      if (action === "unpublish") {
        const response = await api.post(`${endpoint}/unpublish`, { revision: saved.revision });
        setSavedOverride(response.data.data); setNotice("Showcase unpublished.");
      } else {
        if (skills.length > 12) { setError("Choose up to 12 featured skills."); return; }
        if (form.heroImageUrl && !safeHttpsUrl(form.heroImageUrl)) { setError("Enter an HTTPS hero image URL."); return; }
        const revision = saved?.revision ?? 0;
        let show = saved;
        if (action === "save" || dirty || !saved) {
          const response = await api.put(endpoint, { ...form, featuredSkills: skills, heroImageUrl: form.heroImageUrl || null, revision });
          show = response.data.data;
          wroteDraft = true;
          setSavedOverride(show); setDraft(null);
        }
        if (action === "publish") {
          const response = await api.post(`${endpoint}/publish`, { revision: show.revision });
          setSavedOverride(response.data.data); setNotice("Showcase published.");
        } else setNotice(published ? "Live showcase updated." : "Draft saved.");
      }
      setConfirmation("");
    } catch (requestError) {
      if (requestError.response?.status === 409) { setConflict(true); setConfirmation(""); }
      if ([401, 403, 404].includes(requestError.response?.status)) {
        setConfirmation(""); setSavedOverride(null); setDraft(null);
        await resource.refresh({ discard: true });
      }
      setError(`${wroteDraft && action === "publish" ? "Draft saved. " : ""}${apiError(requestError, "The showcase could not be updated.")}`);
    } finally { lock.current = false; setBusy(""); }
  }

  const denied = resource.data?.forbidden || resource.status === 401 || resource.status === 403 || resource.status === 404;
  const submit = (event) => { event.preventDefault(); if (published) ask("save"); else run("save"); };
  const confirmText = {
    save: ["Update live showcase?", "Saving will update the public showcase immediately.", "Update showcase"],
    publish: ["Publish showcase?", "The case study and eligible featured evidence will be available at the public link.", "Publish showcase"],
    unpublish: ["Unpublish showcase?", "The public link will become unavailable. Your draft and project stay in the workspace.", "Unpublish showcase"],
    reload: ["Load latest showcase?", "Loading the latest version discards the edits currently in this editor.", "Load latest"],
  }[confirmation];
  return <main className="market-dashboard collab-page identity-page">
    <Link to={`/teams/${slugPath}/settings`} className="market-section-link">Project settings</Link>
    <header className="market-heading"><div><h1>Project showcase</h1><p>{project ? `${project.name} · ${statuses[status]}` : "Manage a public case study."}</p></div>
      {project && <div className="market-heading-actions">
        <a href="#showcase-preview" className="team-button-secondary">Preview draft</a>
        {published && <Link to={publicPath} target="_blank" rel="noreferrer" className="team-button-secondary">View live showcase</Link>}
        {published ? <button type="button" className="team-button-secondary" disabled={!!busy || conflict} onClick={() => ask("unpublish")}>Unpublish</button>
          : <button type="button" className="team-button-primary" disabled={!!busy || conflict || !!publishBlocker} onClick={() => ask("publish")}>Publish</button>}
      </div>}
    </header>
    <div className="identity-status" role="status">{notice}</div>
    {!confirmation && error && <p className="identity-error" role="alert">{error}</p>}
    {conflict && <div className="identity-actions"><p>The showcase changed elsewhere. Load the latest revision before writing again.</p><button type="button" className="team-button-secondary" onClick={() => ask("reload")}>Load latest revision</button></div>}
    {denied ? <p role="alert" className="identity-error">This showcase editor is unavailable to your account.</p>
      : !project ? (resource.error ? <div className="identity-actions"><p role="alert">{resource.error}</p><button type="button" className="team-button-secondary" onClick={() => resource.refresh()}>Try again</button></div>
        : <p role="status">Loading showcase workspace…</p>)
      : <>
        {!published && publishBlocker && <p className="identity-section-copy">{publishBlocker}</p>}
        <div className="identity-editor-preview">
          <form onSubmit={submit} className="identity-stack">
            <fieldset className="identity-fieldset identity-stack" disabled={!!busy}>
              <ProfilePanel title="Overview"><div className="identity-stack">
                <ProfileField label="Headline" value={form.headline} maxLength={required.headline} onChange={(value) => change("headline", value)} />
                <ProfileField label="Summary" multiline rows={3} value={form.summary} maxLength={required.summary} onChange={(value) => change("summary", value)} />
              </div></ProfilePanel>
              <ProfilePanel title="Case study"><div className="identity-stack">
                {["problem", "solution", "outcome"].map((key) => <ProfileField key={key} label={fieldLabel(key)} multiline rows={3} value={form[key]} maxLength={required[key]} onChange={(value) => change(key, value)} />)}
              </div></ProfilePanel>
              <ProfilePanel title="Skills and media"><div className="identity-stack">
                <ProfileField label="Featured skills" hint="Separate up to 12 skills with commas." value={form.featuredSkills} onChange={(value) => change("featuredSkills", value)} />
                <ProfileField label="Hero image URL" type="url" placeholder="https://" value={form.heroImageUrl} onChange={(value) => change("heroImageUrl", value)} />
              </div></ProfilePanel>
              <ProfilePanel title="Featured evidence" description={`${form.featuredEvidenceIds.length}/12 selected. Eligible records are shown using public-safe details.`}>
                {resource.data.total > evidence.length && <p className="identity-section-copy">Showing the latest {evidence.length} of {resource.data.total} active records.</p>}
                {form.featuredEvidenceIds.filter((id) => !evidenceById.has(id)).map((id, index) => <label key={id} className="identity-check identity-evidence-choice">
                  <input type="checkbox" checked onChange={() => toggle(id)} /><span>Selected record {index + 1} outside this list<small>Clear the checkbox to remove it from the selection.</small></span>
                </label>)}
                {evidence.length ? <div className="identity-evidence-choices">{evidence.map((item) => {
                  const selected = form.featuredEvidenceIds.includes(item.id);
                  return <label key={item.id} className="identity-check identity-evidence-choice"><input type="checkbox" checked={selected} disabled={!selected && form.featuredEvidenceIds.length >= 12} onChange={() => toggle(item.id)} />
                    <span className="identity-wrap">{item.title}<small>{evidenceTypeLabel(item.type)} · <EvidenceStatus verification={item.verification} />{!item.public_safe && " · Not public-safe"}</small></span>
                  </label>;
                })}</div> : <p className="identity-section-copy">No active evidence is available.</p>}
              </ProfilePanel>
            </fieldset>
            <div className="identity-actions">
              <button type="submit" className="team-button-primary" disabled={!!busy || conflict || !dirty}>{busy === "save" ? "Saving…" : published ? "Update showcase" : "Save draft"}</button>
              {dirty && <button type="button" className="team-button-secondary" disabled={!!busy} onClick={() => { setDraft(null); setError(""); }}>Discard edits</button>}
            </div>
          </form>
          <section className="portfolio-preview" id="showcase-preview" tabIndex="-1">
            <header><h2>Public preview</h2><p className="portfolio-kicker">Previewing this draft. Publication applies the project’s visibility and contributor permissions.</p></header>
            <div className="portfolio-page"><ShowcaseNarrative preview data={{
              project, team: project.team, showcase: { ...form, featured_skills: skills, hero_image_url: form.heroImageUrl }, featured_evidence: previewEvidence,
            }} /></div>
          </section>
        </div>
      </>}
    {confirmText && <ConfirmActionDialog title={confirmText[0]} error={error} description={confirmText[1]} confirmLabel={confirmText[2]} destructive={["unpublish", "reload"].includes(confirmation)} busy={!!busy}
      onClose={() => { if (!lock.current) { setConfirmation(""); setError(""); } }} onConfirm={() => run(confirmation)} />}
  </main>;
}
