import { Bookmark } from "lucide-react";
import { Link } from "react-router-dom";
import { ELIGIBILITY_LABELS, OPPORTUNITY_TYPE_LABELS, WORK_MODE_LABELS, compensationLabel, formatDate, locationLabel } from "../../utils/opportunities";
import { safeApplicationTarget } from "../../utils/proof";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

export default function OpportunityCard({ opportunity, onSave, busy = false, context }) {
  const organization = opportunity.organization;
  const organizationPath = safeApplicationTarget(`/organizations/${organization?.slug || ""}`);
  const target = safeApplicationTarget(`/opportunities/${opportunity.slug}`);
  const logo = safeHttpsUrl(organization?.logo_url);
  const location = opportunity.work_mode === "remote" ? null : locationLabel(opportunity.locations?.[0]);
  const saved = Boolean(opportunity.viewer_state?.saved);
  return <article className="career-record">
    <div>
      <div className="collab-record-title">
        {logo && <img src={logo} className="career-logo" width="40" height="40" alt="" loading="lazy" referrerPolicy="no-referrer" />}
        <div>{organizationPath ? <Link to={organizationPath} className="career-meta">{organization.name}</Link> : <p className="career-meta">{organization?.name}</p>}
          <h2>{target ? <Link to={target}>{opportunity.title}</Link> : opportunity.title}</h2></div>
      </div>
      {opportunity.summary && <p className="career-copy">{opportunity.summary}</p>}
      {!!opportunity.required_skills?.length && <p className="career-meta">{opportunity.required_skills.slice(0, 4).map((skill) => skill.name).join(" · ")}</p>}
      {context}
    </div>
    <div className="career-record-date">
      <p>{[OPPORTUNITY_TYPE_LABELS[opportunity.type], WORK_MODE_LABELS[opportunity.work_mode], location].filter(Boolean).join(" · ")}</p>
      <p className="career-meta">{compensationLabel(opportunity.compensation)}</p>
      {opportunity.eligibility && <p className="career-state">{ELIGIBILITY_LABELS[opportunity.eligibility.result]}</p>}
    </div>
    <div className="career-record-date">
      <span className="career-state">{opportunity.is_open === false ? "Closed" : opportunity.is_open ? "Open" : ""}</span>
      <p className="career-meta">{opportunity.application_mode === "external" ? "Apply on employer site" : opportunity.application_mode === "tasknexus" ? "Apply on TaskNexus" : ""}</p>
      {opportunity.application_deadline && <p className="career-meta">Deadline <time dateTime={opportunity.application_deadline}>{formatDate(opportunity.application_deadline)}</time></p>}
      {onSave && <div><button type="button" disabled={busy} aria-pressed={saved} onClick={() => onSave(opportunity)} className="team-button-secondary">
        <Bookmark size={15} fill={saved ? "currentColor" : "none"} aria-hidden="true" /> {saved ? "Saved" : "Save role"}
      </button></div>}
    </div>
  </article>;
}
