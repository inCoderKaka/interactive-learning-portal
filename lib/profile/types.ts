// The profile's data shapes (req6 plan §3.3, §3.9). Three layers: evidence (small records of what you did) → facets
// (worked out from evidence by reducers) → views (what pages and features read).

/** Where a piece of evidence came from. */
export type Source = "drill" | "game" | "attempt" | "review" | "quiz" | "interview" | "import" | "self" | "ai";
/** How a facet was learned: from your answers, said by you, imported, or inferred (a guess until you confirm it). */
export type Origin = "observed" | "stated" | "imported" | "guessed";
/** Who may see a facet. */
export type Audience = "private" | "coach" | "shareable";

/**
 * One piece of evidence about one facet. `outcome` is 0–1 (wrong … right), `weight` how much it counts
 * (mock rating 3, AI-graded attempt 2, drill/review 1, your own correction 5). `label` is the plain "why" line.
 */
export interface Evidence {
  id: string;
  at: number;
  source: Source;
  ref?: string;          // item / question / record id
  facet: string;         // facet key, e.g. "skill:dsa.graphs.bfs"
  outcome: number;
  weight: number;
  origin: Origin;
  label: string;
  picked?: number;       // drills: the option chosen (mistake tracing, step B)
  mistake?: string;      // a mistake signature this evidence shows (step B)
}

/**
 * A stored event (table profile_events). Only evidence that isn't already kept elsewhere is stored: play answers
 * (play history is otherwise device-only) and your corrections. Reviews, attempts and mock scorecards are read from
 * their own synced tables each time, so nothing is counted twice.
 */
export interface ProfileEvent extends Evidence { updated: number }

/** Your decisions about one facet (table profile_facets): hide it, who may see it, forget its past, confirm a guess. */
export interface FacetMark {
  id: string;            // the facet key
  hidden?: boolean;
  audience?: Audience;
  forgotAt?: number;     // evidence before this time is ignored (and stored events are deleted)
  confirmed?: boolean;   // a guess you confirmed
  rejected?: boolean;    // a guess you said is not true
  updated: number;
}

export type SkillLabel = "strong" | "building" | "needs-work" | "untested";
export interface SkillEstimate {
  estimate: number;      // 0–1, weighted success rate with a neutral prior
  lo: number; hi: number; // the range (90%)
  n: number;             // pieces of evidence
  weight: number;        // decayed total weight
  label: SkillLabel;
  last: number;          // newest evidence time
}
