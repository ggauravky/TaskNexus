import { useCallback, useRef, useState } from "react";
import toast from "react-hot-toast";
import api from "../../services/api";
import { apiError } from "../../utils/teams";
import { useDashboardResource } from "../../hooks/useDashboardResource";
import { DashboardEmpty, DashboardResult, DashboardSection } from "../dashboard/DashboardWorkspace";
import ConfirmActionDialog from "../teams/ConfirmActionDialog";

export default function RepositorySettings({ projectId, onPermissionChange }) {
  const endpoint = `/projects/${projectId}/repositories`;
  const resource = useDashboardResource(endpoint);
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [remove, setRemove] = useState(null);
  const pending = useRef(false);
  const close = useCallback(() => { if (!pending.current) setRemove(null); }, []);

  async function run(request, success, onSuccess) {
    if (pending.current) return;
    pending.current = true;
    setBusy(true);
    try {
      await request();
      toast.success(success);
      onSuccess?.();
      await resource.refresh();
    } catch (error) {
      toast.error(apiError(error));
      if ([403, 404].includes(error.response?.status)) await onPermissionChange();
    } finally { pending.current = false; setBusy(false); }
  }

  return <DashboardSection title="Linked GitHub repositories">
    <form className="market-filters" onSubmit={(event) => {
      event.preventDefault();
      run(() => api.post(endpoint, { url }), "GitHub repository linked", () => setUrl(""));
    }}>
      <label className="market-search">Public GitHub repository URL
        <input required type="url" name="repository" value={url} placeholder="https://github.com/owner/repository" onChange={(event) => setUrl(event.target.value)} />
      </label>
      <button type="submit" className="market-button market-primary" disabled={busy}>Link repository</button>
    </form>
    <DashboardResult resource={resource} label="Repositories">{({ data }) => data?.length ? <ul className="collab-list">{data.map((item) => (
      <li className="collab-record" key={item.id}>
        <a className="market-section-link break-all" href={item.url} target="_blank" rel="noreferrer">{item.owner}/{item.repository}</a>
        <span className="collab-status capitalize">{item.verification_status.replaceAll("_", " ")}</span>
        <div className="collab-record-actions">
          {item.verification_status !== "verified" && <button type="button" className="market-button" disabled={busy} onClick={() => run(() => api.post(`${endpoint}/${item.id}/verify`), "Public GitHub repository verified")}>Verify</button>}
          <button type="button" className="market-button" disabled={busy} onClick={() => setRemove(item)}>Remove</button>
        </div>
      </li>
    ))}</ul> : <DashboardEmpty title="No repositories linked." />}</DashboardResult>
    {remove && <ConfirmActionDialog title="Remove repository link?" description="This removes the link from the project. The repository on GitHub is unaffected."
      destructive busy={busy} onClose={close} confirmLabel="Remove repository"
      onConfirm={() => run(() => api.delete(`${endpoint}/${remove.id}`), "Repository link removed", () => setRemove(null))} />}
  </DashboardSection>;
}
