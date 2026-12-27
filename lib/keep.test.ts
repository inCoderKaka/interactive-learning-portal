import test from "node:test";
import assert from "node:assert/strict";
import type { Item, Progress } from "./types.ts";
import type { Plan } from "./schedule.ts";
import { CHECKS_A_DAY, factMulti, factPick, dice, keepsTo, logged, passDays, passed, quota, toKeep, type Fact } from "./keep.ts";
import { climbOf } from "./home/stats.ts";
import { heldUntil, stageOf } from "./stage.ts";
import { addDays, daysBetween } from "./srs.ts";

const T = "2030-01-07", at = (iso: string) => new Date(iso + "T12:00").getTime();
const row = (on: string, o: Partial<Progress> = {}): Progress => ({ status: "done", updated: at(on), doneOn: on, revisedOn: on, due: addDays(on, 2), ivl: 2, ...o });
const it = (id: string): Item => ({ id, kind: "problem", area: "dsa", topic: "c", title: id, tier: 1, est: 30, href: `/x/${id}` });
const keep = (p: Progress, how: "pass" | "read", day: string): Progress => ({ ...p, heldTo: keepsTo(p, how, day), checkedOn: day });

test("a pass holds longer the longer it had been, a read adds a month, and neither ever shortens a hold", () => {
  assert.deepEqual([0, 30, 80, 100, 400].map(passDays), [90, 90, 120, 150, 180]);
  const p = row(T), d = addDays(T, 80); assert.equal(heldUntil(keep(p, "pass", d)), addDays(d, 120)); assert.equal(heldUntil(keep(p, "read", d)), addDays(T, 120)); assert.equal(heldUntil(keep(p, "read", addDays(T, 3))), addDays(T, 93)); // never more than a full hold
  assert.equal(heldUntil(keep(p, "read", addDays(T, 200))), addDays(T, 230)); assert.equal(heldUntil(keep(keep(p, "read", d), "read", d)), addDays(T, 120)); // the same day again adds nothing
  assert.equal(heldUntil(keep(keep(p, "pass", d), "pass", d)), addDays(d, 120)); assert.equal(stageOf(keep(p, "pass", addDays(T, 120)), addDays(T, 121)), "revised"); // what had faded comes back
});
test("only what was revised here is asked about, the soonest to fade first", () => {
  const p = { a: row(addDays(T, -80)), b: row(addDays(T, -90)), c: row(T), notes: row(T, { from: "notes", revisedOn: null }), blank: row(T, { revisedOn: null }), mock: row(T, { due: undefined }), open: { status: "doing", updated: 0 } as Progress }, k = toKeep(Object.keys(p).map(it), p, T);
  assert.deepEqual(k.all.map((i) => i.id), ["b", "a", "c"]); assert.deepEqual(k.today.map((i) => i.id), ["b"]);
  const after = toKeep(Object.keys(p).map(it), { ...p, b: keep(p.b, "pass", T) }, T); assert.equal(after.done, 1); assert.deepEqual(after.today, []); // one done is one less, not one more
});
test("the daily number is steady, meets every date and has a ceiling", () => {
  assert.equal(quota([]), 0); assert.equal(quota([29]), 1); assert.equal(quota(Array(60).fill(29)), 2); assert.equal(quota([0, 0, 0]), 3); assert.equal(quota([1, 1, 1, 1]), 2); assert.equal(quota(Array(500).fill(3)), CHECKS_A_DAY);
});

/** follows a plan of `days` days with `n` things to finish, the first `rush` of them in the first 17 days (a big import being gone over),
 *  doing each day's quick checks and no reviews at all */
