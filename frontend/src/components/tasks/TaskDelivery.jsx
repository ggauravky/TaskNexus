import { useCallback, useEffect, useRef, useState } from "react";
import { ExternalLink, FileCheck2, Loader2, Plus, Send, Trash2 } from "lucide-react";
import { DashboardEmpty, DashboardSection } from "../dashboard/DashboardWorkspace";
import { useWorkspaceLoader } from "../../hooks/useWorkspaceLoader";
import toast from "react-hot-toast";
import api from "../../services/api";
import { apiError, formatDate } from "../../utils/marketplace";
import { deliveryRefreshKey, isWorkspaceActionAvailable } from "../../utils/taskWorkspacePermissions";

const DELIVERABLE_TYPES = Object.freeze(["link", "document", "file"]);
const emptyDeliverable = () => ({ type: "link", url: "" });

const isHttpsUrl = (value) => {
  try {
    return new URL(value).protocol === "https:";
  } catch {
    return false;
  }
};

const TaskDelivery = ({ workspace, onWorkspaceChanged, onPermissionChange }) => {
  const taskId = workspace.task.id;
  const [busy, setBusy] = useState("");
  const pending = useRef(false);
  const draftChanged = useRef(null);
  const [formError, setFormError] = useState("");
  const [deliverables, setDeliverables] = useState([emptyDeliverable()]);
  const [comments, setComments] = useState("");
  const [revisionFeedback, setRevisionFeedback] = useState("");
  const [confirmApproval, setConfirmApproval] = useState(null);
  const [rating, setRating] = useState(5);
  const [ratingFeedback, setRatingFeedback] = useState("");
  const refreshKey = deliveryRefreshKey(workspace);
  const canSubmit = isWorkspaceActionAvailable(workspace, "submit_work", "can_submit");
  const canResubmit = isWorkspaceActionAvailable(workspace, "resubmit_work", "can_resubmit");
  const canApprove = isWorkspaceActionAvailable(workspace, "approve_delivery", "can_review");
  const canRequestRevision = isWorkspaceActionAvailable(workspace, "request_revision", "can_request_revision");
  const canRate = isWorkspaceActionAvailable(workspace, "rate_freelancer", "can_rate");

  const loadDelivery = useCallback(async (signal) => {
    const response = await api.get(`/tasks/${taskId}/workspace`, { params: { section: "delivery" }, signal });
    return { submissions: response.data?.data?.delivery?.submissions || [], key: refreshKey };
  }, [taskId, refreshKey]);
  const delivery = useWorkspaceLoader(loadDelivery, { keepData: true, fallback: "Delivery details could not be loaded" });
  const submissions = delivery.data?.key === refreshKey ? delivery.data.submissions : [];
  const activeSubmission = submissions.find((submission) => submission.is_active)
    || submissions.find((submission) => submission.id === workspace.current_submission?.id) || null;

  useEffect(() => {
    if ([403, 404].includes(delivery.status)) onPermissionChange();
  }, [delivery.status, onPermissionChange]);

  useEffect(() => {
    if (!activeSubmission || !canResubmit || draftChanged.current) return;
    const existing = activeSubmission.content?.deliverables || [];
    setDeliverables(existing.length ? existing.map((item) => ({ type: item.type || "link", url: item.url || "" })) : [emptyDeliverable()]);
    setComments(activeSubmission.content?.notes || "");
  }, [activeSubmission, canResubmit]);

  const mutate = async (key, request, success, after) => {
    if (pending.current) return;
    pending.current = true;
    setFormError("");
    setBusy(key);
    try {
      await request();
      toast.success(success);
      after?.();
      await onWorkspaceChanged();
    } catch (requestError) {
      setFormError(apiError(requestError));
      if ([403, 404].includes(requestError.response?.status)) await onPermissionChange();
      else if (requestError.response?.status === 409) await onWorkspaceChanged();
    } finally {
      pending.current = false;
      setBusy("");
    }
  };

  function markDraft() { draftChanged.current ||= refreshKey; }
  function reloadDraft() {
    draftChanged.current = null;
    const items = canResubmit ? activeSubmission?.content?.deliverables : null;
    setDeliverables(items?.length ? items.map((item) => ({ type: item.type || "link", url: item.url || "" })) : [emptyDeliverable()]);
    setComments(canResubmit ? activeSubmission?.content?.notes || "" : "");
    setFormError("");
  }

  const updateDeliverable = (index, field, value) => {
    markDraft();
    setDeliverables((items) => items.map((item, itemIndex) => (
      itemIndex === index ? { ...item, [field]: value } : item
    )));
  };

  const submitWork = (event) => {
    event.preventDefault();
    if (draftChanged.current && draftChanged.current !== refreshKey) {
      setFormError("The active delivery changed. Load the latest version before submitting.");
      return;
    }
    const normalized = deliverables.map((item) => ({ type: item.type, url: item.url.trim() }));
    if (!normalized.length || normalized.some((item) => !DELIVERABLE_TYPES.includes(item.type) || !isHttpsUrl(item.url))) {
      setFormError("Every deliverable needs a valid HTTPS URL and supported type.");
      return;
    }
    const payload = { deliverables: normalized, comments: comments.trim() };
    const clearDraft = () => { draftChanged.current = null; setDeliverables([emptyDeliverable()]); setComments(""); };
    if (canResubmit && activeSubmission?.id) {
      mutate("resubmit_work", () => api.put(`/freelancer/submissions/${activeSubmission.id}`, payload), "Revision submitted for review", clearDraft);
    } else if (canSubmit) {
      mutate("submit_work", () => api.post(`/tasks/${taskId}/submit`, payload), "Work submitted for review", clearDraft);
    }
  };

  const review = (action) => {
    if (!activeSubmission?.id) return;
    if (action === "request_revision" && !canRequestRevision) return;
    if (action === "approve" && (!canApprove || confirmApproval !== refreshKey)) return;
    if (action === "request_revision" && !revisionFeedback.trim()) {
      setFormError("Revision feedback is required.");
      return;
    }
    mutate(
      action,
      () => api.post(`/client/submissions/${activeSubmission.id}/review`, {
        action,
        feedback: action === "approve" ? "" : revisionFeedback.trim(),
        revisionRequested: action === "request_revision" ? revisionFeedback.trim() : undefined,
      }),
      action === "approve" ? "Delivery approved" : "Revision requested",
      () => { setConfirmApproval(null); setRevisionFeedback(""); },
    );
  };

  const rateFreelancer = () => {
    if (!canRate) return;
    mutate(
      "rate_freelancer",
      () => api.post("/client/rate-freelancer", { taskId, rating, feedback: ratingFeedback.trim() }),
      "Rating submitted",
    );
  };

  if (delivery.error) return <DashboardSection title="Delivery unavailable">
    <div className="market-error"><p role="alert">{delivery.error}</p><button type="button" onClick={delivery.refresh} className="market-button">Try again</button></div>
  </DashboardSection>;
  if (!delivery.data || delivery.data.key !== refreshKey) return <p className="market-loading" role="status">Loading delivery…</p>;

  return (
    <div className="collab-stack">
      {formError && <div className="market-error"><p role="alert">{formError}</p>{draftChanged.current && draftChanged.current !== refreshKey && <button type="button" className="market-button" onClick={reloadDraft}>Load latest version</button>}</div>}
      {(canSubmit || canResubmit) ? <form onSubmit={submitWork} className="market-section market-section-attention collab-section-body">
        <div className="flex items-center gap-2"><Send className="h-5 w-5 text-[#b7bdf8]" /><h2 className="font-medium text-[#f7f8f8]">{canResubmit ? "Submit revision" : "Submit work"}</h2></div>
        <p className="mt-2 text-xs leading-5 text-[#8a8f98]">Add an HTTPS link to each deliverable.</p>
        <div className="mt-5 space-y-3">{deliverables.map((deliverable, index) => <div key={index} className="grid gap-2 rounded-lg border border-[#34343a] bg-[#141516] p-3 collab-deliverable">
          <label><span className="team-label">Type</span><select className="team-input" value={deliverable.type} onChange={(event) => updateDeliverable(index, "type", event.target.value)}>{DELIVERABLE_TYPES.map((type) => <option key={type} value={type}>{type}</option>)}</select></label>
          <label><span className="team-label">HTTPS URL</span><input className="team-input" type="url" required placeholder="https://example.com/delivery" value={deliverable.url} onChange={(event) => updateDeliverable(index, "url", event.target.value)} /></label>
          <button type="button" aria-label={`Remove deliverable ${index + 1}`} className="team-icon-button self-end" disabled={deliverables.length === 1 || Boolean(busy)} onClick={() => { markDraft(); setDeliverables((items) => items.filter((_, itemIndex) => itemIndex !== index)); }}><Trash2 className="h-4 w-4" /></button>
        </div>)}</div>
        <button type="button" className="team-button-secondary mt-3" disabled={Boolean(busy)} onClick={() => { markDraft(); setDeliverables((items) => [...items, emptyDeliverable()]); }}><Plus className="h-4 w-4" />Add deliverable</button>
        <label className="mt-4 block"><span className="team-label">Delivery comments</span><textarea className="team-input min-h-24 resize-y" maxLength={3000} value={comments} onChange={(event) => { markDraft(); setComments(event.target.value); }} /></label>
        <button type="submit" disabled={Boolean(busy)} className="team-button-primary mt-4">{["submit_work", "resubmit_work"].includes(busy) ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}{canResubmit ? "Submit revision" : "Submit work"}</button>
      </form> : null}

      {(canApprove || canRequestRevision) && activeSubmission ? <section className="market-section market-section-attention collab-section-body">
        <div className="flex items-center gap-2"><FileCheck2 className="h-5 w-5 text-[#b7bdf8]" /><h2 className="font-medium text-[#f7f8f8]">Delivery awaiting review</h2></div>
        <SubmissionContent submission={activeSubmission} />
        {canRequestRevision ? <label className="mt-5 block"><span className="team-label">Revision feedback</span><textarea className="team-input min-h-24 resize-y" maxLength={2000} value={revisionFeedback} onChange={(event) => setRevisionFeedback(event.target.value)} placeholder="Required when requesting a revision" /></label> : null}
        <div className="mt-4 flex flex-wrap justify-end gap-2">{canRequestRevision ? <button type="button" disabled={Boolean(busy) || !revisionFeedback.trim()} onClick={() => review("request_revision")} className="team-button-secondary">Request revision</button> : null}{canApprove ? <button type="button" disabled={Boolean(busy)} onClick={() => setConfirmApproval(refreshKey)} className="team-button-primary">Approve delivery</button> : null}</div>
        {canApprove && confirmApproval === refreshKey ? <div className="mt-4 rounded-lg border border-[#34343a] bg-[#141516] p-4"><p className="text-sm font-medium text-[#f7f8f8]">Approve this delivery and complete the task?</p><p className="mt-1 text-xs text-[#8a8f98]">This completes the task and creates an internal payment record.</p><div className="mt-3 flex justify-end gap-2"><button type="button" className="team-button-secondary" disabled={Boolean(busy)} onClick={() => setConfirmApproval(null)}>Cancel</button><button type="button" className="team-button-primary" disabled={Boolean(busy)} onClick={() => review("approve")}>{busy === "approve" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Confirm approval</button></div></div> : null}
      </section> : null}

      {canRate ? <section className="market-section collab-section-body">
        <h2 className="font-medium text-[#f7f8f8]">Rate the freelancer</h2>
        <label className="mt-3 inline-grid gap-1"><span className="team-label">Rating</span>
          <select name="rating" value={rating} disabled={Boolean(busy)} onChange={(event) => setRating(Number(event.target.value))}>
            {[5,4,3,2,1].map((value) => <option key={value} value={value}>{value} of 5 stars</option>)}
          </select>
        </label>
        <label className="mt-3 block"><span className="team-label">Feedback (optional)</span><textarea className="team-input min-h-20 resize-y" maxLength={2000} value={ratingFeedback} onChange={(event) => setRatingFeedback(event.target.value)} /></label>
        <button type="button" className="team-button-primary mt-4" disabled={Boolean(busy)} onClick={rateFreelancer}>{busy === "rate_freelancer" ? <Loader2 className="h-4 w-4 animate-spin" /> : null}Submit rating</button>
      </section> : null}

      <DashboardSection title="Submission history">
        {submissions.length ? <ol className="collab-list">{submissions.map((submission) => <li key={submission.id} className="collab-section-body">
          <div className="collab-member-line"><h3 className="font-semibold">Version {submission.version || 1}</h3>
            <span className="collab-status">{submission.id === activeSubmission?.id ? "Active submission" : String(submission.client_review?.status || "pending").replaceAll("_", " ")}</span>
          </div><SubmissionContent submission={submission} />
        </li>)}</ol> : <DashboardEmpty title="No work has been submitted yet." />}
      </DashboardSection>
    </div>
  );
};

const SubmissionContent = ({ submission }) => (
  <div className="mt-4">
    <p className="collab-muted">Submitted {formatDate(submission.created_at)}</p>
    {submission.content?.notes ? <p className="mt-3 whitespace-pre-wrap text-sm leading-6 text-[#d0d6e0]">{submission.content.notes}</p> : null}
    <div className="mt-3 space-y-2">{(submission.content?.deliverables || []).map((item, index) => (
      isHttpsUrl(item.url) ? <a key={`${item.url}-${index}`} href={item.url} target="_blank" rel="noreferrer" className="flex items-center justify-between gap-3 rounded-lg border border-[#34343a] bg-[#18191a] px-3 py-3 text-sm text-[#b7bdf8] hover:border-[#5e6ad2] hover:text-white"><span className="min-w-0 break-all">{item.url}</span><span className="flex shrink-0 items-center gap-1 text-xs capitalize text-[#8a8f98]">{item.type}<ExternalLink className="h-3.5 w-3.5" /></span></a> : <p key={`${item.url}-${index}`} className="rounded-lg border border-rose-950 bg-rose-950/10 px-3 py-2 text-xs text-rose-200">Invalid deliverable URL withheld</p>
    ))}</div>
    {submission.client_review?.feedback ? <div className="mt-3 rounded-lg border border-amber-900 bg-amber-950/20 p-3"><p className="text-xs font-medium text-amber-100">Client feedback</p><p className="mt-1 whitespace-pre-wrap text-sm text-amber-200/80">{submission.client_review.feedback}</p></div> : null}
  </div>
);

export default TaskDelivery;
