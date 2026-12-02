const assigneeMoves = new Set(["todo:in_progress", "todo:blocked", "in_progress:blocked", "blocked:in_progress", "in_progress:done"]);

export function projectTaskMoves(task, permissions, viewerId, transitions) {
  const candidates = transitions[task.status] || [];
  if (permissions.manage_tasks) return candidates;
  if (!permissions.update_assigned_task || !viewerId || !task.assignee_ids?.includes(viewerId)) return [];
  return candidates.filter((status) => assigneeMoves.has(task.status + ":" + status));
}

export function projectWorkspaceTabs(permissions = {}) {
  const tabs = [["overview", "Overview"]];
  if (permissions.view_workspace) tabs.push(["tasks", "Tasks"], ["milestones", "Milestones"]);
  tabs.push(["members", "Members"]);
  if (permissions.view_workspace && permissions.view_contributions) tabs.push(["contributions", "Contributions"]);
  if (permissions.view_workspace && permissions.view_activity) tabs.push(["activity", "Activity"]);
  return tabs;
}
