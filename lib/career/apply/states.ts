// The application state engine (req8 feature 0). Every job sits in one state; every move is an event saved with when it
// happened, who made it (you, a time rule, your inbox, the extension) and why. The current state is the latest event's
// `to`. Rows from before req8 have no events: they are read as if they had them (backfill on read), so old jobs show the
// same until they move. Pure module so `node --test` can run it.

import type { Application, MoveBy, StateEvent, StepKind } from "./types.ts";
import { LEGACY_STAGE, type RuleDef, type StateDef, type StateGroup } from "./statedefs.ts";

const DAY = 86_400_000;
const IST = 330; // minutes: weeks and days run in India time (plan "Data and dashboards")

/** The calendar day (YYYY-MM-DD) of a moment, in India time. */
export const dayOf = (ms: number, offsetMin = IST) => new Date(ms + offsetMin * 60_000).toISOString().slice(0, 10);
/** Noon of a calendar day in India time, as ms (used for dates typed as YYYY-MM-DD). */
export const atNoon = (iso: string, offsetMin = IST) => Date.parse(`${iso}T12:00:00Z`) - offsetMin * 60_000;
export const addDaysISO = (iso: string, n: number) => new Date(Date.parse(`${iso}T12:00:00Z`) + n * DAY).toISOString().slice(0, 10);
export const daysFrom = (a: string, b: string) => Math.round((Date.parse(`${b}T12:00:00Z`) - Date.parse(`${a}T12:00:00Z`)) / DAY);

let seq = 0;
const evId = (at: number) => `e${at.toString(36)}${(seq++ % 1296).toString(36).padStart(2, "0")}`;

type AppLike = Pick<Application, "stage" | "appliedOn" | "created" | "updated" | "events">;

/** The state id a pre-req8 stage maps to. */
export const legacyState = (stage: string | undefined) => LEGACY_STAGE[stage ?? ""] ?? stage ?? "saved";

/** The job's history. Old rows get one made up from appliedOn and their stage, marked "import". */
export function eventsOf(a: AppLike): StateEvent[] {
  if (a.events?.length) return a.events;
  const out: StateEvent[] = [];
  const cur = legacyState(a.stage);
  if (a.appliedOn) {
    const at = Math.max(a.created, atNoon(a.appliedOn));
    out.push({ id: "bf-applied", at: Math.min(at, a.updated), from: "saved", to: "applied", by: "import" });
    if (cur !== "applied" && cur !== "saved") out.push({ id: "bf-now", at: a.updated, from: "applied", to: cur, by: "import" });
  } else if (cur !== "saved") out.push({ id: "bf-now", at: a.updated, from: "saved", to: cur, by: "import" });
  return out;
}

/** The current state id. An id that no longer exists in the list falls back to Applied (or Saved before applying). */
export function currentState(a: AppLike, states?: StateDef[]): string {
  const ev = eventsOf(a);
  const id = ev.length ? ev[ev.length - 1].to : "saved";
  if (!states || states.some((s) => s.id === id)) return id;
  return a.appliedOn ? (states.find((s) => s.group === "open")?.id ?? states[0].id) : (states.find((s) => s.group === "saved")?.id ?? states[0].id);
}

export const stateDef = (id: string, states: StateDef[]) => states.find((s) => s.id === id);
export const groupOf = (id: string, states: StateDef[]): StateGroup => stateDef(id, states)?.group ?? (id === "saved" ? "saved" : "open");
export const isApplied = (a: AppLike, states: StateDef[]) => !!a.appliedOn || groupOf(currentState(a, states), states) !== "saved";
/** Is the job still going (not closed, not accepted)? */
export const isOpen = (a: AppLike, states: StateDef[]) => { const id = currentState(a, states), g = groupOf(id, states); return g !== "closed" && !(g === "won" && id === "accepted"); };

/** When the job entered its current state, and the id of that event ("start" if it never moved). */
export function enteredAt(a: AppLike): { at: number; stint: string } {
  const ev = eventsOf(a);
  const last = ev[ev.length - 1];
  return last ? { at: last.at, stint: last.id } : { at: a.created, stint: "start" };
}

/** Up to two likeliest moves for the current state (shown as buttons), skipping archived states. */
export function likelyMoves(a: AppLike, states: StateDef[], n = 2): StateDef[] {
  const cur = stateDef(currentState(a, states), states);
  return (cur?.to ?? []).map((id) => stateDef(id, states)).filter((s): s is StateDef => !!s && !s.archived).slice(0, n);
}

