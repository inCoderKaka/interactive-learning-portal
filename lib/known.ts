// What your notes show you already know, and the order the plan takes because of it. Pure, so it can be tested.
//   knownLessons  which lessons an import counts as completed
//   studyOrder    the plan's order for someone who doesn't start from zero: no fresh start at the basics, but easy and
//                 interesting things first, each lesson you know as a short refresher right before the problems that build on it
import type { Item, Progress } from "./types";
import { fromNotes } from "./stage.ts";

export interface Lesson { id: string; chapter: string; tier: number }
export interface Chapter { id: string; prereq?: string[] }
/** solved problems on one page that show you know its lesson, and solved problems in a chapter that show you know its groundwork */
export const PAGE_SOLVED = 2, CHAPTER_SOLVED = 5;

/** Lessons to count as completed. `solved`: page or chapter → how many of its problems you've solved; `noted`: pages you wrote about. */
export function knownLessons(lessons: Lesson[], chapters: Chapter[], solved: Map<string, number>, noted: Set<string>): string[] {
  const byId = new Map(chapters.map((c) => [c.id, c])), inChapter = new Map<string, number>();
  for (const l of lessons) inChapter.set(l.chapter, (inChapter.get(l.chapter) ?? 0) + (solved.get(l.id) ?? 0));
  for (const c of chapters) if (!lessons.some((l) => l.id === c.id)) inChapter.set(c.id, (inChapter.get(c.id) ?? 0) + (solved.get(c.id) ?? 0));
  const strong = new Set([...inChapter].filter(([, n]) => n >= CHAPTER_SOLVED).map(([c]) => c)), base = new Set<string>();
  const down = (c: string) => { for (const p of byId.get(c)?.prereq ?? []) if (byId.has(p) && !base.has(p)) { base.add(p); down(p); } };
  strong.forEach(down); // nobody solves graph problems without knowing arrays: what a chapter builds on is known too
  return lessons.filter((l) => { const n = solved.get(l.id) ?? 0; return noted.has(l.id) || n >= PAGE_SOLVED || (n > 0 && strong.has(l.chapter)) || (l.tier === 1 && base.has(l.chapter)); }).map((l) => l.id);
}

/** the groundwork: right to know, dull to start with */
const BASICS = new Set(["complexity", "arrays-hashing", "sorting"]);
/** chapters that feel like puzzles from the first problem */
const PUZZLES = new Set(["sliding-window", "binary-search", "graph-traversal", "heap", "union-find", "backtracking", "tries", "stack", "greedy", "design-ds", "game-theory"]);
const EASY = 20, MEDIUM = 35; // minutes, which is how a problem's difficulty reaches the plan

/** Curriculum order, unless notes show the learner is past the start in an area. */
export function studyOrder(items: Item[], progress: Record<string, Progress>): Item[] {
  const past = new Set(items.filter((i) => i.kind === "topic" && fromNotes(progress[i.id])).map((i) => i.area));
  if (!past.size) return items;
  const mine = items.filter((i) => past.has(i.area)), known = (id: string) => progress[`t-${id}`]?.status === "done", place = new Map(mine.map((i, k) => [i.id, k / mine.length]));
  // a lesson and the problems on its page belong together: first the lesson with what is easy, later what is hard
  const groups = new Map<string, Item[]>(), add = (k: string, i: Item) => { const l = groups.get(k); if (l) l.push(i); else groups.set(k, [i]); };
  for (const i of mine) { const page = i.kind === "topic" ? i.id.slice(2) : i.page ?? i.topic; add(`${page}|${i.kind !== "topic" && i.est > MEDIUM ? "hard" : "easy"}`, i); }
  const at = new Map<string, number>(), floor = new Map<string, number>();
  for (const [k, l] of groups) {
    const [page, part] = k.split("|"), chapter = l[0].topic, isKnown = known(page), open = l.some((i) => i.kind !== "topic" && progress[i.id]?.status !== "done");
    let v = (isKnown ? 0 : 1) + (Math.min(...l.map((i) => i.tier)) - 1) * 0.5 + place.get(l[0].id)! * 0.8;
    if (PUZZLES.has(chapter)) v -= 0.3;
    if (BASICS.has(chapter)) v += 1.2;
    if (isKnown && part === "easy" && !open) v += 0.7; // nothing builds on it yet: no hurry
    if (part === "hard") v = Math.max(v, (at.get(`${page}|easy`) ?? v)) + 1.4;
    else if (!isKnown) { v = Math.max(v, floor.get(chapter) ?? 0); floor.set(chapter, v); } // new lessons keep their order inside a chapter
    at.set(k, v);
  }
  const rank = (i: Item) => (i.kind === "topic" ? 0 : i.est <= EASY ? 1 : i.est <= MEDIUM ? 2 : 3);
  const sorted = [...groups].sort((a, b) => at.get(a[0])! - at.get(b[0])!).flatMap(([, l]) => [...l].sort((a, b) => rank(a) - rank(b)));
  // a lesson you know with nothing left to solve on it is only a refresher: spread those out, so that no day is a pile of them
  const low = new Map<string, number>(); for (const i of mine) if (i.kind !== "topic") low.set(i.topic, Math.min(low.get(i.topic) ?? 3, i.tier));
  const tier = (i: Item) => (i.kind === "topic" ? Math.min(i.tier, low.get(i.topic) ?? i.tier) : i.tier), busy = new Set(mine.filter((i) => i.kind !== "topic" && progress[i.id]?.status !== "done").map((i) => i.page ?? i.topic));
  const lone = (i: Item) => i.kind === "topic" && fromNotes(progress[i.id]) && !busy.has(i.id.slice(2)), out: Item[] = [];
  for (const t of [1, 2, 3]) {
    const l = sorted.filter((i) => tier(i) === t), some = l.filter(lone), rest = l.filter((i) => !lone(i)), gone = rest.filter((i) => progress[i.id]?.status === "done" && i.kind !== "topic"), way = rest.filter((i) => !gone.includes(i));
    out.push(...gone); let j = 0; way.forEach((i, n) => { out.push(i); while (j < some.length && (j + 1) / (some.length + 1) <= (n + 1) / way.length) out.push(some[j++]); }); out.push(...some.slice(j));
  }
  let k = 0; return items.map((i) => (past.has(i.area) ? out[k++] : i));
}
