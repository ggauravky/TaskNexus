import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { NexusMark } from "../marketing/landing/LandingChrome";
import "./authEditorial.css";

export default function AuthLayout({ title, description, variant = "login", children, alternate }) {
  return (
    <div className={"nexus-auth nexus-auth--" + variant}>
      <header className="nexus-auth-header">
        <div className="nexus-auth-wrap">
          <Link to="/" className="nexus-brand" aria-label="TaskNexus home">
            <NexusMark /><span translate="no">TaskNexus</span>
          </Link>
          <Link to="/" className="nexus-auth-home"><ArrowLeft size={16} aria-hidden="true" /> Back to home</Link>
        </div>
      </header>
      <main className="nexus-auth-main" aria-labelledby="auth-page-title">
        <div className="nexus-auth-intro">
          <h1 id="auth-page-title">{title}</h1>
          <p>{description}</p>
          {variant === "register" && <div className="nexus-auth-alternate">{alternate}</div>}
        </div>
        <div className="nexus-auth-panel">
          {children}
          {variant !== "register" && <div className="nexus-auth-alternate">{alternate}</div>}
        </div>
      </main>
    </div>
  );
}