export interface MoveOpts { at?: number; note?: string; ruleId?: string; key?: string; evidence?: StateEvent["evidence"]; today?: string }

/**
 * Move a job to a state; returns the new job (the input is not changed). Any non-archived state is allowed. Leaving
 * Saved for an applied state sets appliedOn; moving back to Saved clears it (that's an undo of "I applied").
 */
export function move<T extends Application>(a: T, to: string, by: MoveBy, states: StateDef[], o: MoveOpts = {}): T {
  const from = currentState(a, states);
  if (from === to) return a;
  const at = o.at ?? Date.now();
  const ev: StateEvent = { id: evId(at), at, from, to, by, ...(o.ruleId ? { ruleId: o.ruleId } : {}), ...(o.key ? { key: o.key } : {}), ...(o.evidence ? { evidence: o.evidence } : {}), ...(o.note ? { note: o.note } : {}) };
  const events = [...eventsOf(a), ev];
  const g = groupOf(to, states);
  let appliedOn = a.appliedOn;
  if (g === "saved") appliedOn = undefined;
  else if (!appliedOn && (g === "open" || g === "active" || g === "won")) appliedOn = o.today ?? dayOf(at);
  return { ...a, events, stage: g === "saved" ? "" : to, appliedOn };
}

/** Edit or remove one event of the history (from the job's timeline); the stage cache follows the latest event. */
export function editEvent<T extends Application>(a: T, id: string, patch: Partial<Pick<StateEvent, "at" | "to" | "note">> | null, states: StateDef[]): T {
  let events = eventsOf(a).map((e) => (e.id === id && patch ? { ...e, ...patch } : e));
  if (!patch) events = events.filter((e) => e.id !== id);
  events.sort((x, y) => x.at - y.at);
  for (let i = 0; i < events.length; i++) events[i] = { ...events[i], from: i ? events[i - 1].to : "saved" };
  const cur = events.length ? events[events.length - 1].to : "saved";
  const firstApplied = events.find((e) => ["open", "active", "won"].includes(groupOf(e.to, states)));
  const appliedOn = firstApplied ? (firstApplied.id === "bf-applied" && a.appliedOn ? a.appliedOn : dayOf(firstApplied.at)) : undefined;
  return { ...a, events, stage: groupOf(cur, states) === "saved" ? "" : cur, appliedOn };
}

// ---------------------------------------------------------------- rules

export interface Move { jobId: string; to: string; ruleId: string; key: string; label: string; reason: string }
export interface RuleStep { kind: StepKind; due: string; key: string; ruleId: string }

/** The last thing that happened to a job: its latest move or a step you marked done or skipped. */
export function lastActivity(a: Application): number {
  const ev = eventsOf(a);
  const marks = Object.values(a.steps ?? {}).flatMap((m) => [m.done ?? 0, m.skipped ?? 0]);
  return Math.max(ev.length ? ev[ev.length - 1].at : a.created, ...marks, a.next?.done ?? 0);
}

const order = (id: string, states: StateDef[]) => states.findIndex((s) => s.id === id);
/** A rule or the inbox may only move a job forward in the list, or close it, or into an offer; never back. */
export function isForward(from: string, to: string, states: StateDef[]): boolean {
  const gf = groupOf(from, states), gt = groupOf(to, states);
  if (gf === "closed" || (gf === "won" && gt !== "won")) return false;
  if (gt === "closed" || gt === "won") return true;
  return order(to, states) > order(from, states);
}

/**
 * Which rules apply to a job now: moves to make on their own (`auto`), moves to offer (`suggest`), and the steps the
 * rules add (with their due dates; a step's date may be in the future, so the job's next step can show it early).
 * A rule's move fires once per trigger (its `key`): after you move the job yourself it doesn't come back.
 */
