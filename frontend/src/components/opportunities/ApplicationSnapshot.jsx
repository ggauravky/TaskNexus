import EvidenceRecord from "../proof/EvidenceRecord";

export default function ApplicationSnapshot({ snapshot }) {
  if (!snapshot) return <p className="career-copy">No submitted snapshot is available.</p>;
  const { projects = [], evidence = [], education = [], skills = [] } = snapshot;
  return <section className="career-section">
    <h3 className="font-semibold">Submitted snapshot</h3>
    <p className="career-copy">The information shared when this application was submitted.</p>
    <p className="mt-3 font-medium">{snapshot.display_name}{snapshot.headline && ` · ${snapshot.headline}`}</p>
    <div className="career-stack mt-4">
      <div><h4 className="font-medium">Selected projects</h4>
        {projects.length ? <ul className="career-timeline">{projects.map((project) => <li key={project.id}>
          <strong>{project.name}</strong><span className="career-copy">{project.participant_role}{project.tagline && ` · ${project.tagline}`}</span>
        </li>)}</ul> : <p className="career-copy">No projects shared.</p>}</div>
      <div><h4 className="font-medium">Selected evidence</h4>
        {evidence.length ? <ul className="career-records mt-2">{evidence.map((item) => <li key={item.id} className="py-3">
          <EvidenceRecord item={{ id: item.id, title: item.title, type: item.evidence_type, verification: item.verification_level,
            occurred_at: item.occurred_at, source_url: item.source_url }} />
          {item.summary && <p className="career-copy">{item.summary}</p>}
        </li>)}</ul> : <p className="career-copy">No evidence shared.</p>}</div>
      {skills.length > 0 && <div><h4 className="font-medium">Self-reported skills</h4><p className="career-copy">{skills.map((skill) => skill.name).join(" · ")}</p></div>}
      {education.length > 0 && <div><h4 className="font-medium">Education</h4><ul>{education.map((item, index) =>
        <li key={`${item.institution}-${index}`} className="career-copy">{[item.degree_course, item.field_of_study, item.institution, item.end_year].filter(Boolean).join(" · ")}</li>)}</ul></div>}
    </div>
  </section>;
}
