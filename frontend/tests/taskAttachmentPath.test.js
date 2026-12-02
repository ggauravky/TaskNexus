import assert from "node:assert/strict";
import test from "node:test";
import { taskAttachmentPath } from "../src/utils/taskAttachmentPath.js";

test("downloads only resolve to the current task's authorized attachment route", () => {
  const path = "/tasks/one/attachments/report.pdf";
  assert.equal(taskAttachmentPath("one", "/api" + path), path);
  assert.equal(taskAttachmentPath("one", "https://api.example.test/api" + path), path);
  for (const value of ["/api/tasks/two/attachments/report.pdf", "/api/tasks/one/comments",
    "/apix/tasks/one/attachments/report.pdf", "/api/tasks/one/attachments/", "/api/tasks/one/attachments/a%2fb",
    "/api/tasks/one/attachments/../../two/attachments/report.pdf", "javascript:void(0)"]) {
    assert.equal(taskAttachmentPath("one", value), null, value);
  }
});
