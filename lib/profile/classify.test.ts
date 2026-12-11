import { test } from "node:test";
import assert from "node:assert/strict";
import { classify } from "./classify.ts";
import { MISTAKE_PRESETS } from "./config.ts";
import type { Evidence } from "./types.ts";

const DAY = 86_400_000, NOW = Date.UTC(2026, 11, 12, 12);
let n = 0;
const occ = (daysAgo: number, q = "q" + n): Evidence => ({ id: `e${n++}`, at: NOW - daysAgo * DAY, source: "drill", ref: q, facet: "mistake:dsa.boundary.off-by-one", outcome: 0, weight: 1, origin: "observed", label: "" });
const ok = (daysAgo: number): Evidence => ({ ...occ(daysAgo), outcome: 1 });
const medium = MISTAKE_PRESETS.medium;

test("three recent occurrences on 2 days and 2 questions = common (medium)", () => {
  assert.equal(classify([occ(1, "a"), occ(1, "b"), occ(2, "c")], medium, NOW).state, "common");
});

test("one bad session (same day) is not a habit", () => {
  assert.equal(classify([occ(1, "a"), occ(1, "b"), occ(1, "c"), occ(1, "d")], medium, NOW).state, "one-off");
});

test("same question over and over is not a habit", () => {
  assert.equal(classify([occ(1, "a"), occ(2, "a"), occ(3, "a"), occ(4, "a")], medium, NOW).state, "one-off");
});

test("old burst fades out of 'common'", () => {
  const s = classify([occ(70, "a"), occ(71, "b"), occ(72, "c")], medium, NOW);
  assert.equal(s.state, "fading");
});

test("fading with clean chances becomes fixed when they span 2+ days", () => {
  const base = [occ(30, "a"), occ(31, "b"), occ(32, "c")];
  assert.equal(classify([...base, ok(5), ok(5), ok(5)], medium, NOW).state, "fading");
  assert.equal(classify([...base, ok(5), ok(4), ok(3)], medium, NOW).state, "fixed");
});

test("strict needs more; loose catches earlier", () => {
  const ev = [occ(1, "a"), occ(3, "b")];
  assert.equal(classify(ev, MISTAKE_PRESETS.loose, NOW).state, "common");
  assert.equal(classify(ev, medium, NOW).state, "one-off");
  assert.equal(classify([occ(1, "a"), occ(2, "b"), occ(3, "c")], MISTAKE_PRESETS.strict, NOW).state, "one-off");
});

test("weekly series covers 12 weeks", () => {
  const s = classify([occ(1), occ(8), occ(9)], medium, NOW);
  assert.equal(s.weekly.length, 12);
  assert.equal(s.weekly[11], 1);
  assert.equal(s.weekly[10], 2);
});
