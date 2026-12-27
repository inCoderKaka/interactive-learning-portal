/**
 * The play bank (req4 #20): every playable question of a chapter, gathered from content that already exists.
 *
 *   drill   the hand-written quick-play drills (content/drills), keyed by chapter
 *   quiz    the chapter's and every page's multiple-choice quiz questions, as "pick" drills
 *   recall  every "? prompt :: answer" line of the pages' revise sheets, as self-graded "recall" drills
 *   card    the chapter's flashcards, as "recall" drills
 *   game    themed-game items that belong to a page of the chapter (Big-O snippets, numbers, company trivia,
 *           pattern-spotter problems)
 *
 * Questions get a stable id from their page and their content, so progress (mistakes, mastery, "seen") survives
 * reordering. Page bodies load on demand (content/deep), so a chapter's full bank is async; `eagerBank` is the part
 * already in the bundle. Auto-graded kinds (everything except recall) are the only ones used where a score is compared
 * with someone else's: boss fights, the leaderboard and friend challenges.
 */
import { DRILLS } from "@/content/drills";
import { BIGO } from "@/content/games/bigo";
import { NUMBERS } from "@/content/games/numbers";
import { TRIVIA } from "@/content/games/trivia";
import { subsOf, topicById } from "@/content";
import type { Deep } from "@/content/deep/types";
import { DEEP_FILES } from "@/content/deep/files";
import { hash } from "./drills";
import { focusText, type Focus } from "./focus";
import { patternDrills } from "./games";
import type { Card, Drill, Quiz } from "./types";

export type Src = "drill" | "quiz" | "recall" | "card" | "game";
/** A bank question. `topic` is the page it comes from (a chapter id for chapter-level content). */
export interface Q { id: string; d: Drill; topic: string; chapter: string; src: Src }

export const SRC_LABEL: Record<Src, string> = { drill: "Drills", quiz: "Quiz questions", recall: "Recall prompts", card: "Flashcards", game: "Game rounds" };

/** Text that identifies a drill's content (not its option order). */
export function drillKey(d: Drill): string {
  switch (d.kind) {
    case "tf": return `tf|${d.s}`;
    case "pick": return `pick|${d.q}|${d.options[d.answer]}`;
    case "order": return `order|${d.q}|${d.steps.join("|")}`;
    case "match": return `match|${d.q}|${d.pairs.map((p) => p.join("=")).join("|")}`;
    case "odd": return `odd|${d.q}|${d.items[d.odd]}`;
    case "blank": return `blank|${d.text}`;
    case "bug": return `bug|${d.q}|${d.code.join("\n")}`;
    case "guess": return `guess|${d.q}`;
    case "multi": return `multi|${[...d.options].sort().join("|")}`;
    case "recall": return `recall|${d.q}`;
  }
}
export const qid = (page: string, d: Drill) => `${page}~${hash(drillKey(d)).toString(36)}`;
const mk = (d: Drill, topic: string, chapter: string, src: Src): Q => ({ id: qid(topic, d), d, topic, chapter, src });

export const quizDrill = (q: Quiz): Drill => ({ kind: "pick", q: q.q, options: q.options, answer: q.answer, why: q.why });
export const cardDrill = ([front, back]: Card): Drill => ({ kind: "recall", q: front, a: back });
const RECALL = /^\?\s+(.+?)\s+::\s+(.+)$/;
/** The "? prompt :: answer" lines of a revise sheet. */
export function recallLines(revise: string, f: Focus = null): Drill[] {
  return focusText(revise, f).split("\n").flatMap((l) => { const m = RECALL.exec(l.trim()); return m ? [{ kind: "recall", q: m[1], a: m[2] } as Drill] : []; });
}
export const autoGraded = (q: { d: Drill }) => q.d.kind !== "recall";

/** Which chapter a page belongs to (a chapter is its own). */
export const chapterOf = (page: string) => topicById.get(page)?.chapter ?? page;

/** The part of a chapter's bank that is in the bundle already: drills, chapter quiz, flashcards, game items. */
export function eagerBank(chapter: string): Q[] {
  const ch = topicById.get(chapter);
  if (!ch) return [];
  const pages = new Set([chapter, ...subsOf(chapter).map((s) => s.id)]);
  const out: Q[] = [
    ...(DRILLS[chapter] ?? []).map((d) => mk(d, chapter, chapter, "drill")),
    ...ch.quiz.map((q) => mk(quizDrill(q), chapter, chapter, "quiz")),
    ...(ch.cards ?? []).map((c) => mk(cardDrill(c), chapter, chapter, "card")),
  ];
  if (pages.has("big-o")) out.push(...BIGO.map((d) => mk(d, "big-o", chapter, "game")));
  if (pages.has("latency-numbers")) out.push(...NUMBERS.map((d) => mk(d, "latency-numbers", chapter, "game")));
  for (const [page, d] of TRIVIA) if (pages.has(page)) out.push(mk(d, page, chapter, "game"));
  for (const e of patternDrills()) if (pages.has(e.topic)) out.push(mk(e.d, e.topic, chapter, "game"));
  return dedupe(out);
}

const files = new Map<string, Promise<Record<string, Deep>>>();
const loadFile = (f: string) => { if (!files.has(f)) files.set(f, DEEP_FILES[f]()); return files.get(f)!; };

/** A chapter's whole bank: the eager part plus every page's quiz and revise-sheet recall lines. */
export async function loadBank(chapter: string, f: Focus = null): Promise<Q[]> {
  const subs = subsOf(chapter);
  const bodies = await Promise.all([...new Set(subs.map((s) => s.deepFile!).filter(Boolean))].map(loadFile));
  const all: Record<string, Deep> = Object.assign({}, ...bodies);
  const ch = topicById.get(chapter);
  const out = eagerBank(chapter);
  if (ch && !ch.deepFile && ch.revise) out.push(...recallLines(ch.revise, f).map((d) => mk(d, chapter, chapter, "recall")));
  for (const s of subs) {
    const b = all[s.id];
    if (!b) continue;
    out.push(...b.quiz.map((q) => mk(quizDrill(q), s.id, chapter, "quiz")));
    out.push(...recallLines(b.revise, f).map((d) => mk(d, s.id, chapter, "recall")));
  }
  return dedupe(out);
}

/** Banks of several chapters, in parallel. */
export const loadBanks = (chapters: string[], f: Focus = null) => Promise.all(chapters.map((c) => loadBank(c, f))).then((xs) => xs.flat());

function dedupe(qs: Q[]): Q[] {
  const seen = new Set<string>();
  return qs.filter((q) => (seen.has(q.id) ? false : (seen.add(q.id), true)));
}
