// Insights (req8 feature 5): the numbers that make applying more effective, all worked out from each job's history
// (events), its next steps and its rounds, so nothing is typed twice. Pace, funnel, what gets responses, speed,
// interviews and the pipeline, plus a weekly review with up to three plain suggestions. A rate from fewer than 5 jobs
// is null ("not enough data yet"). Weeks and days run in India time. Pure module.

import type { Application, Round, RoundKind } from "./types.ts";
import type { RuleDef, StateDef } from "./statedefs.ts";
import { addDaysISO, currentState, dayOf, daysFrom, daysInStates, eventsOf, groupOf, isOpen, lastActivity, reached } from "./states.ts";
import { weekOf, type WeekStart } from "./pace.ts";
import { dueSteps } from "./next.ts";

export const MIN_N = 5;
export type Range = "week" | "4w" | "3m" | "all";
export const RANGE_LABEL: Record<Range, string> = { week: "This week", "4w": "Last 4 weeks", "3m": "Last 3 months", all: "All time" };

export interface Ctx { states: StateDef[]; rules: RuleDef[]; weeklyTarget: number; weekStart: WeekStart; today: string; now: number }

/** First day of a range (and of the range before it, for comparison). */
export function rangeDays(range: Range, today: string, ws: WeekStart): { start: string | null; prevStart: string | null; prevEnd: string | null } {
  if (range === "all") return { start: null, prevStart: null, prevEnd: null };
  const start = range === "week" ? weekOf(today, ws) : addDaysISO(today, range === "4w" ? -27 : -90);
  const len = daysFrom(start, today) + 1;
  return { start, prevStart: addDaysISO(start, -len), prevEnd: addDaysISO(start, -1) };
}
const applied = (apps: Application[]) => apps.filter((a): a is Application & { appliedOn: string } => !a.deleted && !!a.appliedOn);
export const inRange = (apps: Application[], start: string | null, end?: string | null) => applied(apps).filter((a) => (!start || a.appliedOn >= start) && (!end || a.appliedOn <= end));

export interface Rate { n: number; yes: number; rate: number | null; ids: string[]; yesIds: string[] }
export function rate(all: Application[], ok: (a: Application) => boolean): Rate {
  const yes = all.filter(ok);
  return { n: all.length, yes: yes.length, rate: all.length >= MIN_N ? yes.length / all.length : null, ids: all.map((a) => a.id), yesIds: yes.map((a) => a.id) };
}

/** A response: the job reached a screen, an assessment, interviews or an offer within 30 days of applying. */
export function responded(a: Application, states: StateDef[], within = 30): boolean {
  if (!a.appliedOn) return false;
  const limit = Date.parse(`${addDaysISO(a.appliedOn, within)}T23:59:59+05:30`);
  return eventsOf(a).some((e) => { const g = groupOf(e.to, states); return (g === "active" || g === "won") && e.at <= limit; });
}

// ---------------------------------------------------------------- pace

export interface PaceWeek { start: string; days: number[]; total: number }
/** The last `weeks` weeks, oldest first, with applications per day, and applications by weekday over that time. */
export function paceGrid(apps: Application[], today: string, ws: WeekStart, weeks = 12): { weeks: PaceWeek[]; byWeekday: number[]; ids: Record<string, string[]> } {
  const first = addDaysISO(weekOf(today, ws), -7 * (weeks - 1));
  const out: PaceWeek[] = Array.from({ length: weeks }, (_, i) => ({ start: addDaysISO(first, 7 * i), days: [0, 0, 0, 0, 0, 0, 0], total: 0 }));
  const byWeekday = [0, 0, 0, 0, 0, 0, 0];
  const ids: Record<string, string[]> = {};
  for (const a of inRange(apps, first, today)) {
    const w = Math.floor(daysFrom(first, a.appliedOn) / 7), d = daysFrom(out[w].start, a.appliedOn);
    out[w].days[d]++; out[w].total++; byWeekday[d]++;
    (ids[a.appliedOn] ??= []).push(a.id);
  }
  return { weeks: out, byWeekday, ids };
}

// ---------------------------------------------------------------- funnel

