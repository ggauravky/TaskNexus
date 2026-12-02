import { DashboardResult } from "../dashboard/DashboardWorkspace";

export default function HackathonTeamDetails({ open, setOpen, memberResource, openingResource, teamId }) {
  return <details className="identity-filter-panel mt-4" onToggle={(event) => setOpen(event.currentTarget.open)}>
    <summary>Team members and openings</summary>
    {open && <div className="identity-panel-body career-stack">
      <section><h3 className="font-semibold">Team members</h3>
        <DashboardResult resource={memberResource} label="team members">{({ data: members = [] }) => {
          const visible = members.filter((member) => member.profile);
          return visible.length ? <ul className="career-timeline">{visible.map((member) => <li key={member.id}><span>{member.profile.display_name}</span><span className="capitalize career-copy">{member.role}</span></li>)}</ul> : <p className="career-copy">No member profiles are available in this view.</p>;
        }}</DashboardResult>
      </section>
      <section><h3 className="font-semibold">Openings for this hackathon</h3>
        <DashboardResult resource={openingResource} label="team openings">{({ data: openings = [] }) => {
          const eventOpenings = openings.filter((opening) => opening.hackathon_team_id === teamId);
          return eventOpenings.length ? <ul className="career-timeline">{eventOpenings.map((opening) => <li key={opening.id}><span>{opening.title}</span><span className="capitalize career-copy">{opening.status}</span></li>)}</ul> : <p className="career-copy">No openings have been published for this team’s event entry.</p>;
        }}</DashboardResult>
      </section>
    </div>}
  </details>;
}
