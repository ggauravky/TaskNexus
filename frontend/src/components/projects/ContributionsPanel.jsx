import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import { apiError } from "../../utils/teams";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";
import { EvidenceStatus } from "../proof/EvidenceRecord";
import { evidenceTypeLabel, verificationLabel } from "../../utils/proof";
import { formatDate } from "../../utils/projects";
import { DashboardEmpty, DashboardMetrics, DashboardSection } from "../dashboard/DashboardWorkspace";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";

const evidenceTypes = {
  project_participation: "Participation", project_role: "Project role", project_task_completion: "Task completion",
  github_commit: "GitHub commit", github_pull_request: "GitHub pull request", external_link: "External link",
};
const verificationStates = ["internal_verified", "external_verified", "unverified"];
const emptyForm = { type: "github_commit", title: "", sourceUrl: "", summary: "" };

export default function ContributionsPanel({ project, items = [], summary = {}, onChanged }) {
  const { user } = useAuth();
  const [form, setForm] = useState(emptyForm);
  const [busy, setBusy] = useState("");
  const [remove, setRemove] = useState(null);
  const pending = useRef(false);
  const close = useCallback(() => { if (!pending.current) setRemove(null); }, []);
  const ownParticipant = project.participants?.find((item) => item.user_id === user?.id);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  async function run(key, request, message, after) {
    if (pending.current) return;
    pending.current = true;
    setBusy(key);
    try {
      await request();
      toast.success(message);
      after?.();
      await onChanged();
    } catch (error) {
      toast.error(apiError(error));
      if ([403, 404].includes(error.response?.status)) {
        setRemove(null);
        await onChanged();
      }
    } finally { pending.current = false; setBusy(""); }
  }

  return <div className="collab-stack">
    <DashboardSection title="Project contributions" action={ownParticipant && (
      <button type="button" className="market-button" disabled={Boolean(busy)} aria-pressed={ownParticipant.show_on_profile}
        onClick={() => run("profile", () => api.patch(`/projects/${project.id}/profile-visibility`, { showOnProfile: !ownParticipant.show_on_profile }), "Profile visibility updated")}>
        {ownParticipant.show_on_profile ? "Shown on profile" : "Show published project on profile"}
      </button>
    )}>
      <DashboardMetrics items={verificationStates.map((key) => [verificationLabel(key), summary.by_verification?.[key]])} />
      {items.length ? <ul className="collab-list">{items.map((item) => {
        const source = safeHttpsUrl(item.source_url);
        const own = item.user_id === user?.id && item.origin === "user";
        return <li key={item.id} className="collab-section-body">
          <div className="collab-member-line">
            <div><h3 className="font-semibold break-words">{item.title}</h3><p className="collab-muted">
              {evidenceTypeLabel(item.type)}{item.participant?.display_name ? " · " + item.participant.display_name : ""}{item.occurred_at ? " · " + formatDate(item.occurred_at) : ""}
            </p></div>
            <span className="collab-status"><EvidenceStatus verification={item.verification} /></span>
          </div>
          {item.summary && <p className="whitespace-pre-wrap collab-muted">{item.summary}</p>}
          <div className="collab-member-line">
            <details><summary className="cursor-pointer">Provenance</summary><dl className="collab-facts">
              <div><dt>Origin</dt><dd>{item.origin === "system" ? "TaskNexus event" : "Participant claim"}</dd></div>
              <div><dt>Status</dt><dd className="capitalize">{item.status}</dd></div>
              <div><dt>Evidence ID</dt><dd>{item.id}</dd></div>
              {item.verified_at && <div><dt>Verified on</dt><dd>{formatDate(item.verified_at)}</dd></div>}
            </dl></details>
            <div className="collab-record-actions">
              {source && <a className="market-button" href={source} target="_blank" rel="noreferrer">Open source</a>}
              {own && item.provider === "github" && item.verification !== "external_verified" && <button type="button" className="market-button" disabled={Boolean(busy)}
                onClick={() => run(item.id, () => api.post(`/contribution-evidence/${item.id}/verify`), "GitHub authorship verified")}>{busy === item.id ? "Verifying…" : "Verify"}</button>}
              {own && <button type="button" className="market-button" disabled={Boolean(busy)} onClick={() => setRemove(item)}>Remove</button>}
            </div>
          </div>
        </li>;
      })}</ul> : <DashboardEmpty title="No contribution evidence yet." />}
    </DashboardSection>
    {ownParticipant && project.viewer_permissions?.add_evidence && <DashboardSection title="Add external evidence">
      <form className="collab-section-body" onSubmit={(event) => {
        event.preventDefault();
        run("add", () => api.post(`/projects/${project.id}/evidence`, form), "Evidence claim added", () => setForm(emptyForm));
      }}>
        <p className="collab-muted">GitHub verification requires a linked repository and a matching GitHub profile.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label><span className="team-label">Type</span><select className="team-input" value={form.type} onChange={(event) => set("type", event.target.value)}>{["github_commit", "github_pull_request", "external_link"].map((type) => <option key={type} value={type}>{evidenceTypes[type]}</option>)}</select></label>
          <label><span className="team-label">Title</span><input required minLength={2} maxLength={180} className="team-input" value={form.title} onChange={(event) => set("title", event.target.value)} /></label>
          <label className="sm:col-span-2"><span className="team-label">HTTPS evidence URL</span><input required type="url" className="team-input" value={form.sourceUrl} onChange={(event) => set("sourceUrl", event.target.value)} /></label>
          <label className="sm:col-span-2"><span className="team-label">Context</span><textarea maxLength={1000} className="team-input resize-y" value={form.summary} onChange={(event) => set("summary", event.target.value)} /></label>
        </div>
        <button type="submit" className="market-button market-primary" disabled={Boolean(busy)}>{busy === "add" ? "Adding…" : "Add evidence"}</button>
      </form>
    </DashboardSection>}
    {remove && <ConfirmActionDialog title="Remove evidence claim?" description="This removes the claim from active contribution history." destructive busy={Boolean(busy)} onClose={close}
      confirmLabel="Remove evidence" onConfirm={() => run(remove.id, () => api.delete(`/contribution-evidence/${remove.id}`), "Evidence removed", () => setRemove(null))} />}
  </div>;
}
