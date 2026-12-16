// Application states and time rules (req8 feature 0): the definitions. They live in the user's Career settings, not in
// code, so a state can be added, renamed, recoloured or archived without a rebuild. These are the defaults and the
// reader for the four fixed stages Ascent had before (applied, interview, offer, closed). Pure module.

import type { StepKind } from "./types.ts";

/** saved = not applied yet; open = applied, waiting; active = in process; won = offer or accepted; closed = over. */
export type StateGroup = "saved" | "open" | "active" | "won" | "closed";

export interface StepDef { id: string; label: string; kind: StepKind; dueAfterDays?: number }

export interface StateDef {
  id: string; label: string; color: string; group: StateGroup;
  verb?: string;              // the button label for moving here ("Screen booked")
  to?: string[];              // likeliest moves, shown as buttons; every other state stays one tap away in a menu
  steps?: StepDef[];          // optional next steps offered on entering this state
  archived?: boolean;         // hidden from pickers, kept for history
}

export type RuleWhen =
  | { idleDays: number; in: string[] }
  | { date: "interviewAt" | "offerDeadline"; is: "set" | "passed" | "within"; days?: number };

export interface RuleDef {
  id: string; label: string; enabled: boolean; mode: "suggest" | "auto";
  when: RuleWhen;
  then: { moveTo?: string; addStep?: StepKind[] };
}

const S = (id: string, label: string, color: string, group: StateGroup, verb: string, to: string[], steps: StepDef[] = []): StateDef => ({ id, label, color, group, verb, to, steps });

export const DEFAULT_STATES: StateDef[] = [
  S("saved", "Saved", "var(--color-mute)", "saved", "Back to saved", ["applied", "withdrawn"], [
    { id: "apply", label: "Apply", kind: "apply", dueAfterDays: 3 },
    { id: "tailor", label: "Tailor a resume", kind: "tailor" },
    { id: "referral", label: "Ask for a referral", kind: "referral" },
  ]),
  S("applied", "Applied", "var(--color-hld)", "open", "Applied", ["screen", "rejected"], [
    { id: "follow_up", label: "Follow up", kind: "follow_up", dueAfterDays: 10 },
  ]),
  S("screen", "Screen", "var(--color-dsa)", "active", "Screen booked", ["interviewing", "rejected"], [
    { id: "prep", label: "Prepare your pitch", kind: "prep", dueAfterDays: 1 },
    { id: "thank_you", label: "Send a thank-you", kind: "thank_you" },
  ]),
  S("oa", "Assessment", "var(--color-lld)", "active", "Assessment sent", ["interviewing", "rejected"], [
    { id: "oa", label: "Finish the assessment", kind: "custom", dueAfterDays: 4 },
  ]),
  S("interviewing", "Interviewing", "var(--color-warn)", "active", "Interviews booked", ["offer", "rejected"], [
    { id: "prep", label: "Prep sprint", kind: "prep", dueAfterDays: 1 },
    { id: "debrief", label: "Debrief the round", kind: "debrief" },
    { id: "thank_you", label: "Send a thank-you", kind: "thank_you" },
  ]),
  S("offer", "Offer", "var(--color-ok)", "won", "Offer", ["accepted", "withdrawn"], [
    { id: "decide", label: "Compare and decide", kind: "decide", dueAfterDays: 5 },
  ]),
  S("accepted", "Accepted", "var(--color-ok)", "won", "Accepted", []),
  S("rejected", "Rejected", "var(--color-bad)", "closed", "Rejected", ["applied"], [{ id: "feedback", label: "Ask for feedback", kind: "custom" }]),
  S("withdrawn", "Withdrawn", "var(--color-faint)", "closed", "Withdrew", ["applied"]),
  S("ghosted", "No reply", "var(--color-faint)", "closed", "No reply", ["applied"], [{ id: "follow_up", label: "One last follow-up", kind: "follow_up" }]),
];

