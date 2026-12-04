import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { ArrowRight, Menu, X } from "lucide-react";
import { NexusMark } from "../common/NexusMark";

const links = [
  { to: "/opportunities", label: "Opportunities" },
  { to: "/hackathons", label: "Hackathons" },
  { to: "/services", label: "Services" },
  { to: "/blog", label: "Blog" },
  { to: "/support-jar", label: "Support Jar" },
];

const PublicNavigation = ({ dark = true }) => {
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();
  const menuButtonRef = useRef(null);
  const panelRef = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;

    const focusable = () =>
      Array.from(
        panelRef.current?.querySelectorAll(
          'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
        ) || [],
      );

    focusable()[0]?.focus();

    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        menuButtonRef.current?.focus();
        return;
      }

      if (event.key === "Tab") {
        const items = focusable();
        if (!items.length) return;
        const first = items[0];
        const last = items[items.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    };

    const handlePointerDown = (event) => {
      if (
        !panelRef.current?.contains(event.target) &&
        !menuButtonRef.current?.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    const desktop = window.matchMedia("(min-width: 1024px)");
    const handleBreakpoint = () => { if (desktop.matches) setOpen(false); };
    desktop.addEventListener("change", handleBreakpoint);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
      desktop.removeEventListener("change", handleBreakpoint);
    };
  }, [open]);

  const textClass = dark ? "text-slate-300 hover:text-white" : "text-slate-600 hover:text-slate-950";

  return (
    <nav aria-label="Primary navigation" className="relative z-40 mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
      <Link to="/" className="inline-flex items-center gap-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-400">
        <NexusMark className={`h-8 w-8 shrink-0 ${dark ? "text-[#b1c0ff]" : "text-[#4c59a8]"}`} />
        <span className={`text-base font-semibold tracking-tight ${dark ? "text-white" : "text-slate-950"}`}>TaskNexus</span>
      </Link>

      <div className="hidden items-center gap-1 lg:flex">
        {links.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            className={({ isActive }) =>
              `rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 ${isActive ? (dark ? "bg-white/10 text-white" : "bg-slate-100 text-slate-950") : textClass}`
            }
          >
            {item.label}
          </NavLink>
        ))}
      </div>

      <div className="hidden items-center gap-2 lg:flex">
        <Link to="/login" className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-primary-400 ${textClass}`}>
          Sign in
        </Link>
        <Link to="/register" className="team-button-primary">
          Get started <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </div>

      <button
        ref={menuButtonRef}
        type="button"
        aria-label={open ? "Close navigation menu" : "Open navigation menu"}
        aria-expanded={open}
        aria-controls={open ? "mobile-public-menu" : undefined}
        onClick={() => setOpen((value) => !value)}
        className={`inline-flex h-11 w-11 items-center justify-center rounded-lg border lg:hidden ${dark ? "border-white/10 bg-white/5 text-white" : "border-slate-200 bg-white text-slate-900"}`}
      >
        {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
      </button>

      {open ? (
        <div
          ref={panelRef}
          id="mobile-public-menu"
          className={`absolute left-4 right-4 top-[calc(100%+0.5rem)] max-h-[calc(100dvh-5rem)] overflow-y-auto rounded-xl border p-3 shadow-2xl lg:hidden ${dark ? "border-white/10 bg-[#0f1011] text-white" : "border-slate-200 bg-white text-slate-950"}`}
        >
          <div className="grid gap-1">
            {links.map((item) => (
              <NavLink key={item.to} to={item.to} onClick={() => setOpen(false)} className={({ isActive }) => `rounded-lg px-3 py-3 text-sm font-medium ${isActive ? "bg-[var(--tn-surface-hover)] text-[var(--tn-text)]" : textClass}`}>
                {item.label}
              </NavLink>
            ))}
          </div>
          <div className={`mt-3 grid grid-cols-2 gap-2 border-t pt-3 ${dark ? "border-white/10" : "border-slate-200"}`}>
            <Link to="/login" onClick={() => setOpen(false)} className={`inline-flex min-h-11 items-center justify-center rounded-lg border text-sm font-semibold ${dark ? "border-white/15 text-white" : "border-slate-200 text-slate-800"}`}>
              Sign in
            </Link>
            <Link to="/register" onClick={() => setOpen(false)} className="team-button-primary min-h-11 justify-center">
              Get started
            </Link>
          </div>
        </div>
      ) : null}
    </nav>
  );
};

export default PublicNavigation;
