import { test } from "node:test";
import assert from "node:assert/strict";
import { earned, masteryOf } from "./mastery.ts";
import type { PlayState } from "./play";

const st = (days: Record<string, [number, number]>) => ({ mast: { ch: days } }) as unknown as PlayState;

test("one lucky round is bronze at most", () => {
  assert.equal(earned({ "2026-12-01": [10, 10] }), 1);
  assert.equal(earned({ "2026-12-01": [4, 4] }), 0, "fewer than 5 answers is not a good day");
});

test("silver needs two good days, gold three spread over 4+ days", () => {
  assert.equal(earned({ "2026-12-01": [8, 10], "2026-12-02": [8, 10] }), 2);
  assert.equal(earned({ "2026-12-01": [9, 10], "2026-12-02": [9, 10], "2026-12-03": [9, 10] }), 2, "three days in a row is too close for gold");
  assert.equal(earned({ "2026-12-01": [9, 10], "2026-12-03": [9, 10], "2026-12-05": [9, 10] }), 3);
});

test("a level fades after weeks unplayed", () => {
  const days: Record<string, [number, number]> = { "2026-11-01": [9, 10], "2026-11-03": [9, 10], "2026-11-05": [9, 10] };
  assert.equal(masteryOf(st(days), "ch", "2026-11-10").level, 3);
  const m = masteryOf(st(days), "ch", "2026-11-27");
  assert.equal(m.level, 2); assert.ok(m.decayed);
  assert.equal(masteryOf(st(days), "ch", "2026-12-20").level, 1);
});
