import test from "node:test";
import assert from "node:assert/strict";
import { hackathonSubmissionsOpen, submissionHasEdits } from "../src/utils/hackathons.js";
import { visibleOrganizationTabs } from "../src/utils/opportunities.js";

test("unchanged submission is safe to finalize after a checklist reorder", () => {
  const saved = { repository_url: "https://example.test/repo", checklist: [{ type: "repository", completed: true }, { type: "team_confirmed", completed: true }] };
  assert.equal(submissionHasEdits({ repositoryUrl: saved.repository_url, checklist: [...saved.checklist].reverse() }, saved), false);
  assert.equal(submissionHasEdits({ repositoryUrl: "https://example.test/new", checklist: saved.checklist }, saved), true);
  assert.equal(submissionHasEdits({ repositoryUrl: saved.repository_url, checklist: [{ type: "team_confirmed", completed: false }] }, saved), true);
  assert.equal(submissionHasEdits({ repositoryUrl: "", checklist: [{ type: "team_confirmed", completed: false }] }, null), false);
});

test("submission windows respect published lifecycle and deadline", () => {
  const deadline = "2027-01-17T17:00:00Z";
  const now = Date.parse(deadline);
  assert.equal(hackathonSubmissionsOpen({ status: "active", submission_deadline: deadline }, now), true);
  assert.equal(hackathonSubmissionsOpen({ status: "active", submission_deadline: deadline }, now + 1), false);
  for (const stage of ["submission_closed", "completed", "archived"]) {
    assert.equal(hackathonSubmissionsOpen({ status: stage, submission_deadline: deadline }, now - 1), false);
  }
});

test("organization tabs derive from contextual permissions", () => {
  assert.deepEqual(visibleOrganizationTabs({}), ["overview"]);
  assert.deepEqual(visibleOrganizationTabs({ view_workspace: true, edit_opportunities: true, view_applicants: true }), ["overview", "opportunities", "applicants", "members"]);
  assert.deepEqual(visibleOrganizationTabs({ view_workspace: true, edit_organization: true }), ["overview", "members", "settings"]);
});
