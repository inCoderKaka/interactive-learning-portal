import assert from "node:assert/strict";
import { test } from "node:test";
import { find, findable } from "./find-item.ts";

const list = [["Two Sum", "lc 1 arrays"], ["Two Sum II", "lc 167 two-pointers"], ["Binary search", "binary-search"], ["Search in a rotated array", "lc 33 binary-search"], ["Émile's café", ""], ["C++ and C#", ""]].map(([t, m]) => findable(t, t, m));
const got = (q: string, max = 9) => find(list, q, max).rows;

test("the closest title comes first", () => {
  assert.deepEqual(got("two sum"), ["Two Sum", "Two Sum II"]);
  assert.equal(got("search")[0], "Search in a rotated array");
  assert.equal(got("binary")[0], "Binary search");
});
test("words in any order, numbers, and parts of a word", () => {
  assert.deepEqual(got("sum two ii"), ["Two Sum II"]);
  assert.equal(got("lc 33")[0], "Search in a rotated array");
  assert.equal(got("167")[0], "Two Sum II");
  assert.deepEqual(got("rotat"), ["Search in a rotated array"]);
});
test("accents, signs and missing letters", () => {
  assert.deepEqual(got("cafe"), ["Émile's café"]);
  assert.deepEqual(got("c++"), ["C++ and C#"]);
  assert.deepEqual(got("bnary"), ["Binary search"]);
  assert.deepEqual(got("zzqx"), []);
});
test("nothing typed lists the start, and says how many there are", () => {
  assert.deepEqual(find(list, "  ", 2), { rows: ["Two Sum", "Two Sum II"], total: 6, best: 0 });
  assert.equal(find(list, "s", 1).total > 1, true);
});
