import { Link } from "react-router-dom";
import { formatDate, progressPercent, projectPath, PROJECT_STATUS_LABELS } from "../../utils/projects";

export default function ProjectCard({ project }) {
  const summary = project.task_summary;
  const skills = (project.skills || []).slice(0, 4).map(({ name }) => name);
  const tags = (project.tags || []).slice(0, 3);
  return (
    <article className="collab-record collab-project-record">
      <div className="collab-record-title"><div className="collab-record-content">
        {project.team?.name && <p className="collab-muted">{project.team.name}</p>}
        <h3><Link to={projectPath(project)}>{project.name}</Link></h3>
        {project.tagline && <p>{project.tagline}</p>}
        {(skills.length + tags.length > 0) && <p className="collab-muted">{[...skills, ...tags].join(", ")}</p>}
      </div></div>
      <div className="collab-record-content">
        <p className="collab-status">{PROJECT_STATUS_LABELS[project.status]}</p>
        <p className="collab-muted">{project.effective_visibility === "team" ? "Team only" : "Public summary"}</p>
        {project.viewer_relationship?.role && <p className="collab-muted capitalize">{project.viewer_relationship.role}</p>}
      </div>
      <div className="collab-record-content">
        {project.target_date && <p className="collab-muted">Target {formatDate(project.target_date)}</p>}
        {summary?.total > 0 && <><progress className="collab-progress" value={progressPercent(summary)} max="100" aria-label={project.name + " task progress"} />
          <p className="collab-muted">{summary.done ?? 0}/{summary.total} tasks complete</p></>}
        {Number.isFinite(project.participant_count) && <p className="collab-muted">{project.participant_count} {project.participant_count === 1 ? "participant" : "participants"}</p>}
      </div>
    </article>
  );
}
