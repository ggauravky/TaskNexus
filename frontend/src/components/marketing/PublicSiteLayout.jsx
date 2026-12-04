import PublicFooter from "./PublicFooter";
import PublicNavigation from "./PublicNavigation";
import "./publicSite.css";

export default function PublicSiteLayout({ title, subtitle, children }) {
  return (
    <div className="public-site">
      <a href="#public-content" className="public-site-skip">Skip to content</a>
      <header className="public-site-header"><PublicNavigation /></header>
      <main id="public-content" tabIndex={-1}>
        <div className="public-site-width">
          <header className="public-page-heading">
            <h1>{title}</h1>
            {subtitle && <p>{subtitle}</p>}
          </header>
          {children}
        </div>
      </main>
      <PublicFooter />
    </div>
  );
}
