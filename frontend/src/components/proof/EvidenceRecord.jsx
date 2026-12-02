import "../profile/identity.css";
import { Link } from "react-router-dom";
import { evidenceTypeLabel, safeProofTarget, verificationLabel } from "../../utils/proof";
import { formatDate } from "../../utils/projects";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

export function EvidenceStatus({ verification }) {
  return <span className="identity-proof" data-verification={verification}>{verificationLabel(verification)}</span>;
}

export default function EvidenceRecord({ item, showProject = false }) {
  const source = safeHttpsUrl(item.source_url);
  const project = item.project;
  const target = project?.team?.slug && project?.slug ? safeProofTarget(`/teams/${project.team.slug}/projects/${project.slug}`) : null;
  const date = item.occurred_at && formatDate(item.occurred_at);
  return <article className="identity-evidence">
    <p className="identity-evidence-meta"><EvidenceStatus verification={item.verification} /><span>{evidenceTypeLabel(item.type)}</span></p>
    <h3>{item.title || evidenceTypeLabel(item.type)}</h3>
    {showProject && item.summary && item.summary !== item.title && <p className="identity-wrap">{item.summary}</p>}
    <div className="identity-evidence-meta">
      {showProject && project?.name && (target ? <Link to={target} className="market-section-link">{project.name}</Link> : <span>{project.name}</span>)}
      {date && <span>{date}</span>}
      {source && <a href={source} target="_blank" rel="noreferrer" className="market-section-link" aria-label={`Inspect source for ${item.title || evidenceTypeLabel(item.type)}`}>Inspect source ↗</a>}
    </div>
  </article>;
}
