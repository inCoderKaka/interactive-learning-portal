import assert from "node:assert/strict";
import { test } from "node:test";
import { findTerms, glossOf } from "./glossary.ts";
import type { Area } from "./types.ts";

const terms = (text: string, area?: Area) => findTerms(text, area).map((m) => m.g.t);

test("a word is only marked where it has that meaning", () => {
  assert.deepEqual(terms("Edge cases (empty input) come last.", "dsa"), ["edge case"]);
  assert.match(glossOf("edge", "dsa")!.d, /graph/);
  assert.match(glossOf("edge", "hld")!.d, /network/);
  for (const a of ["craft", "lld", "ai"] as Area[]) assert.deepEqual(terms("at the edge of it", a), []);
  assert.deepEqual(terms("Sort by the secondary key, then commit to one choice.", "dsa"), []);
  assert.deepEqual(terms("Assign Cookies, Container With Most Water", "dsa"), []);
  assert.deepEqual(terms("the user's local time zone", "ai"), []);
});
test("acronyms match their exact case", () => {
  assert.deepEqual(terms("Use cases first, and cap the retries", "lld"), ["retry"]);
  assert.ok(terms("a CAS loop", "lld").includes("compare-and-set"));
  assert.ok(terms("CAP says so", "hld").includes("CAP theorem"));
  assert.ok(!terms("three caps", "hld").includes("CAP theorem"));
});
test("attention words are marked only as a set", () => {
  assert.deepEqual(terms("a key reason users value it", "ai"), []);
  assert.ok(terms("the cached keys and values", "ai").includes("key"));
});
test("a word with two meanings stays unmarked where the area is unknown", () => {
  assert.deepEqual(terms("the edge and the region"), []);
  assert.ok(terms("a load balancer").includes("load balancer"));
});