export interface FunnelStep { id: string; label: string; color: string; n: number; ids: string[]; next: number | null; prevN: number | null }
/** Jobs applied in the range that reached each step (a later step counts for the earlier ones), and the share that moved on. */
export function funnelIn(apps: Application[], ctx: Ctx, range: Range): FunnelStep[] {
  const { start, prevStart, prevEnd } = rangeDays(range, ctx.today, ctx.weekStart);
  const steps = ctx.states.filter((s) => !s.archived && (s.group === "open" || s.group === "active" || s.group === "won"));
  const count = (list: Application[]) => steps.map((s) => {
    const idx = ctx.states.indexOf(s);
    const ok = (id: string) => { const g = groupOf(id, ctx.states), i = ctx.states.findIndex((x) => x.id === id); return id === s.id || (i > idx && (g === "open" || g === "active" || g === "won") && (s.group !== "won" || g === "won")); };
    return list.filter((a) => [...reached(a)].some(ok));
  });
  const cur = count(inRange(apps, start));
  const prev = prevStart ? count(inRange(apps, prevStart, prevEnd)) : null;
  return steps.map((s, i) => ({ id: s.id, label: s.label, color: s.color, n: cur[i].length, ids: cur[i].map((a) => a.id), next: i + 1 < steps.length && cur[i].length ? cur[i + 1].length / cur[i].length : null, prevN: prev ? prev[i].length : null }));
}

// ---------------------------------------------------------------- what gets responses

export function roleLevel(role: string): string {
  const r = role.toLowerCase();
  if (/\b(staff|principal|lead|architect)\b/.test(r)) return "Staff and lead";
  if (/\b(senior|sr\.?|iii|3|sde ?3|l5|swe ?3)\b/.test(r)) return "Senior";
  if (/\b(ii|2|sde ?2|l4|swe ?2|mid)\b/.test(r)) return "Mid level";
  if (/\b(junior|jr\.?|i|1|sde ?1|associate|graduate|entry)\b/.test(r)) return "Junior";
  return "Not stated";
}
const SOURCE_LABEL: Record<string, string> = { manual: "Added by hand", link: "Pasted link", extension: "Extension", lead: "Find jobs", inbox: "Inbox", referral: "Referral", clip: "Clipped" };

export type By = "resume" | "source" | "referral" | "company" | "level" | "timing";
export const BY_LABEL: Record<By, string> = { resume: "Resume", source: "Where you found it", referral: "Referral or cold", company: "Company", level: "Level", timing: "Days from posting to applying" };

export interface Group extends Rate { label: string }
/** Response rate per resume version, source, referral, company, level or posting-to-applying time. */
export function responsesBy(apps: Application[], ctx: Ctx, range: Range, by: By, docTitle: (id: string) => string = (id) => id): Group[] {
  const list = inRange(apps, rangeDays(range, ctx.today, ctx.weekStart).start);
  const key = (a: Application): string | undefined => {
    if (by === "resume") return a.docId ? `${docTitle(a.docId)}${a.versionN ? ` v${a.versionN}` : ""}` : "No resume logged";
    if (by === "source") return SOURCE_LABEL[a.source ?? "manual"] ?? "Other";
    if (by === "referral") return a.referral?.status === "referred" ? "Referred" : "Cold";
    if (by === "company") return a.company.trim() || "Unknown";
    if (by === "level") return roleLevel(a.role);
    if (!a.postedAt) return undefined;
    const d = daysFrom(a.postedAt, a.appliedOn!);
    return d <= 2 ? "0–2 days" : d <= 7 ? "3–7 days" : d <= 21 ? "8–21 days" : "22+ days";
  };
  const groups = new Map<string, Application[]>();
  for (const a of list) { const k = key(a); if (k) groups.set(k, [...(groups.get(k) ?? []), a]); }
  return [...groups].map(([label, g]) => ({ label, ...rate(g, (a) => responded(a, ctx.states)) })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label));
}

// ---------------------------------------------------------------- speed

export const median = (xs: number[]): number | null => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = Math.floor(s.length / 2); return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

