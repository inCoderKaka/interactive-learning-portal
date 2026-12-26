import type { Area, Item, Progress, Settings } from "./types";
import { addDays, daysBetween, todayISO } from "./srs.ts";
import { doneToday as isDoneToday, stopDone } from "./stage.ts";
import { mockDays } from "./interview/core/recommender.ts";

export interface PlanDay {
  date: string;
  week: number; // 1-based, relative to plan start
  rest: boolean;
  budget: number; // minutes for new material
  items: Item[];
  minutes: number;
}
export interface Plan {
  days: PlanDay[];
  overflow: Item[];
  endDate: string;
  weeks: number; // how long this plan runs; longer than settings.weeks when it was stretched (lib/plan-fit.ts)
  totalMin: number; // remaining work
  capacityMin: number; // remaining capacity for new material
  coverage: number; // 0..1 of remaining work that fits
  neededHoursPerDay: number; // to fit everything in the remaining days
}

/** How the loop weighs each area; also drives the balance check on the progress page. */
export const AREA_WEIGHTS: Record<Area, number> = { dsa: 0.5, hld: 0.2, lld: 0.13, craft: 0.08, ai: 0.09 };
const WEIGHTS = AREA_WEIGHTS;
const REVIEW_SHARE = 0.2;
/** Craft (behavioural, negotiation, company pages) waits for the last part of the plan, and then takes this much of a day: more when its must-know pages need it. */
export const CRAFT_FROM = 0.6;
const CRAFT_SHARE: [least: number, most: number] = [0.4, 0.7];

const weekday = (date: string) => new Date(date + "T12:00:00").getDay(); // 0 Sun
export const isWeekend = (date: string) => { const d = weekday(date); return d === 0 || d === 6; };
/** Study hours planned for a date: weekends may have their own number. */
export const hoursOn = (date: string, s: Pick<Settings, "hoursPerDay" | "weekendHours">) => (isWeekend(date) ? s.weekendHours ?? s.hoursPerDay : s.hoursPerDay);
/** The pace in words: "2h a day", or "2h on weekdays and 5h at weekends". */
export const paceWords = (s: Pick<Settings, "hoursPerDay" | "weekendHours" | "daysPerWeek">) =>
  s.weekendHours === undefined || s.weekendHours === s.hoursPerDay || !studiesWeekends(s.daysPerWeek) ? `${s.hoursPerDay}h a day` : `${s.hoursPerDay}h on weekdays and ${s.weekendHours}h at weekends`;
export const studiesWeekends = (daysPerWeek: number) => !isRest("2026-01-10", daysPerWeek) || !isRest("2026-01-11", daysPerWeek); // a Saturday and a Sunday
/** Hours in a typical study week, rest days left out. */
export function weekHours(s: Pick<Settings, "hoursPerDay" | "weekendHours" | "daysPerWeek">) {
  let h = 0;
  for (let i = 0; i < 7; i++) { const d = addDays("2026-01-05", i); if (!isRest(d, s.daysPerWeek)) h += hoursOn(d, s); }
  return h;
}

/** Planned mock interviews: about 1.2 per week, at least 4, at most 16. */
export function mockSlots(weeks: number): Item[] {
  const n = Math.max(4, Math.min(16, Math.round(weeks * 1.2)));
  return Array.from({ length: n }, (_, i) => ({
    id: `mock-${i + 1}`, kind: "mock", area: "craft", topic: "coding-round", title: `Mock interview ${i + 1}`, tier: 1, est: 60, href: "/mock",
  }));
}


export function isRest(date: string, daysPerWeek: number) {
  const dow = weekday(date);
  if (daysPerWeek >= 7) return false;
  if (daysPerWeek === 6) return dow === 0;
  if (daysPerWeek === 5) return dow === 0 || dow === 6;
  return dow === 0 || dow === 6 || dow === 3; // 4 days
}

