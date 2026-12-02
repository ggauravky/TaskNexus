import { useState } from "react";
import { Link } from "react-router-dom";
import { DashboardEmpty, DashboardResult, DashboardSection } from "../components/dashboard/DashboardWorkspace";
import ProjectCard from "../components/projects/ProjectCard";
import TeamShell from "../components/teams/TeamShell";
import "../components/layout/collaborationWorkspace.css";
import { useDashboardResource } from "../hooks/useDashboardResource";

const defaults = { search: "", status: "", role: "" };

export default function ProjectsPage() {
  const [form, setForm] = useState(defaults);
  const [filters, setFilters] = useState(defaults);
  const projects = useDashboardResource("/projects", { params: { limit: 50, search: filters.search || undefined, status: filters.status || undefined, role: filters.role || undefined } });
  const filtered = Object.values(filters).some(Boolean);
  const set = (key, value) => setForm((current) => ({ ...current, [key]: value }));
  function apply(event) {
    event.preventDefault();
    const next = { ...form, search: form.search.trim() };
    if (Object.keys(next).every((key) => next[key] === filters[key])) projects.refresh();
    else setFilters(next);
  }

  return <TeamShell><main className="market-dashboard collab-page">
    <header className="market-heading"><h1>Projects</h1><Link to="/teams" className="market-button">Browse teams</Link></header>
    <DashboardSection title="Your projects">
      <form className="market-filters" onSubmit={apply}>
        <label className="market-search">Project name<input type="search" name="search" value={form.search} onChange={(event) => set("search", event.target.value)} placeholder="Search projects" /></label>
        <label>Status<select name="status" value={form.status} onChange={(event) => set("status", event.target.value)}>
          <option value="">All statuses</option><option value="planning">Planning</option><option value="active">Active</option><option value="completed">Completed</option>
        </select></label>
        <label>Project role<select name="role" value={form.role} onChange={(event) => set("role", event.target.value)}>
          <option value="">All roles</option><option value="lead">Lead</option><option value="contributor">Contributor</option>
        </select></label>
        <button type="submit" className="market-button">Apply filters</button>
        {filtered && <button type="button" className="market-button" onClick={() => { setForm(defaults); setFilters(defaults); }}>Clear filters</button>}
      </form>
      <DashboardResult resource={projects} label="Projects">{({ data }) => data?.length
        ? <><div className="collab-record collab-record-head" aria-hidden="true"><span>Project</span><span>Status and access</span><span>Schedule and progress</span></div>
          <ul className="collab-list">{data.map((project) => <li key={project.id}><ProjectCard project={project} /></li>)}</ul></>
        : <DashboardEmpty title={filtered ? "No projects match these filters." : "You don’t have any projects yet."}
            description={filtered ? "Change or clear the filters to see more projects." : "Open one of your teams to find projects you can work on."} />}
      </DashboardResult>
    </DashboardSection>
  </main></TeamShell>;
}
