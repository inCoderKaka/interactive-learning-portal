// Common vs one-off mistakes (req6 plan §3.5, U5). Pure: evidence for one signature + the user's rule → a state.
//   occurrence  evidence with outcome < 0.5 (the mistake happened)
//   chance      evidence with outcome ≥ 0.5 (a question that tests it, answered without the mistake)
// Common: the rule's count inside the window, on enough days and questions, and still at least half of it after fading.
// Fading: was common, then quiet for `fadeDays` with 3+ clean chances (or no longer meets the rule).
// Fixed:  fading, plus `fixedChances` clean chances spread over 2+ days.
import type { MistakeRule } from "./config.ts";
import type { Evidence } from "./types.ts";

export type MistakeState = "common" | "one-off" | "fading" | "fixed";
export interface MistakeStatus {
  state: MistakeState;
  times: number;           // all occurrences
  faded: number;           // occurrences in the window, faded by the half-life
  days: number;            // distinct days with an occurrence (in the window)
  questions: number;       // distinct questions (in the window)
  last: number;            // last occurrence
  clean: number;           // clean chances since the last occurrence
  weekly: number[];        // occurrences per week, oldest first (last 12 weeks)
}

const DAY = 86_400_000;
// Notes are imported on one day but were written over many: there, each question stands for a day of its own.
const dayOf = (t: number) => new Date(t).toISOString().slice(0, 10);

function meets(occ: Evidence[], rule: MistakeRule, at: number) {
  const inWin = occ.filter((e) => e.at <= at && e.at > at - rule.windowDays * DAY);
  const faded = inWin.reduce((n, e) => n + Math.pow(0.5, (at - e.at) / (rule.halfLifeDays * DAY)), 0);
  const days = new Set(inWin.map((e) => (e.source === "import" ? `${dayOf(e.at)}:${e.ref}` : dayOf(e.at)))).size;
  const questions = new Set(inWin.map((e) => e.ref ?? e.id)).size;
  // the raw count in the window must reach the rule; the faded count (half-life) must keep at least half of it, so an
  // old burst near the edge of the window stops counting before it drops out
  return { ok: inWin.length >= rule.times && faded >= rule.times / 2 && days >= rule.days && questions >= rule.questions, faded, days, questions };
}

export function classify(ev: Evidence[], rule: MistakeRule, now = Date.now()): MistakeStatus {
  const occ = ev.filter((e) => e.outcome < 0.5).sort((a, b) => a.at - b.at);
  const last = occ.length ? occ[occ.length - 1].at : 0;
  const after = ev.filter((e) => e.outcome >= 0.5 && e.at > last);
  const cleanDays = new Set(after.map((e) => dayOf(e.at))).size;
  const nowM = meets(occ, rule, now);
  const wasCommon = occ.some((e) => meets(occ, rule, e.at).ok);
  const quiet = last ? (now - last) / DAY : Infinity;
  const weekly = Array.from({ length: 12 }, (_, i) => occ.filter((e) => e.at > now - (12 - i) * 7 * DAY && e.at <= now - (11 - i) * 7 * DAY).length);

  let state: MistakeState;
  if (wasCommon && quiet >= rule.fadeDays && after.length >= rule.fixedChances && cleanDays >= 2) state = "fixed";
  else if (wasCommon && quiet >= rule.fadeDays && (after.length >= 3 || !nowM.ok)) state = "fading";
  else if (nowM.ok) state = "common";
  else if (wasCommon) state = "fading";
  else state = "one-off";
  return { state, times: occ.length, faded: nowM.faded, days: nowM.days, questions: nowM.questions, last, clean: after.length, weekly };
}

export const STATE_TEXT: Record<MistakeState, string> = { common: "Keeps coming back", "one-off": "One-off", fading: "Fading", fixed: "Beaten" };
