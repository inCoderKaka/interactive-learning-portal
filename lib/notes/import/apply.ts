// What an import changes besides the notes it writes, worked out before anything is touched, and how it is taken back.
//   questions you've solved      count as completed, not as revised, and come up for review a few a day
//   lessons they show you know   count as completed too, and stay in the plan as short refreshers
//   what an earlier import wrote is replaced, unless you've changed it since or this document doesn't hold it
// Pure: the store and the cloud are the caller's.
import type { Note, Problem, Progress } from "@/lib/types";
import { knownLessons, type Chapter, type Lesson } from "../../known.ts";
import { addDays } from "../../srs.ts";
import { fromNotes } from "../../stage.ts";
import type { Question } from "./sort.ts";

export interface Before { progress: Record<string, Progress | null>; notes: Record<string, Note>; custom: Problem[] }
/** the record of one import: enough to take it back on any device */
export interface ImportLog {
  id: string; name: string; at: number; /** taken back on */ undone?: number;
  notes: string[]; /** the updated stamp every progress row was given: rows changed since are yours and stay */ stamp: number;
  before: Before; /** what it changed them to, so that it can also be put back */ after: { progress: Record<string, Progress>; custom: Problem[] };
  said: { notes: number; questions: number; lessons: number; mistakes: number; general: number; replaced: number; kept: number };
}
export interface Changes { progress: Record<string, Progress>; dropNotes: string[]; keptNotes: string[]; custom: Problem[]; before: Before; added: Problem[]; lessons: string[] }

const squash = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
/** Is every line of an old note in this document too? Then nothing goes missing when it is replaced */
export function holder(text: string) { const line = (l: string) => squash(l.replace(/^\[image\d+\].*$/, "")), lines = new Set(text.split("\n").map(line)), all = squash(text); return (body: string) => body.split("\n").every((l) => { const t = line(l); return t.length < 3 || lines.has(t) || all.includes(t); }); }

