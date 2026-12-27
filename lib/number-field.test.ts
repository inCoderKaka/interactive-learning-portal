import { test } from "node:test";
import assert from "node:assert/strict";
import { settleNumber, typedNumber } from "./number-field.ts";

test("typing 800 where the least is 250 saves only the finished number", () => {
  assert.deepEqual(["8", "80", "800"].map((t) => typedNumber(t, 250, 10000)), [null, null, 800]);
  assert.equal(typedNumber("", 1, 120), null);
});
test("leaving the field settles it inside the limits; an empty field keeps what was saved", () => {
  assert.equal(settleNumber("80", 250, 10000), 250);
  assert.equal(settleNumber("99999", 250, 10000), 10000);
  assert.equal(settleNumber("", 1, 120), null);
  assert.equal(settleNumber("14", 1, 120), 14);
});
test("decimals are kept only where they are allowed", () => {
  assert.equal(typedNumber("0.35", 0, 2, true), 0.35);
  assert.equal(typedNumber("2.6", 0, 10), 3);
  assert.equal(settleNumber("5", 0, 2, true), 2);
});