/** `carry`: ids left over from earlier days, longest waiting first. They are placed before anything new. */
export function buildPlan(items: Item[], progress: Record<string, Progress>, s: Settings, today = todayISO(), carry: string[] = []): Plan {
  const endDate = addDays(s.startDate, s.weeks * 7 - 1);
  const first = today > s.startDate ? today : s.startDate;
  const nDays = Math.max(0, daysBetween(first, endDate) + 1);

  // effective tier: a topic is at least as urgent as its most urgent child
  const minChildTier = new Map<string, number>();
  for (const it of items) if (it.kind !== "topic") minChildTier.set(it.topic, Math.min(minChildTier.get(it.topic) ?? 3, it.tier));
  const eff = (it: Item) => (it.kind === "topic" ? Math.min(it.tier, minChildTier.get(it.topic) ?? it.tier) : it.tier);

  // Items finished today are planned as if still open, so today's trail is the one the day started with: finishing
  // an item ticks it off instead of pulling the next one in. Anywhere but today they are dropped after planning.
  const doneToday = (it: Item) => isDoneToday(it, progress[it.id], today);
  const open = (it: Item) => !stopDone(it, progress[it.id]) || doneToday(it);
  const pending = items.filter((it) => !it.optional && s.areas[it.area] && open(it));
  const queues: Record<Area, Item[]> = { dsa: [], hld: [], lld: [], craft: [], ai: [] };
  pending
    .map((it, i) => ({ it, i, t: eff(it) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .forEach(({ it }) => queues[it.area].push(it));

  const mocks = mockSlots(s.weeks).filter((m) => open(m));
  // leftovers leave their queues and wait in line of their own; ones no longer in the plan (a track turned off) are dropped
  const left: Item[] = [];
  for (const id of carry) {
    const q = [mocks, ...Object.values(queues)].find((x) => x.some((i) => i.id === id));
    if (q) left.push(...q.splice(q.findIndex((i) => i.id === id), 1));
  }
  // measured on the whole plan, so the start of the Craft part does not move away as the days go by
  const craftFrom = addDays(s.startDate, Math.floor(s.weeks * 7 * CRAFT_FROM));
  const craftDays = Array.from({ length: nDays }, (_, d) => addDays(first, d)).filter((d) => d >= craftFrom && !isRest(d, s.daysPerWeek));
  const craftCap = craftDays.reduce((a, d) => a + hoursOn(d, s) * 60 * (1 - REVIEW_SHARE), 0);
  const mustCraft = queues.craft.filter((i) => eff(i) === 1).reduce((a, i) => a + i.est, 0);
  const craftShare = Math.min(CRAFT_SHARE[1], Math.max(CRAFT_SHARE[0], craftCap ? (mustCraft / craftCap) * 1.1 : 0));
  // denser toward the end of the plan, as candidates ramp up (spec MI-PER-4)
  const workIdx: number[] = [];
  for (let d = 0; d < nDays; d++) if (!isRest(addDays(first, d), s.daysPerWeek)) workIdx.push(d);
  const mockOn = new Set(mockDays(workIdx.length, mocks.length).map((i) => workIdx[i]));
  const days: PlanDay[] = [];
  const spent: Record<Area, number> = { dsa: 0, hld: 0, lld: 0, craft: 0, ai: 0 };
  const totalMin = pending.reduce((a, b) => a + (doneToday(b) ? 0 : b.est), 0);
  let capacityMin = 0;

  for (let d = 0; d < nDays; d++) {
    const date = addDays(first, d);
    const week = Math.floor(daysBetween(s.startDate, date) / 7) + 1;
    const rest = isRest(date, s.daysPerWeek);
    let budget = rest ? 0 : Math.round(hoursOn(date, s) * 60 * (1 - REVIEW_SHARE));
    const day: PlanDay = { date, week, rest, budget, items: [], minutes: 0 };
    days.push(day);
    if (rest) continue;
    const full = budget;
    const put = (it: Item) => { day.items.push(it); day.minutes += it.est; budget -= it.est; };
    const fits = (it: Item) => it.est <= budget || (day.items.length === 0 && it.est <= budget * 1.5) || budget >= it.est * 0.7;

    // what was planned before and not done comes first; what does not fit today goes to the next day, still in order
    while (left.length && budget > 10 && (fits(left[0]) || !day.items.length)) put(left.shift()!);

    if (mockOn.has(d) && mocks.length && budget >= 45) {
      put(mocks.shift()!);
    }
    capacityMin += Math.max(0, full - day.items.filter((i) => i.kind === "mock").reduce((a, i) => a + i.est, 0));
    let craft = 0;

    let guard = 0;
    while (budget > 10 && guard++ < 50) {
      const waiting = (Object.keys(queues) as Area[]).filter((a) => queues[a].length);
      // Craft comes in the last part of the plan, beside the other tracks; earlier only when nothing else is left
      const others = waiting.filter((a) => a !== "craft");
      const areas = others.length && (date < craftFrom || craft >= full * craftShare) ? others : waiting;
      if (!areas.length) break;
      // deficit round-robin across areas, but always finish higher tiers first
      const minTier = Math.min(...areas.map((a) => eff(queues[a][0])));
      const cands = areas.filter((a) => eff(queues[a][0]) === minTier);
      cands.sort((a, b) => spent[a] / WEIGHTS[a] - spent[b] / WEIGHTS[b]);
      let placed = false;
      for (const a of cands) {
        const it = queues[a][0];
        if (fits(it)) {
          queues[a].shift();
          put(it);
          spent[a] += it.est;
          if (a === "craft") craft += it.est;
          placed = true;
          break;
        }
      }
      if (!placed) break;
    }
  }

  for (const day of days) {
    if (day.date === today) continue;
    const gone = day.items.filter((it) => doneToday(it));
    if (!gone.length) continue;
    day.items = day.items.filter((it) => !doneToday(it));
    day.minutes -= gone.reduce((a, b) => a + b.est, 0);
  }
  const overflow = [...left.filter((i) => i.kind !== "mock"), ...(Object.keys(queues) as Area[]).flatMap((a) => queues[a])].filter((it) => !doneToday(it));
  const fitMin = totalMin - overflow.reduce((a, b) => a + b.est, 0);
  const workDays = days.filter((d) => !d.rest).length || 1;
  return {
    days, overflow, endDate, weeks: s.weeks, totalMin, capacityMin,
    coverage: totalMin ? fitMin / totalMin : 1,
    neededHoursPerDay: Math.round(((totalMin + mocks.filter((m) => !doneToday(m)).length * 60) / workDays / (1 - REVIEW_SHARE) / 60) * 10) / 10,
  };
}
