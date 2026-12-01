import { ArrowRight, ArrowUpRight, Briefcase, ChevronRight, GitPullRequest, Layers, Link2, Radio } from "lucide-react";
import { Link } from "react-router-dom";

const journey = [
  ["Discover collaborators", "Find people through the skills, interests, and availability they choose to share."],
  ["Find a team", "Create a team of your own or express interest in an existing team opening."],
  ["Build something together", "Break a project into tasks and use milestones to see what is ready for review."],
  ["Show your contribution", "Link a pull request or attach supporting evidence to make your role clear."],
  ["Take it into an application", "Explore early-career opportunities and share relevant project evidence where supported."],
];

const audiences = [
  ["Clients", "Write a clear brief, follow progress, and review deliverables in one task workspace."],
  ["Freelancers", "Browse assignments and keep milestones, discussion, and delivery together."],
  ["Students", "Build practical experience with a team, then show the part you played."],
  ["Developers", "Find collaborators by shared interests and ship work you can link back to."],
  ["Recruiters", "Publish opportunities through your organization and review applicants alongside the evidence they share."],
];

export function LandingJourney() {
  return (
    <section className="nexus-wrap nexus-section nexus-journey" aria-labelledby="nexus-journey-title">
      <div className="nexus-journey-intro">
        <h2 id="nexus-journey-title">From the first hello to your next step.</h2>
        <p className="nexus-section-lede">Start with someone you want to work with. Let the work you finish together open up what comes next.</p>
      </div>
      <ol className="nexus-journey-steps">
        {journey.map(([title, detail], index) => (
          <li key={title}>
            <span className="nexus-journey-number" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            <div><h3>{title}</h3><p>{detail}</p></div>
          </li>
        ))}
      </ol>
    </section>
  );
}

export function LandingAudiences() {
  return (
    <section className="nexus-audience" aria-labelledby="nexus-audience-title">
      <div className="nexus-wrap nexus-section nexus-audience-content">
        <div>
          <h2 id="nexus-audience-title">Different people.<br />One ecosystem.</h2>
          <p className="nexus-section-lede">There’s a way in whether you’re hiring for a task, building with a team, or looking for your first role.</p>
        </div>
        <dl className="nexus-audience-list">
          {audiences.map(([name, purpose]) => (
            <div key={name}><dt>{name}</dt><dd>{purpose}</dd></div>
          ))}
        </dl>
      </div>
    </section>
  );
}

export function LandingProof() {
  return (
    <section className="nexus-wrap nexus-section nexus-proof" aria-labelledby="nexus-proof-title">
      <div className="nexus-proof-copy">
        <h2 id="nexus-proof-title">The work is the proof.</h2>
        <p className="nexus-section-lede">Give people something they can inspect. Collect the work you contributed, attach the source, and decide which published projects to show on your profile or share with an application.</p>
      </div>
      <figure className="nexus-proof-figure">
        <figcaption>Illustrative example <span>Fieldnotes / Offline reading flow</span></figcaption>
        <ol className="nexus-proof-flow">
          <li><Layers size={20} aria-hidden="true" /><strong>Project work</strong><span>Offline reading flow</span></li>
          <li className="nexus-proof-source">
            <GitPullRequest size={20} aria-hidden="true" /><strong>Contribution evidence</strong>
            <span>GitHub PR <b>Verified</b></span><span>Design link <b>Unverified</b></span>
          </li>
          <li><Link2 size={20} aria-hidden="true" /><strong>Selected proof</strong><span>Profile or application</span></li>
        </ol>
      </figure>
    </section>
  );
}

export function LandingOpportunities() {
  return (
    <section className="nexus-wrap nexus-section nexus-discover" aria-labelledby="nexus-discover-title">
      <div className="nexus-section-intro">
        <h2 id="nexus-discover-title">Find what’s next.</h2>
        <p>Put your experience to work or meet the people you’ll build with next.</p>
      </div>
      <div className="nexus-discover-links">
        <Link className="nexus-discover-link nexus-discover-link--roles" to="/opportunities" aria-labelledby="nexus-roles-link" aria-describedby="nexus-roles-detail">
          <div className="nexus-discover-top"><Briefcase size={26} strokeWidth={1.5} aria-hidden="true" /><ArrowUpRight size={23} aria-hidden="true" /></div>
          <div>
            <h3 id="nexus-roles-link">Internships & entry-level roles</h3>
            <p id="nexus-roles-detail">Review role requirements, save opportunities, and track your applications.</p>
            <span className="nexus-discover-action">Browse opportunities <ChevronRight size={16} aria-hidden="true" /></span>
          </div>
        </Link>
        <Link className="nexus-discover-link nexus-discover-link--hackathons" to="/hackathons" aria-labelledby="nexus-hackathons-link" aria-describedby="nexus-hackathons-detail">
          <div className="nexus-discover-top"><Radio size={26} strokeWidth={1.5} aria-hidden="true" /><ArrowUpRight size={23} aria-hidden="true" /></div>
          <div>
            <h3 id="nexus-hackathons-link">Hackathons</h3>
            <p id="nexus-hackathons-detail">Find events, meet potential teammates, and prepare a submission together.</p>
            <span className="nexus-discover-action">Explore hackathons <ArrowRight size={16} aria-hidden="true" /></span>
          </div>
        </Link>
      </div>
    </section>
  );
}
