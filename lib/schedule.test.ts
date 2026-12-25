import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlan, weekHours } from "./schedule.ts";
import { leftovers, nextLog } from "./trail.ts";
import type { Area, Item, Progress, Settings } from "./types";

const TODAY = "2026-12-07"; // a Monday
const settings = {
  startDate: TODAY, weeks: 4, hoursPerDay: 2, daysPerWeek: 7,
  areas: { dsa: true, hld: true, lld: true, craft: true, ai: true },
} as unknown as Settings;
const areas: Area[] = ["dsa", "hld", "lld", "ai"];
const items: Item[] = Array.from({ length: 60 }, (_, i) => ({
  id: `x-${i}`, kind: "topic", area: areas[i % areas.length], topic: `c-${i}`, title: `Item ${i}`, tier: 1, est: 25, href: `/learn/c-${i}`,
}));
const todayIds = (progress: Record<string, Progress>) => buildPlan(items, progress, settings, TODAY).days.find((d) => d.date === TODAY)!.items.map((i) => i.id);

test("finishing an item today ticks it off instead of pulling a new one in", () => {
  const morning = todayIds({});
  assert.ok(morning.length >= 2);
  const done: Record<string, Progress> = { [morning[0]]: { status: "done", doneOn: TODAY, updated: 1 } };
  assert.deepEqual(todayIds(done), morning);
});

test("items finished on earlier days leave the plan", () => {
  const morning = todayIds({});
  const done: Record<string, Progress> = { [morning[0]]: { status: "done", doneOn: "2026-12-06", updated: 1 } };
  assert.ok(!todayIds(done).includes(morning[0]));
});

test("an item from a later day finished today leaves that day and the totals", () => {
  const base = buildPlan(items, {}, settings, TODAY);
  const later = base.days.find((d) => d.date > TODAY && d.items.length)!;
  const id = later.items[0].id;
  const plan = buildPlan(items, { [id]: { status: "done", doneOn: TODAY, updated: 1 } }, settings, TODAY);
  assert.ok(!plan.days.some((d) => d.items.some((i) => i.id === id)));
  assert.equal(plan.totalMin, base.totalMin - 25);
  assert.deepEqual(plan.days[0].items.map((i) => i.id), base.days[0].items.map((i) => i.id));
});

const ids = (d: { items: Item[] }) => d.items.map((i) => i.id);

test("leftovers come first, in order, and spill into the next day when they don't fit", () => {
  const carry = ["x-40", "x-33", "x-21", "x-50", "x-55", "x-58"];
  const plan = buildPlan(items, {}, settings, TODAY, carry);
  const [a, b] = plan.days;
  const first = ids(a).filter((i) => carry.includes(i));
  assert.deepEqual(ids(a).slice(0, first.length), first);
  assert.deepEqual([...first, ...ids(b).filter((i) => carry.includes(i))], carry);
  const all = plan.days.flatMap(ids);
  assert.equal(new Set(all).size, all.length, "nothing is planned twice");
  assert.equal(plan.totalMin, buildPlan(items, {}, settings, TODAY).totalMin);
});

test("a leftover mock is planned once and its slot is not filled again", () => {
  const plan = buildPlan(items, {}, settings, TODAY, ["mock-1"]);
  assert.equal(plan.days[0].items[0].id, "mock-1");
  assert.equal(plan.days.flatMap(ids).filter((i) => i === "mock-1").length, 1);
});

test("weekends can have their own hours", () => {
  const plan = buildPlan(items, {}, { ...settings, hoursPerDay: 1, weekendHours: 5 }, TODAY);
  assert.equal(plan.days[0].budget, 48); // Monday
  assert.equal(plan.days[5].budget, 240); // Saturday
  assert.equal(plan.days[6].budget, 240);
  assert.equal(weekHours({ hoursPerDay: 1, weekendHours: 5, daysPerWeek: 7 }), 15);
  assert.equal(weekHours({ hoursPerDay: 1, weekendHours: 5, daysPerWeek: 5 }), 5);
  assert.equal(weekHours({ hoursPerDay: 2, daysPerWeek: 6 }), 12);
});

test("Craft waits for the last part of the plan, unless nothing else is left", () => {
  const craft: Item[] = Array.from({ length: 12 }, (_, i) => ({ id: `cr-${i}`, kind: "topic", area: "craft", topic: `cr-${i}`, title: "c", tier: 1, est: 25, href: "/" }));
  const many: Item[] = Array.from({ length: 300 }, (_, i) => ({ ...items[0], id: `y-${i}`, topic: `y-${i}`, area: areas[i % areas.length] }));
  const plan = buildPlan([...craft, ...many], {}, settings, TODAY);
  const days = plan.days.filter((d) => d.items.some((i) => i.id.startsWith("cr-")));
  assert.ok(days[0].date >= "2026-12-23", days[0].date); // day 17 of 28
  assert.equal(days.flatMap((d) => d.items).filter((i) => i.id.startsWith("cr-")).length, 8, "its usual share of the whole plan still fits");
  for (const d of days) assert.ok(d.items.filter((i) => i.id.startsWith("cr-")).length <= 2, "beside the other tracks");
  // the start does not move as the days go by
  const later = buildPlan([...craft, ...many], {}, settings, "2026-12-14");
  assert.equal(later.days.find((d) => d.items.some((i) => i.id.startsWith("cr-")))!.date, days[0].date);
  assert.equal(buildPlan(craft, {}, settings, TODAY).days[0].items.length > 0, true);
});

test("the trail record: unfinished items carry over with the day they were planned", () => {
  const done = (doneOn: string): Progress => ({ status: "done", doneOn, updated: 1 });
  const log = nextLog(undefined, "2026-12-07", { rest: false, ids: ["a", "b", "c"] }, {})!;
  assert.deepEqual(leftovers(log, { a: done("2026-12-07") }, "2026-12-07"), {}, "nothing is left over on the day itself");
  const since = leftovers(log, { a: done("2026-12-07") }, "2026-12-08");
  assert.deepEqual(since, { b: "2026-12-07", c: "2026-12-07" });
  assert.equal(nextLog(log, "2026-12-08", { rest: true, ids: [] }, since), log, "a rest day changes nothing");
  // only b fits on Tuesday; c keeps waiting although it was not on that day's list
  const tue = nextLog(log, "2026-12-08", { rest: false, ids: ["b", "d"] }, since)!;
  assert.deepEqual(leftovers(tue, { a: done("2026-12-07"), b: done("2026-12-08") }, "2026-12-08"), since, "done today stays on today's trail");
  assert.deepEqual(leftovers(tue, { a: done("2026-12-07"), b: done("2026-12-08") }, "2026-12-12"), { c: "2026-12-07", d: "2026-12-08" });
  assert.equal(nextLog(tue, "2026-12-08", { rest: false, ids: ["b", "d"] }, since), tue, "no needless writes");
});
