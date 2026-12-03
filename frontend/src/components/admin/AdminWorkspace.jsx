import { RefreshCw } from "lucide-react";
import { ProfileField } from "../profile/ProfileFields";
import "./adminWorkspace.css";

const refreshTime = new Intl.DateTimeFormat(undefined, { dateStyle: "medium", timeStyle: "short" });

export function AdminHeading({ title, description, resource }) {
  return <header className="market-heading admin-heading">
    <div><h1>{title}</h1><p className="admin-muted">{description}</p></div>
    <div className="admin-refresh">
      <span className="admin-muted" role="status">
        {resource.loading && resource.loadedAt ? "Refreshing…" : resource.loadedAt ? <>Last successful refresh <time dateTime={resource.loadedAt}>{refreshTime.format(new Date(resource.loadedAt))}</time></> : ""}
      </span>
      <button type="button" className="market-button" onClick={resource.refresh} disabled={resource.loading}>
        <RefreshCw size={15} aria-hidden="true" className={resource.loading ? "market-spinning" : undefined} /> Refresh
      </button>
    </div>
  </header>;
}

export function AdminFilters({ search, label, onSearch, children, active, onClear }) {
  return <div className="admin-filter-panel">
    <div className="admin-filter-grid">
      <ProfileField label={label} type="search" maxLength={100} value={search} onChange={onSearch} />
      {children}
    </div>
    {active.length > 0 && <div className="admin-filter-footer">
      <ul className="admin-filter-tags" aria-label="Active filters">{active.map(([key, value]) => <li key={key}>{value}</li>)}</ul>
      <button type="button" className="market-button" onClick={onClear}>Clear filters</button>
    </div>}
  </div>;
}
