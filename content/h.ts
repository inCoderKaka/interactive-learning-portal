import { mix } from "@/lib/options";
import type { Problem, Topic, Tier, Quiz, Area } from "@/lib/types";

/** Compact problem builder. Approaches are "name|idea|time|space". */
export function P(
  topic: string,
  lc: number | string,
  title: string,
  diff: "E" | "M" | "H",
  tier: Tier,
  statement: string,
  approaches: string[],
  clarify: string[],
  twists: string[],
  followUps: string[],
  hints: string[],
): Problem {
  return {
    id: typeof lc === "number" ? `p-${lc}` : `p-${lc}`,
    topic,
    title,
    lc: typeof lc === "number" ? lc : undefined,
    diff,
    tier,
    statement,
    approaches: approaches.map((a) => {
      const parts = a.split("|"), name = parts[0], idea = parts.slice(1, -2).join("|"), [time, space] = parts.slice(-2); // an idea may contain "|" itself
      return { name, idea, time, space };
    }),
    clarify,
    twists,
    followUps,
    hints,
  };
}

/** Quiz builder: correct option is prefixed with "*"; options are shown in a fixed mixed order. */
export function Q(q: string, options: string[], why: string): Quiz {
  return { q, ...mix(q, options), why };
}

export function T(
  area: Area,
  id: string,
  title: string,
  tier: Tier,
  est: number,
  blurb: string,
  rest: Omit<Topic, "id" | "area" | "title" | "tier" | "est" | "blurb">,
): Topic {
  return { id, area, title, tier, est, blurb, ...rest };
}

/** Second-pass additions merged onto a topic in content/index.ts. Flashcards live in content/cards/, not here. */
export interface Extra {
  deep?: string; // markdown bullets: variations, deeper analysis, bar-raiser angles
  pre?: string[]; // prerequisite topic ids (drawn as connections on the map)
}
