// What an import knows about the portal: its questions, by number or by title, and its lesson pages. The full syllabus is
// only loaded with the import screens.
import { SUBTOPICS, TOPICS, problemById, subsOf, topicById } from "@/content";
import { SIGNATURES } from "@/content/mistakes";
import type { Chapter, Lesson } from "@/lib/known";
import type { ImportEnv } from "./pipeline";

const key = (t: string) => t.toLowerCase().replace(/\bnumber\b/g, "no").replace(/\bii\b/g, "2").replace(/\biii\b/g, "3").replace(/\b(the|a|an|of|in|to|and|with)\b/g, "").replace(/[^a-z0-9]/g, "");
const slugOf = (u?: string) => u?.match(/problems\/([a-z0-9-]+)/i)?.[1]?.replace(/-/g, " ");
let titles: Map<string, string> | null = null;
export const find: NonNullable<ImportEnv["find"]> = ({ lc, title, url }) => {
  titles ??= new Map([...problemById.values()].filter((p) => p.lc && !p.company).map((p) => [key(p.title), p.id]));
  const id = lc && problemById.has(`p-${lc}`) ? `p-${lc}` : lc ? undefined : titles.get(key(slugOf(url) ?? title)) ?? titles.get(key(title)), p = id ? problemById.get(id) : undefined;
  return p && { id: p.id, title: p.title };
};
export const pageOf = (id: string) => { const p = problemById.get(id); return p ? p.sub ?? p.topic : null; };
export const PAGES = [...TOPICS.filter((t) => !subsOf(t.id).length), ...SUBTOPICS].map((t) => ({ id: t.id, area: t.area, title: t.title, chapter: t.chapter ? topicById.get(t.chapter)?.title ?? t.title : t.title }));
export const LESSONS: Lesson[] = PAGES.map((p) => { const t = topicById.get(p.id)!; return { id: t.id, chapter: t.chapter ?? t.id, tier: t.tier }; });
export const CHAPTERS: Chapter[] = TOPICS.map((t) => ({ id: t.id, prereq: t.prereq }));
export const KNOWN_MISTAKES = SIGNATURES.filter((s) => s.area === "dsa").map((s) => ({ id: s.id, area: s.area, name: s.name }));
