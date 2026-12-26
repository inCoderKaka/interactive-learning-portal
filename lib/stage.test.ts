import test from "node:test";
import assert from "node:assert/strict";
import type { Item, Progress } from "./types.ts";
import { leftovers } from "./trail.ts";
import { doneToday, fromNotes, heldUntil, pct, slipping, stageOf, stopDone, withRefreshers } from "./stage.ts";
import { knownLessons, studyOrder } from "./known.ts";
import { streakOf } from "./gamify.ts";
import { addDays } from "./srs.ts";

const T = "2026-12-24", at = (iso: string) => new Date(iso + "T12:00").getTime();
const row = (o: Partial<Progress> = {}): Progress => ({ status: "done", updated: at(T), ...o });
const note = (o: Partial<Progress> = {}) => row({ from: "notes", revisedOn: null, due: T, ivl: 1, reps: 1, ease: 2.3, doneOn: T, ...o });
const it = (id: string, o: Partial<Item> = {}): Item => ({ id, kind: "problem", area: "dsa", topic: "c", title: id, tier: 1, est: 30, href: `/x/${id}`, ...o });

test("notes are completed, work done here is completed and revised, and that wears off", () => {
  assert.equal(stageOf(undefined, T), "new"); assert.equal(stageOf(row({ status: "doing" }), T), "started"); assert.equal(stageOf(note(), T), "completed");
  const p = row({ revisedOn: T, due: addDays(T, 3), ivl: 3 }); assert.equal(stageOf(p, addDays(T, 14)), "revised"); assert.equal(stageOf(p, addDays(T, 15)), "completed");
  assert.equal(heldUntil(row({ revisedOn: T, due: addDays(T, 40), ivl: 40 })), addDays(T, 80)); // a long interval holds longer
  assert.equal(stageOf(note({ revisedOn: T }), T), "revised"); assert.equal(stageOf(row({ revisedOn: null, due: T, ivl: 1 }), T), "completed"); // blanked
});
test("rows from before the day was kept: the review says when, and the old importer's rows are recognised", () => {
  assert.equal(stageOf(row({ due: addDays(T, 5), ivl: 6, rating: 2, reps: 2, ease: 2.5, doneOn: "2026-12-01" }), T), "revised"); assert.ok(fromNotes(row({ reps: 1, ivl: 1, ease: 2.3, due: T }))); assert.ok(!fromNotes(row({ reps: 1, ivl: 1, ease: 2.3, due: T, rating: 2 })));
  assert.equal(stageOf(row({ doneOn: "2025-01-01" }), T), "revised"); // never comes up for review
});
test("a refresher is short, opens the revision sheet, and is done once it has been gone over here", () => {
  const l = it("t-a", { kind: "topic", est: 40 }), [r] = withRefreshers([l], { "t-a": note() }, T); assert.deepEqual([r.est, r.refresher, r.href], [10, true, "/x/t-a#revise"]);
  assert.ok(!stopDone(r, note())); const after = note({ revisedOn: T, refreshed: T }), [again] = withRefreshers([l], { "t-a": after }, T); assert.ok(again.refresher && stopDone(again, after) && doneToday(again, after, T));
  assert.ok(!withRefreshers([l], { "t-a": after }, addDays(T, 1))[0].refresher); assert.ok(!withRefreshers([it("p-1")], { "p-1": note() }, T)[0].refresher);
});
test("slipping: only what ends within days, the soonest first", () => {
  const p = { a: row({ revisedOn: addDays(T, -12), due: T, ivl: 1 }), b: row({ revisedOn: addDays(T, -14), due: T, ivl: 1 }), c: row({ revisedOn: T, due: T, ivl: 1 }), d: note() }; assert.deepEqual(slipping([it("a"), it("b"), it("c"), it("d")], p, T).map((i) => i.id), ["b", "a"]);
});
test("percentages never round a start down to nothing, or almost up to all", () => assert.deepEqual([0, 0.0002, 0.013, 0.314, 0.998, 1].map(pct), ["0%", "0.1%", "1.3%", "31%", "99%", "100%"]));

test("known lessons: solved pages, noted pages, and the groundwork of a chapter you're strong in", () => {
  const ls = [["arr", "arrays", 1], ["arr2", "arrays", 3], ["g1", "graphs", 1], ["g2", "graphs", 2], ["d1", "dp", 1], ["d2", "dp", 1]].map(([id, chapter, tier]) => ({ id: id as string, chapter: chapter as string, tier: tier as number })), cs = [{ id: "arrays" }, { id: "graphs", prereq: ["arrays"] }, { id: "dp", prereq: ["arrays"] }];
  assert.deepEqual(knownLessons(ls, cs, new Map([["g1", 5], ["d1", 1]]), new Set()), ["arr", "g1"]); assert.deepEqual(knownLessons(ls, cs, new Map(), new Set(["d2"])), ["d2"]);
});
test("the plan's order: untouched for a beginner; with notes, what you know and is easy comes before the basics and the hard ones", () => {
  const items = [it("t-big-o", { kind: "topic", topic: "complexity" }), it("t-bs", { kind: "topic", topic: "binary-search" }), it("easy", { topic: "binary-search", page: "bs", est: 20 }), it("hard", { topic: "binary-search", page: "bs", est: 45 }), it("t-new", { kind: "topic", topic: "tries" }), it("n1", { topic: "tries", page: "new", est: 20 })];
  assert.deepEqual(studyOrder(items, {}), items);
  const o = studyOrder(items, { "t-bs": note(), "t-big-o": note() }).map((i) => i.id); assert.deepEqual(o.slice(0, 2), ["t-bs", "easy"]); assert.ok(o.indexOf("hard") > o.indexOf("n1")); assert.equal(new Set(o).size, items.length);
});

const days = (...d: number[]) => Object.fromEntries(d.map((n) => [addDays(T, -n), { min: 20, xp: 0, done: 0 }]));
test("a run survives one missed day a week and planned rest days, not two missed days in a row", () => {
  assert.equal(streakOf(days(0, 1, 2), T).cur, 3); const s = streakOf(days(0, 1, 3, 4, 5), T); assert.equal(s.cur, 5); assert.ok(s.bridged);
  assert.equal(streakOf(days(0, 1, 4, 5), T).cur, 2); assert.equal(streakOf(days(0, 2, 4, 5), T).cur, 2); // a second miss within the week
  assert.equal(streakOf(days(1, 2), T).cur, 2); assert.equal(streakOf(days(3, 4), T).cur, 0); assert.equal(streakOf(days(10, 11, 12), T).best, 3); assert.equal(streakOf({}, T).best, 0);
});

test("importing notes is not today's work, and what you know from them is never left over", () => {
  const T = "2030-05-10", row = { status: "done" as const, from: "notes" as const, revisedOn: null, doneOn: T, updated: 1 };
  assert.ok(!doneToday({}, row, T)); assert.ok(doneToday({}, { ...row, revisedOn: T }, T)); assert.ok(doneToday({}, { status: "done", doneOn: T, updated: 1 }, T));
  const log = { day: "2030-05-09", ids: ["t-a", "p-b", "p-c"], since: {} };
  assert.deepEqual(Object.keys(leftovers(log, { "t-a": row, "p-b": row }, T)), ["p-c"]);
});
