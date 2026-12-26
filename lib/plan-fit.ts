// The plan that adjusts itself. What matters more is the learner's choice (`settings.aim`): with "date" the last day
// stays and the least important things drop out; with "all" everything stays and the last day moves when it has to.
// Also what to say about it after a backlog or a break, and which changes would help. Pure, so it can be tested.
import type { Item, Progress, Settings } from "./types";
import { buildPlan, isRest, studiesWeekends, type Plan } from "./schedule.ts";
import { addDays, daysBetween } from "./srs.ts";
import type { TrailLog } from "./trail.ts";
import { stopDone } from "./stage.ts";

export const MAX_WEEKS = 104, MAX_HOURS = 12, REAL_EXTRA = 3;
type Build = (s: Settings, carry?: string[]) => Plan;
const builder = (items: Item[], progress: Record<string, Progress>, today: string, carry: string[]): Build => (s, c = carry) => buildPlan(items, progress, s, today, c);
const fits = (p: Plan) => !p.overflow.length;

/** The fewest weeks, from the ones you set upwards, in which everything fits. */
function weeksToFit(build: Build, s: Settings): number {
  if (fits(build(s))) return s.weeks;
  let lo = s.weeks, hi = MAX_WEEKS;
  if (!fits(build({ ...s, weeks: hi }))) return hi;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (fits(build({ ...s, weeks: mid }))) hi = mid; else lo = mid; }
  return hi;
}

/** The plan for your choice. Without a choice it behaves as with "date", except that every leftover still comes first. */
export function fitPlan(items: Item[], progress: Record<string, Progress>, s: Settings, today: string, carry: string[] = []): Plan {
  const build = builder(items, progress, today, carry);
  if (s.aim === "all") return build({ ...s, weeks: weeksToFit(build, s) });
  const plan = build(s);
  if (s.aim !== "date" || !carry.length || fits(plan)) return plan;
  // time is short: a nice-to-have that was left over goes back into line, so that it does not push out something important
  const tier = new Map(items.map((i) => [i.id, i.tier]));
  return build(s, carry.filter((id) => (tier.get(id) ?? 1) < 3));
}

export interface Change { id: "hours" | "mix" | "weeks" | "shift" | "date" | "all"; title: string; sub: string; patch: Partial<Settings> }
const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" });
const n = (x: number, one: string, many = one + "s") => `${x} ${x === 1 ? one : many}`;
const more = (s: Settings, h: number): Partial<Settings> => ({ hoursPerDay: Math.min(MAX_HOURS, s.hoursPerDay + h), ...(s.weekendHours === undefined ? {} : { weekendHours: Math.min(MAX_HOURS, s.weekendHours + h) }) });
const hours = (h: number) => (h < 1 ? "30 minutes" : h === 1 ? "1 hour" : `${h} hours`);

/** Changes to the plan that would really help, each worked out on the whole plan. `away`: days since the last study day. */
export function changes(items: Item[], progress: Record<string, Progress>, s: Settings, today: string, carry: string[], away = 0): Change[] {
  const build = builder(items, progress, today, carry), fixed = build(s), out: Change[] = [];
  if (fits(fixed)) return out;
  const end = fixed.endDate, pace = (p: Partial<Settings>) => (!studiesWeekends(s.daysPerWeek) || p.weekendHours === undefined || p.weekendHours === p.hoursPerDay ? `${p.hoursPerDay} h a day` : `${p.hoursPerDay} h on weekdays, ${p.weekendHours} h at weekends`);
  let near = false; // is there an amount of extra time that a person can really find?
  if (end >= today) for (let h = 0.5; h <= REAL_EXTRA && s.hoursPerDay + h <= MAX_HOURS && !near; h += 0.5) {
    const patch = more(s, h); if (!fits(build({ ...s, ...patch }))) continue;
    near = true; out.push({ id: "hours", title: `Study ${hours(h)} more a day`, sub: `${pace(patch)}. Everything fits by ${day(end)}`, patch });
  }
  const w = weeksToFit(build, s), longer = build({ ...s, weeks: w });
  if (!near && s.hoursPerDay < MAX_HOURS && fits(longer)) {
    const patch = more(s, 1), x = weeksToFit(build, { ...s, ...patch }), to = build({ ...s, ...patch, weeks: x }).endDate;
    if (x < w) out.push(s.aim === "all" ? { id: "hours", title: "Study 1 hour more a day", sub: `${pace(patch)}. Your last day would be ${day(to)} instead of ${day(longer.endDate)}`, patch }
      : { id: "mix", title: `Study 1 hour more a day and add ${n(x - s.weeks, "week")}`, sub: `${pace(patch)}. Everything fits by ${day(to)}`, patch: { ...patch, weeks: x } });
  }
  if (s.aim === "all") return out; // the last day already moves by itself
  if (away >= 4) { const p = { startDate: addDays(s.startDate, away) }, q = build({ ...s, ...p }); out.push({ id: "shift", title: `Move the plan by ${n(away, "day")}`, sub: `As if the break had not happened. The last day becomes ${day(q.endDate)}${fits(q) ? "" : `, and ${n(q.overflow.length, "thing")} still won’t fit`}`, patch: p }); }
  if (fits(longer)) out.push({ id: "weeks", title: `Add ${n(w - s.weeks, "week")}`, sub: `Same hours a day. Everything fits by ${day(longer.endDate)}`, patch: { weeks: w } });
  return out;
}

