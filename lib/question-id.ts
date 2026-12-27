// A question's id and chapter. Apart from lib/bank.ts, so that keeping score doesn't load every question.
import { topicById } from "@/content";
import { hash } from "./drills";
import type { Drill } from "./types";

export type Src = "drill" | "quiz" | "recall" | "card" | "game";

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

/** Which chapter a page belongs to (a chapter is its own). */
export const chapterOf = (page: string) => topicById.get(page)?.chapter ?? page;
