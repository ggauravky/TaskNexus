import { useEffect, useRef, useState } from "react";
import { Briefcase, CalendarRange, HeartHandshake, History, LayoutDashboard, LogIn, Menu, X } from "lucide-react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { NexusMark } from "../common/NexusMark";

const publicLinks = [
  { to: "/opportunities", label: "Opportunities", icon: Briefcase },
  { to: "/hackathons", label: "Hackathons", icon: CalendarRange },
  { to: "/services", label: "Services", icon: LayoutDashboard },
  { to: "/blog", label: "Blog", icon: History },
  { to: "/support-jar", label: "Support", icon: HeartHandshake },
];

function PublicLink({ item, mobile, onNavigate }) {
  const Icon = item.icon;
  const base = mobile ? "app-mobile-nav-link" : "app-nav-link";
  return <NavLink to={item.to} onClick={onNavigate} className={({ isActive }) => base + (isActive ? " is-active" : "")}><Icon className="h-4 w-4" aria-hidden="true" />{item.label}</NavLink>;
}

export default function PublicShellFrame({ children }) {
  const [open, setOpen] = useState(false);
  const menuButton = useRef(null);
  const menu = useRef(null);
  const { pathname } = useLocation();

  useEffect(() => { setOpen(false); }, [pathname]);

  useEffect(() => {
    if (!open) return undefined;
    const focusable = () => Array.from(menu.current?.querySelectorAll("a[href], button:not([disabled])") || []);
    focusable()[0]?.focus();
    function onKeyDown(event) {
      if (event.key === "Escape") {
        setOpen(false);
        menuButton.current?.focus();
      } else if (event.key === "Tab") {
        const items = focusable();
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
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open]);

  return (
    <div className="app-shell min-h-[100dvh] bg-[#010102] text-[#f7f8f8]">
      <header className="app-shell-header">
        <div className="app-shell-bar">
          <Link to="/" className="app-brand"><NexusMark className="app-brand-mark" /><span className="truncate">TaskNexus</span></Link>
          <nav className="app-desktop-nav" aria-label="Primary navigation">
            {publicLinks.map((item) => <PublicLink key={item.to} item={item} />)}
          </nav>
          <div className="ml-auto flex items-center gap-2">
            <div className="hidden items-center gap-2 xl:flex">
              <Link to="/login" className="team-button-secondary"><LogIn className="h-4 w-4" /> Sign in</Link>
              <Link to="/register" className="team-button-primary">Create account</Link>
            </div>
            <button ref={menuButton} type="button" className="team-icon-button xl:hidden"
              aria-expanded={open} aria-controls={open ? "app-mobile-navigation" : undefined}
              aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)}>
              {open ? <X className="h-5 w-5" aria-hidden="true" /> : <Menu className="h-5 w-5" aria-hidden="true" />}
            </button>
          </div>
        </div>
        {open && (
          <div ref={menu} id="app-mobile-navigation" className="app-mobile-menu">
            <nav className="grid gap-1 sm:grid-cols-2" aria-label="Mobile navigation">
              {publicLinks.map((item) => <PublicLink key={item.to} item={item} mobile onNavigate={() => setOpen(false)} />)}
            </nav>
            <div className="mt-3 grid grid-cols-2 gap-2 border-t border-[#23252a] pt-3">
              <Link to="/login" className="team-button-secondary">Sign in</Link>
              <Link to="/register" className="team-button-primary">Create account</Link>
            </div>
          </div>
        )}
      </header>
      <div className="app-shell-content">{children}</div>
    </div>
  );
}
