import { Link } from "react-router-dom";
import { initials, interestLabel } from "../../utils/teams";

const roles = { owner: "Owner", admin: "Admin", member: "Member" };
const relationships = { invited: "Invitation pending", pending_request: "Request pending" };
export const joinPolicyLabel = { open: "Open to join", request: "Approval required", invite_only: "Invitation only" };

export function MemberAvatar({ name, src }) {
  return src
    ? <img src={src} alt="" width="34" height="34" className="collab-avatar" />
    : <span aria-hidden="true" className="collab-avatar">{initials(name)}</span>;
}

export default function TeamCard({ team }) {
  const relationship = team.viewer_relationship;
  const membership = relationship?.kind === "member" ? roles[relationship.role] : relationships[relationship?.kind];
  const interests = (team.primary_interests || []).map(interestLabel).slice(0, 3);
  return <article className="collab-record collab-team-record">
    <div className="collab-record-title">
      <MemberAvatar name={team.name} src={team.avatar_url} />
      <div className="collab-record-content">
        <h3><Link to={`/teams/${team.slug}`}>{team.name}</Link></h3>
        {team.tagline && <p className="collab-muted">{team.tagline}</p>}
        {interests.length > 0 && <p className="collab-muted">{interests.join(", ")}</p>}
      </div>
    </div>
    <div className="collab-record-content">
      <p className="capitalize">{team.visibility}</p><p className="collab-muted">{joinPolicyLabel[team.join_policy]}</p>
    </div>
    <div className="collab-record-content">
      {membership && <p className="collab-status">{membership}</p>}
      {Number.isFinite(team.member_count) && <p className="collab-muted">{team.member_count} {team.member_count === 1 ? "member" : "members"}</p>}
    </div>
  </article>;
}
