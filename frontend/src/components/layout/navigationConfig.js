import { matchPath } from "react-router-dom";
import { BarChart3, Bell, Briefcase, CalendarRange, Compass, FolderKanban, GitPullRequest, Inbox, LayoutDashboard, ListChecks, Plus, UserRound, Users, UsersRound } from "lucide-react";
import { parseDashboardCommand, quickActionsFor } from "../../utils/commandPalette.js";
import { dashboardViews } from "../../utils/dashboardViews.js";
import { dashboardFor } from "../../utils/teams.js";

const projectPattern = "/teams/:teamSlug/projects/:projectSlug";

const workspaceItems = [
  { to: "/teams", label: "Teams", icon: UsersRound, paths: ["/teams/:slug", "/teams/:slug/settings"] },
  { to: "/projects", label: "Projects", icon: FolderKanban, paths: [projectPattern, projectPattern + "/settings", projectPattern + "/showcase"] },
];

const networkItems = [
  { to: "/people", label: "People discovery", icon: Compass },
  { to: "/collaboration", label: "Requests", icon: Inbox },
  { to: "/contributions", label: "Contributions", icon: GitPullRequest },
];

const careerItems = [
  { to: "/hackathons", label: "Hackathons", icon: CalendarRange, paths: ["/hackathons/:slug"] },
  { to: "/opportunities", label: "Opportunities", icon: Briefcase, paths: ["/opportunities/:slug"] },
  { to: "/applications", label: "Applications", icon: ListChecks },
  { to: "/organization-invitations", label: "Organization invitations", icon: Inbox },
];

const adminItems = [
  { to: "/admin/tasks", label: "Task management", icon: ListChecks, paths: ["/tasks/:taskId"] },
  { to: "/admin/users", label: "Users", icon: Users },
  { to: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

export const accountItems = [
  { to: "/profile", label: "Professional profile", icon: UserRound, paths: ["/profile/onboarding"] },
  { to: "/notifications", label: "Notifications", icon: Bell },
];

const roleCommands = {
  client: [["create-task", Plus], ["my-tasks", ListChecks, "tasks"], ["review-deliveries", Inbox, "deliveries"]],
  freelancer: [["my-work", ListChecks, "work"], ["find-work", Compass, "available"]],
};

export function workspaceNavigation(role) {
  const actions = quickActionsFor(role);
  const commands = (roleCommands[role] || []).map(([id, icon, view]) => {
    const action = actions.find((item) => item.id === id);
    return { to: action.target, label: action.title, icon, command: id, view };
  });
  const overview = { to: dashboardFor(role), label: role === "admin" ? "Admin dashboard" : "Overview", icon: LayoutDashboard };
  return [
    { label: "Workspace", items: [...(role === "admin" ? [] : [overview, ...commands]), ...workspaceItems] },
    { label: "Network", items: networkItems },
    { label: "Career", items: careerItems },
    ...(role === "admin" ? [{ label: "Administration", items: [overview, ...adminItems] }] : []),
  ];
}

const matches = (pattern, pathname) => Boolean(matchPath({ path: pattern, end: true }, pathname));

export function activeNavigation(role, { pathname, search }, groups = workspaceNavigation(role)) {
  const items = groups.flatMap(({ items: entries }) => entries);
  if (matches(dashboardFor(role), pathname)) {
    const { view, action } = parseDashboardCommand(search, role);
    return items.find((item) => item.command && (action ? item.command === action : item.view === view))
      || (view === "overview" ? items.find((item) => item.to === dashboardFor(role)) : undefined);
  }
  if (matches("/tasks/:taskId", pathname) && role !== "admin") {
    return items.find((item) => item.command === (role === "freelancer" ? "my-work" : "my-tasks"));
  }
  return [...items, ...accountItems].find((item) => !item.command
    && [item.to, ...(item.paths || [])].some((pattern) => matches(pattern, pathname)));
}

export function breadcrumbsFor(role, location, active = activeNavigation(role, location)) {
  const { pathname } = location;
  const path = pathname.replace(/\/+$/, "");
  if (matches(projectPattern + "/settings", path) || matches(projectPattern + "/showcase", path)) {
    return [
      { label: "Teams", to: "/teams" },
      { label: "Project details", to: path.slice(0, path.lastIndexOf("/")) },
      { label: matches(projectPattern + "/settings", path) ? "Settings" : "Showcase editor" },
    ];
  }
  if (matches(projectPattern, path)) {
    const team = path.slice(0, path.toLowerCase().lastIndexOf("/projects/"));
    return [{ label: "Teams", to: "/teams" }, { label: "Team details", to: team }, { label: "Project details" }];
  }
  if (matches("/teams/:slug/settings", path)) {
    return [{ label: "Teams", to: "/teams" }, { label: "Team details", to: path.slice(0, path.lastIndexOf("/")) }, { label: "Settings" }];
  }
  if (matches("/organizations/:slug/workspace", path)) {
    return [{ label: "Organization", to: path.slice(0, path.lastIndexOf("/")) }, { label: "Workspace" }];
  }
  if (matches("/organizations/:slug", path)) return [{ label: "Organization" }];
  if (matches("/tasks/:taskId", path)) {
    return [...(active ? [{ label: active.label, to: active.to }] : []), { label: "Task workspace" }];
  }
  const detail = [
    ["/teams/:slug", "/teams", "Teams", "Team details"],
    ["/hackathons/:slug", "/hackathons", "Hackathons", "Hackathon details"],
    ["/opportunities/:slug", "/opportunities", "Opportunities", "Opportunity details"],
    ["/profile/onboarding", "/profile", "Professional profile", "Profile setup"],
  ].find(([pattern]) => matches(pattern, path));
  if (detail) return [{ to: detail[1], label: detail[2] }, { label: detail[3] }];
  if (dashboardViews[role] && matches(dashboardFor(role), path)) {
    const { view, action } = parseDashboardCommand(location.search, role);
    return [{ label: "Workspace", ...(view !== "overview" && { to: dashboardFor(role) }) }, { label: action ? active?.label : dashboardViews[role][view] }];
  }
  if (matches("/admin/dashboard", path)) return [{ label: "Administration" }, { label: "Admin dashboard" }];
  if (role === "admin" && active?.to.startsWith("/admin/")) {
    return [{ label: "Administration", to: "/admin/dashboard" }, { label: active.label }];
  }
  return [{ label: "Workspace", ...(active?.to !== dashboardFor(role) && { to: dashboardFor(role) }) }, { label: active?.label || "Overview" }];
}
