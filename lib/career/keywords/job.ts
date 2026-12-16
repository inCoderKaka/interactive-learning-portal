// Keywords for one job you want (req7): only jobs you add in Apply, with their description, have keywords. Ascent reads
// the description itself: words under "requirements" (or said twice) are must-haves, words under "nice to have" /
// "preferred" are nice-to-haves, domain words are team signals. The AI list and your own edits are layered on top.
// Target roles (jobs with an interview lined up) share one combined list. Pure module so `node --test` can run it.

import { buildBank, findTerms, entryOf, mergeKeywords, type Importance, type Keyword } from "./extract.ts";

export interface JobKw { ai?: Keyword[]; added: Keyword[]; removed: string[]; importance: Record<string, Importance> }
export interface KwJob { jd?: string; kw?: JobKw }
export type KwMethod = "wordlist" | "ai" | "both";

export const emptyKw = (): JobKw => ({ added: [], removed: [], importance: {} });
export const hasJd = (j: KwJob) => (j.jd?.trim().length ?? 0) > 40;

const NICE_HEAD = /\b(nice|good|great)[ -]to[ -]have\b|\bpreferred\b|\bbonus\b|\bplus\b|\bdesirable\b|\bnot required\b|\boptional\b/i;
const MUST_HEAD = /\brequire(d|ments?)\b|\bmust[ -]haves?\b|\bqualifications?\b|\bwhat you('|’)ll (need|bring)\b|\byou (have|bring|should have|will need)\b|\bminimum\b|\bbasic\b|\bwho you are\b|\bskills\b|\bexperience\b/i;
const NICE_INLINE = /\b(is|are|would be) (a )?(big |huge )?(plus|bonus)\b|\bnice[ -]to[ -]have\b|\bgood[ -]to[ -]have\b|\bpreferred\b|\bideally\b/i;

function heading(line: string): string | null {
  const t = line.trim();
  if (!t) return null;
  const md = t.match(/^#{1,6}\s+(.*)$/)?.[1] ?? t.match(/^\*\*(.+?)\*\*:?$/)?.[1] ?? t.match(/^__(.+?)__:?$/)?.[1];
  if (md) return md;
  const plain = t.replace(/[*_]/g, "");
  return plain.length <= 70 && /:$/.test(plain) && !/[.!?]\s/.test(plain) ? plain : null;
}

/** The keyword list of one job description: every dictionary term in it, weighted by where it appears. */
export function buildJobBank(jd: string, max = 200): Keyword[] {
  let mode: "must" | "nice" | "other" = "other";
  let sawMust = false;
  const where = new Map<string, { must: number; nice: number; other: number }>();
  for (const line of jd.split(/\n/)) {
    const h = heading(line);
    if (h) {
      mode = NICE_HEAD.test(h) ? "nice" : MUST_HEAD.test(h) ? "must" : "other";
      if (mode === "must") sawMust = true;
      // a heading can itself name skills ("Must have: Java, Kafka")
      const after = line.split(":").slice(1).join(":");
      if (!after.trim()) continue;
    }
    const m = mode === "other" && NICE_INLINE.test(line) ? "nice" : mode === "must" && NICE_INLINE.test(line) ? "nice" : mode;
    for (const [term, n] of findTerms(line)) {
      const x = where.get(term) ?? { must: 0, nice: 0, other: 0 };
      x[m] += n;
      where.set(term, x);
    }
  }
  return [...where].map(([term, x]): Keyword => {
    const e = entryOf(term)!;
    const count = x.must + x.nice + x.other;
    const importance: Importance = e.category === "domain" ? "team"
      : x.must > 0 || x.must + x.other >= 2 || (!sawMust && x.other > 0) ? "must" : "nice";
    return { term, category: e.category, importance, share: 1, count, aliases: e.aliases, source: "list" };
  }).sort((a, b) => order(a.importance) - order(b.importance) || b.count - a.count || a.term.localeCompare(b.term)).slice(0, max);
}

const ORDER: Importance[] = ["must", "team", "nice"];
const order = (i: Importance) => ORDER.indexOf(i);

/** Layer the AI's list (unless the word list alone is chosen), your additions, removals and weight changes. */
function finish(ks: Keyword[], kw: JobKw | undefined, method: KwMethod): Keyword[] {
  const k = kw ?? emptyKw();
  if (method !== "wordlist" && k.ai?.length) ks = mergeKeywords(ks, k.ai);
  ks = mergeKeywords(ks, k.added);
  const removed = new Set(k.removed.map((r) => r.toLowerCase()));
  return ks.filter((x) => !removed.has(x.term.toLowerCase())).map((x) => ({ ...x, importance: k.importance[x.term] ?? x.importance }))
    .sort((a, b) => order(a.importance) - order(b.importance) || b.share - a.share || b.count - a.count);
}

/** What the job's keyword grid shows. Jobs without a description have none. */
export function jobKeywords(j: KwJob, method: KwMethod = "both"): Keyword[] {
  if (!hasJd(j)) return [];
  return finish(buildJobBank(j.jd!), j.kw, method);
}

/** One list for several jobs (your target roles): weighted by how many of them ask for each word. */
export function rolesKeywords(jobs: KwJob[], o: { mustHavePct: number; method?: KwMethod }): Keyword[] {
  const js = jobs.filter(hasJd);
  if (js.length <= 1) return js.length ? jobKeywords(js[0], o.method) : [];
  let ks = buildBank(js.map((j) => j.jd!), { mustHavePct: o.mustHavePct, max: 200 });
  for (const j of js) {
    if (o.method !== "wordlist" && j.kw?.ai?.length) ks = mergeKeywords(ks, j.kw.ai);
    if (j.kw?.added.length) ks = mergeKeywords(ks, j.kw.added);
  }
  // a word is dropped only when you removed it from every one of these jobs
  const removedEverywhere = (t: string) => js.every((j) => j.kw?.removed.some((r) => r.toLowerCase() === t.toLowerCase()));
  return ks.filter((k) => !removedEverywhere(k.term)).sort((a, b) => order(a.importance) - order(b.importance) || b.share - a.share || b.count - a.count);
}

// State ids that end a job or are past interviews (req8 defaults and the old stage ids), and those that are interviews.
const DONE_STAGES = new Set(["offer", "accepted", "closed", "rejected", "withdrawn", "ghosted"]);
const LOOP_STAGES = new Set(["interview", "interviewing", "screen", "oa"]);

/**
 * A job counts as a target role while an interview is lined up: a date today or later, or an interview state. `group`
 * (from the user's states) also counts custom states: "active" ones are in process, "won" and "closed" ones are over.
 */
export function isTargetRole(j: { deleted?: number; stage?: string; interviewAt?: string }, today: string, group?: (stage: string) => string | undefined): boolean {
  if (j.deleted) return false;
  const g = j.stage ? group?.(j.stage) : undefined;
  if (g === "won" || g === "closed" || (!g && DONE_STAGES.has(j.stage ?? ""))) return false;
  return (!!j.interviewAt && j.interviewAt >= today) || LOOP_STAGES.has(j.stage ?? "") || g === "active";
}
