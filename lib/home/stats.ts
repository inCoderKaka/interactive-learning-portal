// The numbers on the home page. Each one is worked out from what is already saved (progress, activity, the plan) and says
// what it is compared with, so nothing on the page is a score that can't be explained. Pure module.
import type { Area, DayLog, Item, Progress } from "../types.ts";
import type { Plan } from "../schedule.ts";
import { addDays, daysBetween } from "../srs.ts";
import { WINDOW, quota } from "../keep.ts";
import { HOLD_DAYS, NEVER, finishedOn, fromNotes, heldUntil, pct, revisedOn, stageOf, stopDone } from "../stage.ts";

type P = Record<string, Progress>;
type A = Record<string, DayLog>;
const isDone = (p: P, i: Pick<Item, "id">) => p[i.id]?.status === "done";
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
  const core = items.filter((i) => i.tier === 1), done = core.filter((i) => isDone(progress, i)), left = core.length - done.length, days = done.filter((i) => !fromNotes(progress[i.id])).map((i) => finishedOn(progress[i.id])).sort(); // what came in with notes says nothing about your pace here
  const out: Core = { done: done.length, total: core.length, share: core.length ? done.length / core.length : 0, by: null, late: null };
  if (!days.length || !left) return out;
  const window = Math.min(28, Math.max(7, daysBetween(days[0], today) + 1)), lately = days.filter((d) => d > addDays(today, -window)).length;
  if (lately < 5) return out;
  const by = addDays(today, Math.ceil(left / (lately / window))); return { ...out, by, late: daysBetween(planEnd, by) };
}

/** of what you finished and will be asked again, how much isn't due yet */
/** only what was gone over here can be fresh: what came in with your notes hasn't been checked yet */
export function freshOf(items: Item[], progress: P, today: string) { const l = items.filter((i) => !i.overview && isDone(progress, i) && progress[i.id].due && revisedOn(progress[i.id])); return { total: l.length, fresh: l.filter((i) => progress[i.id].due! > today).length }; }

/** `rev`: completed and revised, `done`: completed, revised or not. Both are shares (0–1) of everything the plan leads to */
export interface Point { date: string; rev: number; done: number }
export interface Climb { past: Point[]; ahead: Point[]; /** how many things the whole climb is made of */ of: number }
/** What you've completed and revised, day by day, then where the plan takes it by its last day. The way ahead counts what will fade
 *  as well as what is added: a day's reviews bring `session` completed things up to revised, the longest waiting first, and the
 *  day's quick checks (lib/keep.ts) hold on to what is about to fade. */
export function climbOf(items: Item[], progress: P, plan: Plan, today: string, session = 20): Climb {
  const add = (m: Map<string, number>, d: string) => m.set(d > today ? today : d, (m.get(d > today ? today : d) ?? 0) + 1), done = new Map<string, number>(), rev = new Map<string, number>(), again: string[] = [];
  const planned = new Set(plan.days.flatMap((d) => d.items.map((i) => i.id)));
  /** for each revised thing, the last day it holds, counted from today; null once it has faded */ let holds: (number | null)[] = [];
  for (const i of items) {
    const p = progress[i.id]; if (p?.status !== "done") continue;
    add(done, finishedOn(p)); const to = heldUntil(p);
    if (stageOf(p, today) === "revised") { add(rev, fromNotes(p) ? p.refreshed ?? revisedOn(p)! : finishedOn(p)); if (to !== NEVER) holds.push(daysBetween(today, to!)); }
    else if (to) holds.push(null); else if (!planned.has(i.id)) again.push(p.due ?? today);
  }
  const mine = new Set(items.map((i) => i.id)), first = [...done.keys()].sort()[0] ?? today, past: { date: string; r: number; n: number }[] = []; let n = 0, r = 0;
  for (let d = first; d <= today; d = addDays(d, 1)) { n += done.get(d) ?? 0; r += rev.get(d) ?? 0; past.push({ date: d, r, n }); }
  const ahead: { date: string; r: number; n: number }[] = [{ date: today, r, n }]; again.sort(); let k = 0;
  for (const d of plan.days) {
    const at = Math.max(0, daysBetween(today, d.date)), open = d.items.filter((i) => mine.has(i.id) && !stopDone(i, progress[i.id]));
    holds = holds.map((h) => { if (h === null || h >= at) return h; r--; return null; });
    if (!d.rest) {
      const all = holds.map((h, i) => ({ i, left: h === null ? 6 : h - at })), near = all.filter((x) => x.left < WINDOW).sort((a, b) => a.left - b.left);
      for (const { i } of near.slice(0, quota(all.map((x) => x.left)))) { if (holds[i] === null) r++; holds[i] = at + HOLD_DAYS; }
      for (let q = 0; q < session && k < again.length && again[k] <= d.date; q++, k++) { r++; holds.push(at + HOLD_DAYS); }
    }
    n += open.filter((i) => !i.refresher).length; r += open.length; for (const i of open) if (i.kind !== "mock" && i.kind !== "checkpoint") holds.push(at + HOLD_DAYS);
    if (d.date > today) ahead.push({ date: d.date, r, n });
  }
  const of = Math.max(1, n), share = (l: typeof past): Point[] => l.map((x) => ({ date: x.date, rev: Math.min(x.r, x.n) / of, done: x.n / of }));
  return { past: share(past), ahead: share(ahead), of };
}

/** The climb in camps, one every tenth, so that the next one is always close */
export interface Camp { n: number; of: number; /** 0–1 of the way from the last camp */ share: number; /** when the plan gets there */ by: string | null }
export function campOf(c: Climb): Camp {
  const now = c.past[c.past.length - 1].rev, n = Math.min(10, Math.floor(now * 10 + 1e-9) + 1);
  return { n, of: 10, share: Math.max(0, Math.min(1, now * 10 - (n - 1))), by: c.ahead.find((p) => p.rev >= n / 10 - 1e-9)?.date ?? null };
}
/** how much today added to the climb */
export const gainOf = (c: Climb) => { const l = c.past; return l[l.length - 1].rev - (l.length > 1 ? l[l.length - 2].rev : 0); };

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
export function cheerOf(o: { streak: { cur: number; best: number; doneToday: boolean }; week: Week; nearly: (Nearly & { title: string })[]; climbed: number; /** completed, revised or not */ once?: number; hours: number; since: string | null; today: string }): string | null {
  const { streak: s, week: w } = o, more = w.min - w.before.min, near = o.nearly[0];
  if (o.climbed < 0.1 && (o.once ?? 0) - o.climbed > 0.2) return `You’ve been over ${pct(o.once!)} of it once already. Revising is what moves you up now, and it goes faster.`;
  if (s.cur >= 3 && s.doneToday && s.cur === s.best) return `${s.cur} days in a row, your longest run so far.`;
  if (s.cur >= 2 && s.best > s.cur && s.best - s.cur <= 3) return `${plural(s.best - s.cur + 1, "more day")} and you beat your longest run of ${s.best}.`;
  if (near && near.total - near.done === 1) return `One more and you’ve finished all of ${near.title}.`;
  if (w.before.min >= 30 && more >= 30) return `You’re ${more >= 60 ? plural(Math.floor(more / 60), "hour") : `${more} minutes`} ahead of this point last week.`;
  if (o.climbed >= 0.01 && o.since && daysBetween(o.since, o.today) >= 14) return `${pct(o.climbed)} of the climb behind you and ${plural(o.hours, "hour")} put in since ${new Date(o.since + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" })}.`;
  return null;
}
