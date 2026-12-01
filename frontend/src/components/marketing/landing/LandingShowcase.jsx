import { useRef, useState } from "react";
import { ArrowRight, Briefcase, GitPullRequest, Layers, ListChecks, Users } from "lucide-react";
import { Link } from "react-router-dom";
import { OpportunityExample, PeopleExample, ProofExample, TeamsExample, WorkspaceExample } from "./ProductExamples";
import { getShowcaseTabIndex } from "./showcaseKeys";

const views = [
  {
    id: "workspace",
    label: "Task workspace",
    icon: ListChecks,
    heading: "From brief to handoff.",
    description: "Clients and freelancers share one place for milestones, task updates, attachments, and delivery review.",
    preview: WorkspaceExample,
  },
  {
    id: "teams",
    label: "Teams & projects",
    icon: Layers,
    heading: "Give the team a place to build.",
    description: "Create a team-owned project, assign project tasks, and keep milestones and contributions tied to the same work.",
    preview: TeamsExample,
  },
  {
    id: "people",
    label: "People discovery",
    icon: Users,
    heading: "Start with a shared skill.",
    description: "Filter discoverable profiles by skills, roles, interests, and availability. Review public work before sending a collaboration request.",
    preview: PeopleExample,
  },
  {
    id: "proof",
    label: "Professional proof",
    icon: GitPullRequest,
    heading: "Make the work inspectable.",
    description: "Connect contributions to a project and attach GitHub or external evidence. Add a published showcase to your profile when you choose.",
    preview: ProofExample,
  },
  {
    id: "opportunities",
    label: "Career opportunities",
    icon: Briefcase,
    heading: "Bring the work with you.",
    description: "Find internships and entry-level roles, review eligibility, and choose relevant project evidence for supported applications.",
    preview: OpportunityExample,
    to: "/opportunities",
  },
];

export default function LandingShowcase() {
  const [active, setActive] = useState(0);
  const tabs = useRef([]);

  function handleKeyDown(event, index) {
    const next = getShowcaseTabIndex(event.key, index, views.length);
    if (next === null) return;
    event.preventDefault();
    setActive(next);
    tabs.current[next]?.focus();
  }

  return (
    <section className="nexus-wrap nexus-section nexus-showcase" id="product" tabIndex={-1} aria-labelledby="nexus-showcase-title">
      <div className="nexus-section-intro">
        <h2 id="nexus-showcase-title">A closer look at the work.</h2>
        <p>Explore five parts of TaskNexus, from the first brief to your next application.</p>
      </div>
      <div className="nexus-tour">
        <div className="nexus-tour-tabs" role="tablist" aria-label="Product previews">
          {views.map(({ id, label, icon: Icon }, index) => (
            <button
              key={id}
              ref={(node) => { tabs.current[index] = node; }}
              type="button"
              role="tab"
              id={"nexus-tab-" + id}
              aria-controls={"nexus-panel-" + id}
              aria-selected={active === index}
              tabIndex={active === index ? 0 : -1}
              onKeyDown={(event) => handleKeyDown(event, index)}
              onClick={() => setActive(index)}
            >
              <Icon aria-hidden="true" size={17} strokeWidth={1.65} />{label}
            </button>
          ))}
        </div>
        {views.map(({ id, heading, description, preview: Preview, to }, index) => (
          <div
            key={id}
            role="tabpanel"
            id={"nexus-panel-" + id}
            aria-labelledby={"nexus-tab-" + id}
            className="nexus-tour-panel"
            hidden={index !== active}
            tabIndex={index === active ? 0 : -1}
          >
            {index === active && (
              <>
                <div className="nexus-tour-copy">
                  <h3>{heading}</h3>
                  <p>{description}</p>
                  {to && <Link className="nexus-text-link" to={to}>Browse opportunities <ArrowRight size={16} aria-hidden="true" /></Link>}
                </div>
                <figure className="nexus-example">
                  <figcaption>Illustrative product preview</figcaption>
                  <div className="nexus-example-body"><Preview /></div>
                </figure>
              </>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
