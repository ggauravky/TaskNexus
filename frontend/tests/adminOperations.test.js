import test from "node:test";
import assert from "node:assert/strict";
import { adminPageNumber, adminTaskPath, canChangeAccount, canReviewTask, isAdminAccessLost, numberLabel, queueCount } from "../src/utils/adminOperations.js";

const id = "193298fa-5501-4284-a0fb-efdde0d4e93d";
const other = "193298fa-5501-4284-a0fb-efdde0d4e93e";

test("admin task links accept only UUIDs and normalize their case", () => {
  assert.equal(adminTaskPath(id.toUpperCase()), `/tasks/${id}`);
  for (const malformed of [null, "", "../analytics", `${id}/workspace`, `${id}?tab=activity`]) {
    assert.equal(adminTaskPath(malformed), null);
  }
  assert.equal(adminPageNumber("3"), 3);
  for (const malformed of ["-1", "0", "Infinity", "1.5", "9999999999"]) assert.equal(adminPageNumber(malformed), 1);
});

test("review controls require the submitted lifecycle and a valid identifier", () => {
  assert.equal(canReviewTask({ id, status: "submitted" }), true);
  assert.equal(canReviewTask({ id, status: "under_review" }), false);
  assert.equal(canReviewTask({ id, status: "disputed" }), false);
  assert.equal(canReviewTask({ id: "missing", status: "submitted" }), false);
});

test("account confirmation cannot propose changes to administrators or to the signed-in operator", () => {
  const account = { id, role: "client", status: "active" };
  assert.equal(canChangeAccount(account, other, "suspended"), true);
  assert.equal(canChangeAccount(account, other, "blocked"), true);
  assert.equal(canChangeAccount(account, other, "active"), false);
  assert.equal(canChangeAccount(account, other, "deleted"), false);
  assert.equal(canChangeAccount(account, id, "blocked"), false);
  assert.equal(canChangeAccount({ ...account, role: "admin" }, other, "blocked"), false);
  assert.equal(isAdminAccessLost(403), true);
  assert.equal(isAdminAccessLost(409), false);
});

test("queue totals use the aggregate independently from the bounded preview", () => {
  assert.equal(queueCount([{ status: "submitted", count: 8 }, { status: "disputed", count: 2 }], "submitted"), 8);
  assert.equal(queueCount([], "submitted"), 0);
  assert.equal(queueCount(undefined, "submitted"), null);
  assert.equal(numberLabel(0), "0");
  assert.equal(numberLabel(undefined), "Unavailable");
});
