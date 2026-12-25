import test from "node:test";
import assert from "node:assert/strict";
import { retryQueue } from "./retry.ts";

function setup() {
  const said: (string | null)[] = [], timers: (() => void)[] = [];
  const q = retryQueue((m) => said.push(m), (f) => { timers.push(f); return f; }, (t) => { const i = timers.indexOf(t); if (i >= 0) timers.splice(i, 1); });
  const tick = async () => { timers.shift()?.(); for (let i = 0; i < 20; i++) await Promise.resolve(); };
  return { q, said, timers, tick };
}

test("one dropped request is retried without a word", async () => {
  const { q, said, tick } = setup();
  let n = 0;
  await q.run("a", async () => (n++ === 0 ? "Failed to fetch" : null));
  assert.equal(q.size(), 1);
  await tick();
  assert.equal(n, 2); assert.equal(q.size(), 0); assert.deepEqual(said, []);
});

test("a lasting failure is reported, and taken back once the write gets through", async () => {
  const { q, said, tick } = setup();
  let down = true;
  await q.run("a", async () => (down ? "Failed to fetch" : null));
  for (let i = 0; i < 4; i++) await tick();
  assert.equal(said[0], "Failed to fetch");
  down = false;
  await tick();
  assert.equal(said.at(-1), null); assert.equal(q.size(), 0);
});

test("a newer write replaces the one that was waiting", async () => {
  const { q, tick } = setup();
  const saved: string[] = [];
  let down = true;
  const put = (v: string) => async () => { if (down) return "offline"; saved.push(v); return null; };
  await q.run("a", put("old"));
  await q.run("a", put("new"));
  await q.run("b", put("other"));
  down = false;
  await tick();
  assert.deepEqual(saved.sort(), ["new", "other"]);
});

test("an old write that fails late does not come back over a newer one that was saved", async () => {
  const { q } = setup();
  let fail: (m: string) => void = () => {};
  const slow = q.run("a", () => new Promise((ok) => { fail = ok; }));
  await q.run("a", async () => null);
  fail("timeout");
  await slow;
  assert.equal(q.size(), 0);
});

test("a thrown error counts as a failure, and coming back online tries at once", async () => {
  const { q, timers } = setup();
  let n = 0;
  await q.run("a", async () => { if (n++ === 0) throw new TypeError("Failed to fetch"); return null; });
  assert.equal(timers.length, 1);
  await q.now();
  assert.equal(n, 2); assert.equal(q.size(), 0); assert.equal(timers.length, 0);
});