export function changesOf(o: {
  questions: Question[]; noted: Set<string>; docText: string; replace: boolean;
  progress: Record<string, Progress>; notes: Record<string, Note>; custom: Problem[];
  pageOf: (id: string) => string | null; lessons: Lesson[]; chapters: Chapter[]; titles: (q: Question) => Partial<Problem>;
  now: number; today: string; /** study days left in the plan */ days: number; /** questions with a mistake come up first */ slipped: Set<string>;
}): Changes {
  const before: Before = { progress: {}, notes: {}, custom: [] }, progress: Record<string, Progress> = {}, solvedQ = o.questions.filter((q) => q.solved), lessons: string[] = [];
  const set = (id: string, p: Progress) => { before.progress[id] = o.progress[id] ?? null; progress[id] = p; };
  // completed, not revised. What you've really worked on here keeps its own record
  const mine = solvedQ.filter((q) => { const p = o.progress[q.key]; return !p || p.status === "todo" || fromNotes(p) && !p.revisedOn; }).sort((a, b) => +o.slipped.has(b.key) - +o.slipped.has(a.key));
  const perDay = Math.max(4, Math.ceil(mine.length / Math.max(1, Math.floor(o.days * 0.7))));
  // neighbours in the document share a pattern: deal them out so that one day's reviews are mixed
  const wide = Math.ceil(mine.length / perDay), dealt = mine.map((q, i) => ({ q, day: o.slipped.has(q.key) ? Math.floor(i / perDay) : i % Math.max(1, wide) })).sort((a, b) => a.day - b.day);
  dealt.forEach(({ q }, i) => set(q.key, { status: "done", from: "notes", revisedOn: null, doneOn: o.progress[q.key]?.doneOn ?? o.today, due: addDays(o.today, 1 + Math.floor(i / perDay)), ivl: 1, ease: 2.3, reps: 1, updated: o.now }));
  const solved = new Map<string, number>(); for (const q of solvedQ) { const pg = o.pageOf(q.key); if (pg) solved.set(pg, (solved.get(pg) ?? 0) + 1); }
  for (const id of knownLessons(o.lessons, o.chapters, solved, o.noted)) { const p = o.progress[`t-${id}`]; if (p && p.status === "done") continue; lessons.push(id); set(`t-${id}`, { ...(p?.score !== undefined ? { score: p.score } : {}), status: "done", from: "notes", revisedOn: null, doneOn: o.today, updated: o.now }); }
  // a copy an earlier import made under a name of its own, for a question this document files elsewhere: it goes, if this holds its whole note
  const held = holder(o.docText), askedIds = new Set(o.questions.map((q) => q.key)), stale = new Set(!o.replace ? [] : o.custom.filter((p) => { const row = o.progress[p.id], body = o.notes[p.id]?.body.trim(); return p.custom && !askedIds.has(p.id) && !!body && held(body) && (!row || (fromNotes(row) && !row.revisedOn)); }).map((p) => p.id));
  for (const id of stale) if (o.progress[id]) set(id, { status: "todo", updated: o.now });
  // questions without a page here get one, from the document; the ones that do have one lose the copy an earlier import made
  const asked = new Map(o.questions.map((q) => [q.key, q])), have = new Set(o.custom.map((p) => p.id)), added: Problem[] = [];
  const custom = o.custom.filter((p) => { const twin = stale.has(p.id) || (o.replace && p.custom && asked.get(p.id)?.id); if (twin) before.custom.push(p); return !twin; });
  for (const q of o.questions) if (!q.id && !have.has(q.key)) { const p = { id: q.key, lc: q.lc, title: q.title, topic: "graph-traversal", diff: "M", tier: 3, custom: true as const, statement: q.url ? `From your notes. The original: ${q.url}` : "From your notes.", approaches: [], clarify: [], twists: [], followUps: [], hints: [], ...o.titles(q) } as Problem; custom.push(p); added.push(p); }
  // notes an earlier import wrote under questions: replaced only where this document holds every line of them
  const dropNotes: string[] = [], keptNotes: string[] = [];
  if (o.replace) { for (const [id, n] of Object.entries(o.notes)) { if (stale.has(id)) { before.notes[id] = n; dropNotes.push(id); continue; } if (!n.body.trim() || !asked.has(id) || (n.body.length < 200 && !fromNotes(o.progress[id]))) continue; if (held(n.body)) { before.notes[id] = n; dropNotes.push(id); } else keptNotes.push(id); } }
  return { progress, dropNotes, keptNotes, custom, before, added, lessons };
}

/** Taking an import back: every row goes back to what it was, except the ones you've worked on since */
export function undoOf(log: ImportLog, now: { progress: Record<string, Progress>; notes: Record<string, Note>; custom: Problem[] }, at: number) {
  const progress: Record<string, Progress | null> = {}, notes: Record<string, Note> = {};
  for (const [id, p] of Object.entries(log.before.progress)) if (now.progress[id]?.updated === log.stamp) progress[id] = p && { ...p, updated: at };
  for (const [id, n] of Object.entries(log.before.notes)) if (!now.notes[id]?.body.trim()) notes[id] = { ...n, updated: at };
  const back = new Set(log.before.custom.map((p) => p.id)), added = new Set(log.after.custom.map((p) => p.id).filter((id) => !now.progress[id] || id in progress));
  return { progress, notes, custom: [...now.custom.filter((p) => !back.has(p.id) && !added.has(p.id)), ...log.before.custom] };
}
/** and putting it back again */
export function redoOf(log: ImportLog, now: { progress: Record<string, Progress>; notes: Record<string, Note>; custom: Problem[] }, at: number) {
  const progress: Record<string, Progress> = {}, notes: Record<string, Note> = {}, gone = new Set(log.before.custom.map((p) => p.id)), have = new Set(now.custom.map((p) => p.id));
  for (const [id, p] of Object.entries(log.after.progress)) { const cur = now.progress[id], was = log.before.progress[id]; if (!cur || cur.status === "todo" || cur.updated === log.undone || (was && cur.updated === was.updated)) progress[id] = { ...p, updated: at }; }
  for (const id of Object.keys(log.before.notes)) if (now.notes[id]?.body === log.before.notes[id].body) notes[id] = { body: "", updated: at };
  return { progress, notes, custom: [...now.custom.filter((p) => !gone.has(p.id)), ...log.after.custom.filter((p) => !have.has(p.id))] };
}
