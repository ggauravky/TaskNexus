import { ArrowDown, ArrowRight, Check, GitPullRequest, Layers } from "lucide-react";
import { Link } from "react-router-dom";

const rails = [
  "M20 205h114c39 0 49-17 72-41l69-75c20-22 41-31 73-31h224",
  "M20 216h117c41 0 54-17 77-42l69-75c18-19 37-30 69-30h220",
  "M20 227h120c42 0 58-18 81-43l69-75c17-17 34-29 66-29h216",
  "M20 238h123c44 0 63-18 86-44l68-74c15-16 33-29 63-29h212",
  "M20 249h126c45 0 67-19 90-45l68-74c14-14 31-28 60-28h208",
  "M20 260h128c47 0 72-19 95-46l68-73c13-13 29-28 57-28h204",
];

const crosses = [
  "M20 73h114c39 0 49 17 72 41l69 75c20 22 41 31 73 31h224",
  "M20 84h117c41 0 54 17 77 42l69 75c18 19 37 30 69 30h220",
  "M20 95h120c42 0 58 18 81 43l69 75c17 17 34 29 66 29h216",
  "M20 106h123c44 0 63 18 86 44l68 74c15 16 33 29 63 29h212",
  "M20 117h126c45 0 67 19 90 45l68 74c14 14 31 28 60 28h208",
  "M20 128h128c47 0 72 19 95 46l68 73c13 13 29 28 57 28h204",
];

function HeroVisual() {
  return (
    <figure className="nexus-hero-figure" aria-label="Illustrative example connecting a team project to contribution evidence">
      <div className="nexus-hero-canvas">
        <svg className="nexus-hero-routes" viewBox="0 0 592 336" aria-hidden="true" fill="none">
          <defs>
            <pattern id="nexus-drafting-grid" width="22" height="22" patternUnits="userSpaceOnUse">
              <path d="M22 0H0v22" stroke="#8c9ad4" strokeOpacity=".15" strokeWidth="1" />
            </pattern>
            <linearGradient id="nexus-thread-a">
              <stop stopColor="#465a9a" stopOpacity=".12" />
              <stop offset=".48" stopColor="#a0b4ff" />
              <stop offset="1" stopColor="#576db9" stopOpacity=".15" />
            </linearGradient>
            <linearGradient id="nexus-thread-b">
              <stop stopColor="#5971b9" stopOpacity=".12" />
              <stop offset=".52" stopColor="#6f88e3" />
              <stop offset="1" stopColor="#9eaff7" stopOpacity=".21" />
            </linearGradient>
          </defs>
          <rect x="1" y="1" width="590" height="334" fill="url(#nexus-drafting-grid)" />
          <path d="M1 17V1h16m558 0h16v16m0 302v16h-16m-558 0H1v-16" stroke="#9caae1" strokeOpacity=".52" />
          <g className="nexus-cross-threads" stroke="url(#nexus-thread-b)" strokeWidth="1.25">
            {crosses.map((path) => <path key={path} d={path} />)}
          </g>
          <g stroke="url(#nexus-thread-a)" strokeWidth="1.25">
            {rails.map((path) => <path key={path} d={path} />)}
          </g>
          <g stroke="#afbcf4" strokeWidth="1.2">
            <path d="M41 47v12m-6-6h12M546 294v12m-6-6h12M53 284v12m-6-6h12" opacity=".5" />
            <circle cx="351" cy="80" r="4" fill="#a0b4ff" />
            <circle cx="144" cy="239" r="4" fill="#a0b4ff" />
            <circle cx="253" cy="178" r="16" strokeOpacity=".32" />
            <circle cx="253" cy="178" r="7" fill="#121827" />
            <circle cx="253" cy="178" r="2.25" fill="#d5dfff" />
          </g>
        </svg>
        <div className="nexus-hero-sample nexus-hero-sample--project">
          <div className="nexus-sample-label"><Layers size={15} aria-hidden="true" /> Team project</div>
          <strong>Fieldnotes</strong>
          <span>Build the offline reading flow</span>
          <span className="nexus-sample-progress">2 of 3 project tasks complete</span>
        </div>
        <div className="nexus-hero-sample nexus-hero-sample--evidence">
          <div className="nexus-sample-label"><GitPullRequest size={15} aria-hidden="true" /> Contribution evidence</div>
          <strong>Offline reading flow</strong>
          <span className="nexus-sample-status"><Check size={14} aria-hidden="true" /> Verified GitHub PR</span>
        </div>
      </div>
      <figcaption><span className="nexus-legend-line" aria-hidden="true" /> Illustrative workflow <span>Project → Contribution</span></figcaption>
    </figure>
  );
}

export default function LandingHero() {
  return (
    <section className="nexus-wrap nexus-hero" aria-labelledby="landing-title">
      <div className="nexus-hero-copy">
        <h1 id="landing-title"><span>Find your people.</span> <span>Build something</span> <span>that matters.</span></h1>
        <p>Meet collaborators, work together on real projects, and take what you build into your next opportunity.</p>
        <div className="nexus-actions">
          <Link className="nexus-button" to="/register">Get started <ArrowRight aria-hidden="true" size={18} /></Link>
          <a className="nexus-text-link" href="#product">Explore the product <ArrowDown aria-hidden="true" size={16} /></a>
        </div>
      </div>
      <HeroVisual />
    </section>
  );
}
