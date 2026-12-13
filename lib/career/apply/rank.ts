// Apply kit helpers (req5 C17): which resume fits a job best, and facts forms often ask for. Pure module.

import type { Fact, SectionData } from "../types.ts";
import { mentions, type Keyword } from "../keywords/extract.ts";
import { normDate } from "../identity.ts";

export interface Ranked { id: string; title: string; covered: number; total: number; pct: number; missing: string[] }

/** Rank resumes by how many of the job's keywords they contain (must-haves count double). */
export function rankResumes(docs: { id: string; title: string; text: string }[], kws: Keyword[]): Ranked[] {
  const w = (k: Keyword) => (k.importance === "must" ? 2 : 1);
  const total = kws.reduce((n, k) => n + w(k), 0);
  return docs.map((d) => {
    const hit = kws.filter((k) => mentions(d.text, k));
    const covered = hit.reduce((n, k) => n + w(k), 0);
    return { id: d.id, title: d.title, covered, total, pct: total ? Math.round((covered / total) * 100) : 0, missing: kws.filter((k) => !hit.includes(k)).map((k) => k.term) };
  }).sort((a, b) => b.pct - a.pct);
}

/** Total years of work, counting overlapping jobs once (internships included as worked). */
export function yearsOfExperience(facts: Fact[], today = new Date()): number {
  const toM = (s: string, end: boolean) => {
    const n = normDate(s);
    if (n === "present" || (!n && end)) return today.getFullYear() * 12 + today.getMonth();
    const m = n.match(/^(\d{4})(?:-(\d{2}))?$/);
    return m ? Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : end ? 11 : 0) : null;
  };
  const spans = facts.filter((f) => f.status === "active" && f.section === "experience").map((f) => { const d = f.data as SectionData["experience"]; return [toM(d.start, false), toM(d.end, true)] as const; })
    .filter((x): x is readonly [number, number] => x[0] !== null && x[1] !== null && x[1] >= x[0]).sort((a, b) => a[0] - b[0]);
  let months = 0, curS = -1, curE = -1;
  for (const [s, e] of spans) { if (s > curE) { if (curE >= 0) months += curE - curS + 1; curS = s; curE = e; } else curE = Math.max(curE, e); }
  if (curE >= 0) months += curE - curS + 1;
  return Math.round((months / 12) * 10) / 10;
}