export interface Speed { perState: { id: string; label: string; color: string; median: number | null; n: number }[]; firstResponse: number | null; firstN: number; overdue: number; aging: { id: string; days: number; state: string }[] }
export function speed(apps: Application[], ctx: Ctx): Speed {
  const live = apps.filter((a) => !a.deleted);
  const perState = ctx.states.filter((s) => !s.archived && s.group !== "closed" && s.id !== "accepted").map((s) => {
    const xs = live.filter((a) => reached(a).has(s.id)).map((a) => daysInStates(a, ctx.now)[s.id] ?? 0).filter((d) => d > 0);
    return { id: s.id, label: s.group === "saved" ? "Not applied yet" : s.label, color: s.color, median: xs.length >= MIN_N ? Math.round(median(xs)! * 10) / 10 : null, n: xs.length };
  });
  // first response: the first move after applying that wasn't made by a rule's timer (a screen, an invite or a rejection)
  const firsts = applied(live).map((a) => { const ev = eventsOf(a); const i = ev.findIndex((e) => groupOf(e.to, ctx.states) === "open"); const r = i >= 0 ? ev.slice(i + 1).find((e) => e.by !== "rule" && e.by !== "import") : undefined; return r ? (r.at - ev[i].at) / 86_400_000 : null; }).filter((x): x is number => x !== null);
  const aging = live.filter((a) => isOpen(a, ctx.states) && groupOf(currentState(a, ctx.states), ctx.states) !== "saved").map((a) => ({ id: a.id, days: Math.floor((ctx.now - lastActivity(a)) / 86_400_000), state: currentState(a, ctx.states) })).sort((a, b) => b.days - a.days);
  return { perState, firstResponse: firsts.length >= MIN_N ? Math.round(median(firsts)!) : null, firstN: firsts.length, overdue: dueSteps(live, ctx.states, ctx.rules, ctx.now).filter((d) => d.step.due < ctx.today).length, aging };
}

// ---------------------------------------------------------------- interviews

export const ROUND_LABEL: Record<RoundKind, string> = { recruiter: "Recruiter call", oa: "Online assessment", coding: "Coding", system_design: "System design", lld: "Object design", behavioral: "Behavioural", hiring_manager: "Hiring manager", other: "Other" };
export interface Interviews { total: number; byKind: { kind: RoundKind; n: number; passed: number; rate: number | null }[]; calibration: { rating: number; n: number; passed: number }[]; weak: { topic: string; n: number; low: number }[] }
export function interviews(apps: Application[]): Interviews {
  const rounds = apps.filter((a) => !a.deleted).flatMap((a) => a.rounds ?? []) as Round[];
  const decided = rounds.filter((r) => r.outcome !== "pending");
  const kinds = [...new Set(rounds.map((r) => r.kind))];
  const byKind = kinds.map((kind) => { const d = decided.filter((r) => r.kind === kind), p = d.filter((r) => r.outcome === "passed").length; return { kind, n: rounds.filter((r) => r.kind === kind).length, passed: p, rate: d.length >= 3 ? p / d.length : null }; }).sort((a, b) => b.n - a.n);
  const calibration = [1, 2, 3, 4].map((rating) => { const d = decided.filter((r) => r.selfRating === rating); return { rating, n: d.length, passed: d.filter((r) => r.outcome === "passed").length }; });
  const t = new Map<string, { n: number; low: number }>();
  for (const r of rounds) for (const topic of r.topics) { const x = t.get(topic) ?? { n: 0, low: 0 }; x.n++; if ((r.selfRating ?? 4) <= 2 || r.outcome === "rejected") x.low++; t.set(topic, x); }
  const weak = [...t].map(([topic, x]) => ({ topic, ...x })).filter((x) => x.low > 0).sort((a, b) => b.low - a.low || b.n - a.n).slice(0, 8);
  return { total: rounds.length, byKind, calibration, weak };
}

// ---------------------------------------------------------------- pipeline

export function pipeline(apps: Application[], states: StateDef[]): { id: string; label: string; color: string; ids: string[] }[] {
  const live = apps.filter((a) => !a.deleted);
  return states.filter((s) => !s.archived && s.group !== "closed" && s.id !== "accepted").map((s) => ({ id: s.id, label: s.group === "saved" ? "Not applied yet" : s.label, color: s.color, ids: live.filter((a) => currentState(a, states) === s.id).map((a) => a.id) }));
}

// ---------------------------------------------------------------- the weekly review

export interface Review { week: string; done: number; target: number; moves: { id: string; label: string; color: string; n: number }[]; dueNext: number; suggestions: string[] }

