import { test } from "node:test";
import assert from "node:assert/strict";
import { buildPlan } from "./schedule.ts";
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
