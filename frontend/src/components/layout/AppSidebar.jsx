import { useEffect, useRef } from "react";
import { ChevronsUpDown, LogOut, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { Link } from "react-router-dom";
import { initials } from "../../utils/teams";
import { NexusMark } from "../marketing/landing/LandingChrome";
import { accountItems } from "./navigationConfig";

function AccountActions({ active, onNavigate, onLogout }) {
  return (
    <>
      {accountItems.map(({ to, label, icon: Icon }) => (
        <Link key={to} className="workspace-account-action" to={to} aria-current={active?.to === to ? "page" : undefined} onClick={onNavigate}>
          <Icon size={16} aria-hidden="true" />{label}
        </Link>
      ))}
      <button className="workspace-account-action" type="button" onClick={onLogout}><LogOut size={16} aria-hidden="true" /> Sign out</button>
    </>
  );
}

function AccountMenu({ name, role, open, onToggle, onClose, active, onLogout }) {
  const root = useRef(null);
  const trigger = useRef(null);
  const panel = useRef(null);

  useEffect(() => {
    if (!open) return undefined;
    panel.current?.querySelector("a")?.focus();
    const dismiss = (event) => {
      if (!root.current?.contains(event.target)) onClose();
    };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, onClose]);

  return (
    <div className="workspace-account" ref={root} onBlur={(event) => {
      if (open && !event.currentTarget.contains(event.relatedTarget)) onClose();
    }} onKeyDown={(event) => {
      if (open && event.key === "Escape") {
        event.preventDefault();
        trigger.current?.focus();
        onClose();
      }
    }}>
      <button ref={trigger} type="button" className="workspace-identity" aria-label={"Account menu, " + name + ", " + role} aria-expanded={open} aria-controls={open ? "workspace-account-menu" : undefined} onClick={onToggle}>
        <span className="workspace-avatar" aria-hidden="true">{initials(name)}</span>
        <span className="workspace-identity-text"><strong>{name}</strong><span>{role}</span></span>
        <ChevronsUpDown className="workspace-identity-caret" size={14} aria-hidden="true" />
      </button>
      {open && <div className="workspace-account-menu" id="workspace-account-menu" ref={panel}><AccountActions active={active} onNavigate={onClose} onLogout={onLogout} /></div>}
    </div>
  );
}

function SidebarLinks({ groups, active, onNavigate }) {
  return (
    <nav className="workspace-nav" aria-label="Workspace navigation">
      {groups.map(({ label, items }) => (
        <div className="workspace-nav-group" key={label}>
          <p className="workspace-group-title">{label}</p>
          <ul>
            {items.map(({ to, label: text, icon: Icon }) => (
              <li key={to}>
                <Link to={to} className="workspace-link" aria-current={active?.to === to ? "page" : undefined} aria-label={text} onClick={onNavigate}>
                  <Icon size={17} aria-hidden="true" />
                  <span className="workspace-link-text" aria-hidden="true">{text}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function SidebarBrand({ dashboard, onNavigate }) {
  return <Link className="workspace-brand" to={dashboard} aria-label="TaskNexus workspace" onClick={onNavigate}><NexusMark /><span>TaskNexus</span></Link>;
}

export function AppSidebar({ groups, active, state, dashboard, name, role, accountOpen, onCollapse, onAccount, onAccountClose, onLogout }) {
  const ToggleIcon = state ? PanelLeftOpen : PanelLeftClose;
  return (
    <aside className="workspace-sidebar" aria-label="TaskNexus sidebar">
      <div className="workspace-sidebar-header">
        <SidebarBrand dashboard={dashboard} />
        <button className="workspace-icon workspace-collapse" type="button" aria-label={state ? "Expand sidebar" : "Collapse sidebar"} aria-expanded={!state} onClick={onCollapse}><ToggleIcon size={18} aria-hidden="true" /></button>
      </div>
      <SidebarLinks groups={groups} active={active} />
      <AccountMenu name={name} role={role} active={active} open={accountOpen} onToggle={onAccount} onClose={onAccountClose} onLogout={onLogout} />
    </aside>
  );
}

export function MobileNavigation({ groups, active, dashboard, name, role, onClose, onLogout }) {
  const ref = useRef(null);
  useEffect(() => {
    const dialog = ref.current;
    const previousOverflow = document.body.style.overflow;
    dialog.showModal();
    document.body.style.overflow = "hidden";
    return () => {
      dialog.close();
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <dialog ref={ref} className="workspace-drawer" aria-label="Workspace menu" onCancel={(event) => {
      event.preventDefault();
      onClose();
    }} onClick={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <div className="workspace-drawer-inner">
        <div className="workspace-sidebar-header">
          <SidebarBrand dashboard={dashboard} onNavigate={onClose} />
          <button autoFocus className="workspace-icon" type="button" aria-label="Close workspace navigation" onClick={onClose}><X size={20} aria-hidden="true" /></button>
        </div>
        <SidebarLinks groups={groups} active={active} onNavigate={onClose} />
        <div className="workspace-drawer-account">
          <div className="workspace-identity">
            <span className="workspace-avatar" aria-hidden="true">{initials(name)}</span>
            <span className="workspace-identity-text"><strong>{name}</strong><span>{role}</span></span>
          </div>
          <AccountActions active={active} onNavigate={onClose} onLogout={onLogout} />
        </div>
      </div>
    </dialog>
  );
}
