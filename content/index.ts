import type { Area, Design, Item, Problem, Ref, Tier, Topic } from "@/lib/types";
import { COMPANY_PROBLEMS as COMPANY_RAW } from "./companies/problems";
import { PREP_EXTRA } from "./prep-extra";
import { topics1, problems1 } from "./dsa1";
import { topics2, problems2 } from "./dsa2";
import { topics3, problems3 } from "./dsa3";
import { hldTopics } from "./hld-concepts";
import { hldDesigns } from "./hld-problems";
import { applyDesignPatches } from "./designs";
import { lldTopics, lldDesigns } from "./lld";
import { craftTopics, behavioralPrompts } from "./craft";
import { dsaExtra, dsaNewTopics } from "./extra-dsa";
import { designExtra, designNewTopics } from "./extra-design";
import { extraDesigns, extraProblems } from "./extra-exercises";
import { DESIGN_REFS, LC, PROBLEM_VIDEO, TOPIC_REFS } from "./refs";
import { REF_DROP, REF_HOMES } from "./ref-homes";
import type { Extra } from "./h";
import { CARDS } from "./cards";
import { AI_REFS, aiDesigns, aiTopics } from "./ai";
import { OUTLINE, CHAPTER_OF } from "./outline";
import { HLD_OVERVIEWS } from "./deep/hld/overviews";
import { LLD_OVERVIEWS } from "./deep/lld/overviews";
import { AI_OVERVIEWS } from "./deep/ai/overviews";
import { CRAFT_OVERVIEWS } from "./deep/craft/overviews";

const OVERVIEWS: Record<string, string> = { ...HLD_OVERVIEWS, ...LLD_OVERVIEWS, ...AI_OVERVIEWS, ...CRAFT_OVERVIEWS };
import DEEP_META from "./deep/meta.json";
import LC_EXTRA from "./lc-extra.json";

type Meta = { file: string; blurb: string; problems?: number[]; prereq?: string[]; widgets?: string[] };
const META = DEEP_META as Record<string, Meta>;
/** A chapter whose subtopic pages are written: its own page is a folder overview, not a lesson of its own. */
const hasPages = (chapter: string) => (OUTLINE[chapter] ?? []).some(([id]) => !!META[id]);

export const AREAS: { id: Area; name: string; short: string; tag: string; color: string }[] = [
  { id: "dsa", name: "Data Structures & Algorithms", short: "DSA", tag: "Coding rounds", color: "var(--color-dsa)" },
  { id: "hld", name: "System Design (HLD)", short: "HLD", tag: "Design round", color: "var(--color-hld)" },
  { id: "lld", name: "Object-Oriented Design (LLD)", short: "LLD", tag: "Design & code quality", color: "var(--color-lld)" },
  { id: "craft", name: "Interview Craft", short: "Craft", tag: "Loop, bias, behavioural", color: "var(--color-craft)" },
  { id: "ai", name: "AI & Large Language Models", short: "AI", tag: "LLMs, RAG, agents, MCP", color: "var(--color-ai)" },
];
export const areaOf = (id: Area) => AREAS.find((a) => a.id === id)!;

const EXTRA: Record<string, Extra> = { ...dsaExtra, ...designExtra };

function withExtra(t: Topic): Topic {
  if (OVERVIEWS[t.id]) return { ...t, lesson: OVERVIEWS[t.id], prereq: [...new Set([...(t.prereq ?? []), ...(EXTRA[t.id]?.pre ?? [])])] };
  const x = EXTRA[t.id];
  if (!x) return t;
  return {
    ...t,
    // folder pages keep a short overview: the depth lives on their subtopic pages
    lesson: x.deep && !hasPages(t.id) ? `${t.lesson}\n\n## Variations, depth and bar raisers\n\n${x.deep}` : t.lesson,
    prereq: [...new Set([...(t.prereq ?? []), ...(x.pre ?? [])])],
  };
}

function assemble(): Topic[] {
  const out = [...topics1, ...topics2, ...topics3, ...hldTopics, ...lldTopics, ...craftTopics, ...aiTopics];
  for (const { after, topic } of [...dsaNewTopics, ...designNewTopics]) {
    const i = out.findIndex((t) => t.id === after);
    out.splice(i < 0 ? out.length : i + 1, 0, topic);
  }
  return out.map(withExtra).map((t) => ({ ...t, cards: CARDS[t.id] ?? [], refs: chapterRefs(t.id) }));
}

