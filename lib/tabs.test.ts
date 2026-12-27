import { test } from "node:test";
import assert from "node:assert/strict";
import { newerRows } from "./tabs.ts";

test("only rows newer than ours come over from another tab", () => {
  const ours = { a: { id: "a", updated: 5, v: "ours" }, b: { id: "b", updated: 1, v: "ours" } };
  assert.equal(newerRows(ours, [{ id: "a", updated: 5, v: "same age" }, { id: "b", updated: 0, v: "older" }]), null);
  assert.deepEqual(newerRows(ours, [{ id: "b", updated: 2, v: "theirs" }, { id: "c", updated: 1, v: "new" }]), { a: ours.a, b: { id: "b", updated: 2, v: "theirs" }, c: { id: "c", updated: 1, v: "new" } });
});
