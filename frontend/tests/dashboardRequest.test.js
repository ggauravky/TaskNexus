import assert from "node:assert/strict";
import test from "node:test";
import { createDashboardRequest } from "../src/utils/dashboardRequest.js";

function deferred() {
  let resolve;
  let reject;
  const promise = new Promise((yes, no) => { resolve = yes; reject = no; });
  return { promise, resolve, reject };
}

test("a newer dashboard request supersedes earlier search results even if the loader ignores abort", async () => {
  const resource = createDashboardRequest();
  const old = deferred();
  let firstSignal;
  const published = [];
  const start = resource.run((signal) => { firstSignal = signal; return old.promise; }, (value) => published.push(value), assert.fail);
  assert.equal(await resource.run(async () => "new results", (value) => published.push(value), assert.fail), true);
  old.resolve("stale results");
  assert.equal(await start, null);
  assert.equal(firstSignal.aborted, true);
  assert.deepEqual(published, ["new results"]);
});

test("independent views settle separately and canceling a view suppresses its later error", async () => {
  const summary = createDashboardRequest();
  const offers = createDashboardRequest();
  const delayed = deferred();
  const pending = summary.run(() => delayed.promise, assert.fail, assert.fail);
  assert.equal(await offers.run(async () => { throw new Error("Offers unavailable"); }, assert.fail, (error) => assert.equal(error.message, "Offers unavailable")), false);
  summary.cancel();
  delayed.reject(new Error("superseded"));
  assert.equal(await pending, null);
  assert.equal(await summary.run(async () => "fresh summary", (value) => assert.equal(value, "fresh summary"), assert.fail), true);
});
