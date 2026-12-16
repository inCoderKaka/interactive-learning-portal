// Next steps (req8 feature 4): every open job carries one next step with a date, so none goes quiet without a decision.
// A step you set yourself wins; otherwise the earliest due of the current state's optional steps and the steps the time
// rules add. Steps are optional: Done, Skip or Snooze each one. Closed and accepted jobs have none. Pure module.

import type { Application, StepKind, StepMark } from "./types.ts";
import type { RuleDef, StateDef } from "./statedefs.ts";
import { addDaysISO, currentState, dayOf, enteredAt, evaluateRules, eventsOf, groupOf, stateDef } from "./states.ts";

export interface Step { kind: StepKind; label: string; due: string; keys: string[]; mine?: boolean; note?: string }

export const STEP_LABEL: Record<StepKind, string> = {
  apply: "Apply", tailor: "Tailor a resume", referral: "Ask for a referral", follow_up: "Follow up", thank_you: "Send a thank-you",
  prep: "Prepare", debrief: "Debrief the round", decide: "Decide", custom: "Next step",
};

const live = (m?: StepMark) => !m || (!m.done && !m.skipped);

/** Every step on offer for the job now, earliest due first (one per kind). */
export function candidateSteps(a: Application, states: StateDef[], rules: RuleDef[], now: number): Step[] {
  const cur = currentState(a, states);
  const g = groupOf(cur, states);
  if (a.deleted || g === "closed" || cur === "accepted") return [];
  const { at, stint } = enteredAt(a);
  const from = dayOf(at);
  // a state entered by the backfill of an old row has a guessed date: its own steps would all look late, so skip them
  const ev = eventsOf(a);
  const guessed = ev.length > 0 && ev[ev.length - 1].by === "import";
  const raw: { kind: StepKind; label: string; due: string; key: string; rule?: boolean }[] = [];
  // a state's own steps go stale: two weeks after their date they're dropped (a prep step a month late helps nobody)
  const stale = addDaysISO(dayOf(now), -14);
  if (!guessed) for (const s of stateDef(cur, states)?.steps ?? []) if (s.dueAfterDays !== undefined && addDaysISO(from, s.dueAfterDays) >= stale) raw.push({ kind: s.kind, label: s.label, due: addDaysISO(from, s.dueAfterDays), key: `${stint}:${s.kind === "custom" ? s.id : s.kind}` });
  // an ask for a referral with no answer after a week: nudge once
  if (a.referral?.status === "asked" && a.referral.askedOn) raw.push({ kind: "referral", label: "Nudge your contact about the referral", due: addDaysISO(a.referral.askedOn, 7), key: `ref:${a.referral.askedOn}`, rule: true });
  for (const r of evaluateRules(a, rules, states, now).steps) raw.push({ kind: r.kind, label: stateDef(cur, states)?.steps?.find((s) => s.kind === r.kind)?.label ?? STEP_LABEL[r.kind], due: r.due, key: r.key, rule: true });
  // one step per kind; a rule's date is the more specific one (prep before the interview date), else the earliest
  const byKind = new Map<string, Step & { rule?: boolean }>();
  for (const r of raw) {
    const id = r.kind === "custom" ? r.key : r.kind;
    const x = byKind.get(id);
    if (!x) byKind.set(id, { kind: r.kind, label: r.label, due: r.due, keys: [r.key], rule: r.rule });
    else {
      x.keys.push(r.key);
      if (r.rule && !x.rule) { x.due = r.due; x.rule = true; } else if (r.rule === x.rule && r.due < x.due) x.due = r.due;
    }
  }
  const out: Step[] = [];
  for (const s of byKind.values()) {
    const marks = s.keys.map((k) => a.steps?.[k]);
    if (!marks.every(live)) continue; // done or skipped under any of its keys
    const snooze = marks.map((m) => m?.snoozedTo).filter(Boolean).sort().at(-1);
    if (snooze && snooze > s.due) s.due = snooze;
    out.push({ kind: s.kind, label: s.label, due: s.due, keys: s.keys });
  }
  return out.sort((x, y) => x.due.localeCompare(y.due));
}

/** The one step to show for a job. */
export function nextStep(a: Application, states: StateDef[], rules: RuleDef[], now: number): Step | undefined {
  if (a.next && !a.next.done && !a.deleted) return { kind: a.next.kind, label: a.next.label || STEP_LABEL[a.next.kind], due: a.next.due, keys: ["mine"], mine: true, note: a.next.note };
  return candidateSteps(a, states, rules, now)[0];
}

function mark<T extends Application>(a: T, s: Step, m: StepMark): T {
  if (s.mine) return { ...a, next: m.snoozedTo ? { ...a.next!, due: m.snoozedTo } : { ...a.next!, done: m.done ?? m.skipped ?? Date.now() } };
  const steps = { ...a.steps };
  for (const k of s.keys) steps[k] = { ...steps[k], ...m };
  return { ...a, steps };
}
export const stepDone = <T extends Application>(a: T, s: Step, now: number) => mark(a, s, { done: now });
export const stepSkip = <T extends Application>(a: T, s: Step, now: number) => mark(a, s, { skipped: now });
export const stepSnooze = <T extends Application>(a: T, s: Step, until: string) => mark(a, s, { snoozedTo: until });
/** Set your own step (it replaces the suggested ones until you mark it done). */
export const setMyStep = <T extends Application>(a: T, kind: StepKind, due: string, label?: string, note?: string): T => ({ ...a, next: { kind, due, label: label?.trim() || undefined, note } });

/** Steps due today or earlier across jobs, oldest first (the Due strip). */
export function dueSteps(apps: Application[], states: StateDef[], rules: RuleDef[], now: number): { job: Application; step: Step }[] {
  const today = dayOf(now);
  return apps.map((job) => ({ job, step: nextStep(job, states, rules, now) })).filter((x): x is { job: Application; step: Step } => !!x.step && x.step.due <= today)
    .sort((x, y) => x.step.due.localeCompare(y.step.due));
}

/** "today", "tomorrow", "in 3 days", "2 days late", or the date. */
export function dueLabel(due: string, today: string): string {
  const d = Math.round((Date.parse(`${due}T12:00:00Z`) - Date.parse(`${today}T12:00:00Z`)) / 86_400_000);
  if (d === 0) return "today";
  if (d === 1) return "tomorrow";
  if (d === -1) return "1 day late";
  if (d < 0) return `${-d} days late`;
  if (d < 7) return `in ${d} days`;
  return new Date(`${due}T12:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" });
}

/** A calendar file for one date (an interview or a step). No Google Calendar access needed: you open the file. */
export function icsFor(o: { title: string; date: string; description?: string; uid: string; url?: string }, now = Date.now()): string {
  const d = o.date.replace(/-/g, ""), end = addDaysISO(o.date, 1).replace(/-/g, "");
  const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/[;,]/g, (m) => `\\${m}`).replace(/\r?\n/g, "\\n");
  const stamp = new Date(now).toISOString().replace(/[-:]/g, "").replace(/\.\d+Z$/, "Z");
  return ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Ascent//Career//EN", "BEGIN:VEVENT", `UID:${o.uid}@ascent`, `DTSTAMP:${stamp}`,
    `DTSTART;VALUE=DATE:${d}`, `DTEND;VALUE=DATE:${end}`, `SUMMARY:${esc(o.title)}`, ...(o.description ? [`DESCRIPTION:${esc(o.description)}`] : []),
    ...(o.url ? [`URL:${o.url}`] : []), "END:VEVENT", "END:VCALENDAR", ""].join("\r\n");
}
