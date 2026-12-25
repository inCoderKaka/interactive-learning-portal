// Profile extras (req6 step F): interview trends and calibration (U11, U21), problem-solving style (U20), job search
// (U22), readiness and risks (U23), learning persona (U24), community (U25) and wellbeing (U26, opt-in). Pure functions
// over data Ascent already keeps; anything inferred is labelled a guess in the UI.
import { DECISIONS, DECISION_LABEL, type Decision } from "@/lib/interview/core/scoring";
import type { SessionRecord } from "@/lib/interview/results";
import type { Attempt } from "@/lib/types";
import type { Application } from "@/lib/career/apply/types";
import type { StateDef } from "@/lib/career/apply/statedefs";
import { funnel as stateFunnel } from "@/lib/career/apply/pace";
import { reached, groupOf } from "@/lib/career/apply/states";
import type { ProfileModel, Studied } from "./model";
import type { UsageDay } from "./usage";
import { hoursOn } from "@/lib/schedule";

// ---- interviews ----
export interface MockPoint { id: string; at: number; title: string; kind: string; decision?: Decision; level?: string; dims: Record<string, number>; predicted?: Decision; gap: number | null; fillers: number; talkShare: number; silence: number; firstClarify: number | null; hints: number }

export function mockPoints(records: SessionRecord[]): MockPoint[] {
  return records.filter((r) => r.scorecard).map((r) => ({
    id: r.id, at: r.endedAt ?? r.at, title: r.question.title, kind: r.cfg.kind,
    decision: r.scorecard!.decision, level: r.scorecard!.level,
    dims: Object.fromEntries(r.scorecard!.ratings.map((x) => [x.dimension, x.score])),
    predicted: r.predicted, gap: r.predicted ? DECISIONS.indexOf(r.predicted) - DECISIONS.indexOf(r.scorecard!.decision) : null,
    fillers: r.stats?.fillersPerMin ?? 0, talkShare: r.stats?.talkShare ?? 0, silence: r.stats?.longestSilenceS ?? 0, firstClarify: r.stats?.firstClarifyS ?? null, hints: r.hints ?? r.stats?.hints ?? 0,
  })).sort((a, b) => a.at - b.at);
}

export function calibration(points: MockPoint[]): { n: number; mean: number | null; text: string } {
  const g = points.map((p) => p.gap).filter((x): x is number => x !== null);
  if (!g.length) return { n: 0, mean: null, text: "Predict your result before each mock's scorecard to see how well you judge your own performance." };
  const mean = g.reduce((a, b) => a + b, 0) / g.length;
  const text = Math.abs(mean) < 0.5 ? "Well calibrated: your predictions match the scorecards." : mean > 0 ? "Over-confident: you tend to expect a better result than the scorecard gives." : "Under-confident: the scorecards are usually better than you expect.";
  return { n: g.length, mean, text };
}
export const decisionLabel = (d?: Decision) => (d ? DECISION_LABEL[d] : "—");
export const decisionRank = (d?: Decision) => (d ? DECISIONS.indexOf(d) : -1);

// ---- problem-solving style (U20) ----
export interface StyleLine { label: string; value: string; note: string }
export function problemSolving(points: MockPoint[], attempts: Attempt[]): StyleLine[] {
  const out: StyleLine[] = [];
  const clar = points.filter((p) => p.kind !== "behavioral");
  if (clar.length) {
    const asked = clar.filter((p) => p.firstClarify !== null);
    const avg = asked.length ? Math.round(asked.reduce((a, p) => a + (p.firstClarify ?? 0), 0) / asked.length) : null;
    out.push({ label: "Clarifies first", value: `${asked.length} of ${clar.length} mocks`, note: avg !== null ? `First question after about ${avg} s on average.` : "You started without asking a question in every mock." });
    const hints = clar.reduce((a, p) => a + p.hints, 0) / clar.length;
    out.push({ label: "Hints", value: `${hints.toFixed(1)} per mock`, note: hints > 1.5 ? "You lean on hints; try a full minute of thinking aloud first." : "You mostly work things out yourself." });
  }
  const graded = attempts.filter((a) => a.feedback);
  if (graded.length) {
    const edge = graded.filter((a) => (a.feedback?.edgeCases?.length ?? 0) > 0).length;
    out.push({ label: "Edge cases", value: `missed in ${edge} of ${graded.length} attempts`, note: edge / graded.length > 0.4 ? "List empty, single and huge inputs before you code." : "You usually cover them." });
    const by = new Map<string, number[]>();
    for (const a of [...graded].sort((x, y) => x.at - y.at)) by.set(a.item, [...(by.get(a.item) ?? []), a.score ?? 0]);
    const retried = [...by.values()].filter((s) => s.length > 1);
    if (retried.length) out.push({ label: "After feedback", value: `${retried.filter((s) => s[s.length - 1] > s[0]).length} of ${retried.length} retries improved`, note: "Resubmitting after feedback is how scores climb." });
  }
  return out;
}

