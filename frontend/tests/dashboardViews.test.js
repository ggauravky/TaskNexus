import assert from "node:assert/strict";
import test from "node:test";
import { parseDashboardCommand, safeCommandTarget } from "../src/utils/commandPalette.js";
import { dashboardViewSearch } from "../src/utils/dashboardViews.js";
import { activeNavigation, breadcrumbsFor } from "../src/components/layout/navigationConfig.js";

test("dashboard destinations round trip with role-specific views and consume create actions", () => {
  for (const [role, views] of [["client", ["overview", "tasks", "deliveries", "payments"]], ["freelancer", ["overview", "work", "available", "earnings", "reviews"]]]) {
    for (const view of views) {
      const query = dashboardViewSearch("?view=unsupported&action=create-task&fixture=1", view);
      assert.deepEqual(parseDashboardCommand(query, role), { view, action: null });
      assert.equal(new URLSearchParams(query).get("fixture"), "1");
    }
  }
  assert.equal(dashboardViewSearch("?view=tasks", "overview"), "");
  assert.equal(parseDashboardCommand("?view=payments", "freelancer").view, "overview");
  assert.equal(parseDashboardCommand("?view=reviews", "client").view, "overview");
  assert.equal(parseDashboardCommand("?view=__proto__", "client").view, "overview");
  assert.equal(safeCommandTarget("/client/dashboard?action=create-task&view=payments"), null);
});

test("dashboard breadcrumbs reflect record tabs without selecting an unrelated sidebar item", () => {
  const client = { pathname: "/client/dashboard", search: "?view=payments" };
  const freelancer = { pathname: "/freelancer/dashboard", search: "?view=reviews" };
  assert.deepEqual(breadcrumbsFor("client", client), [{ label: "Workspace", to: client.pathname }, { label: "Payments" }]);
  assert.equal(activeNavigation("client", client), undefined);
  assert.equal(breadcrumbsFor("freelancer", freelancer).at(-1).label, "Reviews");
  assert.equal(activeNavigation("freelancer", { ...freelancer, search: "?view=work" }).label, "My work");
});
