import type { DayLog, Item, Progress } from "./types";
import { addDays, todayISO } from "./srs";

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

export function streakOf(activity: Record<string, DayLog>, today = todayISO()) {
  const active = (d: string) => (activity[d]?.done ?? 0) > 0 || (activity[d]?.min ?? 0) >= 10;
  let cur = 0;
  let d = active(today) ? today : addDays(today, -1);
  while (active(d)) { cur++; d = addDays(d, -1); }
  let best = 0, run = 0;
  const days = Object.keys(activity).filter(active).sort();
  let prev = "";
  for (const day of days) {
    run = prev && addDays(prev, 1) === day ? run + 1 : 1;
    best = Math.max(best, run);
    prev = day;
  }
  return { cur, best: Math.max(best, cur), doneToday: active(today) };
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
