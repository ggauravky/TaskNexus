import { useEffect, useRef, useState } from "react";
import { ArrowRight, Menu, X } from "lucide-react";
import { Link } from "react-router-dom";

const primaryLinks = [
  { href: "#product", label: "Product tour" },
  { to: "/opportunities", label: "Opportunities" },
  { to: "/hackathons", label: "Hackathons" },
  { to: "/services", label: "Services" },
];

const footerGroups = [
  { title: "Explore", links: primaryLinks },
  { title: "Resources", links: [{ to: "/blog", label: "Blog" }, { to: "/support-jar", label: "Support Jar" }] },
  { title: "Account", links: [{ to: "/login", label: "Sign in" }, { to: "/register", label: "Create account" }, { to: "/admin/login", label: "Admin access" }] },
];

function LandingLink({ item, onClick }) {
  return item.href
    ? <a href={item.href} onClick={onClick}>{item.label}</a>
    : <Link to={item.to} onClick={onClick}>{item.label}</Link>;
}

export function NexusMark({ className }) {
  return (
    <svg className={className} aria-hidden="true" viewBox="0 0 40 40" fill="none">
      <path d="M5 31V9h7l16 22h7V9M5 23h7l16-14h7M5 31h7l16-14h7" stroke="currentColor" strokeWidth="2.4" strokeLinecap="square" strokeLinejoin="round" />
    </svg>
  );
}

function Brand() {
  return (
    <Link className="nexus-brand" to="/" aria-label="TaskNexus home">
      <NexusMark />
      <span translate="no">TaskNexus</span>
    </Link>
  );
}

export function LandingNavigation() {
  const [open, setOpen] = useState(false);
  const nav = useRef(null);
  const toggle = useRef(null);
  const disclosure = useRef(null);

  useEffect(() => {
    if (!open) return undefined;

    disclosure.current?.querySelector("a")?.focus();
    const desktop = window.matchMedia("(min-width: 860px)");
    const close = () => setOpen(false);
    const dismissOutside = (event) => {
      if (!nav.current?.contains(event.target)) close();
    };

    desktop.addEventListener("change", close);
    document.addEventListener("pointerdown", dismissOutside);
    return () => {
      desktop.removeEventListener("change", close);
      document.removeEventListener("pointerdown", dismissOutside);
    };
  }, [open]);

  function handleKeyDown(event) {
    if (!open || event.key !== "Escape") return;
    event.preventDefault();
    setOpen(false);
    toggle.current?.focus();
  }

  function handleBlur(event) {
    if (open && !event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }

  return (
    <header className="nexus-header">
      <a className="nexus-skip" href="#landing-main">Skip to content</a>
      <nav ref={nav} className="nexus-wrap nexus-nav" aria-label="Primary navigation" onKeyDown={handleKeyDown} onBlur={handleBlur}>
        <Brand />
        <ul className="nexus-nav-links">
          {primaryLinks.map((item) => <li key={item.label}><LandingLink item={item} /></li>)}
        </ul>
        <div className="nexus-nav-account">
          <Link to="/login" className="nexus-nav-signin">Sign in</Link>
          <Link to="/register" className="nexus-button nexus-button--outline">Create account <ArrowRight aria-hidden="true" size={15} /></Link>
        </div>
        <button
          ref={toggle}
          type="button"
          className="nexus-menu-toggle"
          aria-label={open ? "Close navigation menu" : "Open navigation menu"}
          aria-expanded={open}
          aria-controls="nexus-mobile-nav"
          onClick={() => setOpen((current) => !current)}
        >
          {open ? <X aria-hidden="true" size={22} /> : <Menu aria-hidden="true" size={22} />}
        </button>
        <div className="nexus-mobile-nav" id="nexus-mobile-nav" ref={disclosure} hidden={!open}>
          <ul>
            {primaryLinks.map((item) => <li key={item.label}><LandingLink item={item} onClick={() => setOpen(false)} /></li>)}
          </ul>
          <div className="nexus-mobile-account">
            <Link className="nexus-button nexus-button--outline" to="/login" onClick={() => setOpen(false)}>Sign in</Link>
            <Link className="nexus-button" to="/register" onClick={() => setOpen(false)}>Create account</Link>
          </div>
        </div>
      </nav>
    </header>
  );
}

export function LandingFooter() {
  return (
    <footer className="nexus-footer">
      <div className="nexus-wrap">
        <div className="nexus-footer-grid">
          <div>
            <Brand />
            <p>Find your people. Build something that matters.</p>
          </div>
          {footerGroups.map(({ title, links }) => (
            <nav aria-label={title} key={title}>
              <h2>{title}</h2>
              <ul>
                {links.map((item) => <li key={item.label}><LandingLink item={item} /></li>)}
              </ul>
            </nav>
          ))}
        </div>
        <div className="nexus-footer-end">© {new Date().getFullYear()} TaskNexus</div>
      </div>
    </footer>
  );
}
