import type { DayLog, Item, Progress } from "./types";
import { addDays, daysBetween, todayISO } from "./srs.ts";
import { isRest } from "./schedule.ts";

export const XP = { topic: 40, E: 30, M: 50, H: 80, design: 100, mock: 150, review: 15, quiz: 5, apply: 30 };

export function xpFor(item: Item): number {
  if (item.kind === "topic") return XP.topic;
  if (item.kind === "design") return item.est >= 45 ? XP.design : 50;
  if (item.kind === "mock") return XP.mock;
  return item.est <= 20 ? XP.E : item.est <= 35 ? XP.M : XP.H;
}

export const totalXp = (activity: Record<string, DayLog>) => Object.values(activity).reduce((a, d) => a + (d.xp || 0), 0);

const RANKS = ["Base camp", "Trailhead", "Ridge walker", "Switchback", "Tree line", "Scrambler", "High camp", "Summit push", "Summiteer", "Sherpa"];
export function levelOf(xp: number) {
  const level = Math.floor(Math.sqrt(xp / 120)) + 1;
  const cur = 120 * (level - 1) ** 2;
  const next = 120 * level ** 2;
  return { level, rank: RANKS[Math.min(RANKS.length - 1, Math.floor((level - 1) / 2))], cur, next, pct: (xp - cur) / (next - cur) };
}

/** Days in a row. A planned rest day doesn't end a run, and neither does one missed day in seven: missing a day happens,
 *  and a run that is lost over it is a reason to stop. Only days you studied are counted. */
export function streakOf(activity: Record<string, DayLog>, today = todayISO(), daysPerWeek = 7) {
  const active = (d: string) => (activity[d]?.done ?? 0) > 0 || (activity[d]?.min ?? 0) >= 10;
  const run = (from: string, floor: string) => {
    let n = 0, d = from, missed: string | null = null, bridged = false;
    for (; d >= floor; d = addDays(d, -1)) {
      if (active(d)) { n++; if (missed) bridged = true; continue; }
      if (isRest(d, daysPerWeek)) continue;
      if (missed && daysBetween(d, missed) < 7) break;
      if (!active(addDays(d, -1)) && !isRest(addDays(d, -1), daysPerWeek)) break; // two in a row end it
      missed = d;
    }
    return { n, end: d, bridged };
  };
  const days = Object.keys(activity).filter(active).sort(), floor = days[0] ?? today, doneToday = active(today);
  const now = run(doneToday ? today : addDays(today, -1), floor);
  let best = now.n; for (let i = days.length - 1; i >= 0; i--) { const r = run(days[i], floor); best = Math.max(best, r.n); while (i > 0 && days[i - 1] > r.end) i--; }
  return { cur: now.n, best, doneToday, /** a missed day was forgiven in this run */ bridged: now.bridged };
}

/** n of `of`: how far along it is; reached once n gets there */
export interface Badge { id: string; name: string; desc: string; got: boolean; n: number; of: number }
export function badges(progress: Record<string, Progress>, activity: Record<string, DayLog>, items: Item[]): Badge[] {
  const done = items.filter((i) => progress[i.id]?.status === "done");
  const cnt = (f: (i: Item) => boolean) => done.filter(f).length;
  const s = streakOf(activity);
  const reviews = Object.values(progress).reduce((a, p) => a + (p.reps ?? 0), 0);
  const calibrated = Object.values(progress).filter((p) => p.conf && p.score != null).length;
  const b = (id: string, name: string, desc: string, n: number, of: number): Badge => ({ id, name, desc, n: Math.min(n, of), of, got: n >= of });
  return [
    b("first", "First step", "Complete your first item", done.length, 1),
    b("p10", "Ten down", "Solve 10 problems", cnt((i) => i.kind === "problem"), 10),
    b("p50", "Half century", "Solve 50 problems", cnt((i) => i.kind === "problem"), 50),
    b("p100", "Centurion", "Solve 100 problems", cnt((i) => i.kind === "problem"), 100),
    b("arch", "Architect", "Finish 5 system designs", cnt((i) => i.kind === "design" && i.area === "hld"), 5),
    b("oop", "Class act", "Finish 5 object-oriented designs", cnt((i) => i.kind === "design" && i.area === "lld"), 5),
    b("story", "Storyteller", "Write 4 behavioural answers", cnt((i) => i.kind === "design" && i.area === "craft"), 4),
    b("ai", "Prompt whisperer", "Complete 8 AI topics or designs", cnt((i) => i.area === "ai"), 8),
    b("s3", "Warm", "3-day streak", s.best, 3),
    b("s7", "On fire", "7-day streak", s.best, 7),
    b("s21", "Habit formed", "21-day streak", s.best, 21),
    b("rev", "Memory keeper", "Complete 25 spaced reviews", reviews, 25),
    b("cal", "Know thyself", "Log 15 confidence predictions", calibrated, 15),
    b("mock", "Dress rehearsal", "Finish a mock interview", Object.keys(progress).filter((k) => k.startsWith("mock-") && progress[k].status === "done").length, 1),
    b("all", "Full spectrum", "Complete items in all five areas", (["dsa", "hld", "lld", "craft", "ai"] as const).filter((a) => cnt((i) => i.area === a) > 0).length, 5),
  ];
}
