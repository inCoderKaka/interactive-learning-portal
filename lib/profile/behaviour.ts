// How you learn (req6 U18): retention, velocity, difficulty profile, prerequisite gaps and the confusion map. Worked out
// from progress, attempts, notes, Explain/Doubt chats and glossary lookups. No new tracking except glossary counts.
import { ITEMS, counts, problemById, topicById } from "@/content";
import type { Attempt, Note, Progress } from "@/lib/types";
import type { AiChat } from "@/lib/chat/types";
import type { ProfileModel } from "./model";
import { skillKeyForTopic } from "./keys";
import { weekHours } from "@/lib/schedule";
import type { UsageDay } from "./usage";

const itemTopic = new Map(ITEMS.map((i) => [i.id, i]));

export interface Retention { chapter: string; title: string; reps: number; lapses: number; lapseRate: number; ease: number }
/** Topics you forget fast: lapses per review, per chapter (3+ reviews). */
export function retention(progress: Record<string, Progress>): Retention[] {
  const by = new Map<string, { reps: number; lapses: number; ease: number; n: number }>();
  for (const [id, p] of Object.entries(progress)) {
    if (!p.reps) continue;
    const it = itemTopic.get(id);
    if (!it) continue;
    const x = by.get(it.topic) ?? { reps: 0, lapses: 0, ease: 0, n: 0 };
    x.reps += p.reps; x.lapses += p.lapses ?? 0; x.ease += p.ease ?? 2.5; x.n++;
    by.set(it.topic, x);
  }
  return [...by].filter(([, x]) => x.reps >= 3).map(([ch, x]) => ({ chapter: ch, title: topicById.get(ch)?.title ?? ch, reps: x.reps, lapses: x.lapses, lapseRate: x.lapses / x.reps, ease: x.ease / x.n }))
    .sort((a, b) => b.lapseRate - a.lapseRate);
}

export interface Velocity { weeks: { start: string; pages: number }[]; perWeek: number; timeRatio: number | null }
/** Pages finished per week (last 8 weeks) and time spent vs the estimate. */
export function velocity(progress: Record<string, Progress>, now = new Date()): Velocity {
  const monday = new Date(now); monday.setHours(12, 0, 0, 0); monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  const weeks = Array.from({ length: 8 }, (_, i) => { const d = new Date(monday); d.setDate(d.getDate() - (7 - i) * 7); return { start: d.toISOString().slice(0, 10), pages: 0 }; });
  let spent = 0, est = 0;
  for (const [id, p] of Object.entries(progress)) {
    const it = itemTopic.get(id);
    if (!it || it.kind !== "topic" || !counts(it) || p.status !== "done") continue;
    if (p.doneOn) for (let i = weeks.length - 1; i >= 0; i--) if (p.doneOn >= weeks[i].start) { weeks[i].pages++; break; }
    if (p.time) { spent += p.time; est += it.est * 60; }
  }
  const recent = weeks.slice(-4).reduce((n, w) => n + w.pages, 0) / 4;
  return { weeks, perWeek: Math.round(recent * 10) / 10, timeRatio: est > 600 ? spent / est : null };
}

export interface Difficulty { diff: "E" | "M" | "H"; label: string; attempts: number; avg: number | null }
/** Average AI score on problems by difficulty. */
export function difficulty(attempts: Attempt[]): Difficulty[] {
  const L = { E: "Easy", M: "Medium", H: "Hard" } as const;
  return (["E", "M", "H"] as const).map((d) => {
    const xs = attempts.filter((a) => typeof a.score === "number" && problemById.get(a.item)?.diff === d).map((a) => a.score!);
    return { diff: d, label: L[d], attempts: xs.length, avg: xs.length ? Math.round(xs.reduce((n, x) => n + x, 0) / xs.length) : null };
  });
}

export interface PrereqGap { topic: string; title: string; weakPrereqs: { id: string; title: string; why: string }[] }
/** Weak topics whose foundations are weak or not studied yet. */
export function prerequisiteGaps(model: ProfileModel, progress: Record<string, Progress>): PrereqGap[] {
  const out: PrereqGap[] = [];
  for (const g of [...model.gaps, ...model.chapters.filter((n) => n.est.label === "building" && n.est.estimate < 0.6)]) {
    const id = g.key.split(".").pop()!;
    const t = topicById.get(id);
    if (!t?.prereq?.length) continue;
    const weak = t.prereq.flatMap((p) => {
      const pt = topicById.get(p); if (!pt) return [];
      const k = skillKeyForTopic(p); const e = k ? model.skill(k) : null;
      if (e && e.label === "needs-work") return [{ id: p, title: pt.title, why: "needs work" }];
      if (progress[`t-${p}`]?.status !== "done" && (!e || e.n === 0)) return [{ id: p, title: pt.title, why: "not studied yet" }];
      return [];
    });
    if (weak.length) out.push({ topic: id, title: t.title, weakPrereqs: weak });
  }
  return out.slice(0, 6);
}

