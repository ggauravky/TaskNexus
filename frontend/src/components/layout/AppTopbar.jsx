import { ChevronRight, Menu } from "lucide-react";
import { Link } from "react-router-dom";
import NotificationBell from "../notifications/NotificationBell";
import SearchTrigger from "../search/SearchTrigger";

export default function AppTopbar({ crumbs, drawerTrigger, searchTrigger, onDrawer, onSearch, overlay, onNotifications }) {
  return (
    <header className="workspace-topbar">
      <button className="workspace-icon workspace-drawer-trigger" type="button" ref={drawerTrigger} aria-label="Open workspace navigation" aria-haspopup="dialog" aria-expanded={overlay === "drawer"} onClick={onDrawer}><Menu size={20} aria-hidden="true" /></button>
      <nav className="workspace-breadcrumb" aria-label="Breadcrumb">
        <ol>
          {crumbs.map(({ label, to }, index) => {
            const current = index === crumbs.length - 1;
            return (
              <li key={label + index}>
                {index > 0 && <ChevronRight size={13} aria-hidden="true" />}
                {to ? <Link to={to}>{label}</Link> : <span aria-current={current ? "page" : undefined}>{label}</span>}
              </li>
            );
          })}
        </ol>
      </nav>
      <div className="workspace-tools">
        <SearchTrigger ref={searchTrigger} onClick={onSearch} />
        <NotificationBell open={overlay === "notifications"} onOpenChange={onNotifications} />
      </div>
    </header>
  );
}
