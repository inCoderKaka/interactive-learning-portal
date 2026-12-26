// Where a page or problem stands. One place decides it, so the climb, the mountain, the plan and the reviews always agree.
//
//   new        not opened
//   started    opened, not finished
//   completed  you know it, but it hasn't been gone over here lately: it came in with your notes, or its last revision has worn off
//   revised    gone over here, and still holding
//
// How long a revision holds is `heldUntil`. A better memory model (FSRS, say) only has to replace that one function: work the
// date out from its own stability instead of the interval, and everything that reads a stage follows.
import type { Item, Progress } from "./types";
import { addDays, daysBetween, todayISO } from "./srs.ts";

export type Stage = "new" | "started" | "completed" | "revised";
type Row = Pick<Progress, "status" | "updated"> & Partial<Progress>;

/** a revision holds at least this many days, and twice as long as the review interval once that is longer */
export const HOLD_DAYS = 14;
/** a lesson you know from your notes comes back as a refresher this long */
export const REFRESH_MIN = 10;

/** the day it was first finished; rows from before that was kept fall back to their last change */
export const finishedOn = (p: Row) => p.doneOn ?? todayISO(new Date(p.updated));
/** came in with your notes. The first importer left no mark, but no other row looks like the ones it wrote */
export const fromNotes = (p: Row | undefined) => !!p && (p.from === "notes" || (p.status === "done" && !p.doneOn && p.rating === undefined && p.reps === 1 && p.ivl === 1 && p.ease === 2.3));
/** the last day it was gone over here, or null when it never was */
export function revisedOn(p: Row | undefined): string | null {
  if (!p || p.status !== "done") return null;
  if (p.revisedOn) return p.revisedOn;
  if (p.revisedOn === null || fromNotes(p)) return null;
  return p.due && p.ivl ? addDays(p.due, -p.ivl) : finishedOn(p); // from before the day was kept: a review sets due = that day + interval
}
/** the last day its revision still counts */
export function heldUntil(p: Row | undefined): string | null {
  const on = revisedOn(p); if (!on) return null;
  return p!.due ? addDays(on, Math.max(HOLD_DAYS, 2 * (p!.ivl ?? 0))) : "9999-12-31"; // what never comes up for review (a mock interview) doesn't wear off
}

export function stageOf(p: Row | undefined, today = todayISO()): Stage {
  if (!p || p.status === "todo") return "new";
  if (p.status === "doing") return "started";
  const held = heldUntil(p); return held && held >= today ? "revised" : "completed";
}
/** how strongly a stage is drawn on the mountain and its maps */
export const SHADE: Record<Stage, number> = { new: 0, started: 0.28, completed: 0.6, revised: 1 };

/** a lesson you know from your notes and haven't been through here: it stays in the plan, but only as a refresher. The day it
 *  is done it is still one, so today's list doesn't change under your hands */
export const isRefresher = (it: Pick<Item, "kind">, p: Row | undefined, today: string) => it.kind === "topic" && !!p && p.status === "done" && fromNotes(p) && (!p.revisedOn || (p.revisedOn === today && p.refreshed === today));
/** the plan's items, with the lessons you know cut down to refreshers */
export const withRefreshers = (items: Item[], progress: Record<string, Progress>, today: string): Item[] => items.map((i) => (isRefresher(i, progress[i.id], today) ? { ...i, est: Math.min(i.est, REFRESH_MIN), href: `${i.href}#revise`, refresher: true } : i));
/** is this stop of the plan behind you? A refresher only is once you've been through it here */
export const stopDone = (it: Pick<Item, "refresher">, p: Row | undefined) => p?.status === "done" && (!it.refresher || !!p.revisedOn);
/** done today: planned as if still open, so today's list is the one the day started with */
export const doneToday = (it: Pick<Item, "refresher">, p: Row | undefined, today: string) => stopDone(it, p) && (it.refresher ? p!.refreshed === today : p!.doneOn === today && !(fromNotes(p) && !p!.revisedOn)); // importing notes is not doing them

/** revised things whose hold ends within `days`: a short review keeps them */
export function slipping<T extends Pick<Item, "id">>(items: T[], progress: Record<string, Progress>, today: string, days = 3): T[] {
  return items.map((i) => ({ i, d: heldUntil(progress[i.id]) })).filter((x) => x.d && x.d >= today && daysBetween(today, x.d) < days).sort((a, b) => (a.d! < b.d! ? -1 : 1)).map((x) => x.i);
}

/** a share as a percentage. Small ones keep a decimal, so a day's work still moves the number */
export function pct(x: number): string {
  const v = Math.max(0, Math.min(1, x)) * 100; if (!v) return "0%"; if (v < 0.1) return "0.1%"; if (v >= 99.95) return "100%"; return v < 10 ? `${+v.toFixed(1)}%` : `${Math.min(99, Math.round(v))}%`;
}
