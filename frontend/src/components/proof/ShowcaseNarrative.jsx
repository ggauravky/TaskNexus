import { Link } from "react-router-dom";
import { PortfolioSection, ShareLinkButton } from "../profile/PortfolioLayout";
import EvidenceRecord from "./EvidenceRecord";
import { formatDate } from "../../utils/projects";
import { safeHttpsUrl } from "../../utils/safeHttpsUrl";

export default function ShowcaseNarrative({ data, path, preview = false }) {
  const { team, project, showcase, participants = [], featured_evidence: evidence = [], repositories = [] } = data;
  const Heading = preview ? "h3" : "h1";
  const demo = preview ? null : safeHttpsUrl(project.demo_url);
  const repository = preview ? null : repositories.map((item) => safeHttpsUrl(item.url)).find(Boolean);
  const hero = safeHttpsUrl(showcase.hero_image_url);
  const proofRows = evidence.filter(Boolean);
  return <>
    <header className="portfolio-head showcase-lead">
      <p className="portfolio-kicker">{team?.name} / {project.name}</p>
      <Heading className="showcase-title">{showcase.headline || (preview ? "Showcase headline" : project.name)}</Heading>
      {showcase.summary && <p className="portfolio-lead">{showcase.summary}</p>}
      {(demo || repository || path) && <div className="portfolio-actions">
        {demo && <a className="portfolio-button portfolio-primary" href={demo} target="_blank" rel="noreferrer">Open demo ↗</a>}
        {repository && <a href={repository} target="_blank" rel="noreferrer">Repository ↗</a>}
        {path && <ShareLinkButton path={path} />}
      </div>}
      {!preview && <dl className="portfolio-facts">
        {project.completed_at && <div><dt>Completed</dt><dd>{formatDate(project.completed_at)}</dd></div>}
        <div><dt>Participants</dt><dd>{participants.length}</dd></div>
        <div><dt>Evidence shown</dt><dd>{proofRows.length}</dd></div>
      </dl>}
    </header>
    {hero && <img className="portfolio-hero-image" width="1200" height="675" src={hero} alt="" loading="lazy" referrerPolicy="no-referrer" />}
    <div className="portfolio-columns showcase-columns">
      <div>
        {[["Problem", showcase.problem], ["Solution", showcase.solution], ["Outcome", showcase.outcome]].map(([label, value]) => (value || preview) &&
          <PortfolioSection key={label} title={label} headingAs={preview ? "h4" : "h2"}><p className="portfolio-copy">{value || `Describe the ${label.toLowerCase()}.`}</p></PortfolioSection>)}
      </div>
      <div>
        <PortfolioSection title="Featured evidence" headingAs={preview ? "h4" : "h2"}>
          {proofRows.length ? <ul className="portfolio-evidence">{proofRows.map((item) => <li key={item.id}><EvidenceRecord item={item} /></li>)}</ul>
            : <p className="portfolio-copy">{preview ? "No public-safe evidence is selected." : "No evidence is displayed for this showcase."}</p>}
        </PortfolioSection>
        {!!showcase.featured_skills?.length && <PortfolioSection title="Featured skills" headingAs={preview ? "h4" : "h2"}>
          <ul className="portfolio-tags">{showcase.featured_skills.map((skill) => <li key={skill}>{skill}</li>)}</ul>
        </PortfolioSection>}
      </div>
    </div>
    {!preview && <PortfolioSection title="Project participants">
      {participants.length ? <ul className="portfolio-participants">{participants.map(({ profile, role, evidence: count }) => <li key={profile.id}>
        <Participant profile={profile} role={role} count={count} />
      </li>)}</ul> : <p className="portfolio-copy">No participants are publicly listed.</p>}
    </PortfolioSection>}
  </>;
}

function Participant({ profile, role, count }) {
  const avatar = safeHttpsUrl(profile.avatar_url);
  return <article className="identity-record-main">
    <div className="portfolio-participant">
      {avatar ? <img className="portfolio-avatar" width="38" height="38" loading="lazy" src={avatar} alt="" referrerPolicy="no-referrer" /> : <span className="portfolio-avatar" aria-hidden="true">{profile.display_name?.slice(0, 2).toUpperCase()}</span>}
      <div><h3>{profile.username ? <Link to={`/u/${encodeURIComponent(profile.username)}`}>{profile.display_name}</Link> : profile.display_name}</h3>
        <p className="portfolio-kicker">{role}</p></div>
    </div>
    <dl className="portfolio-facts">
      <div><dt>TaskNexus verified</dt><dd>{count?.internal_verified || 0}</dd></div>
      <div><dt>Source verified</dt><dd>{count?.external_verified || 0}</dd></div>
      <div><dt>Unverified</dt><dd>{count?.unverified || 0}</dd></div>
    </dl>
  </article>;
}
