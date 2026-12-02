const publicTitles = {
  project_participation: "Joined the project",
  project_role: "Project role recorded",
  project_task_completion: "Completed project work",
  external_link: "External contribution link",
};

export function projectShowcaseEvidencePreview(selectedIds, evidenceById) {
  return selectedIds.map((id) => evidenceById.get(id)).filter((item) => item?.status === "active" && item.public_safe).map((item) => {
    const github = item.type === "github_commit" || item.type === "github_pull_request";
    return {
      id: item.id,
      type: item.type,
      verification: item.verification,
      title: github ? item.title : publicTitles[item.type],
      source_url: github ? item.source_url : null,
      occurred_at: item.occurred_at,
    };
  });
}
