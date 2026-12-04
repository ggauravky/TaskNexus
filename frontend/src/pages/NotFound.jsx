import { Link } from "react-router-dom";
import PublicSiteLayout from "../components/marketing/PublicSiteLayout";

export default function NotFound() {
  return (
    <PublicSiteLayout title="Page not found" subtitle="Check the address or use the links below to find your way back.">
      <div className="public-404-actions">
        <Link to="/" className="team-button-primary">Go to TaskNexus</Link>
        <Link to="/opportunities" className="team-button-secondary">Browse opportunities</Link>
      </div>
    </PublicSiteLayout>
  );
}
