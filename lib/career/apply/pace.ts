// Weekly target, pace and streak (req8 feature 1): applying as a visible weekly habit. Weeks run Monday to Sunday (or
// Sunday to Saturday) in India time; a week counts toward the streak once it meets the target. Pure module.

import type { Application } from "./types.ts";
import type { StateDef } from "./statedefs.ts";
import { addDaysISO, currentState, daysFrom, groupOf, reached } from "./states.ts";

export type WeekStart = "mon" | "sun";

/** The first day (YYYY-MM-DD) of the week a day falls in. */
export function weekOf(day: string, start: WeekStart = "mon"): string {
  const dow = new Date(`${day}T12:00:00Z`).getUTCDay(); // 0 = Sunday
  const back = start === "mon" ? (dow + 6) % 7 : dow;
  return addDaysISO(day, -back);
}

/** Days applied on: every job with an appliedOn (a job withdrawn before applying has none). */
export const appliedDays = (apps: Application[]) => apps.filter((a) => !a.deleted && a.appliedOn).map((a) => a.appliedOn!);

export function countInWeek(apps: Application[], week: string, start: WeekStart = "mon"): number {
  return appliedDays(apps).filter((d) => weekOf(d, start) === week).length;
}

export interface Pace { done: number; target: number; expectedByToday: number; behindBy: number; daysLeft: number }

/** Where this week stands: done against the target, and how many you'd expect by today at an even pace. */
export function paceStatus(apps: Application[], target: number, today: string, start: WeekStart = "mon"): Pace {
  const week = weekOf(today, start);
  const done = countInWeek(apps, week, start);
  const dayN = daysFrom(week, today) + 1; // 1..7
  const expectedByToday = Math.min(target, Math.ceil((target * dayN) / 7));
  return { done, target, expectedByToday, behindBy: Math.max(0, expectedByToday - done), daysLeft: 7 - dayN };
}

/** Weeks in a row that met the target, counting back from last week; the current week adds one once it's met. */
export function weeklyStreak(apps: Application[], target: number, today: string, start: WeekStart = "mon"): { cur: number; best: number; thisWeekMet: boolean } {
  if (target <= 0) return { cur: 0, best: 0, thisWeekMet: false };
  const counts = new Map<string, number>();
  for (const d of appliedDays(apps)) { const w = weekOf(d, start); counts.set(w, (counts.get(w) ?? 0) + 1); }
  const thisWeek = weekOf(today, start);
  const met = (w: string) => (counts.get(w) ?? 0) >= target;
  let cur = 0;
  for (let w = addDaysISO(thisWeek, -7); met(w); w = addDaysISO(w, -7)) cur++;
  const thisWeekMet = met(thisWeek);
  if (thisWeekMet) cur++;
  let best = 0, run = 0, prev = "";
  for (const w of [...counts.keys()].filter(met).sort()) { run = prev && addDaysISO(prev, 7) === w ? run + 1 : 1; best = Math.max(best, run); prev = w; }
  return { cur, best: Math.max(best, cur), thisWeekMet };
}

/** Jobs that reached each state, read from their history (a job now in Offer also counts for Applied and Screen). */
export function funnel(apps: Application[], states: StateDef[]): { id: string; label: string; color: string; n: number }[] {
  const live = apps.filter((a) => !a.deleted);
  const steps = states.filter((s) => !s.archived && (s.group === "open" || s.group === "active" || s.group === "won"));
  return steps.map((s) => {
    const idx = states.indexOf(s);
    // reaching a later step implies the earlier ones (a job can go straight from Applied to Interviewing)
    const ok = (id: string) => { const g = groupOf(id, states), i = states.findIndex((x) => x.id === id); return id === s.id || (i > idx && (g === "open" || g === "active" || g === "won") && (s.group !== "won" || g === "won")); };
    const n = live.filter((a) => [...reached(a)].some(ok)).length;
    return { id: s.id, label: s.label, color: s.color, n };
  });
}

/** Jobs in the interview process right now (Screen, Assessment, Interviewing and any custom active state). */
export const inLoops = (apps: Application[], states: StateDef[]) => apps.filter((a) => !a.deleted && groupOf(currentState(a, states), states) === "active").length;
