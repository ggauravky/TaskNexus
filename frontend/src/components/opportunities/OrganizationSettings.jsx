import { useRef, useState } from "react";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";
import { ProfileField, ProfilePanel } from "../profile/ProfileFields";
import api from "../../services/api";
import { apiError } from "../../utils/opportunities";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

const editable = (organization) => ({ name: organization.name, tagline: organization.tagline || "", description: organization.description || "",
  websiteUrl: organization.website_url || "", revision: organization.revision });

export default function OrganizationSettings({ organization, permissions, reload, onArchived }) {
  const [draft, setDraft] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirm, setConfirm] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [conflict, setConflict] = useState(false);
  const [reloading, setReloading] = useState(false);
  const lock = useRef(false);
  const form = draft || editable(organization);
  const change = (name, value) => setDraft((current) => ({ ...(current || editable(organization)), [name]: value }));

  async function run(action) {
    if (lock.current || !(action === "archive" ? permissions.archive_management : permissions.edit_organization)) return;
    if (action === "save" && form.websiteUrl && !safeHttpsUrl(form.websiteUrl)) { setError("Enter an HTTPS website URL."); return; }
    lock.current = true; setBusy(true); setError(""); setNotice("");
    try {
      const path = `/organizations/${organization.id}`;
      if (action === "archive") { await api.post(`${path}/archive-management`); onArchived(); }
      else {
        await api.patch(path, form);
        if (await reload()) { setDraft(null); setNotice("Organization updated."); }
        else { setConflict(true); setError("Changes were saved. Load the latest settings before editing again."); }
      }
    } catch (exception) {
      const status = exception.response?.status;
      setError(apiError(exception, "Organization settings could not be updated."));
      if (status === 409) setConflict(true);
      if ([401, 403, 404].includes(status)) { setDraft(null); setConfirm(false); await reload(); }
    } finally { lock.current = false; setBusy(false); }
  }
  async function discardAndRefresh() {
    if (lock.current) return;
    lock.current = true; setBusy(true);
    try {
      if (await reload()) { setDraft(null); setConflict(false); setReloading(false); setError(""); }
      else { setError("The latest settings could not be loaded. Your draft is still here."); }
    } finally { lock.current = false; setBusy(false); }
  }

  return <div className="career-stack">
    <ProfilePanel title="Organization settings" description="Choose the details shown on your public organization profile.">
      <form className="career-stack" onSubmit={(event) => { event.preventDefault(); if (!conflict) run("save"); }}>
        <fieldset className="identity-fields" disabled={busy}>
          <ProfileField label="Name" required maxLength={160} value={form.name} onChange={(value) => change("name", value)} />
          <ProfileField label="Website URL" type="url" value={form.websiteUrl} onChange={(value) => change("websiteUrl", value)} />
          <ProfileField label="Tagline" maxLength={180} className="identity-wide" value={form.tagline} onChange={(value) => change("tagline", value)} />
          <ProfileField label="Description" multiline rows={6} maxLength={6000} className="identity-wide" value={form.description} onChange={(value) => change("description", value)} />
        </fieldset>
        {notice && <p className="identity-status" role="status">{notice}</p>}
        {error && !confirm && !reloading && <p className="identity-error" role="alert">{error}</p>}
        <div className="identity-actions">
          <button className="team-button-primary" type="submit" disabled={busy || !draft || conflict}>{busy ? "Saving…" : "Save organization"}</button>
          {conflict && <button className="team-button-secondary" type="button" disabled={busy} onClick={() => setReloading(true)}>Load latest settings</button>}
        </div>
      </form>
    </ProfilePanel>
    {permissions.archive_management && <ProfilePanel title="Archive organization management">
      <p className="career-copy">Archiving returns the organization to platform management, revokes workspace access and cancels pending invitations. Public catalog history is retained.</p>
      <button className="team-button-secondary identity-danger mt-3" type="button" onClick={() => { setError(""); setConfirm(true); }}>Archive management</button>
    </ProfilePanel>}
    {confirm && <ConfirmActionDialog title="Archive organization management?" description="Every member will lose access to this organization workspace."
      confirmLabel="Archive management" destructive busy={busy} error={error} onClose={() => { if (!lock.current) setConfirm(false); }} onConfirm={() => run("archive")} />}
    {reloading && <ConfirmActionDialog title="Load latest settings?" description="Loading the latest settings replaces the edits currently in this form."
      confirmLabel="Load latest" busy={busy} error={error} onClose={() => { if (!lock.current) setReloading(false); }} onConfirm={discardAndRefresh} />}
  </div>;
}
