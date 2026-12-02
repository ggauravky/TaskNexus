import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import { NotificationProvider } from "../../context/NotificationContext";
import { dashboardFor } from "../../utils/teams";
import CommandPalette from "../search/CommandPalette";
import { AppSidebar, MobileNavigation } from "./AppSidebar";
import AppTopbar from "./AppTopbar";
import PublicShellFrame from "./PublicShellFrame";
import { activeNavigation, breadcrumbsFor, workspaceNavigation } from "./navigationConfig";
import "./workspaceShell.css";

const EmbeddedShellContext = createContext(false);
const collapseKey = "tasknexus.sidebar.collapsed";
const desktopQuery = "(min-width: 1024px)";

function savedCollapse() {
  try {
    return window.localStorage.getItem(collapseKey) === "1";
  } catch {
    return false;
  }
}

function WorkspaceShell({ children }) {
  const { logout, user } = useAuth();
  const location = useLocation();
  const role = user?.role;
  const name = [user?.profile?.firstName, user?.profile?.lastName].filter(Boolean).join(" ") || "Your account";
  const groups = useMemo(() => workspaceNavigation(role), [role]);
  const active = activeNavigation(role, location, groups);
  const crumbs = breadcrumbsFor(role, location, active);
  const [collapsed, setCollapsed] = useState(savedCollapse);
  const [overlay, setOverlay] = useState(null);
  const drawerTrigger = useRef(null);
  const paletteTriggerRef = useRef(null);

  const changeNotifications = useCallback((open) => setOverlay((current) => open ? "notifications" : current === "notifications" ? null : current), []);
  const closeAccount = useCallback(() => setOverlay((current) => current === "account" ? null : current), []);
  const closeDrawer = useCallback(() => {
    setOverlay((current) => current === "drawer" ? null : current);
    requestAnimationFrame(() => drawerTrigger.current?.focus());
  }, []);
  const closePalette = useCallback(() => {
    setOverlay((current) => current === "palette" ? null : current);
    requestAnimationFrame(() => paletteTriggerRef.current?.focus());
  }, []);
  const openSearch = useCallback(() => {
    paletteTriggerRef.current?.focus();
    setOverlay("palette");
  }, []);

  useEffect(() => { setOverlay(null); }, [location.key]);

  useEffect(() => {
    const media = window.matchMedia(desktopQuery);
    const onChange = () => setOverlay((current) => {
      if ((media.matches && current === "drawer") || (!media.matches && current === "account")) return null;
      return current;
    });
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, []);

  useEffect(() => {
    const openPalette = (event) => {
      if (!event.defaultPrevented && (event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        const modal = document.querySelector('[role="dialog"][aria-modal="true"]');
        if (modal && !modal.classList.contains("command-palette-panel")) return;
        event.preventDefault();
        if (!modal) openSearch();
      }
    };
    document.addEventListener("keydown", openPalette);
    return () => document.removeEventListener("keydown", openPalette);
  }, [openSearch]);

  function toggleCollapse() {
    const next = !collapsed;
    setCollapsed(next);
    closeAccount();
    try {
      window.localStorage.setItem(collapseKey, next ? "1" : "0");
    } catch {
      // The toggle still works when browser storage is unavailable.
    }
  }

  async function signOut() {
    setOverlay(null);
    await logout();
  }

  const sidebar = { groups, active, name, role, dashboard: dashboardFor(role), onLogout: signOut };

  return (
    <div className="workspace-shell" data-shell-collapsed={collapsed}>
      <a className="workspace-skip" href="#workspace-content">Skip to content</a>
      <AppSidebar {...sidebar} state={collapsed} accountOpen={overlay === "account"} onCollapse={toggleCollapse}
        onAccount={() => setOverlay((current) => current === "account" ? null : "account")} onAccountClose={closeAccount} />
      <div className="workspace-body">
        <AppTopbar crumbs={crumbs} drawerTrigger={drawerTrigger} searchTrigger={paletteTriggerRef} overlay={overlay}
          onDrawer={() => setOverlay("drawer")} onSearch={openSearch}
          onNotifications={changeNotifications} />
        <div id="workspace-content" className="workspace-content" tabIndex={-1}>{children}</div>
      </div>
      {overlay === "drawer" && <MobileNavigation {...sidebar} onClose={closeDrawer} />}
      {overlay === "palette" && <CommandPalette role={role} onClose={closePalette} />}
    </div>
  );
}

export const AuthenticatedAppShell = ({ children }) => (
  <EmbeddedShellContext.Provider value>
    <NotificationProvider><WorkspaceShell>{children}</WorkspaceShell></NotificationProvider>
  </EmbeddedShellContext.Provider>
);

export const AppShellFrame = ({ children }) => {
  const { isAuthenticated } = useAuth();
  return isAuthenticated ? <AuthenticatedAppShell>{children}</AuthenticatedAppShell> : <PublicShellFrame>{children}</PublicShellFrame>;
};

export const useEmbeddedAppShell = () => useContext(EmbeddedShellContext);
