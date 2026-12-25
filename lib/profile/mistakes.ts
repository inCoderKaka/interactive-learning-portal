// Finding mistakes in evidence (req6 plan §3.5, U4, U6).
//   1. Drills: a drill is tagged with a signature by hand (DRILL_TAGS) or automatically when its explanation matches a
//      signature of the same area *and* the drill sits on that signature's lesson chapter (keeps tagging precise).
//   2. AI feedback text (attempt bugs / edge cases / improvements, mock improvements): your key maps each line to a
//      signature (stored as events, so it runs once per attempt); without a key, the signature patterns are used.
//   3. You: "I keep making this mistake".
import { SIGNATURES, sigByKey, sigKey, type Signature } from "@/content/mistakes";
import { topicById } from "@/content";
import type { Attempt, Drill, Settings } from "@/lib/types";
import type { SessionRecord } from "@/lib/interview/results";
import { runTask } from "@/lib/interview/tasks";
import { skillKeyForItem } from "./keys";
import type { Evidence } from "./types";

/** Hand tags: question id (bank qid) → signature id. The most-played drills first; grows over time. */
export const DRILL_TAGS: Record<string, string> = {};

/**
 * Option tracing (U13): for a multiple-choice drill, which wrong option names which mistake. Keyed by the drill's
 * question text (stable across shuffles and ids); value = option index → signature id. A wrong pick on a traced option
 * counts as that mistake even when the drill as a whole isn't tagged.
 */
export const OPTION_TRAPS: Record<string, Record<number, string>> = {
  // complexity: picking the wrong bound is a complexity-claim mistake
  "for i in range(n): j = 1; while j < n: j *= 2. Total time?": { 0: "wrong-complexity", 2: "wrong-complexity", 3: "wrong-complexity" },
  "Each index enters and leaves the deque at most once. Total cost for n elements?": { 0: "wrong-complexity", 2: "wrong-complexity", 3: "wrong-complexity" },
  "Quickselect finds the k-th smallest in average time…": { 1: "wrong-complexity", 2: "wrong-complexity", 3: "wrong-complexity" },
  // duplicates
  "Subsets II (input has duplicates). How do you avoid duplicate subsets?": { 0: "duplicates", 2: "duplicates", 3: "duplicates" },
  // graphs: no visited map on cycles
  "Clone Graph: what stops infinite recursion on cycles?": { 1: "visited-set", 3: "visited-set" },
  // heaps: the wrong end of the heap
  "K closest points to the origin, n points, small k. The best fit?": { 2: "heap-direction" },
  "Median of a data stream. Which structure?": { 2: "heap-direction" },
  // concurrency: a race on shared state
  "Two threads run count += 1 and updates go missing. Why?": { 1: "race-condition", 2: "race-condition", 3: "race-condition" },
  // ML: leakage and numerical stability
  "What do a feature store's point-in-time joins prevent?": { 1: "leakage", 2: "leakage", 3: "leakage" },
  "Why subtract the max before exponentiating in softmax?": { 1: "numerical-stability", 2: "numerical-stability", 3: "numerical-stability" },
};

/** The signature a specific wrong pick shows, if the option is traced. */
export function trapFor(d: Drill, picked: number | undefined): string | null {
  if (picked === undefined || !("q" in d)) return null;
  const id = OPTION_TRAPS[d.q]?.[picked];
  const s = id ? SIGNATURES.find((x) => x.id === id) : undefined;
  return s ? sigKey(s) : null;
}

const chapterOf = (topic: string) => topicById.get(topic)?.chapter ?? topic;
const drillText = (d: Drill) => JSON.stringify(d).replace(/[{}"[\]]/g, " ");

const tagCache = new Map<string, string | null>();
/** The signature key a drill tests, if any. */
export function tagDrill(topic: string, qid: string, d: Drill): string | null {
  if (tagCache.has(qid)) return tagCache.get(qid)!;
  let out: string | null = null;
  const hand = DRILL_TAGS[qid];
  if (hand) { const s = SIGNATURES.find((x) => x.id === hand); out = s ? sigKey(s) : null; }
  else {
    const t = topicById.get(topic);
    if (t) {
      const ch = chapterOf(topic), text = drillText(d);
      const s = SIGNATURES.find((x) => x.area === t.area && x.lesson && (x.lesson === topic || chapterOf(x.lesson) === ch) && x.match.test(text));
      out = s ? sigKey(s) : null;
    }
  }
  tagCache.set(qid, out);
  return out;
}

const areaOfItem = (item: string) => skillKeyForItem(item)?.split(":")[1]?.split(".")[0];

/** Signature keys a line of feedback matches (no-key rules). Area-restricted when known. */
export function matchText(text: string, area?: string): string[] {
  return SIGNATURES.filter((s) => (!area || s.area === area || (area === "hld" && s.area === "craft" && s.group === "delivery")) && s.match.test(text)).map(sigKey);
}

const linesOf = (a: Attempt) => [...(a.feedback?.bugs ?? []), ...(a.feedback?.edgeCases ?? []), ...(a.feedback?.verdict === "correct" ? [] : a.feedback?.improvements ?? [])] /* a better way to do something right is not a mistake */.filter((x) => x && x.trim().length > 3);

/** No-key mistake evidence from attempts, skipping attempts the AI has already mapped (their events win). */
export function mistakesFromAttempts(attempts: Attempt[], aiMapped: Set<string>): Evidence[] {
  const out: Evidence[] = [];
  for (const a of attempts) {
    if (aiMapped.has(a.id)) continue;
    const area = areaOfItem(a.item);
    const seen = new Set<string>();
    for (const line of linesOf(a)) for (const k of matchText(line, area)) {
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ id: `mk:${a.id}:${k}`, at: a.at, source: "attempt", ref: a.item, facet: k, outcome: 0, weight: 1, origin: "guessed", label: `AI feedback on your ${a.kind}: “${line.slice(0, 110)}${line.length > 110 ? "…" : ""}”` });
    }
  }
  return out;
}

