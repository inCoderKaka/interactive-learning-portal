import { test } from "node:test";
import assert from "node:assert/strict";
import { CLASSES, SIZES, steps, timeWords } from "./growth-lab.ts";
test("the times are the ones the lessons quote", () => {
  assert.equal(timeWords(steps("n2", 10_000)), "1 s");
  assert.equal(timeWords(steps("n", 1_000_000)), "10 ms");
  assert.equal(timeWords(steps("n2", 1_000_000)), "2.8 hours");
  assert.equal(timeWords(steps("2n", 20)), "10 ms");
  assert.equal(timeWords(steps("n3", 10_000)), "2.8 hours");
  assert.equal(timeWords(steps("fact", 100)), "longer than the universe is old");
});
test("slower classes never do less work, from 10 items on", () => {
  for (const n of SIZES.slice(1)) for (let i = 1; i < CLASSES.length; i++) assert.ok(steps(CLASSES[i].id, n) > steps(CLASSES[i - 1].id, n), `${CLASSES[i].id} at ${n}`);
});
