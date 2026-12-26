import test from "node:test";
import assert from "node:assert/strict";
import type { Item, Progress } from "../types.ts";
import type { Plan } from "../schedule.ts";
import { calendarOf, campOf, cheerOf, climbOf, gainOf, coreOf, freshOf, mondayOf, nearlyOf, weekOf } from "./stats.ts";
import { AT, inOrder, learnNeeds, type LearnState } from "./attention.ts";
import { addDays } from "../srs.ts";

const T = "2026-12-24"; // a Thursday
const item = (id: string, o: Partial<Item> = {}): Item => ({ id, kind: "topic", area: "dsa", topic: "a", title: id, tier: 1, est: 20, href: `/learn/${id}`, ...o });
const done = (on: string, o: Partial<Progress> = {}): Progress => ({ status: "done", doneOn: on, updated: 0, ...o });
const day = (min: number, n = 0) => ({ min, xp: 0, done: n });

test("a week starts on Monday and is compared with the same days of last week, not all of it", () => {
  assert.equal(mondayOf(T), "2026-12-21"); assert.equal(mondayOf("2026-12-27"), "2026-12-21");
  const w = weekOf({ "2026-12-21": day(30, 1), "2026-12-24": day(5), "2026-12-14": day(20), "2026-12-17": day(10), "2026-12-18": day(500) }, T);
  assert.deepEqual([w.min, w.done, w.before.min, w.studied], [35, 1, 30, 1]); assert.equal(w.days.filter((d) => d.ahead).length, 3);
});
test("the core's finish date follows the pace of the last weeks, and is left out when there's too little to go on", () => {
  const items = Array.from({ length: 30 }, (_, i) => item(`i${i}`)), few = Object.fromEntries(items.slice(0, 4).map((i) => [i.id, done("2026-12-20")])), some = Object.fromEntries(items.slice(0, 10).map((i, k) => [i.id, done(addDays(T, -k))]));
  assert.equal(coreOf(items, few, T, "2027-01-01").by, null);
  const c = coreOf(items, some, T, "2027-01-03"); assert.equal(c.by, "2027-01-13"); assert.equal(c.late, 10); assert.equal(c.done, 10); // 10 in 10 days, 20 left
  assert.equal(coreOf(items.slice(0, 10), some, T, "2027-01-03").by, null);
});
test("work done long ago doesn't count as today's pace", () => { const items = Array.from({ length: 30 }, (_, i) => item(`i${i}`)); assert.equal(coreOf(items, Object.fromEntries(items.slice(0, 20).map((i) => [i.id, done("2026-08-01")])), T, "2027-01-01").by, null); });
test("fresh: due today is no longer fresh, and unfinished or never-reviewed things don't count", () => assert.deepEqual(freshOf([item("a"), item("b"), item("c"), item("d")], { a: done(T, { due: T }), b: done(T, { due: addDays(T, 1) }), c: done(T), d: { status: "doing", due: addDays(T, 3), updated: 0 } }, T), { total: 2, fresh: 1 }));
test("fresh: what came in with your notes and was never gone over here is not counted", () => assert.deepEqual(freshOf([item("a"), item("b")], { a: done(T, { from: "notes", revisedOn: null, due: addDays(T, 9), ivl: 1 }), b: done(T, { from: "notes", revisedOn: T, due: addDays(T, 9), ivl: 9 }) }, T), { total: 1, fresh: 1 }));
test("the climb: what is completed and revised, what is only completed, and the plan carrying both to the top", () => {
  const items = [item("a"), item("b"), item("c"), item("d")], note = { status: "done", from: "notes", revisedOn: null, due: addDays(T, 1), ivl: 1, updated: 0, doneOn: addDays(T, -2) } as Progress;
  const plan = { days: [{ date: T, items: [items[2]] }, { date: addDays(T, 1), items: [items[3]] }] } as unknown as Plan, c = climbOf(items, { a: note, b: done(T, { revisedOn: T, due: addDays(T, 1), ivl: 1 }) }, plan, T);
  assert.equal(c.of, 4); assert.deepEqual(c.past.map((x) => [x.rev, x.done]), [[0, 0.25], [0, 0.25], [0.25, 0.5]]); assert.deepEqual(c.ahead.map((x) => [x.rev, x.done]), [[0.25, 0.5], [1, 1]]); // today's open stop is part of tomorrow's height
  assert.equal(gainOf(c), 0.25); assert.deepEqual(campOf(c), { n: 3, of: 10, share: 0.5, by: addDays(T, 1) });
  assert.deepEqual(climbOf(items, {}, plan, T).past, [{ date: T, rev: 0, done: 0 }]);
});
test("a refresher in the plan lifts the climb without adding to what it is made of", () => {
  const a = item("a"), note = { status: "done", from: "notes", revisedOn: null, due: T, ivl: 1, updated: 0, doneOn: T } as Progress, plan = { days: [{ date: addDays(T, 1), items: [{ ...a, refresher: true }] }] } as unknown as Plan, c = climbOf([a], { a: note }, plan, T);
  assert.equal(c.of, 1); assert.deepEqual(c.ahead.map((x) => [x.rev, x.done]), [[0, 1], [1, 1]]);
});
test("nearly finished: over half done, three or fewer to go, the closest first", () => {
  const ch = (t: string, n: number) => Array.from({ length: n }, (_, i) => item(`${t}${i}`, { topic: t })), items = [...ch("x", 8), ...ch("y", 4), ...ch("z", 9), ...ch("w", 2)], p = Object.fromEntries([...items.filter((i) => i.topic === "x").slice(0, 6), ...items.filter((i) => i.topic === "y").slice(0, 3), ...items.filter((i) => i.topic === "z").slice(0, 5), ...items.filter((i) => i.topic === "w")].map((i) => [i.id, done(T)]));
  assert.deepEqual(nearlyOf(items, p).map((n) => [n.chapter, n.total - n.done, n.next.id]), [["y", 1, "y3"], ["x", 2, "x6"]]);
});
test("the calendar ends with this week, and days to come are empty", () => { const c = calendarOf({ [T]: day(12) }, T, 4); assert.equal(c.length, 4); assert.equal(c[3][3]?.min, 12); assert.equal(c[3][4], null); assert.equal(c[0][0]?.date, "2026-11-30"); });
test("the sentence is only said when it is true", () => {
  const base = { streak: { cur: 0, best: 0, doneToday: false }, week: weekOf({}, T), nearly: [], climbed: 0, hours: 0, since: null, today: T }; assert.equal(cheerOf(base), null);
  assert.match(cheerOf({ ...base, streak: { cur: 5, best: 5, doneToday: true } })!, /longest run so far/); assert.match(cheerOf({ ...base, streak: { cur: 5, best: 6, doneToday: true } })!, /^2 more days/);
  assert.match(cheerOf({ ...base, climbed: 0.12, hours: 1, since: "2026-12-01" })!, /12% of the climb behind you and 1 hour put in since 1 December/);
});