export interface Confusion { page: string; title: string; doubts: number; notes: number; lookups: number; score: number }
/** Where you got stuck: Explain/Doubt chats, notes and glossary lookups, per page. */
export function confusionMap(chats: AiChat[], notes: Record<string, Note>, days: UsageDay[]): { pages: Confusion[]; terms: { term: string; n: number }[] } {
  const by = new Map<string, Confusion>();
  const get = (page: string, title: string) => { let c = by.get(page); if (!c) { c = { page, title, doubts: 0, notes: 0, lookups: 0, score: 0 }; by.set(page, c); } return c; };
  for (const c of chats) if (!(c as { deleted?: boolean }).deleted && c.turns?.length) get(c.page, c.title).doubts++;
  for (const [id, n] of Object.entries(notes)) if (n.body?.trim()) { const it = itemTopic.get(id); if (it) get(it.href, it.title).notes++; }
  const terms = new Map<string, number>();
  for (const d of days) for (const [k, n] of Object.entries(d.glossary ?? {})) terms.set(k, (terms.get(k) ?? 0) + n);
  const pages = [...by.values()].map((c) => ({ ...c, score: c.doubts * 2 + c.notes })).sort((a, b) => b.score - a.score).slice(0, 10);
  return { pages, terms: [...terms].map(([term, n]) => ({ term, n })).sort((a, b) => b.n - a.n).slice(0, 15) };
}

// ---- usage & habits (U19) ----
export interface Habits {
  days: number;                                  // days with usage data
  hours: number[];                               // minutes per hour of day
  bestHours: number[];                           // top 3 hours
  weekday: number[];                             // minutes per weekday (Mon first)
  mix: { feat: string; min: number; share: number }[];
  device: { phone: number; desktop: number };
  adherence: { day: string; planned: number; done: number }[]; // last 14 days
  dropoffs: { page: string; title: string; depth: number; times: number }[];
}
export function habits(days: UsageDay[], activity: Record<string, { min: number }>, plan: { hoursPerDay: number; weekendHours?: number; daysPerWeek: number }, now = new Date()): Habits {
  const hours = Array(24).fill(0), weekday = Array(7).fill(0), mixM = new Map<string, number>(), device = { phone: 0, desktop: 0 };
  const drops = new Map<string, { depth: number; times: number }>();
  for (const d of days) {
    d.hours?.forEach((m, h) => { hours[h] += m; });
    const wd = (new Date(`${d.day}T12:00:00`).getDay() + 6) % 7;
    for (const [f, x] of Object.entries(d.feat ?? {})) { mixM.set(f, (mixM.get(f) ?? 0) + (x?.min ?? 0)); weekday[wd] += x?.min ?? 0; }
    device.phone += d.device?.phone ?? 0; device.desktop += d.device?.desktop ?? 0;
    for (const x of d.dropoffs ?? []) { const c = drops.get(x.page) ?? { depth: 0, times: 0 }; c.depth = Math.max(c.depth, x.depth); c.times++; drops.set(x.page, c); }
  }
  const total = [...mixM.values()].reduce((a, b) => a + b, 0) || 1;
  const bestHours = hours.map((m, h) => [m, h] as const).filter(([m]) => m > 0).sort((a, b) => b[0] - a[0]).slice(0, 3).map(([, h]) => h);
  const adherence = Array.from({ length: 14 }, (_, i) => {
    const d = new Date(now); d.setDate(d.getDate() - (13 - i));
    const iso = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    return { day: iso, planned: Math.round((weekHours(plan) * 60) / 7), done: Math.round(activity[iso]?.min ?? 0) };
  });
  return {
    days: new Set(days.map((d) => d.day)).size, hours, bestHours, weekday,
    mix: [...mixM].map(([feat, min]) => ({ feat, min: Math.round(min), share: min / total })).sort((a, b) => b.min - a.min),
    device, adherence,
    dropoffs: [...drops].map(([page, x]) => ({ page, title: topicById.get(page)?.title ?? page, ...x })).sort((a, b) => b.times - a.times).slice(0, 8),
  };
}
