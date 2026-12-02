import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { projectTaskMoves, projectWorkspaceTabs } from "../src/utils/projectWorkspace.js";
import { workspaceSection, workspaceSectionSearch } from "../src/utils/workspaceSection.js";

test("public project URLs cannot activate private workspace tabs", () => {
  const publicTabs = projectWorkspaceTabs({ view_workspace: false, view_activity: true, view_contributions: true });
  assert.deepEqual(publicTabs.map(([id]) => id), ["overview", "members"]);
  assert.equal(workspaceSection("?tab=tasks", publicTabs, "overview"), "overview");
  assert.equal(workspaceSection("?tab=__proto__", publicTabs, "overview"), "overview");
  const permitted = projectWorkspaceTabs({ view_workspace: true, view_activity: true });
  assert.equal(workspaceSection("?tab=activity", permitted, "overview"), "activity");
  assert.equal(workspaceSection("?tab=contributions", permitted, "overview"), "overview");
  assert.equal(workspaceSectionSearch("?tab=activity&ref=project", "overview", "overview"), "ref=project");
});

const { projectTaskTransitions: transitions } = JSON.parse(readFileSync(new URL("../../shared/contracts/domain.json", import.meta.url), "utf8"));

test("project task moves require assignment and preserve domain transitions", () => {
  const task = { status: "in_progress", assignee_ids: ["worker"] };
  assert.deepEqual(projectTaskMoves(task, { update_assigned_task: true }, "viewer", transitions), []);
  assert.deepEqual(projectTaskMoves(task, {}, "worker", transitions), []);
  assert.deepEqual(projectTaskMoves(task, { update_assigned_task: true }, "worker", transitions), ["blocked", "done"]);
  assert.ok(projectTaskMoves(task, { manage_tasks: true }, "viewer", transitions).includes("todo"));
});
