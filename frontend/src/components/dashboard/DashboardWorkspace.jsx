import { ChevronLeft, ChevronRight, RefreshCw, Search, Settings2 } from "lucide-react";
import { Link } from "react-router-dom";
import { dashboardViews } from "../../utils/dashboardViews";
import "./dashboard.css";

export function DashboardWorkspace({ role, view, viewTo, compact, refreshing, onRefresh, onSettings, actions, children }) {
  return (
    <main className="market-dashboard" data-compact={compact || undefined}>
      <header className="market-heading">
        <h1>{role === "client" ? "Client workspace" : "Freelancer workspace"}</h1>
        <div className="market-heading-actions">
          {actions}
          <button className="market-button market-icon-button" type="button" onClick={onRefresh} disabled={refreshing} aria-label="Refresh workspace" title="Refresh workspace">
            <RefreshCw size={16} className={refreshing ? "market-spinning" : undefined} aria-hidden="true" />
          </button>
          <button className="market-button market-icon-button" type="button" onClick={onSettings} aria-label="Open workspace settings" title="Workspace settings">
            <Settings2 size={17} aria-hidden="true" />
          </button>
        </div>
      </header>
      <nav className="market-tabs" aria-label="Dashboard views">
        {Object.entries(dashboardViews[role]).map(([id, label]) => (
          <Link key={id} to={viewTo(id)} aria-current={view === id ? "page" : undefined}>{label}</Link>
        ))}
      </nav>
      <div className="market-content">{children}</div>
    </main>
  );
}

export function DashboardMetrics({ items }) {
  return (
    <dl className="market-metrics" aria-label="Workspace summary">
      {items.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}
    </dl>
  );
}

export function DashboardSection({ title, action, tone, children }) {
  return (
    <section className={tone ? "market-section market-section-attention" : "market-section"}>
      <header className="market-section-heading"><h2>{title}</h2>{action}</header>
      {children}
    </section>
  );
}

export function DashboardEmpty({ title, description }) {
  return <div className="market-empty"><p>{title}</p>{description && <p>{description}</p>}</div>;
}

export function DashboardResult({ resource, label, children }) {
  return (
    <div aria-busy={resource.loading}>
      {resource.error && (
        <div className="market-error">
          <div role="alert"><strong>Could not load {label.toLowerCase()}</strong><p>{resource.error}</p></div>
          <button type="button" className="market-button" onClick={resource.refresh}>Try again</button>
        </div>
      )}
      {resource.data ? children(resource.data) : resource.loading && (
        <div className="market-loading">
          <p role="status">Loading {label.toLowerCase()}…</p>
          <div aria-hidden="true"><span /><span /><span /></div>
        </div>
      )}
    </div>
  );
}

export function DashboardFilters({ search, onSearch, statuses, status, onStatus, sort, onSort, onClear }) {
  return (
    <div className="market-filters">
      <label className="market-search">
        <span>Search tasks</span>
        <span className="market-search-input">
          <Search size={16} aria-hidden="true" />
          <input type="search" name="taskSearch" autoComplete="off" value={search} onChange={(event) => onSearch(event.target.value)} placeholder="Search by title" />
        </span>
      </label>
      {statuses && <label>Status<select name="status" value={status} onChange={(event) => onStatus(event.target.value)}>
        {statuses.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
      </select></label>}
      <label>Sort by<select name="sort" value={sort} onChange={(event) => onSort(event.target.value)}>
        <option value="newest">Newest first</option><option value="oldest">Oldest first</option>
      </select></label>
      {(search || status) && <button className="market-button" type="button" onClick={onClear}>Clear filters</button>}
    </div>
  );
}

export function DashboardPagination({ pagination, onPage, loading }) {
  if (!pagination || (pagination.totalPages <= 1 && pagination.page <= 1)) return null;
  const lastPage = Math.max(1, pagination.totalPages);
  if (pagination.page > lastPage) {
    return <nav className="market-pagination" aria-label="Pagination">
      <p aria-live="polite">This page is no longer available.</p>
      <button type="button" className="market-button" onClick={() => onPage(lastPage)}>Back to page {lastPage}</button>
    </nav>;
  }
  return (
    <nav className="market-pagination" aria-label="Pagination">
      <p aria-live="polite">Page {pagination.page} of {pagination.totalPages}</p>
      <div>
        <button type="button" className="market-button" disabled={loading || !pagination.hasPrevious} onClick={() => onPage(pagination.page - 1)}>
          <ChevronLeft size={16} aria-hidden="true" /> Previous
        </button>
        <button type="button" className="market-button" disabled={loading || !pagination.hasNext} onClick={() => onPage(pagination.page + 1)}>
          Next <ChevronRight size={16} aria-hidden="true" />
        </button>
      </div>
    </nav>
  );
}

export function DashboardTable({ label, columns, rows }) {
  return (
    <table className="market-table" role="table" aria-label={label}>
      <thead role="rowgroup"><tr role="row">{columns.map(([id, title]) => (
        <th key={id} role="columnheader" scope="col" className={`market-col-${id}`}>
          {title}
        </th>
      ))}</tr></thead>
      <tbody role="rowgroup">{rows.map(({ key, values }) => (
        <tr key={key} role="row">{columns.map(([id, title]) => (
          <td key={id} role="cell" className={`market-col-${id}`}>
            {id !== "task" && id !== "reference" && id !== "action" && <span className="market-cell-label" aria-hidden="true">{title}</span>}
            {values[id]}
          </td>
        ))}</tr>
      ))}</tbody>
    </table>
  );
}
