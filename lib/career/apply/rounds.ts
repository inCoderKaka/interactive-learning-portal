// Real-interview debriefs (req8 feature 6): each round you had becomes evidence in your profile, so weak areas, the
// roadmap and "learn it" pick it up, and its questions can be practised again in the mock interviewer. Topic matching
// is by rules from the question text (no AI key needed). Pure module.

import type { Application, Round, RoundKind } from "./types.ts";

export interface TopicRef { key: string; title: string; area: string; words?: string[] }

// words interviewers use that name a topic differently from its title
const SYNONYMS: [RegExp, string[]][] = [
  [/\blru\b|\bcache|caching|memoi[sz]/i, ["cach", "hash"]],
  [/\bbfs\b|\bdfs\b|graph|island|shortest path|dijkstra|topolog/i, ["graph"]],
  [/\btree\b|\bbst\b|binary tree|trie/i, ["tree", "trie"]],
  [/\bdp\b|dynamic programming|knapsack|subsequence/i, ["dynamic"]],
  [/sliding window|substring/i, ["sliding", "window"]],
  [/two pointer/i, ["pointer"]],
  [/\bheap\b|priority queue|top ?k|kth/i, ["heap"]],
  [/binary search/i, ["binary search"]],
  [/linked list/i, ["linked"]],
  [/rate limit/i, ["rate limit"]],
  [/url shortener|tinyurl/i, ["url shortener"]],
  [/\bshard|partition/i, ["shard", "partition"]],
  [/\bqueue\b|kafka|pub.?sub/i, ["queue", "messag"]],
  [/load balanc/i, ["load balanc"]],
  [/consisten|cap theorem/i, ["consisten"]],
  [/parking lot|elevator|vending|chess|snake/i, ["object", "design pattern"]],
  [/conflict|disagree|failure|mistake|leadership|tell me about a time|weakness|why (do you want|this company)/i, ["@craft"]],
];

const STOP = new Set(["and", "the", "with", "from", "into", "your", "what", "how", "why", "design", "using", "basics", "intro", "introduction", "patterns", "problems", "overview"]);
const tokens = (s: string) => s.toLowerCase().split(/[^a-z0-9+#]+/).filter((w) => w.length >= 3 && !STOP.has(w));

const stem = (w: string) => w.replace(/(ies|es|s|ing|ed)$/, "");

/** The topics a set of questions touches, best first (at most `max`). Exact words and acronyms (LRU, BFS) count most. */
export function matchTopics(questions: string[], topics: TopicRef[], max = 4): string[] {
  const text = questions.join("\n").toLowerCase();
  if (!text.trim()) return [];
  const words = new Set(tokens(text).map(stem));
  const extra = SYNONYMS.filter(([re]) => re.test(text)).flatMap(([, w]) => w);
  const scored = topics.map((t) => {
    const title = t.title.toLowerCase(), tw = tokens(t.title);
    let s = 0;
    for (const w of tw) if (words.has(stem(w))) s += w.length <= 4 ? 3 : w.length >= 6 ? 2.5 : 2;
    for (const w of t.words ?? []) if (text.includes(w.toLowerCase())) s += 0.5;
    if (extra.some((e) => (e.startsWith("@") ? t.area === e.slice(1) && /stor|star|behaviou|conflict|leader|question/.test(title) : title.includes(e)))) s += 3;
    return { key: t.key, s: s / Math.max(1, Math.sqrt(tw.length)) };
  }).filter((x) => x.s >= 1.2).sort((a, b) => b.s - a.s);
  return [...new Set(scored.map((x) => x.key))].slice(0, max);
}

/** The mock interviewer's kind for a round. */
export function mockKind(k: RoundKind): "coding" | "hld" | "lld" | "behavioral" {
  return k === "coding" || k === "oa" ? "coding" : k === "system_design" ? "hld" : k === "lld" ? "lld" : "behavioral";
}

/** The topic ids (last part of a facet key) for the mock's random pool. */
export const topicIdsOf = (keys: string[]) => keys.map((k) => k.split(":")[1]?.split(".").pop()).filter((x): x is string => !!x);

export interface InterviewEvidence { id: string; at: number; source: "interview"; ref: string; facet: string; outcome: number; weight: number; origin: "observed"; label: string; updated: number }

/**
 * One profile event per topic of a round: a real interview counts double a drill (weight 2); rated 1–2 is a miss,
 * 3–4 a pass. Ids are fixed per job, round and topic, so editing a debrief replaces its events instead of adding more.
 */
export function roundEvidence(a: Pick<Application, "id" | "company" | "role">, r: Round, now = Date.now()): InterviewEvidence[] {
  if (!r.selfRating && r.outcome === "pending") return [];
  const outcome = r.selfRating ? (r.selfRating <= 2 ? 0 : 1) : r.outcome === "passed" ? 1 : 0;
  const at = Date.parse(`${r.at}T12:00:00+05:30`) || now;
  return r.topics.map((facet) => ({
    id: `iv-${a.id}-${r.id}-${facet}`.slice(0, 200), at, source: "interview", ref: `${a.id}:${r.id}`, facet, outcome, weight: 2, origin: "observed",
    label: `Real interview at ${a.company || "a company"} (${r.kind.replace(/_/g, " ")})${r.questions[0] ? `: ${r.questions[0].slice(0, 80)}` : ""}`, updated: now,
  }));
}

/** Rounds at the same company in your other jobs, newest first: the next loop there starts from them. */
export function earlierRounds(apps: Application[], j: Application, norm: (s: string) => string): { job: Application; round: Round }[] {
  const co = norm(j.company);
  if (!co) return [];
  return apps.filter((x) => !x.deleted && x.id !== j.id && norm(x.company) === co).flatMap((job) => (job.rounds ?? []).map((round) => ({ job, round }))).sort((a, b) => b.round.at.localeCompare(a.round.at));
}