export function evaluateRules(a: Application, rules: RuleDef[], states: StateDef[], now: number): { auto: Move[]; suggest: Move[]; steps: RuleStep[] } {
  const out = { auto: [] as Move[], suggest: [] as Move[], steps: [] as RuleStep[] };
  if (a.deleted) return out;
  const cur = currentState(a, states);
  const today = dayOf(now);
  const ev = eventsOf(a);
  const fired = new Set(ev.map((e) => e.key).filter(Boolean));
  const dismissed = new Set(a.dismissed ?? []);
  const { stint } = enteredAt(a);
  const quietSince = lastActivity(a);
  for (const r of rules) {
    if (!r.enabled) continue;
    let hit = false, key = "", due = today, reason = "";
    if ("idleDays" in r.when) {
      if (!r.when.in.includes(cur)) continue;
      key = `${r.id}:${stint}`;
      due = addDaysISO(dayOf(quietSince), r.when.idleDays);
      hit = due <= today;
      reason = `${r.when.idleDays} quiet days`;
    } else {
      const d = a[r.when.date];
      if (!d) continue;
      key = `${r.id}:${d}`;
      if (r.when.is === "set") { hit = d >= today; due = r.when.date === "interviewAt" ? addDaysISO(d, -7) < today ? today : addDaysISO(d, -7) : today; reason = `${r.when.date === "interviewAt" ? "Interview" : "Deadline"} on ${d}`; }
      else if (r.when.is === "passed") { due = r.when.date === "interviewAt" ? d : addDaysISO(d, 1); hit = d < today; reason = `Interview was on ${d}`; }
      else { const days = r.when.days ?? 2; due = addDaysISO(d, -days); hit = due <= today && d >= today; reason = `Deadline on ${d}`; }
    }
    // steps: offered from when they're known (the strip shows them once due); only while the job is still going
    const g = groupOf(cur, states);
    if (r.then.addStep && g !== "closed" && cur !== "accepted") {
      const timeRule = !("idleDays" in r.when);
      const d = timeRule ? a[(r.when as { date: "interviewAt" | "offerDeadline" }).date] ?? "" : "";
      const offer = !timeRule || ((r.when as { is: string }).is === "passed" ? hit : d >= today);
      if (offer) for (const kind of r.then.addStep) out.steps.push({ kind, due, key: `${stint}:${kind}${timeRule ? `:${key.split(":").slice(1).join(":")}` : ""}`, ruleId: r.id });
    }
    if (!r.then.moveTo || !hit || fired.has(key) || dismissed.has(key)) continue;
    if (r.then.moveTo === cur || !isForward(cur, r.then.moveTo, states)) continue;
    const to = stateDef(r.then.moveTo, states);
    if (!to || to.archived) continue;
    const mv: Move = { jobId: a.id, to: to.id, ruleId: r.id, key, label: r.label, reason };
    (r.mode === "auto" ? out.auto : out.suggest).push(mv);
  }
  return out;
}

/** Apply a rule's move (auto, or a suggestion you accepted). */
export const applyRuleMove = <T extends Application>(a: T, m: Move, states: StateDef[], now: number, by: MoveBy = "rule") =>
  move(a, m.to, by, states, { at: now, ruleId: m.ruleId, key: m.key, note: m.reason });

/** Dismiss a suggested move: remembered per rule trigger and job. */
export const dismissMove = <T extends Application>(a: T, m: Move): T => ({ ...a, dismissed: [...new Set([...(a.dismissed ?? []), m.key])] });

/**
 * A move from outside (inbox, extension). Skipped (null) when: the same mail was applied before; you moved the job
 * yourself after the mail's date; or it isn't forward (a rejection after an offer, say).
 */
export function applyExternal<T extends Application>(a: T, m: { to: string; by: MoveBy; at: number; evidence?: StateEvent["evidence"]; note?: string }, states: StateDef[]): T | null {
  const ev = eventsOf(a);
  if (m.evidence && ev.some((e) => e.evidence?.messageId === m.evidence!.messageId)) return null;
  if (ev.some((e) => e.by === "you" && e.at > m.at)) return null;
  const cur = currentState(a, states);
  if (cur === m.to || !isForward(cur, m.to, states)) return null;
  return move(a, m.to, m.by, states, { at: Math.max(m.at, ev.length ? ev[ev.length - 1].at + 1 : m.at), evidence: m.evidence, note: m.note });
}

// ---------------------------------------------------------------- reading history (dashboards)

/** The state a job was in at the end of a day. */
export function stateAt(a: AppLike, day: string): string {
  let s = "saved";
  for (const e of eventsOf(a)) if (dayOf(e.at) <= day) s = e.to;
  return a.created > atNoon(day) + DAY / 2 ? "" : s;
}

/** Days spent in each state (the current one counts until `now`). */
export function daysInStates(a: AppLike, now: number): Record<string, number> {
  const ev = eventsOf(a), out: Record<string, number> = {};
  let s = "saved", t = a.created;
  for (const e of ev) { out[s] = (out[s] ?? 0) + Math.max(0, e.at - t) / DAY; s = e.to; t = e.at; }
  out[s] = (out[s] ?? 0) + Math.max(0, now - t) / DAY;
  return out;
}

/** Every state a job has been in (for funnels: a job that reached Interviewing counts for every step before it too). */
export const reached = (a: AppLike) => new Set(["saved", ...eventsOf(a).map((e) => e.to)]);