/** A chapter's own references: wrong ones dropped, technique-specific ones moved to their page (ref-homes.ts). */
function chapterRefs(id: string): Ref[] | undefined {
  const all = (TOPIC_REFS[id] ?? AI_REFS[id])?.filter((r) => !REF_DROP.has(r.title));
  const keep = all?.filter((r) => !REF_HOMES[id]?.[r.title]);
  return keep?.length ? keep : undefined;
}
/** References moved from a chapter onto one of its pages, keyed by page id. */
const MOVED_REFS = new Map<string, Ref[]>();
for (const [ch, homes] of Object.entries(REF_HOMES))
  for (const r of TOPIC_REFS[ch] ?? AI_REFS[ch] ?? []) { const to = homes[r.title]; if (to) MOVED_REFS.set(to, [...(MOVED_REFS.get(to) ?? []), r]); }

/** Chapters: the original topics. Galaxy, progress and catalogs work on these. */
export const TOPICS: Topic[] = assemble();

/** Subtopic pages, in outline order, for every subtopic whose body is written. */
export const SUBTOPICS: Topic[] = TOPICS.flatMap((ch) =>
  (OUTLINE[ch.id] ?? []).flatMap(([id, title, tier, est]) => {
    const d = META[id];
    if (!d) return [];
    // the body (lesson, revise sheet, doubts, quiz…) loads on demand: see lib/deep.ts
    const t: Topic = {
      id, area: ch.area, title, tier, est, chapter: ch.id, deepFile: d.file,
      blurb: d.blurb, signals: [], lesson: "", revise: "", doubts: [], pitfalls: [], quiz: [],
      widgets: d.widgets, prereq: d.prereq, featured: d.problems, cards: [], refs: MOVED_REFS.get(id),
    };
    return [t];
  }),
);
/** Written subtopics of each chapter. */
export const subsOf = (chapter: string) => SUBTOPICS.filter((s) => s.chapter === chapter);
/** Reading order of every page (chapter overview, then its subtopics), used for previous / next. */
export const PAGE_ORDER: Topic[] = TOPICS.flatMap((ch) => [ch, ...subsOf(ch.id)]);
const topicIds = new Set(TOPICS.map((t) => t.id));
/** Direct LeetCode link when the slug is known, otherwise a search by number (imported problems). */
export function lcLink(lc: number): { url: string; premium: boolean } {
  const hit = LC[lc];
  return hit ? { url: `https://leetcode.com/problems/${hit[0]}/`, premium: !!hit[1] } : { url: `https://leetcode.com/problemset/?search=${lc}`, premium: false };
}

function withLinks(p: Problem): Problem {
  if (!p.lc) return p;
  const v = PROBLEM_VIDEO[p.lc];
  return { ...p, ...lcLink(p.lc), video: v && { kind: "video", title: `${p.title}: walkthrough`, by: v[1], url: `https://www.youtube.com/watch?v=${v[0]}`, yt: v[0] } };
}

/** Which subtopic a LeetCode problem is featured on: written bodies first, then the video pipeline's placement. */
const PLACED = new Map((LC_EXTRA as [number, string, string, string, number, string][]).map((r) => [r[0], r[5]]));
const RAW_PROBLEMS = [...problems1, ...problems2, ...problems3, ...extraProblems];
const CURATED_CHAPTER = new Map(RAW_PROBLEMS.filter((p) => p.lc).map((p) => [p.lc!, p.topic]));
const homeChapter = (lc: number) => { const pl = PLACED.get(lc); return CURATED_CHAPTER.get(lc) ?? (pl ? CHAPTER_OF[pl] ?? pl : undefined); };
// a page claims a problem only within the problem's own chapter; mentions elsewhere do not move it
const FEATURED = new Map<number, string>();
for (const [id, d] of Object.entries(DEEP_META as Record<string, { problems?: number[] }>)) for (const n of d.problems ?? []) if (!FEATURED.has(n) && homeChapter(n) === CHAPTER_OF[id]) FEATURED.set(n, id);
function subOf(p: Problem): string | undefined {
  if (!p.lc) return undefined;
  const s = FEATURED.get(p.lc) ?? PLACED.get(p.lc);
  return s && CHAPTER_OF[s] === p.topic ? s : undefined;
}

