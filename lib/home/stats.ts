// The numbers on the home page. Each one is worked out from what is already saved (progress, activity, the plan) and says
// what it is compared with, so nothing on the page is a score that can't be explained. Pure module.
import type { Area, DayLog, Item, Progress } from "../types.ts";
import type { Plan } from "../schedule.ts";
import { addDays, daysBetween, todayISO } from "../srs.ts";

type P = Record<string, Progress>;
type A = Record<string, DayLog>;
const isDone = (p: P, i: Pick<Item, "id">) => p[i.id]?.status === "done";
/** the day something was first finished; rows from before that was kept fall back to their last change */
export const finishedOn = (p: Progress) => p.doneOn ?? todayISO(new Date(p.updated));
export const mondayOf = (iso: string) => addDays(iso, -((new Date(iso + "T12:00:00").getDay() + 6) % 7));

export interface Week { days: { date: string; min: number; done: number; ahead: boolean }[]; min: number; done: number; /** last week, up to the same weekday */ before: { min: number; done: number }; studied: number }
export function weekOf(activity: A, today: string): Week {
  const mon = mondayOf(today), n = daysBetween(mon, today) + 1, sum = (from: string, k: "min" | "done") => Array.from({ length: n }, (_, i) => activity[addDays(from, i)]?.[k] ?? 0).reduce((a, b) => a + b, 0), last = addDays(mon, -7);
  const days = Array.from({ length: 7 }, (_, i) => { const date = addDays(mon, i), d = activity[date]; return { date, min: d?.min ?? 0, done: d?.done ?? 0, ahead: date > today }; });
  return { days, min: sum(mon, "min"), done: sum(mon, "done"), before: { min: sum(last, "min"), done: sum(last, "done") }, studied: days.filter((d) => d.min >= 10 || d.done > 0).length };
}

export interface Core { done: number; total: number; share: number; /** when the last one would be finished at the pace of the past four weeks; null when there is too little to go on */ by: string | null; /** days after (+) or before (-) the plan's end */ late: number | null }
/** the must-know material (tier 1), and when it would be finished at the current pace */
export function coreOf(items: Item[], progress: P, today: string, planEnd: string): Core {
  const core = items.filter((i) => i.tier === 1), done = core.filter((i) => isDone(progress, i)), left = core.length - done.length, days = done.map((i) => finishedOn(progress[i.id])).sort();
  const out: Core = { done: done.length, total: core.length, share: core.length ? done.length / core.length : 0, by: null, late: null };
  if (!days.length || !left) return out;
  const window = Math.min(28, Math.max(7, daysBetween(days[0], today) + 1)), lately = days.filter((d) => d > addDays(today, -window)).length;
  if (lately < 5) return out;
  const by = addDays(today, Math.ceil(left / (lately / window))); return { ...out, by, late: daysBetween(planEnd, by) };
}

/** of what you finished and will be asked again, how much isn't due yet */
export function freshOf(items: Item[], progress: P, today: string) { const l = items.filter((i) => !i.overview && isDone(progress, i) && progress[i.id].due); return { total: l.length, fresh: l.filter((i) => progress[i.id].due! > today).length }; }

export interface Point { date: string; n: number }
/** things finished, day by day since the first one, then what the plan has ahead up to its last day */
export function climbOf(items: Item[], progress: P, plan: Plan, today: string): { past: Point[]; ahead: Point[] } {
  const per = new Map<string, number>(); for (const i of items) if (isDone(progress, i)) { const d = finishedOn(progress[i.id]); per.set(d > today ? today : d, (per.get(d > today ? today : d) ?? 0) + 1); }
  const first = [...per.keys()].sort()[0] ?? today, past: Point[] = []; let n = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) { n += per.get(d) ?? 0; past.push({ date: d, n }); }
  const ahead: Point[] = [{ date: today, n }]; for (const d of plan.days) { n += d.items.filter((i) => !isDone(progress, i)).length; if (d.date > today) ahead.push({ date: d.date, n }); }
  return { past, ahead };
}

export interface Nearly { chapter: string; area: Area; done: number; total: number; next: Item }
/** chapters you've done more than half of, with three things or fewer to go: the closest first */
export function nearlyOf(items: Item[], progress: P, max = 3): Nearly[] {
  const by = new Map<string, Item[]>(); for (const i of items) { const l = by.get(i.topic); if (l) l.push(i); else by.set(i.topic, [i]); }
  return [...by].map(([chapter, l]) => ({ chapter, area: l[0].area, done: l.filter((i) => isDone(progress, i)).length, total: l.length, next: l.find((i) => !isDone(progress, i))! })).filter((x) => x.next && x.done / x.total > 0.5 && x.total - x.done <= 3).sort((a, b) => a.total - a.done - (b.total - b.done) || b.total - a.total).slice(0, max);
}

/** the last `weeks` weeks as columns of seven days, Monday first; days still to come are null */
export function calendarOf(activity: A, today: string, weeks = 16): ({ date: string; min: number; done: number } | null)[][] {
  const start = addDays(mondayOf(today), -7 * (weeks - 1)); return Array.from({ length: weeks }, (_, w) => Array.from({ length: 7 }, (_, d) => { const date = addDays(start, w * 7 + d); return date > today ? null : { date, min: activity[date]?.min ?? 0, done: activity[date]?.done ?? 0 }; }));
}

const plural = (n: number, one: string, many = one + "s") => `${n} ${n === 1 ? one : many}`;
/** one true sentence worth reading before you start, or null when there is nothing to say yet */
export function cheerOf(o: { streak: { cur: number; best: number; doneToday: boolean }; week: Week; nearly: (Nearly & { title: string })[]; finished: number; hours: number; since: string | null; today: string }): string | null {
  const { streak: s, week: w } = o, more = w.min - w.before.min, near = o.nearly[0];
  if (s.cur >= 3 && s.doneToday && s.cur === s.best) return `${s.cur} days in a row, your longest run so far.`;
  if (s.cur >= 2 && s.best > s.cur && s.best - s.cur <= 3) return `${plural(s.best - s.cur + 1, "more day")} and you beat your longest run of ${s.best}.`;
  if (near && near.total - near.done === 1) return `One more and you’ve finished all of ${near.title}.`;
  if (w.before.min >= 30 && more >= 30) return `You’re ${more >= 60 ? plural(Math.floor(more / 60), "hour") : `${more} minutes`} ahead of this point last week.`;
  if (o.finished >= 10 && o.since && daysBetween(o.since, o.today) >= 14) return `${o.finished} things finished and ${plural(o.hours, "hour")} put in since ${new Date(o.since + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`;
  return null;
}