export const DEFAULT_RULES: RuleDef[] = [
  { id: "interview-set", label: "An interview date is set: move to Interviewing and add a prep step", enabled: true, mode: "auto", when: { date: "interviewAt", is: "set" }, then: { moveTo: "interviewing", addStep: ["prep"] } },
  { id: "interview-passed", label: "The interview date has passed: add a debrief and a thank-you", enabled: true, mode: "auto", when: { date: "interviewAt", is: "passed" }, then: { addStep: ["thank_you", "debrief"] } },
  { id: "follow-up", label: "Quiet after applying, a screen or an assessment: add a follow-up", enabled: true, mode: "auto", when: { idleDays: 10, in: ["applied", "screen", "oa"] }, then: { addStep: ["follow_up"] } },
  { id: "ghosted", label: "Still quiet much later: mark it No reply", enabled: true, mode: "suggest", when: { idleDays: 21, in: ["applied", "screen", "oa"] }, then: { moveTo: "ghosted" } },
  { id: "offer-deadline", label: "An offer deadline is 2 days away: add a decide step", enabled: true, mode: "auto", when: { date: "offerDeadline", is: "within", days: 2 }, then: { addStep: ["decide"] } },
];

/** The ids Ascent used before req8, mapped to the new states. */
export const LEGACY_STAGE: Record<string, string> = { "": "saved", applied: "applied", interview: "interviewing", offer: "offer", closed: "rejected" };

/**
 * Old prefs (a `stages` list with the user's labels and colours) become states: the four known ids keep their label and
 * colour on the matching default; stages the user added become active states after Screen.
 */
export function migrateStages(old: { id: string; label: string; color: string }[] | undefined): StateDef[] {
  const out = structuredClone(DEFAULT_STATES);
  if (!old?.length) return out;
  const extra: StateDef[] = [];
  for (const s of old) {
    const to = LEGACY_STAGE[s.id];
    const def = to ? out.find((d) => d.id === to) : undefined;
    if (def) { if (s.label?.trim()) def.label = s.label.trim(); if (s.color) def.color = s.color; }
    else if (s.id) extra.push({ id: s.id, label: s.label || "Stage", color: s.color || "var(--color-ai)", group: "active", verb: s.label || "Stage", to: ["interviewing", "rejected"], steps: [] });
  }
  out.splice(out.findIndex((d) => d.id === "interviewing"), 0, ...extra);
  return out;
}

/** Clean a user's state list: unique ids, valid groups, at least one saved and one other state, references kept valid. */
export function normaliseStates(list: StateDef[] | undefined): StateDef[] {
  if (!list?.length) return structuredClone(DEFAULT_STATES);
  const groups: StateGroup[] = ["saved", "open", "active", "won", "closed"];
  const seen = new Set<string>();
  const out: StateDef[] = list.filter((s) => s && typeof s.id === "string" && s.id && !seen.has(s.id) && (seen.add(s.id), true)).map((s) => ({
    ...s, label: typeof s.label === "string" ? s.label : s.id, group: groups.includes(s.group) ? s.group : "active",
    color: s.color || "var(--color-ai)", steps: Array.isArray(s.steps) ? s.steps.filter((x) => x && x.id && x.kind) : [],
  }));
  if (!out.some((s) => s.group === "saved")) out.unshift(structuredClone(DEFAULT_STATES[0]));
  if (out.length < 2) return structuredClone(DEFAULT_STATES);
  const ids = new Set(out.map((s) => s.id));
  for (const s of out) s.to = (s.to ?? []).filter((t) => ids.has(t) && t !== s.id);
  return out;
}

export function normaliseRules(list: RuleDef[] | undefined, states: StateDef[]): RuleDef[] {
  const base = list?.length ? list : DEFAULT_RULES;
  const ids = new Set(states.map((s) => s.id));
  return structuredClone(base).filter((r) => r && r.id && r.when && r.then).map((r) => {
    if ("idleDays" in r.when) r.when = { idleDays: Math.max(1, Math.min(365, Math.round(Number(r.when.idleDays) || 10))), in: (r.when.in ?? []).filter((x) => ids.has(x)) };
    if (r.then.moveTo && !ids.has(r.then.moveTo)) r.then = { ...r.then, moveTo: undefined };
    return r;
  });
}