export const PROBLEMS: Problem[] = RAW_PROBLEMS.map(withLinks).map((p) => ({ ...p, sub: subOf(p) }));
const CORE_IDS = new Set(PROBLEMS.map((p) => p.id));

/**
 * Video-backed LeetCode pages for every problem a tracked channel has solved that the curated set lacks.
 * Outside the plan until started. The statement is not copied: the page links to LeetCode.
 */
const curated = new Set(PROBLEMS.map((p) => p.lc));
const EXTRA_ROWS = [...(LC_EXTRA as [number, string, string, "E" | "M" | "H", number, string][]).map((r) => [...r, false] as const), ...PREP_EXTRA.filter((r) => !(LC_EXTRA as [number][]).some((x) => x[0] === r[0])).map((r) => [...r, true] as const)];
export const EXTRA_PROBLEMS: Problem[] = EXTRA_ROWS.flatMap(([lc, slug, title, diff, premium, home, prep]) => {
  if (curated.has(lc)) return [];
  const sub = FEATURED.get(lc) ?? home;
  const chapter = CHAPTER_OF[sub] ?? (topicIds.has(sub) ? sub : undefined);
  if (!chapter) return [];
  return [{
    id: `p-${lc}`, topic: chapter, sub: CHAPTER_OF[sub] ? sub : undefined, title, lc, diff, tier: 3 as const, extra: true, slug, ...(prep ? { prep: true } : {}),
    statement: "", approaches: [], clarify: [], twists: [], followUps: [], hints: [],
    url: `https://leetcode.com/problems/${slug}/`, premium: !!premium,
  } satisfies Problem];
});
export const DESIGNS: Design[] = applyDesignPatches([...hldDesigns, ...lldDesigns, ...behavioralPrompts, ...extraDesigns, ...aiDesigns].map((d) => ({ ...d, refs: DESIGN_REFS[d.id] })));

export const topicById = new Map([...TOPICS, ...SUBTOPICS].map((t) => [t.id, t]));
/** Coding problems reported at companies that had no page here (content/companies/problems.ts): outside the plan until started. */
export const COMPANY_PROBLEMS: Problem[] = COMPANY_RAW;
export const problemById = new Map([...PROBLEMS, ...EXTRA_PROBLEMS, ...COMPANY_PROBLEMS].map((p) => [p.id, p]));
export const designById = new Map(DESIGNS.map((d) => [d.id, d]));

const DIFF_MIN = { E: 20, M: 35, H: 50 } as const;

export function problemItem(p: Problem): Item {
  return { id: p.id, kind: "problem", area: "dsa", topic: p.topic, title: p.title, tier: p.tier, est: DIFF_MIN[p.diff], href: `/problem/${p.id}`, page: p.sub ?? p.topic };
}

/** Curriculum order: each chapter, its subtopic pages, then its problems / designs. Extra problems join once started. */
/**
 * Interview checkpoints (lib/interviews.ts has the full model; kept here too to avoid an import cycle): a design
 * question with prerequisites unlocks after its last prerequisite page in course order. That page gets a checkpoint
 * plan item ("pick one unlocked question and do a mock"); the questions themselves are optional items.
 */
const COURSE_ORDER = TOPICS.flatMap((t) => { const subs = subsOf(t.id); return subs.length ? subs.map((s) => s.id) : [t.id]; });
const COURSE_POS = new Map(COURSE_ORDER.map((p, i) => [p, i]));
const CHECKPOINT_AREAS = new Set<Area>(["hld", "lld", "ai"]);
const unlockAt = (d: Design) => (CHECKPOINT_AREAS.has(d.area) && d.prereqs?.length && !d.extra ? [...d.prereqs].sort((a, b) => (COURSE_POS.get(a) ?? -1) - (COURSE_POS.get(b) ?? -1)).at(-1) : undefined);
const tierOfPage = (id: string) => (SUBTOPICS.find((s) => s.id === id) ?? TOPICS.find((t) => t.id === id))?.tier ?? 2;

/**
 * One checkpoint per chapter (not per page): it sits after the chapter's last page that unlocks a question and offers
 * every question unlocked inside that chapter. lib/interviews.ts builds its model from this list.
 */