export interface News {
  /** leftovers still open */ waiting: number; /** the day the oldest one was planned */ from: string; /** others are from later days */ mixed: boolean;
  /** study days that went by without a visit */ missed: number; /** days since the last study day */ away: number;
  /** what changed, in plain sentences */ facts: string[];
}
/** What there is to tell today, or null. `plan`: today's plan; `since`: open leftovers with the day they were planned. */
export function planNews(log: TrailLog | undefined, plan: Plan, since: Record<string, string>, progress: Record<string, Progress>, s: Settings, today: string): News | null {
  const before = !log ? undefined : log.day < today ? log : log.day === today ? log.before : undefined;
  if (!before) return null;
  // only what the plan still holds: a track that was turned off takes its leftovers with it
  const held = new Map([...plan.days.flatMap((d) => d.items), ...plan.overflow].map((i) => [i.id, i]));
  const open = Object.entries(since).filter(([id]) => held.has(id) && !stopDone(held.get(id)!, progress[id])), away = daysBetween(before.day, today);
  let missed = 0; for (let i = 1; i < away; i++) if (!isRest(addDays(before.day, i), s.daysPerWeek)) missed++;
  const facts: string[] = [], day1 = plan.days.find((d) => d.date === today), placed = open.filter(([id]) => day1?.items.some((i) => i.id === id)).length;
  if (open.length) facts.push(day1?.rest ? "Today is a rest day, so what is left comes first on your next study day." : placed === open.length ? (placed === 1 ? "It comes first today." : "They come first today.") : placed ? `${placed} of them ${placed === 1 ? "comes" : "come"} first today, the rest on the next days.` : "They are planned for the next days.");
  const out = plan.overflow.length;
  if (s.aim === "all") { if (before.end && plan.endDate !== before.end) facts.push(plan.endDate > before.end ? `Your last day moves from ${day(before.end)} to ${day(plan.endDate)}, so that everything still fits.` : `You caught up: your last day moves forward, from ${day(before.end)} to ${day(plan.endDate)}.`); else if (!out) facts.push(`Everything still fits by ${day(plan.endDate)}.`); }
  else if (!out) facts.push(`Everything still fits by ${day(plan.endDate)}.`);
  else if (before.over !== undefined && out > before.over) facts.push(`${n(out - before.over, "more thing")} no longer ${out - before.over === 1 ? "fits" : "fit"} by ${day(plan.endDate)}: ${out} in all, the least important ones.`);
  else facts.push(`${n(out, "thing")} ${out === 1 ? "does" : "do"} not fit by ${day(plan.endDate)}, the least important ones.`);
  if (!open.length && missed < 2) return null;
  return { waiting: open.length, from: open[0]?.[1] ?? before.day, mixed: new Set(open.map((x) => x[1])).size > 1, missed, away, facts };
}
