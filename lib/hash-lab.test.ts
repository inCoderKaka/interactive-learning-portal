import { test } from "node:test";
import assert from "node:assert/strict";
import { averageLook, clean, FEW, hashOf, lockersFor, MANY, MAX_LOAD, SEVEN } from "./hash-lab.ts";

const longest = (l: string[][]) => Math.max(...l.map((x) => x.length));
test("the lab's story holds with its own numbers", () => {
  assert.equal(hashOf("ben"), 2 + 5 + 14);
  assert.equal(longest(lockersFor(FEW, 8)), 1, "stage 1 and 2 start without a shared locker");
  assert.equal(hashOf("amy") % 8, hashOf("gus") % 8, "Amy meets Gus");
  assert.notEqual(hashOf("amy"), hashOf("gus"), "with different totals, so growing separates them");
  assert.ok((SEVEN.length - 1) / 8 <= MAX_LOAD && SEVEN.length / 8 > MAX_LOAD, "the seventh name crosses the line");
  assert.equal(longest(lockersFor(SEVEN, 16)), 1, "after growing nobody shares");
  assert.equal(lockersFor(FEW, 8)[hashOf("zoe") % 8].length, 0, "Zoe: an empty locker");
  assert.equal(lockersFor(FEW, 8)[hashOf("hal") % 8].length, 1, "Hal: someone else's locker");
});
test("a bad rule piles everyone into a few lockers", () => {
  assert.ok(averageLook(lockersFor(MANY, 16, "length")) > 5 * averageLook(lockersFor(MANY, 16, "sum")));
  assert.equal(averageLook([]), 0);
  assert.equal(averageLook([["a", "b"], ["c"]]), 4 / 3);
  assert.equal(clean("Zoë-9 !"), "zo");
  assert.equal(new Set(MANY).size, 24);
});
