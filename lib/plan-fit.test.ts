import { test } from "node:test";
import assert from "node:assert/strict";
import { changes, fitPlan, planNews } from "./plan-fit.ts";
import { leftovers, nextLog, type TrailLog } from "./trail.ts";
import type { Area, Item, Progress, Settings } from "./types";

const TODAY = "2026-12-07"; // a Monday
const base = { startDate: TODAY, weeks: 2, hoursPerDay: 1, daysPerWeek: 7, areas: { dsa: true, hld: true, lld: true, craft: true, ai: true } } as unknown as Settings;
const areas: Area[] = ["dsa", "hld", "lld", "ai"];
const items: Item[] = Array.from({ length: 60 }, (_, i) => ({ id: `x-${i}`, kind: "topic", area: areas[i % 4], topic: `c-${i}`, title: `Item ${i}`, tier: i < 20 ? 1 : i < 40 ? 2 : 3, est: 25, href: "/" }) as Item);
const all = (p: { days: { items: Item[] }[] }) => p.days.flatMap((d) => d.items.map((i) => i.id));

test("finish on time keeps the last day and leaves the least important out", () => {
  const p = fitPlan(items, {}, { ...base, aim: "date" }, TODAY);
  assert.equal(p.weeks, 2); assert.equal(p.endDate, "2026-12-20"); assert.ok(p.overflow.length > 0);
  assert.ok(items.slice(0, 20).every((i) => all(p).includes(i.id)), "every must-know is planned");
});

test("finish everything moves the last day just far enough, and back again after catching up", () => {
  const s: Settings = { ...base, aim: "all" }, p = fitPlan(items, {}, s, TODAY);
  assert.equal(p.overflow.length, 0); assert.ok(p.weeks > 2);
  assert.ok(fitPlan(items, {}, { ...s, aim: undefined, weeks: p.weeks - 1 }, TODAY).overflow.length > 0, "one week less is not enough");
  const done: Record<string, Progress> = Object.fromEntries(items.slice(0, 50).map((i) => [i.id, { status: "done", doneOn: "2026-12-06", updated: 1 }]));
  assert.equal(fitPlan(items, done, s, TODAY).weeks, 2);
  assert.equal(fitPlan(items, {}, s, "2027-03-01").overflow.length, 0, "also when the planned end has long passed");
});

test("on time and short of time: a nice-to-have left over does not push out a must-know", () => {
  const carry = ["x-55", "x-3"];
  assert.deepEqual(fitPlan(items, {}, base, TODAY, carry).days[0].items.map((i) => i.id).slice(0, 2), carry);
  const p = fitPlan(items, {}, { ...base, aim: "date" }, TODAY, carry);
  assert.equal(p.days[0].items[0].id, "x-3"); assert.ok(!p.days[0].items.some((i) => i.id === "x-55"));
  assert.equal(fitPlan(items, {}, { ...base, weeks: 12, aim: "date" }, TODAY, carry).days[0].items[0].id, "x-55", "with enough time it does come first");
});

test("every suggestion does what it says", () => {
  const s: Settings = { ...base, hoursPerDay: 1, weekendHours: 2 }, l = changes(items, {}, s, TODAY, [], 5);
  assert.deepEqual(l.map((c) => c.id), ["hours", "shift", "weeks"]);
  for (const c of l) if (c.id !== "shift") assert.equal(fitPlan(items, {}, { ...s, ...c.patch }, TODAY).overflow.length, 0, c.title);
  assert.equal(l[1].patch.startDate, "2026-12-12");
  assert.equal(l[0].patch.weekendHours! - l[0].patch.hoursPerDay!, 1, "weekends keep their extra hours");
  assert.deepEqual(changes(items, {}, { ...base, weeks: 12 }, TODAY, []), [], "nothing to suggest when everything fits");
  assert.deepEqual(changes(items, {}, { ...base, aim: "all" }, TODAY, []).map((c) => c.id), ["hours"]);
  // far too much for the time: no one is told to study ten hours a day
  const lots = Array.from({ length: 6 }, (_, k) => items.map((i) => ({ ...i, id: `${i.id}-${k}`, topic: `${i.topic}-${k}` }))).flat(), big = changes(lots, {}, base, TODAY, []);
  assert.deepEqual(big.map((c) => c.id), ["mix", "weeks"]);
  for (const c of big) assert.equal(fitPlan(lots, {}, { ...base, ...c.patch }, TODAY).overflow.length, 0, c.title);
  assert.ok(big[0].patch.hoursPerDay === 2 && big[0].patch.weeks! < big[1].patch.weeks!);
});

const live = (s: Settings, day: string, log: TrailLog | undefined, progress: Record<string, Progress>) => {
  const since = leftovers(log, progress, day), plan = fitPlan(items, progress, s, day, Object.keys(since)), d = plan.days.find((x) => x.date === day);
  return { since, plan, log: nextLog(log, day, d && { rest: d.rest, ids: d.items.map((i) => i.id), end: plan.endDate, over: plan.overflow.length }, since) };
};

test("the notice: quiet on a good day, speaks up after an unfinished day, and says how the last day moved", () => {
  const s: Settings = { ...base, aim: "all" }, mon = live(s, TODAY, undefined, {});
  assert.equal(planNews(mon.log, mon.plan, mon.since, {}, s, TODAY), null);
  const ok: Record<string, Progress> = Object.fromEntries(mon.log!.ids.map((id) => [id, { status: "done", doneOn: TODAY, updated: 1 }])), good = live(s, "2026-12-08", mon.log, ok);
  assert.equal(planNews(good.log, good.plan, good.since, ok, s, "2026-12-08"), null);
  const bad = live(s, "2026-12-08", mon.log, {}), n = planNews(bad.log, bad.plan, bad.since, {}, s, "2026-12-08")!;
  assert.equal(n.waiting, mon.log!.ids.length); assert.equal(n.from, TODAY); assert.equal(n.missed, 0);
  // the same before the new day has been written down
  assert.deepEqual(planNews(mon.log, bad.plan, bad.since, {}, s, "2026-12-08"), n);
  const late = live(s, "2026-12-28", mon.log, {}), m = planNews(late.log, late.plan, late.since, {}, s, "2026-12-28")!;
  assert.equal(m.away, 21); assert.equal(m.missed, 20);
  assert.match(m.facts.join(" "), /Your last day moves from .* to /);
});

test("without room, the notice counts what no longer fits", () => {
  const mon = live(base, TODAY, undefined, {}), wed = live(base, "2026-12-10", mon.log, {}), n = planNews(wed.log, wed.plan, wed.since, {}, base, "2026-12-10")!;
  assert.equal(n.missed, 2);
  assert.match(n.facts.join(" "), /more things no longer fit by 20 December/);
});

test("leftovers of a track that was turned off are not counted", () => {
  const mon = live(base, TODAY, undefined, {}), off: Settings = { ...base, areas: { ...base.areas, dsa: false } }, tue = live(off, "2026-12-08", mon.log, {}), n = planNews(tue.log, tue.plan, tue.since, {}, off, "2026-12-08");
  const dsa = mon.log!.ids.filter((id) => items.find((i) => i.id === id)!.area === "dsa").length;
  assert.ok(dsa > 0); assert.equal(n?.waiting ?? 0, mon.log!.ids.length - dsa);
});
