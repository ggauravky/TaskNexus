import test from "node:test";
import assert from "node:assert/strict";
import { workspaceNavigation, activeNavigation, breadcrumbsFor } from "../src/components/layout/navigationConfig.js";

test("workspace links respect account roles and use allowlisted dashboard commands", () => {
  const links = (role) => workspaceNavigation(role).flatMap(({ items }) => items.map(({ to }) => to));
  assert.ok(links("client").includes("/client/dashboard?action=create-task"));
  assert.ok(links("freelancer").includes("/freelancer/dashboard?view=available"));
  assert.ok(!links("client").includes("/admin/users"));
  assert.ok(links("admin").includes("/admin/users"));
});

test("project routes activate projects without also selecting teams", () => {
  assert.equal(activeNavigation("client", { pathname: "/teams/fieldnotes/projects/reader/settings", search: "" }).to, "/projects");
  assert.equal(activeNavigation("client", { pathname: "/teams/fieldnotes/settings", search: "" }).to, "/teams");
  assert.equal(activeNavigation("client", { pathname: "/teams-other", search: "" }), undefined);
});

test("dashboard commands and workspace links resolve to one active item", () => {
  assert.equal(activeNavigation("client", { pathname: "/client/dashboard", search: "?view=deliveries" }).label, "Review deliveries");
  assert.equal(activeNavigation("client", { pathname: "/client/dashboard", search: "?view=unsupported" }).label, "Overview");
  assert.equal(activeNavigation("admin", { pathname: "/tasks/fixture", search: "" }).to, "/admin/tasks");
});

test("nested breadcrumbs use valid parent destinations without exposing slugs as labels", () => {
  assert.deepEqual(breadcrumbsFor("client", { pathname: "/teams/alpha/projects/bravo/settings", search: "" }), [
    { label: "Teams", to: "/teams" },
    { label: "Project details", to: "/teams/alpha/projects/bravo" },
    { label: "Settings" },
  ]);
  assert.deepEqual(breadcrumbsFor("client", { pathname: "/organizations/fieldnotes/workspace", search: "" }), [
    { label: "Organization", to: "/organizations/fieldnotes" },
    { label: "Workspace" },
  ]);
});