const KIND_AREA: Record<string, string> = { coding: "dsa", hld: "hld", lld: "lld", ml: "ai", mlcode: "ai", behavioral: "craft" };
export function mistakesFromInterviews(records: SessionRecord[]): Evidence[] {
  const out: Evidence[] = [];
  for (const r of records) {
    const sc = r.scorecard;
    if (!sc) continue;
    const lines = [...(sc.improvements ?? []), ...sc.ratings.filter((x) => x.score <= 2).map((x) => `${x.dimension}: ${x.note}`)];
    const seen = new Set<string>();
    for (const line of lines) for (const k of matchText(line, KIND_AREA[r.cfg.kind])) {
      if (seen.has(k)) continue;
      seen.add(k);
      out.push({ id: `mk:${r.id}:${k}`, at: r.endedAt ?? r.at, source: "interview", ref: r.question.id, facet: k, outcome: 0, weight: 1, origin: "guessed", label: `Mock “${r.question.title}”: “${line.slice(0, 110)}${line.length > 110 ? "…" : ""}”` });
    }
  }
  return out;
}

/** Drill answers carry the signature they test: wrong = an occurrence, right = a clean chance. */
export function mistakesFromEvents(events: Evidence[]): Evidence[] {
  return events.filter((e) => e.mistake && e.source !== "self").map((e) => ({ ...e, id: `${e.id}:m`, facet: e.mistake!, label: `${e.label}${e.outcome < 0.5 ? "" : " (no mistake)"}` }));
}

// ---- AI mapping (U6, your key) ----
export interface AiMapped { attemptId: string; item: string; at: number; line: string; sig: string | null; other?: string }

/** Ask the AI to name the mistake behind each feedback line. Returns one result per line (sig = signature id or null). */
export async function mapWithAi(s: Settings, attempts: Attempt[], signal?: AbortSignal): Promise<AiMapped[]> {
  const lines = attempts.flatMap((a) => linesOf(a).map((line) => ({ a, line })));
  if (!lines.length) return [];
  const areas = new Set(attempts.map((a) => areaOfItem(a.item)).filter(Boolean));
  const list = SIGNATURES.filter((x) => !areas.size || areas.has(x.area)).map((x) => `${x.id}: ${x.name}`).join("\n");
  const out: AiMapped[] = [];
  for (let i = 0; i < lines.length; i += 40) {
    const chunk = lines.slice(i, i + 40);
    const user = `MISTAKE LIST (id: name):\n${list}\n\nFEEDBACK LINES:\n${chunk.map((x, j) => `${j}. ${x.line.slice(0, 300)}`).join("\n")}`;
    const raw = await runTask(s, "profile.mistakes", `You label feedback a learner got on coding and design practice. For each numbered line, pick the ONE mistake id from the list that the line describes, or null when it is praise, a style nit, or not a mistake from the list. If it is a real mistake that isn't in the list, give null and a 2-5 word "other" label.
Return ONLY JSON: {"labels":[{"n":0,"id":"off-by-one"},{"n":1,"id":null,"other":"wrong variable name"}]}`, [{ role: "user", content: user }], { signal });
    const body = raw.slice(raw.indexOf("{"), raw.lastIndexOf("}") + 1);
    let j: { labels?: { n: number; id: string | null; other?: string }[] } = {};
    try { j = JSON.parse(body); } catch { throw new Error("The AI did not return JSON. Try again or pick another model for “Profile: name your mistakes” in Learn settings → AI in Learn."); }
    for (const l of j.labels ?? []) {
      const x = chunk[l.n];
      if (!x) continue;
      const sig = l.id && SIGNATURES.some((g) => g.id === l.id) ? l.id : null;
      out.push({ attemptId: x.a.id, item: x.a.item, at: x.a.at, line: x.line, sig, other: sig ? undefined : l.other?.slice(0, 40) });
    }
  }
  return out;
}

export const signatureOf = (key: string): Signature | undefined => sigByKey.get(key);
export { sigKey };