const quiet: LearnState = { hour: 10, streak: { cur: 5, doneToday: false }, due: 0, session: 20, waited: 0, retry: 0, planOver: false, planNews: false, weak: null, mistake: null, roundDone: true, roundStreak: 0, unsaved: 0 };
test("nothing waiting, nothing listed; the run is only mentioned in the evening", () => { assert.deepEqual(learnNeeds(quiet), []); assert.deepEqual(learnNeeds({ ...quiet, hour: 19 }).map((n) => n.id), ["streak"]); assert.deepEqual(learnNeeds({ ...quiet, hour: 19, streak: { cur: 5, doneToday: true } }), []); });
test("a changed plan is told once, and not on top of one that is over", () => { assert.deepEqual(learnNeeds({ ...quiet, planNews: true }).map((n) => n.id), ["news"]); assert.deepEqual(learnNeeds({ ...quiet, planNews: true, planOver: true }).map((n) => n.id), ["plan"]); });
test("reviews name one session, not the whole pile", () => assert.match(learnNeeds({ ...quiet, due: 42, waited: 3 })[0].title, /^20 cards/));
test("a fixed date comes before everything, a nudge comes last", () => { const l = learnNeeds({ ...quiet, due: 3, roundDone: false, unsaved: 9 }); assert.deepEqual(inOrder([...l, { id: "i", at: AT.interview + 2, mark: "interview", title: "", sub: "", href: "", go: "", hard: true }]).map((n) => n.id), ["i", "review", "account", "round"]); });