/** A week's numbers and up to three plain suggestions, each only from enough data. */
export function weekReview(apps: Application[], ctx: Ctx, week: string, docTitle: (id: string) => string = (id) => id): Review {
  const end = addDaysISO(week, 6);
  const live = apps.filter((a) => !a.deleted);
  const done = inRange(live, week, end).length;
  const moves = ctx.states.map((s) => ({ id: s.id, label: s.label, color: s.color, n: live.reduce((n, a) => n + eventsOf(a).filter((e) => e.to === s.id && e.by !== "import" && dayOf(e.at) >= week && dayOf(e.at) <= end).length, 0) })).filter((m) => m.n > 0);
  const nextEnd = addDaysISO(end, 7);
  const dueNext = dueSteps(live, ctx.states, ctx.rules, Date.parse(`${nextEnd}T12:00:00+05:30`)).filter((d) => d.step.due > end).length;
  const s: string[] = [];
  const all = applied(live);
  // 1. a resume that gets nothing back
  const byResume = responsesBy(live, { ...ctx }, "all", "resume", docTitle).filter((g) => g.label !== "No resume logged");
  const overall = rate(all, (a) => responded(a, ctx.states));
  const dead = byResume.find((g) => g.n >= MIN_N && g.yes === 0 && (overall.rate ?? 0) > 0);
  if (dead) s.push(`“${dead.label}” has had no responses from ${dead.n} applications. Re-tailor it or stop sending it.`);
  // 2. referrals against cold applications
  const ref = responsesBy(live, ctx, "all", "referral");
  const r = ref.find((g) => g.label === "Referred"), c = ref.find((g) => g.label === "Cold");
  if (r?.rate != null && c?.rate != null && r.rate > c.rate) s.push(`Referred applications got ${r.yes} of ${r.n} responses against ${Math.round(c.rate * 100)}% cold. Ask for two referrals this week.`);
  // 3. follow-ups waiting
  const late = dueSteps(live, ctx.states, ctx.rules, ctx.now).filter((d) => d.step.due < ctx.today);
  const lateFollow = late.filter((d) => d.step.kind === "follow_up").length;
  if (lateFollow) s.push(`${lateFollow} follow-up${lateFollow === 1 ? " is" : "s are"} overdue. A short note now often gets a reply.`);
  else if (late.length) s.push(`${late.length} next step${late.length === 1 ? " is" : "s are"} overdue.`);
  // 4. jobs wait in Saved
  const waits = all.filter((a) => a.created && daysFrom(dayOf(a.created), a.appliedOn) >= 0).map((a) => daysFrom(dayOf(a.created), a.appliedOn)).filter((d) => d >= 0);
  if (waits.length >= MIN_N && (median(waits) ?? 0) > 3) s.push(`Jobs wait about ${Math.round(median(waits)!)} days in your list before you apply. Fresh postings get more replies: try to apply within 3 days of saving.`);
  // 5. behind the target
  if (ctx.weeklyTarget && done < ctx.weeklyTarget && week < weekOf(ctx.today, ctx.weekStart)) s.push(`You applied to ${done} of ${ctx.weeklyTarget} that week. Up next in Find jobs has roles ready.`);
  // 6. a channel that works better
  const src = responsesBy(live, ctx, "all", "source").filter((g) => g.rate != null);
  if (src.length >= 2 && src[0].rate !== null) { const best = [...src].sort((a, b) => b.rate! - a.rate!)[0], worst = [...src].sort((a, b) => a.rate! - b.rate!)[0]; if (best.rate! - worst.rate! >= 0.15) s.push(`${best.label} gets responses ${Math.round(best.rate! * 100)}% of the time against ${Math.round(worst.rate! * 100)}% for ${worst.label.toLowerCase()}. Lean on it.`); }
  return { week, done, target: ctx.weeklyTarget, moves, dueNext, suggestions: s.slice(0, 3) };
}

// ---------------------------------------------------------------- export

const csvCell = (v: unknown) => { const t = String(v ?? ""); return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
/** Every move of every job, one row each, for a spreadsheet. */
export function eventsCsv(apps: Application[], states: StateDef[], docTitle: (id: string) => string = (id) => id): string {
  const label = (id: string) => states.find((s) => s.id === id)?.label ?? id;
  const rows = [["company", "role", "from", "to", "date", "by", "source", "resume", "applied_on", "link"]];
  for (const a of apps.filter((x) => !x.deleted)) for (const e of eventsOf(a)) rows.push([a.company, a.role, label(e.from), label(e.to), dayOf(e.at), e.by, a.source ?? "manual", a.docId ? `${docTitle(a.docId)}${a.versionN ? ` v${a.versionN}` : ""}` : "", a.appliedOn ?? "", a.link ?? ""]);
  return rows.map((r) => r.map(csvCell).join(",")).join("\n") + "\n";
}

/** The week a review covers: on the first two days of a week, the week just gone; later, this week so far. */
export function reviewWeekFor(today: string, ws: WeekStart): string {
  const start = weekOf(today, ws);
  return daysFrom(start, today) <= 1 ? addDaysISO(start, -7) : start;
}
/** The Today nudge shows on the last day of a week and the first day of the next. */
export const reviewNudgeDay = (today: string, ws: WeekStart) => { const d = daysFrom(weekOf(today, ws), today); return d === 6 || d === 0; };