export interface CheckpointGroup { page: string; chapter: string; area: Area; opens: string[] }
export const CHECKPOINT_GROUPS: CheckpointGroup[] = (() => {
  const by = new Map<string, Design[]>();
  for (const d of DESIGNS) { const p = unlockAt(d); if (!p) continue; const ch = CHAPTER_OF[p] ?? p; by.set(ch, [...(by.get(ch) ?? []), d]); }
  return [...by].map(([chapter, ds]) => {
    const page = ds.map((d) => unlockAt(d)!).sort((a, b) => (COURSE_POS.get(a) ?? -1) - (COURSE_POS.get(b) ?? -1)).at(-1)!;
    return { page, chapter, area: ds[0].area, opens: ds.map((d) => d.id) };
  }).sort((a, b) => (COURSE_POS.get(a.page) ?? -1) - (COURSE_POS.get(b.page) ?? -1));
})();
const CK_AT = new Map(CHECKPOINT_GROUPS.map((g) => [g.page, g]));

/** `custom` problems may also have a page here (imported before the page existed): the page wins, so nothing is counted twice. */
export function buildItems(custom: Problem[] = [], started: Problem[] = []): Item[] {
  const out: Item[] = [], have = new Set([...PROBLEMS, ...started].map((p) => p.id));
  started = started.filter((p) => !CORE_IDS.has(p.id)); custom = custom.filter((p) => !have.has(p.id));
  const afterPage = (page: string, chapter: string, area: Area) => {
    const g = CK_AT.get(page);
    if (!g) return;
    const ds = g.opens.map((id) => DESIGNS.find((d) => d.id === id)!);
    const tier = Math.max(...ds.flatMap((d) => d.prereqs!.map(tierOfPage))) as Tier;
    const title = TOPICS.find((t) => t.id === g.chapter)?.title ?? chapter;
    out.push({ id: `ck-${page}`, kind: "checkpoint", area, topic: chapter, title: `Mock interview: ${title} (pick 1 of ${ds.length})`, tier, est: 60, href: `/interviews?at=${page}` });
    for (const d of ds) out.push({ id: d.id, kind: "design", area: d.area, topic: chapter, title: d.title, tier: d.tier, est: d.est, href: `/design/${d.id}`, optional: true });
  };
  for (const t of TOPICS) {
    const subs = subsOf(t.id);
    // a folder page is an overview of its pages: reachable and searchable, but not a plan, review or progress item
    out.push({ id: `t-${t.id}`, kind: "topic", area: t.area, topic: t.id, title: t.title, tier: t.tier, est: t.est, href: `/learn/${t.id}`, ...(subs.length ? { overview: true, optional: true } : {}) });
    if (!subs.length) afterPage(t.id, t.id, t.area);
    for (const s of subs) { out.push({ id: `t-${s.id}`, kind: "topic", area: s.area, topic: t.id, title: s.title, tier: s.tier, est: s.est, href: `/learn/${s.id}` }); afterPage(s.id, t.id, s.area); }
    for (const p of started) if (p.topic === t.id) out.push(problemItem(p));
    for (const p of PROBLEMS) if (p.topic === t.id) out.push(problemItem(p));
    for (const p of custom) if (p.topic === t.id) out.push(problemItem(p));
    for (const d of DESIGNS) if (d.topic === t.id && !unlockAt(d)) out.push({ id: d.id, kind: "design", area: d.area, topic: t.id, title: d.title, tier: d.tier, est: d.est, href: `/design/${d.id}`, ...(d.extra ? { optional: true } : {}) });
  }
  return out;
}

/** Items that count toward totals and progress: no folder overviews, no optional extras. */
export const counts = (i: Item) => !i.optional && !i.overview;
/** Minutes of reading in a chapter: its pages, or the chapter itself when it has none. */
export const chapterMinutes = (id: string) => { const s = subsOf(id); return s.length ? s.reduce((n, x) => n + x.est, 0) : (topicById.get(id)?.est ?? 0); };

export const ITEMS = buildItems();
export const itemById = new Map(ITEMS.map((i) => [i.id, i]));

export const lcIndex = new Map(PROBLEMS.filter((p) => p.lc).map((p) => [p.lc!, p]));
