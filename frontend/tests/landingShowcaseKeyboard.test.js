import assert from "node:assert/strict";
import test from "node:test";
import { getShowcaseTabIndex } from "../src/components/marketing/landing/showcaseKeys.js";

test("horizontal showcase navigation wraps at either end", () => {
  assert.equal(getShowcaseTabIndex("ArrowRight", 4, 5), 0);
  assert.equal(getShowcaseTabIndex("ArrowLeft", 0, 5), 4);
  assert.equal(getShowcaseTabIndex("ArrowRight", 1, 5), 2);
});

test("Home and End select the edge tabs without taking over Tab", () => {
  assert.equal(getShowcaseTabIndex("Home", 2, 5), 0);
  assert.equal(getShowcaseTabIndex("End", 2, 5), 4);
  assert.equal(getShowcaseTabIndex("Tab", 2, 5), null);
});
