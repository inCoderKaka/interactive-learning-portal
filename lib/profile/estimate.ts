// Strong / building / needs work (req6 plan §3.6). Each piece of evidence is a 0–1 outcome with a weight; weights
// halve every 30 days; a neutral prior (2 right, 2 wrong) stops one lucky answer making you "strong". The estimate is
// the weighted success rate, and the range narrows as evidence grows. Deliberately simple and explainable: a better
// model (BKT, Elo) can replace this one function later.
import type { Evidence, SkillEstimate, SkillLabel } from "./types.ts";

export const HALF_LIFE_DAYS = 30;
const DAY = 86_400_000;
const PRIOR = 2; // pseudo-answers each side
const Z = 1.645; // 90% range

export const decay = (at: number, now: number, halfLifeDays = HALF_LIFE_DAYS) => Math.pow(0.5, Math.max(0, now - at) / (halfLifeDays * DAY));

export function estimate(ev: Evidence[], now = Date.now()): SkillEstimate {
  let s = 0, w = 0, last = 0;
  for (const e of ev) {
    const k = e.weight * decay(e.at, now);
    s += k * Math.min(1, Math.max(0, e.outcome));
    w += k;
    if (e.at > last) last = e.at;
  }
  const a = s + PRIOR, b = w - s + PRIOR, m = a / (a + b);
  const sd = Math.sqrt((m * (1 - m)) / (a + b + 1));
  const lo = Math.max(0, m - Z * sd), hi = Math.min(1, m + Z * sd);
  return { estimate: m, lo, hi, n: ev.length, weight: w, label: labelOf(lo, hi, ev.length), last };
}

export function labelOf(lo: number, hi: number, n: number): SkillLabel {
  if (n < 3) return "untested";
  if (lo >= 0.75) return "strong";
  if (hi <= 0.55 && n >= 5) return "needs-work";
  return "building";
}

export const LABEL_TEXT: Record<SkillLabel, string> = { strong: "Strong", building: "Building", "needs-work": "Needs work", untested: "Untested" };
export const LABEL_COLOR: Record<SkillLabel, string> = { strong: "var(--color-ok)", building: "var(--color-hld)", "needs-work": "var(--color-warn)", untested: "var(--color-faint)" };

/** Evidence for a key and everything under it ("skill:dsa" covers "skill:dsa.graphs.bfs"). */
export const under = (key: string, facet: string) => facet === key || facet.startsWith(key + ".");
