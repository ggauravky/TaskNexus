import { Briefcase, ChevronRight, GitPullRequest, Layers, ListChecks, Users, UsersRound } from "lucide-react";

const ecosystem = [
  { label: "People", detail: "Discover collaborators", icon: Users },
  { label: "Teams", detail: "Find a role or create a team", icon: UsersRound },
  { label: "Projects", detail: "Plan and build together", icon: Layers },
  { label: "Contributions", detail: "Show what you shipped", icon: GitPullRequest },
  { label: "Opportunities", detail: "Put your work to use", icon: Briefcase },
];

export default function LandingEcosystem() {
  return (
    <section className="nexus-ecosystem" aria-labelledby="nexus-ecosystem-title">
      <div className="nexus-wrap">
        <div className="nexus-ecosystem-intro">
          <h2 id="nexus-ecosystem-title">See how it all connects.</h2>
          <p>Meet someone through a shared skill. End up with work you can point to.</p>
        </div>
        <ol className="nexus-ecosystem-track">
          {ecosystem.map(({ label, detail, icon: Icon }, index) => (
            <li key={label}>
              <Icon aria-hidden="true" size={20} strokeWidth={1.55} />
              <div><strong>{label}</strong><span>{detail}</span></div>
              {index < ecosystem.length - 1 && <ChevronRight className="nexus-track-arrow" aria-hidden="true" size={16} />}
            </li>
          ))}
        </ol>
        <div className="nexus-market-branch">
          <ListChecks aria-hidden="true" size={20} />
          <p><strong>Marketplace tasks</strong> give clients and freelancers a separate, shared space for briefs, milestones, and delivery.</p>
        </div>
      </div>
    </section>
  );
}