// ---- job search (U22) ----
export interface JobSearch { total: number; funnel: { id: string; label: string; color: string; n: number }[]; byResume: { doc: string; sent: number; replies: number }[]; daysToInterview: number | null }
export function jobSearch(apps: Application[], states: StateDef[], docTitle: (id: string) => string): JobSearch {
  // only jobs you've applied to count (jobs you're still deciding on have no appliedOn); the funnel reads each job's
  // history (req8), so a job that reached Interviewing counts for every step before it
  const live = apps.filter((a): a is Application & { appliedOn: string } => !a.deleted && !!a.appliedOn);
  const funnel = stateFunnel(live, states);
  const replied = (a: Application) => [...reached(a)].some((id) => { const g = groupOf(id, states); return g === "active" || g === "won"; });
  const by = new Map<string, { sent: number; replies: number }>();
  for (const a of live) { const k = a.docId ? docTitle(a.docId) : "No resume logged"; const x = by.get(k) ?? { sent: 0, replies: 0 }; x.sent++; if (replied(a)) x.replies++; by.set(k, x); }
  const waits = live.filter((a) => a.interviewAt && a.appliedOn).map((a) => (new Date(a.interviewAt!).getTime() - new Date(a.appliedOn).getTime()) / 86_400_000).filter((d) => d >= 0);
  return { total: live.length, funnel, byResume: [...by].map(([doc, x]) => ({ doc, ...x })).sort((a, b) => b.sent - a.sent), daysToInterview: waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : null };
}

// ---- readiness and risks (U23) ----
export interface Readiness { area: string; name: string; score: number; coverage: number; strength: number | null }
export function readiness(model: ProfileModel, studied: Studied[]): Readiness[] {
  return studied.filter((s) => s.total).map((s) => {
    const nodes = model.chapters.filter((n) => n.area === s.area && n.depth === 2 && n.est.n >= 3);
    const strength = nodes.length ? nodes.reduce((a, n) => a + n.est.estimate * n.est.n, 0) / nodes.reduce((a, n) => a + n.est.n, 0) : null;
    const coverage = s.done / s.total;
    return { area: s.area, name: s.name, coverage, strength, score: Math.round(100 * (strength === null ? coverage * 0.5 : 0.5 * coverage + 0.5 * strength)) };
  });
}
export function risks(o: { coverage: number; daysLeft: number; due: number; gaps: number }): string[] {
  const out: string[] = [];
  if (o.coverage < 0.9 && o.daysLeft > 0) out.push(`At this pace you'll cover about ${Math.round(o.coverage * 100)}% of your plan by the target date.`);
  if (o.due > 40) out.push(`Your review backlog is ${o.due} cards: short daily reviews stop it growing.`);
  if (o.gaps >= 4) out.push(`${o.gaps} chapters need work: practise one a day before adding new ones.`);
  return out;
}

// ---- learning persona (U24, a guess) ----
export interface Persona { id: string; name: string; why: string }
export function persona(days: UsageDay[], activity: Record<string, { min: number }>): Persona | null {
  const active = Object.entries(activity).filter(([, d]) => d.min >= 5);
  if (active.length < 7) return null;
  const recent = active.filter(([d]) => Date.now() - new Date(`${d}T12:00:00`).getTime() < 28 * 86_400_000);
  const weekend = recent.filter(([d]) => [0, 6].includes(new Date(`${d}T12:00:00`).getDay())).reduce((a, [, x]) => a + x.min, 0);
  const total = recent.reduce((a, [, x]) => a + x.min, 0) || 1;
  const mix = new Map<string, number>();
  for (const d of days) for (const [f, x] of Object.entries(d.feat ?? {})) mix.set(f, (mix.get(f) ?? 0) + (x?.min ?? 0));
  const mixTotal = [...mix.values()].reduce((a, b) => a + b, 0) || 1;
  if ((mix.get("play") ?? 0) / mixTotal > 0.4) return { id: "game-first", name: "Game-first", why: `${Math.round(((mix.get("play") ?? 0) / mixTotal) * 100)}% of your time is in Play.` };
  if (weekend / total > 0.55) return { id: "weekend-sprinter", name: "Weekend sprinter", why: `${Math.round((weekend / total) * 100)}% of the last four weeks' minutes were on weekends.` };
  if (recent.length >= 18) return { id: "steady-daily", name: "Steady daily", why: `Active on ${recent.length} of the last 28 days.` };
  if ((mix.get("learn") ?? 0) / mixTotal > 0.55) return { id: "reader", name: "Reader", why: "Most of your time is spent reading lessons." };
  return { id: "mixed", name: "Mixed", why: "No single pattern stands out yet." };
}

// ---- wellbeing (U26, only when Sensitive insights is on; never shared, never sent to AI) ----
export interface Wellbeing { lateShare: number; heavyDays: number; stall: number | null; moods: { day: string; mood: number }[] }
export function wellbeing(days: UsageDay[], activity: Record<string, { min: number }>, plan: { hoursPerDay: number; weekendHours?: number }): Wellbeing {
  let late = 0, all = 0;
  for (const d of days) d.hours?.forEach((m, h) => { all += m; if (h >= 23 || h < 4) late += m; });
  const heavyDays = Object.entries(activity).filter(([d, x]) => x.min > hoursOn(d, plan) * 60 * 1.6).length;
  const daysSorted = Object.keys(activity).filter((d) => activity[d].min >= 5).sort();
  const last = daysSorted.at(-1);
  const stall = last ? Math.floor((Date.now() - new Date(`${last}T12:00:00`).getTime()) / 86_400_000) : null;
  const byDay = new Map<string, number>();
  for (const d of days) if (typeof d.mood === "number") byDay.set(d.day, d.mood);
  return { lateShare: all ? late / all : 0, heavyDays, stall, moods: [...byDay].map(([day, mood]) => ({ day, mood })).sort((a, b) => a.day.localeCompare(b.day)).slice(-14) };
}
