import { LandingFooter, LandingNavigation } from "../components/marketing/landing/LandingChrome";
import { LandingClosing, LandingFaq } from "../components/marketing/landing/LandingEnd";
import LandingEcosystem from "../components/marketing/landing/LandingEcosystem";
import LandingHero from "../components/marketing/landing/LandingHero";
import LandingShowcase from "../components/marketing/landing/LandingShowcase";
import { LandingAudiences, LandingJourney, LandingOpportunities, LandingProof } from "../components/marketing/landing/LandingStories";
import "../components/marketing/landing/landing.css";
import "../components/marketing/landing/showcase.css";
import "../components/marketing/landing/stories.css";

export default function LandingPage() {
  return (
    <div className="nexus-landing">
      <LandingNavigation />
      <main id="landing-main" tabIndex={-1}>
        <LandingHero />
        <LandingEcosystem />
        <LandingShowcase />
        <LandingJourney />
        <LandingAudiences />
        <LandingProof />
        <LandingOpportunities />
        <LandingFaq />
        <LandingClosing />
      </main>
      <LandingFooter />
    </div>
  );
}
