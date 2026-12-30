// How well what you have fits a posting, fast enough for hundreds of postings at once: each resume is read for the words
// it holds once, and each posting for the words it asks for once. The numbers are the ones the job kit shows (rankResumes),
// where a must-have counts double. Pure module.
import { findTerms, type Keyword } from "../keywords/extract.ts";
import { buildJobBank } from "../keywords/job.ts";

/** a posting's keywords as they are kept with it: the word, and 1 when it is a must-have */
export type Bank = [string, 0 | 1][];
export const bankOf = (jd: string | undefined): Bank => (jd && jd.length > 40 ? buildJobBank(jd).map((k): [string, 0 | 1] => [k.term, k.importance === "must" ? 1 : 0]) : []);
export const bankFrom = (kws: Keyword[]): Bank => kws.map((k) => [k.term, k.importance === "must" ? 1 : 0]);

export interface Have { id: string; title: string; terms: Set<string> }
export const haveOf = (id: string, title: string, text: string): Have => ({ id, title, terms: new Set(findTerms(text).keys()) });

export interface Match { id: string; title: string; pct: number; has: string[]; missing: string[] }
export function matchOne(bank: Bank, h: Have): Match {
  let got = 0, all = 0; const has: string[] = [], missing: string[] = [];
  for (const [t, must] of bank) { const w = 1 + must; all += w; if (h.terms.has(t)) { got += w; has.push(t); } else missing.push(t); }
  return { id: h.id, title: h.title, pct: all ? Math.round((got / all) * 100) : 0, has, missing };
}
/** the best of what you have, or nothing when the posting names too few words to judge by */
export function bestMatch(bank: Bank | undefined, haves: Have[]): Match | undefined {
  if (!bank || bank.length < 3 || !haves.length) return undefined;
  return haves.map((h) => matchOne(bank, h)).reduce((a, b) => (b.pct > a.pct ? b : a));
}
