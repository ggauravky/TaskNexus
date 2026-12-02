import { useCallback, useState } from "react";
import { Link, useParams } from "react-router-dom";
import CollaborationRequestDialog from "../components/discovery/CollaborationRequestDialog";
import SkillProofConnections from "../components/proof/SkillProofConnections";
import { PortfolioLayout, PortfolioSection, ShareLinkButton, usePortfolioMetadata } from "../components/profile/PortfolioLayout";
import { availabilityLabels, commitmentLabels, profileLabel } from "../components/profile/ProfileFields";
import "../components/profile/identity.css";
import { useAuth } from "../context/AuthContext";
import { useWorkspaceLoader } from "../hooks/useWorkspaceLoader";
import api from "../services/api";
import { safeProofTarget } from "../utils/proof";
import { safeHttpsUrl } from "../utils/safeHttpsUrl";

export default function PublicProfile() {
  const { username } = useParams();
  return <PublicProfilePage key={username} username={username} />;
}

function PublicProfilePage({ username }) {
  const { isAuthenticated, user } = useAuth();
  const [requestOpen, setRequestOpen] = useState(false);
  const load = useCallback((signal) => api.get(`/public/profiles/${encodeURIComponent(username)}`, { signal }).then(({ data }) => data.data), [username]);
  const resource = useWorkspaceLoader(load, { fallback: "The profile could not be loaded." });
  const profile = resource.data;
  const state = resource.loading ? "loading" : [403, 404].includes(resource.status) ? "missing" : profile ? "ready" : "error";
  const path = profile ? `/u/${encodeURIComponent(profile.username)}` : null;
  usePortfolioMetadata({
    path, unavailable: state === "missing" || state === "error",
    title: profile ? `${profile.name.display} | TaskNexus` : state === "loading" ? null : "Profile unavailable | TaskNexus",
    description: profile ? profile.headline || `View ${profile.name.display}'s professional portfolio on TaskNexus.` : null,
  });

  if (state === "loading") return <PortfolioLayout><p className="portfolio-state" role="status">Loading profile…</p></PortfolioLayout>;
  if (state === "error") return <PortfolioLayout><div className="portfolio-head portfolio-state"><h1>Could not load profile</h1><p className="portfolio-copy" role="alert">The profile service is temporarily unavailable.</p><div><button type="button" className="portfolio-button" onClick={() => resource.refresh()}>Retry</button></div></div></PortfolioLayout>;
  if (state === "missing") return <PortfolioLayout><div className="portfolio-head portfolio-state"><h1>Profile unavailable</h1><p className="portfolio-copy">This profile is private or does not exist.</p><Link to="/">Back to TaskNexus</Link></div></PortfolioLayout>;

  const initials = `${profile.name.first?.[0] || ""}${profile.name.last?.[0] || ""}`.toUpperCase() || "TN";
  const avatar = safeHttpsUrl(profile.avatarUrl);
  const contact = profile.discoverable && profile.availability !== "unavailable" && user?.id !== profile.id;
  const projects = (profile.projects || []).filter((project) => safeProofTarget(project.url)?.startsWith("/showcase/"));
  const primary = (profile.skills || []).filter((skill) => skill.isPrimary);
  const additional = (profile.skills || []).filter((skill) => !skill.isPrimary);
  const facts = [
    ["Availability", availabilityLabels[profile.availability]], ["Commitment", commitmentLabels[profile.collaborationCommitment]],
    ["Location", profile.location], ["Timezone", profile.timezone],
  ];
  const external = [["GitHub", profile.links?.github], ["LinkedIn", profile.links?.linkedin], ["Portfolio", profile.links?.portfolio]]
    .map(([label, href]) => [label, safeHttpsUrl(href)]).filter(([, href]) => href);
  return <PortfolioLayout>
    <header className="portfolio-head">
      <div className="portfolio-identity">
        {avatar ? <img className="portfolio-avatar" width="96" height="96" src={avatar} alt="" referrerPolicy="no-referrer" /> : <span className="portfolio-avatar" aria-hidden="true">{initials}</span>}
        <div><p className="portfolio-kicker">@{profile.username}</p><h1>{profile.name.display}</h1></div>
      </div>
      <p className="portfolio-lead">{profile.headline || "TaskNexus collaborator"}</p>
      <div className="portfolio-actions">
        {contact && (isAuthenticated
          ? <button className="portfolio-button portfolio-primary" type="button" onClick={() => setRequestOpen(true)}>Send collaboration request</button>
          : <Link className="portfolio-button portfolio-primary" to="/login">Sign in to collaborate</Link>)}
        <ShareLinkButton path={path} />
        {external.map(([label, href]) => <a key={label} href={href} target="_blank" rel="noreferrer">{label} ↗</a>)}
      </div>
      <dl className="portfolio-facts">{facts.filter(([, value]) => value).map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>
    </header>
    <PortfolioSection title="Published work">
      {projects.length ? <ul className="portfolio-work">{projects.map((project) => <li key={project.url}>
        <article><p className="portfolio-kicker">{project.team?.name}</p><h3><Link to={project.url}>{project.name} ↗</Link></h3>
          {project.summary && <p className="portfolio-copy">{project.summary}</p>}</article>
      </li>)}</ul> : <p className="portfolio-copy">No published projects are listed.</p>}
    </PortfolioSection>
    <PortfolioSection title="Contribution evidence">
      <dl className="portfolio-facts portfolio-counts">
        <div><dt>Published projects</dt><dd>{profile.publishedProjectCount || 0}</dd></div>
        <div><dt>Task proofs</dt><dd>{profile.evidenceSummary?.internal_task_contributions || 0}</dd></div>
        <div><dt>Verified pull requests</dt><dd>{profile.evidenceSummary?.verified_github_pull_requests || 0}</dd></div>
      </dl>
      <div className="portfolio-proof-list"><SkillProofConnections connections={profile.proof_connections || []} /></div>
    </PortfolioSection>
    <div className="portfolio-columns">
      <div>
        {profile.bio && <PortfolioSection title="About"><p className="portfolio-copy">{profile.bio}</p></PortfolioSection>}
        <PortfolioSection title="Skills">
          <p className="portfolio-copy">Proficiency is self-reported.</p>
          <SkillList title="Primary skills" skills={primary} />
          <SkillList title="Additional skills" skills={additional} />
          {!primary.length && !additional.length && <p className="portfolio-copy">No skills listed.</p>}
        </PortfolioSection>
      </div>
      <div>
        <PortfolioSection title="Collaboration interests">
          <TagList title="Interests" tags={profile.interests} />
          <TagList title="Preferred roles" tags={profile.preferredRoles} />
          {!profile.interests?.length && !profile.preferredRoles?.length && <p className="portfolio-copy">No interests or roles listed.</p>}
        </PortfolioSection>
        <PortfolioSection title="Education">
          {profile.education?.length ? <ul className="portfolio-work">{profile.education.map((item) => <li key={item.id}><article>
            <h3>{item.degreeCourse}</h3><p className="portfolio-copy">{item.institution}{item.fieldOfStudy && `, ${item.fieldOfStudy}`}</p>
            <p className="portfolio-kicker">{item.startYear}{item.currentlyStudying ? " – Present" : item.endYear ? ` – ${item.endYear}` : ""}</p>
            {item.description && <p className="portfolio-copy">{item.description}</p>}
          </article></li>)}</ul> : <p className="portfolio-copy">No education listed.</p>}
        </PortfolioSection>
      </div>
    </div>
    {requestOpen && <CollaborationRequestDialog person={{ id: profile.id, display_name: profile.name.display }} onClose={() => setRequestOpen(false)} />}
  </PortfolioLayout>;
}

function SkillList({ title, skills }) {
  return skills.length ? <div className="portfolio-list-group"><h3>{title}</h3><ul className="portfolio-tags">{skills.map((skill) =>
    <li key={skill.id}><strong>{skill.name}</strong> · {skill.proficiency}</li>)}</ul></div> : null;
}
function TagList({ title, tags }) {
  return tags?.length ? <div className="portfolio-list-group"><h3>{title}</h3><ul className="portfolio-tags">{tags.map((item) =>
    <li key={item}>{profileLabel(item)}</li>)}</ul></div> : null;
}
