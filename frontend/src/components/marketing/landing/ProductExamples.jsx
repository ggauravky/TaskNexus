import { Bookmark, Briefcase, Check, Circle, FileText, GitPullRequest, Layers, Link2, Search, Users } from "lucide-react";

function ExampleHeader({ icon: Icon, path, title, state }) {
  return (
    <div className="nexus-example-header">
      <div className="nexus-example-path"><Icon size={15} aria-hidden="true" />{path}</div>
      <div className="nexus-example-title"><h4>{title}</h4>{state && <span className="nexus-example-state">{state}</span>}</div>
    </div>
  );
}

function MilestoneList({ items }) {
  return (
    <ul className="nexus-example-rows">
      {items.map(([label, state]) => {
        const Icon = state === "Complete" ? Check : Circle;
        return (
          <li key={label}><Icon size={15} aria-hidden="true" /><span>{label}</span><small>{state}</small></li>
        );
      })}
    </ul>
  );
}

export function WorkspaceExample() {
  return (
    <>
      <ExampleHeader icon={FileText} path="Marketplace / Task workspace" title="Review the onboarding flow" state="In progress" />
      <div className="nexus-example-section">
        <div className="nexus-example-label">Milestones <span>2 of 3 complete</span></div>
        <MilestoneList items={[["Map the signup steps", "Complete"], ["Review the mobile flow", "Complete"], ["Share the handoff notes", "Pending"]]} />
      </div>
      <div className="nexus-example-note">
        <FileText aria-hidden="true" size={16} />
        <div><strong>Review notes</strong><span>Attachment visible to task participants</span></div>
      </div>
    </>
  );
}

export function TeamsExample() {
  return (
    <>
      <ExampleHeader icon={Layers} path="Small Hours Studio / Projects" title="Fieldnotes" state="Active" />
      <div className="nexus-example-section">
        <div className="nexus-example-label">Project tasks <span>Reading experience</span></div>
        <MilestoneList items={[["Design the reading view", "Complete"], ["Build offline storage", "Complete"], ["Review keyboard navigation", "In progress"]]} />
      </div>
      <div className="nexus-example-note">
        <Users aria-hidden="true" size={16} />
        <div><strong>Project participants</strong><span>Team-owned workspace with assigned project tasks</span></div>
      </div>
    </>
  );
}

export function PeopleExample() {
  return (
    <>
      <ExampleHeader icon={Search} path="Discovery / People" title="Find a collaborator" />
      <div className="nexus-example-section">
        <div className="nexus-example-label">Selected filters</div>
        <ul className="nexus-example-filters"><li>React</li><li>Frontend development</li><li>Open to collaborate</li></ul>
        <div className="nexus-example-profile">
          <span className="nexus-profile-monogram" aria-hidden="true">MS</span>
          <div><strong>Mira S.</strong><span>Frontend developer · React, accessibility</span></div>
        </div>
      </div>
      <div className="nexus-example-note">
        <GitPullRequest aria-hidden="true" size={16} />
        <div><strong>Public project work</strong><span>Fieldnotes · Offline reading flow</span></div>
      </div>
    </>
  );
}

export function ProofExample() {
  return (
    <>
      <ExampleHeader icon={GitPullRequest} path="Fieldnotes / Contributions" title="Offline reading flow" />
      <div className="nexus-example-section">
        <div className="nexus-example-label">Attached evidence <span>2 items</span></div>
        <ul className="nexus-example-rows">
          <li><GitPullRequest size={16} aria-hidden="true" /><span>GitHub pull request #18</span><small>Verified</small></li>
          <li><Link2 size={16} aria-hidden="true" /><span>Design handoff link</span><small>Unverified</small></li>
        </ul>
      </div>
      <div className="nexus-example-note">
        <Layers aria-hidden="true" size={16} />
        <div><strong>Published project showcase</strong><span>Can be opted into a public profile</span></div>
      </div>
    </>
  );
}

export function OpportunityExample() {
  return (
    <>
      <ExampleHeader icon={Briefcase} path="Opportunities / Internship" title="Frontend engineering internship" />
      <div className="nexus-example-section">
        <div className="nexus-example-label">Eligibility details</div>
        <ul className="nexus-example-rows">
          <li><Check size={16} aria-hidden="true" /><span>React experience</span><small>Profile match</small></li>
          <li><Circle size={16} aria-hidden="true" /><span>Education details</span><small>Needs review</small></li>
        </ul>
      </div>
      <div className="nexus-example-note">
        <Bookmark aria-hidden="true" size={16} />
        <div><strong>Saved opportunity</strong><span>Choose project evidence when an in-platform application is offered</span></div>
      </div>
    </>
  );
}
