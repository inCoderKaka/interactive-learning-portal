// What was on the trail and never got done. The plan is worked out afresh every day, so without this an unfinished item
// would quietly move to wherever the new plan puts it. One small record per account: the last planned day, what was on
// it, and how long each leftover has been waiting. Pure, so it can be tested; lib/hooks.ts keeps the record.
import type { Progress } from "./types";
import { fromNotes } from "./stage.ts";

export interface TrailLog {
  day: string; // the last study day that was planned
  ids: string[]; // what was on it
  since: Record<string, string>; // leftovers on that day: item id → the day it was first planned
  end?: string; // the plan's last day, as planned then
  over?: number; // how many things did not fit
  before?: { day: string; end?: string; over?: number }; // the study day before that one, to tell what changed
}

// what you know from your notes is never a leftover: its refresher waits for its place in the plan
const open = (p: Progress | undefined, today: string) => p?.status !== "done" || (p.doneOn === today && !fromNotes(p));

/** Leftovers for `today`, longest waiting first, with the day each was first planned. */
export function leftovers(log: TrailLog | undefined, progress: Record<string, Progress>, today: string): Record<string, string> {
  if (!log || log.day > today) return {};
  const since: Record<string, string> = { ...log.since };
  // a later day: whatever was planned then and is still open joins the ones already waiting
  if (log.day < today) for (const id of log.ids) since[id] ??= log.day;
  return Object.fromEntries(Object.entries(since).filter(([id]) => open(progress[id], today)).sort((a, b) => (a[1] < b[1] ? -1 : a[1] > b[1] ? 1 : 0)));
}

/** The record to keep once today is planned; the same object when nothing changed. A rest day keeps the old one. */
export function nextLog(log: TrailLog | undefined, today: string, planned: { rest: boolean; ids: string[]; end?: string; over?: number } | undefined, since: Record<string, string>): TrailLog | undefined {
  if (!planned || planned.rest) return log;
  const { ids, end, over } = planned, before = log && (log.day < today ? { day: log.day, end: log.end, over: log.over } : log.before);
  const same = log?.day === today && log.ids.join() === ids.join() && log.end === end && log.over === over && JSON.stringify(log.since) === JSON.stringify(since);
  return same ? log : { day: today, ids, since, end, over, before };
}