function play(days: number, n: number, checks = true, rush = 0) {
  const items = Array.from({ length: n }, (_, i) => it(`p-${i}`)), progress: Record<string, Progress> = {}, a: number[] = []; let k = 0;
  for (let d = 0; d < days; d++) {
    const day = addDays(T, d); for (; k < Math.ceil(Math.min(1, (d + 1) / 17) * rush + ((d + 1) / days) * (n - rush)) && k < n; k++) progress[`p-${k}`] = row(day);
    const l = checks ? toKeep(items, progress, day).today : []; for (const i of l) progress[i.id] = keep(progress[i.id], "pass", day); a.push(l.length);
    if (checks) for (const i of items) if (progress[i.id]) assert.equal(stageOf(progress[i.id], day), "revised", `${i.id} faded on day ${d} of ${days}`);
  }
  const end = addDays(T, days - 1); return { share: items.filter((i) => stageOf(progress[i.id], end) === "revised").length / n, most: Math.max(...a), mean: a.reduce((x, y) => x + y, 0) / days };
}
test("a plan of any length can fill the mountain: nothing fades on the way, for a few minutes a day", () => {
  for (const weeks of [2, 8, 11, 16, 26, 40]) { const r = play(weeks * 7, 700); assert.equal(r.share, 1, `${weeks} weeks`); assert.ok(r.most <= CHECKS_A_DAY && r.mean <= 6, `${weeks} weeks: ${JSON.stringify(r)}`); }
  for (const weeks of [11, 16, 26, 40]) { const r = play(weeks * 7, 900, true, 450); assert.equal(r.share, 1, `rush, ${weeks} weeks`); assert.ok(r.mean <= 7, `rush, ${weeks} weeks: ${r.mean}`); }
  assert.equal(play(12 * 7, 900, false, 450).share, 1); assert.ok(play(26 * 7, 700, false).share < 0.55); // without them, only a short plan does
});
test("the climb's way ahead counts what fades, and the checks that keep it", () => {
  const items = Array.from({ length: 300 }, (_, i) => it(`p-${i}`)), days = 150, plan = (rest: boolean) => ({ days: Array.from({ length: days }, (_, d) => ({ date: addDays(T, d), rest, items: items.slice(d * 2, d * 2 + 2) })) }) as unknown as Plan;
  assert.equal(climbOf(items, {}, plan(false), T).ahead.at(-1)!.rev, 1); assert.ok(climbOf(items, {}, plan(true), T).ahead.at(-1)!.rev < 0.65); // no checks on rest days
  const faded = climbOf([it("a")], { a: row(addDays(T, -100)) }, plan(false), T); assert.equal(faded.past.at(-1)!.rev, 0); assert.ok(faded.ahead.at(-1)!.rev > 0);
});

const facts: Fact[] = [["Lookup in a hash map?", "`O(1)` on average"], ["Lookup in a sorted array?", "O(log n) with binary search"], ["Worst case of quicksort?", "O(n²) on sorted input with a bad pivot"], ["Heap push?", "O(log n), sifting up"], ["Same as the first?", "O(1) on average"], ["With a formula?", "$x$"]];
test("questions from facts: one right option, no doubles, no formulas, and swapped lines are the wrong ones", () => {
  for (let s = 0; s < 40; s++) {
    const d = factPick(facts[0], facts.slice(1), dice(`${s}`)); assert.ok(d?.kind === "pick"); assert.equal(d.options[d.answer], "O(1) on average"); assert.equal(d.options.length, 4); assert.equal(new Set(d.options).size, 4); assert.ok(!d.options.some((o) => o.includes("$")));
    const m = factMulti(facts, dice(`${s}`)); assert.ok(m?.kind === "multi"); const good = facts.map(([q, a]) => `${q} ${a.replace(/`/g, "")}`); m.options.forEach((o, i) => assert.equal(m.right.includes(i), good.includes(o))); assert.equal(m.right.length, 2);
  }
  assert.equal(factPick(facts[5], facts, dice("x")), null); assert.equal(factMulti(facts.slice(0, 3), dice("x")), null);
});
test("passing is two of three; the history stays short", () => {
  assert.deepEqual([[3, 3], [2, 3], [1, 3], [1, 1], [0, 1], [1, 2], [2, 2], [0, 0]].map(([r, n]) => passed(r, n)), [true, true, false, true, false, false, true, false]);
  let p = row(T); for (let i = 0; i < 60; i++) p = { ...p, log: logged(p, addDays(T, i), 2) }; assert.equal(p.log!.length, 40); assert.equal(p.log!.at(-1), `${addDays(T, 59)}:2`); assert.equal(daysBetween(T, T), 0);
});
