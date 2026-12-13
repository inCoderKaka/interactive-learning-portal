// The profile model (req6 plan §3.3 "views"): evidence grouped by facet, skill estimates at every level of the tree,
// what you've studied, and the career facets. Pure (given its inputs), so pages and other features share one answer.
import { AREAS, ITEMS, TOPICS, counts, subsOf } from "@/content";
import type { Area, Progress } from "@/lib/types";
import { estimate, under } from "./estimate";
import { facetTitle, hrefOfKey } from "./keys";
import type { Audience, Evidence, FacetMark, SkillEstimate } from "./types";

export interface SkillNode { key: string; title: string; area: Area | "interview"; est: SkillEstimate; href: string | null; mark?: FacetMark; depth: number }
export interface Studied { area: Area; name: string; done: number; total: number; minutes: number; chapters: { id: string; title: string; done: number; total: number }[] }

export interface ProfileModel {
  evidence: Evidence[];
  skill: (key: string) => SkillEstimate;
  evidenceFor: (key: string) => Evidence[];
  chapters: SkillNode[];   // every chapter with evidence, plus areas and interview kinds
  pages: SkillNode[];      // page-level nodes with evidence
  strengths: SkillNode[];
  gaps: SkillNode[];
  studied: Studied[];
  marks: Record<string, FacetMark>;
}

/** Apply your marks: forgotten evidence is dropped; nothing else changes the evidence. */
export function applyMarks(ev: Evidence[], marks: Record<string, FacetMark>): Evidence[] {
  const forgot = Object.values(marks).filter((m) => m.forgotAt);
  if (!forgot.length) return ev;
  return ev.filter((e) => !forgot.some((m) => under(m.id, e.facet) && e.at < m.forgotAt!));
}

export function buildModel(raw: Evidence[], marks: Record<string, FacetMark>, progress: Record<string, Progress>, now = Date.now()): ProfileModel {
  const evidence = applyMarks(raw, marks).sort((a, b) => b.at - a.at);
  const byFacet = new Map<string, Evidence[]>();
  for (const e of evidence) { const l = byFacet.get(e.facet); if (l) l.push(e); else byFacet.set(e.facet, [e]); }
  const cache = new Map<string, Evidence[]>();
  const evidenceFor = (key: string) => {
    let l = cache.get(key);
    if (!l) { l = []; for (const [f, es] of byFacet) if (under(key, f)) l.push(...es); l.sort((a, b) => b.at - a.at); cache.set(key, l); }
    return l;
  };
  const ests = new Map<string, SkillEstimate>();
  const skill = (key: string) => { let s = ests.get(key); if (!s) { s = estimate(evidenceFor(key), now); ests.set(key, s); } return s; };

  // every prefix of every facet key with evidence is a node
  const keys = new Set<string>();
  for (const f of byFacet.keys()) { if (!f.startsWith("skill:")) continue; const parts = f.slice(6).split("."); for (let i = 1; i <= parts.length; i++) keys.add(`skill:${parts.slice(0, i).join(".")}`); }
  const node = (key: string): SkillNode => {
    const parts = key.slice(6).split(".");
    return { key, title: facetTitle(key), area: parts[0] as Area | "interview", est: skill(key), href: hrefOfKey(key), mark: marks[key], depth: parts.length };
  };
  const all = [...keys].map(node);
  const visible = all.filter((n) => !n.mark?.hidden);
  const chapters = visible.filter((n) => n.depth <= 2);
  const pages = visible.filter((n) => n.depth === 3);
  const learn = visible.filter((n) => n.area !== "interview" && n.depth >= 2);
  // a page is left out when its chapter already makes the list
  const top = (l: SkillNode[]) => l.filter((n) => !l.some((p) => p !== n && n.key.startsWith(p.key + "."))).slice(0, 8);
  const strengths = top(learn.filter((n) => n.est.label === "strong").sort((a, b) => b.est.lo - a.est.lo));
  const gaps = top(learn.filter((n) => n.est.label === "needs-work").sort((a, b) => a.est.hi - b.est.hi));

  return { evidence, skill, evidenceFor, chapters, pages, strengths, gaps, studied: studiedOf(progress), marks };
}

/** What you've studied: counted pages done per area and chapter, and minutes spent. */
export function studiedOf(progress: Record<string, Progress>): Studied[] {
  const items = ITEMS.filter((i) => counts(i) && i.kind === "topic");
  return AREAS.map((a) => {
    const mine = items.filter((i) => i.area === a.id);
    const chapters = TOPICS.filter((t) => t.area === a.id).map((t) => {
      const ids = subsOf(t.id).length ? subsOf(t.id).map((s) => `t-${s.id}`) : [`t-${t.id}`];
      return { id: t.id, title: t.title, done: ids.filter((id) => progress[id]?.status === "done").length, total: ids.length };
    });
    const minutes = Math.round(Object.entries(progress).filter(([id]) => mine.some((i) => i.id === id)).reduce((n, [, p]) => n + (p.time ?? 0), 0) / 60);
    return { area: a.id, name: a.name, done: mine.filter((i) => progress[i.id]?.status === "done").length, total: mine.length, minutes, chapters };
  });
}

/** Default audience per family (plan §3.4.3): learning results can go to the AI coach; nothing is shared by default. */
export function audienceOf(key: string, marks: Record<string, FacetMark>): Audience {
  const m = marks[key]?.audience;
  if (m) return m;
  if (key.startsWith("skill:") || key.startsWith("mistake:")) return "coach";
  return "private";
}
