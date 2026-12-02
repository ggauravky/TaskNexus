import { Link, useLocation } from "react-router-dom";
import { workspaceSectionSearch } from "../../utils/workspaceSection";
import "./collaborationWorkspace.css";

export function WorkspaceViews({ sections, current, fallback, label }) {
  const { pathname, search } = useLocation();
  return <nav className="market-tabs collab-tabs" aria-label={label}>
    {sections.map(([id, title]) => <Link key={id} to={{ pathname, search: workspaceSectionSearch(search, id, fallback) }}
      aria-current={id === current ? "page" : undefined}>{title}</Link>)}
  </nav>;
}
