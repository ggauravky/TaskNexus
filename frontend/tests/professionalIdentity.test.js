import test from "node:test";
import assert from "node:assert/strict";
import { projectShowcaseEvidencePreview } from "../src/utils/showcasePreview.js";
import { USERNAME, canListProfile, changeProfileField, skillsPayload, toEditableProfile } from "../src/utils/profile.js";

test("public visibility alone does not opt a profile into discovery", () => {
  const privateProfile = { visibility: "private", availability: "open", discoverable: false };
  const published = changeProfileField(privateProfile, "visibility", "public");
  assert.equal(canListProfile(published), true);
  assert.equal(published.discoverable, false);
  assert.equal(changeProfileField(published, "discoverable", true).discoverable, true);
});

test("privacy and collaboration changes clear opt-in without restoring it later", () => {
  const listed = { visibility: "public", availability: "limited", discoverable: true };
  for (const [name, value] of [["visibility", "private"], ["availability", "unavailable"]]) {
    const hidden = changeProfileField(listed, name, value);
    assert.equal(canListProfile(hidden), false);
    assert.equal(changeProfileField(hidden, "discoverable", true).discoverable, false);
    assert.equal(changeProfileField(hidden, name, listed[name]).discoverable, false);
  }
  assert.equal(canListProfile({ ...listed, availability: undefined }), false);
  assert.equal(listed.discoverable, true);
});

test("editable profile and skill payloads retain the existing API field boundaries", () => {
  const form = toEditableProfile({
    account: { firstName: "Mira", lastName: "Shah", email: "fixture@example.test" },
    profile: { username: "mira-shah", visibility: "public", discoverable: false, internalFlag: true },
  });
  assert.deepEqual(form, { username: "mira-shah", visibility: "public", discoverable: false, firstName: "Mira", lastName: "Shah" });
  assert.deepEqual(skillsPayload([{ id: "skill-1", name: "React", proficiency: "advanced", isPrimary: true, verified: true }]), {
    skills: [{ skillId: "skill-1", proficiency: "advanced", isPrimary: true }],
  });
});

test("username input accepts only the established username format", () => {
  for (const value of ["mira-shah", "mira_shah", "a01", "a".repeat(30)]) assert.equal(USERNAME.test(value), true, value);
  for (const value of ["ab", "Mira", "0mira", "mira.shah", "a".repeat(31)]) assert.equal(USERNAME.test(value), false, value);
});

test("showcase preview only displays selected active public-safe evidence", () => {
  const records = new Map([
    ["internal", { id: "internal", type: "project_task_completion", status: "active", public_safe: true, verification: "internal_verified", title: "Private task title", source_url: "https://example.test/private", occurred_at: "2026-12-02", privateMetadata: "hidden" }],
    ["public", { id: "public", type: "github_pull_request", status: "active", public_safe: true, verification: "unverified", title: "Fix offline sync", source_url: "https://github.com/example/work/pull/1", occurred_at: "2026-12-01" }],
    ["private", { id: "private", status: "active", public_safe: false }],
    ["revoked", { id: "revoked", status: "revoked", public_safe: true }],
    ["unselected", { id: "unselected", status: "active", public_safe: true }],
  ]);
  const preview = projectShowcaseEvidencePreview(["private", "public", "revoked", "internal", "missing"], records);
  assert.deepEqual(preview.map(({ id }) => id), ["public", "internal"]);
  assert.equal(preview[0].verification, "unverified");
  assert.equal(preview[0].source_url, "https://github.com/example/work/pull/1");
  assert.deepEqual(preview[1], { id: "internal", type: "project_task_completion", verification: "internal_verified", title: "Completed project work", source_url: null, occurred_at: "2026-12-02" });
});
