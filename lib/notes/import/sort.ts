// Sorting a document of your own notes without rewriting a word of it. Pure: the AI steps around it live in pipeline.ts.
//   learn the rules   every kind of heading the document uses is listed once (shapesOf); the rules say what each stands for
//   cut into pieces   the rules cut the document (piecesOf): one piece is one kind of thing about one question or one subject
//   account for all   leftOut says which blocks no note holds, whatever happened in between
import type { DocBlock, ParsedDoc } from "./doc.ts";
import { plain } from "./text.ts";

export type PieceKind = "concept" | "approach" | "attempt" | "solution" | "template" | "mistake" | "clarify" | "edge" | "experience" | "reference" | "todo" | "other";
/** in the order a question's page shows them */
export const PIECE_KINDS: { id: PieceKind; name: string; what: string }[] = [
  { id: "mistake", name: "Mistakes", what: "something that went wrong, was forgotten or missed, or that the learner tells themselves to avoid" },
  { id: "clarify", name: "Questions to ask", what: "clarifying questions to ask the interviewer" },
  { id: "edge", name: "Edge cases", what: "base cases, edge conditions, tests to run" },
  { id: "approach", name: "Approach", what: "how to solve one question: idea, intuition, steps, complexity" },
  { id: "attempt", name: "Earlier attempts", what: "code that was wrong, too slow, unfinished or a first try" },
  { id: "solution", name: "Solutions", what: "code that works" },
  { id: "concept", name: "Concepts", what: "general knowledge that is not about one question: a technique, data structure, theory, comparison, when to use what" },
  { id: "template", name: "Templates", what: "reusable code that is not one question's solution" },
  { id: "experience", name: "Interview experience", what: "what happened in an interview, how to prepare for one or behave in one" },
  { id: "todo", name: "Still to solve", what: "questions listed as not solved yet" },
  { id: "reference", name: "Links", what: "links to videos, articles or lists" },
  { id: "other", name: "Notes", what: "anything else" },
];
const KIND = new Set<string>(PIECE_KINDS.map((k) => k.id));
export const isKind = (k: unknown): k is PieceKind => typeof k === "string" && KIND.has(k);
export const kindName = (k: PieceKind | undefined) => PIECE_KINDS.find((x) => x.id === k)?.name ?? "Notes";

/** a question the document is about */
export interface Question { key: string; title: string; lc?: number; url?: string; /** its page in the portal */ id?: string; solved: boolean }
export interface Rules {
  /** heading shape → what comes under it. null: only a grouping */
  shapes: Record<string, PieceKind | null>;
  /** headings under which questions are only listed, not solved */ unsolved: string[];
  /** words in a code comment or a line that mark a mistake, on top of the usual ones */ cues: string[];
  /** in plain words, for the plan screen */ said: string[]; by: "ai" | "rule";
}
export interface Piece { id: string; kind: PieceKind; question: string | null; /** headings above it, outermost first */ path: string[]; title: string; blocks: string[]; chars: number; /** how the kind was found */ sure: boolean }

const HOSTS = /leetcode\.|geeksforgeeks\.org\/(problems|batch)|practice\.geeksforgeeks|codeforces\.com|interviewbit\.com|hackerrank\.com\/challenges|lintcode\.com|codingninjas|naukri\.com\/code360|neetcode\.io\/problems|cses\.fi|atcoder\.jp|codechef\.com|spoj\.com|algo\.monster|hellointerview/i;
const NOT_SOLVED = /not solved|to be solved|yet to solve|to[- ]?do\b|unsolved|still to (do|solve)/i;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);

/** Is this heading a question of its own? `find`: the portal's question for a number or a title */
export function questionOf(h: DocBlock, find: (o: { lc?: number; title: string; url?: string }) => { id: string; title: string } | undefined): Omit<Question, "solved"> | null {
  const raw = h.md.replace(/^#+\s*/, "").replace(/\\([_*[\]<>#\-+=!|~`.(){}&])/g, "$1").replace(/^\s*(\*\*|__)/, "");
  const link = raw.match(/^(?:\d+[.)]\s*)?\[(.+?)\]\((https?:[^)\s]+)\)/), text = (link ? link[1] : raw).replace(/\*\*|__/g, "").trim(), url = link?.[2], num = text.match(/^#?(\d{1,4})\s*[.:)]\s*(.*)$/), title = (num ? num[2] : text).replace(/\s*[[(].*$/, "").trim() || text;
  if (link ? !(HOSTS.test(url!) || num) : !num || title.length < 3) return null;
  const lc = num && (!url || /leetcode/i.test(url)) ? +num[1] : undefined, hit = find({ lc, title, url });
  if (!link && !hit) return null; // "3. Second round" is a list, not a question
  return { key: hit?.id ?? (lc ? `p-${lc}` : `p-x-${slug(title)}`), title: hit?.title ?? title, lc, url, id: hit?.id };
}

/** a heading without what makes it its own: numbers, bounds, marks */
export const shapeOf = (t: string) => t.toLowerCase().replace(/\bo\s*\([^)]*\)+/g, " ").replace(/[^\p{L}\s]/gu, " ").replace(/\s+/g, " ").trim().split(" ").slice(0, 7).join(" ");

const BUILT_IN: [RegExp, PieceKind][] = [
  [/\b(clarif\w*|questions? to ask|clarifying|(possible|follow ?up) (qs|questions?))\b/, "clarify"], [/\b(edge|base) (cases?|conditions?)|corner cases?|test ?cases\b/, "edge"],
  [/\b(mistakes?|avoid|pitfalls?|missed|forgot\w*|learnings?|watch out)\b/, "mistake"],
  [/\b(submitted|tried|my attempts?|attempts?|wrong|tle|mle|not working|very close|brute ?force|naive|worst)\b/, "attempt"],
  [/\bnot solved|to be solved|unsolved\b/, "todo"], [/\b(solutions?|soln|correct|optimal|optimi[sz]ed|working|best|after all)\b/, "solution"],
  [/\b(approach\w*|intuition|idea|observations?|thought process|explanation|time complexity|complexity)\b/, "approach"],
  [/\b(interview\w*|recruiter|hiring|behaviou?ral|googl[ey]\w*ness)\b/, "experience"], [/\b(templates?|boilerplate|snippets?)\b/, "template"], [/\b(references?|links?|resources?|videos?)\b/, "reference"],
  [/\b(when to|what is|theory|difference|vs|summary|definition|patterns?)\b/, "concept"],
];
export const guessKind = (shape: string): PieceKind | null => BUILT_IN.find(([re]) => re.test(shape))?.[1] ?? null;

export interface Shape { shape: string; n: number; level: number; example: string; /** what comes right under it */ under: string; guess: PieceKind | null; inQuestion: number }
/** Every kind of heading, most used first, for the one call that learns the rules. Questions are found without it */
export function shapesOf(doc: ParsedDoc, find: Parameters<typeof questionOf>[1]): Shape[] {
  const m = new Map<string, Shape>(); let q = 0;
  doc.order.forEach((id, i) => {
    const b = doc.blocks[id]; if (b.kind !== "heading") return; const lv = b.level ?? 1; if (questionOf(b, find)) { q = lv; return; } if (q && lv < q) q = 0;
    const s = shapeOf(b.text); if (!s) return; const cur = m.get(s) ?? { shape: s, n: 0, level: lv, example: b.text.slice(0, 90), under: "", guess: guessKind(s), inQuestion: 0 }; cur.n++; if (q) cur.inQuestion++;
    if (!cur.under) { const next = doc.blocks[doc.order[i + 1]]; if (next && next.kind !== "heading") cur.under = `${next.kind === "code" ? "code: " : ""}${next.text.replace(/\s+/g, " ").slice(0, 90)}`; } m.set(s, cur);
  });
  return [...m.values()].sort((a, b) => b.n - a.n);
}
export const builtInRules = (shapes: Shape[]): Rules => ({ shapes: Object.fromEntries(shapes.map((s) => [s.shape, s.guess])), unsolved: shapes.filter((s) => NOT_SOLVED.test(s.example)).map((s) => s.shape), cues: [], said: [], by: "rule" });

/** words that own up to a mistake */
const CUE = /\b(mistakes?|forgot\w*|forget(?!\w)|missed|i (had )?(wrote|used|did|was|put|added|kept|thought|didn'?t)|wrong(ly)?|incorrect\w*|should('?ve| have)|not .{0,30} but|instead of|bug|careful|don'?t forget|remember to|silly|stupid|oops|tle|wa on)\b/i;
export const isCue = (l: string, more: string[] = []) => CUE.test(l) || more.some((c) => c.length > 2 && l.toLowerCase().includes(c));
/** comments that say something, in one block of code */
export const commentsOf = (code: string): string[] => [...code.matchAll(/\/\/+\s*(.+)$|\/\*([\s\S]*?)\*\/|^\s*#\s+(.+)$/gm)].map((m) => (m[1] ?? m[2] ?? m[3]).replace(/\s+/g, " ").trim()).filter((c) => c.split(" ").length >= 2 && !/;\s*$/.test(c));
const FAILED = /\b(tle|mle|time limit|wrong answer|does ?n[o'’]?t work|not working|wrong here|this is wrong|incorrect|fails? (for|on|at))\b/i;

/** Cut the document by its rules. Headings stay with what they introduce, so a piece reads like the original */
export function piecesOf(doc: ParsedDoc, rules: Rules, find: Parameters<typeof questionOf>[1], max = 7000): { pieces: Piece[]; questions: Record<string, Question> } {
  const pieces: Piece[] = [], questions: Record<string, Question> = {}; let n = 0;
  let trail: { level: number; text: string; q?: string; kind?: PieceKind | null; todo?: boolean }[] = [], cur: Piece | null = null, held: string[] = [], opened: Piece | null = null;
  const nowQ = () => trail.findLast((t) => t.q)?.q ?? null, close = () => { cur = null; };
  const put = (kind: PieceKind, b: DocBlock, sure: boolean) => {
    const q = nowQ(), path = trail.map((t) => t.text), own = trail.findLast((t) => !t.q)?.text, inQ = trail.findIndex((t) => t.q), sub = inQ >= 0 ? trail.slice(inQ + 1).map((t) => t.text) : path.slice(-1);
    // a piece carries on while it is the same kind of thing about the same question; outside questions, under the same heading
    const same = cur && cur.kind === kind && cur.question === q && (q !== null || cur.path.join("›") === path.join("›")) && cur.chars + b.md.length <= max;
    if (!same) { const title = q ? (sub.at(-1) ?? "") : (own ?? doc.name); cur = { id: `d${++n}`, kind, question: q, path, title, blocks: [], chars: 0, sure }; pieces.push(cur); }
    // headings are written into the piece, except the one it is named after
    for (const h of held) cur!.blocks.push(h); held = []; cur!.blocks.push(b.id); cur!.chars += b.md.length; opened = cur;
  };
  for (const id of doc.order) {
    const b = doc.blocks[id]; if (b.kind === "rule") continue;
    if (b.kind === "heading") {
      const level = b.level ?? 1, q = questionOf(b, find), s = shapeOf(b.text), kind = s in rules.shapes ? rules.shapes[s] : guessKind(s);
      // "Notes" or "Solution" right after a question belongs to it, also when it was given the question's own level
      const last = trail.findLast((t) => t.q), keep = !q && last && last.level === level && kind !== null && kind !== "concept" && kind !== "experience" && kind !== "todo";
      const gone = trail.filter((t) => t.level >= level && !(keep && t === last)); trail = trail.filter((t) => !gone.includes(t)); if (gone.length || q) close();
      const todo = NOT_SOLVED.test(b.text) || rules.unsolved.includes(s) || trail.some((t) => t.todo);
      if (q) { const old = questions[q.key]; questions[q.key] = { ...q, ...(old ?? {}), solved: (old?.solved ?? false) || !todo }; }
      trail.push({ level: keep ? level + 0.5 : level, text: b.text, q: q?.key, kind: q ? undefined : kind, todo }); held.push(id); continue;
    }
    const q = nowQ(), at = trail.findLastIndex((t) => t.q), scope = q ? trail.slice(at + 1) : trail, named = scope.findLast((t) => t.kind)?.kind ?? null, todo = trail.some((t) => t.todo) && !q;
    if (b.kind === "code") {
      const heads = scope.map((t) => t.text).join(" "), failed = FAILED.test(heads) || commentsOf(b.text).slice(0, 4).some((c) => FAILED.test(c)) || /❌/.test(heads);
      put(!q ? (named === "solution" || named === "attempt" ? named : "template") : named === "attempt" || failed ? "attempt" : "solution", b, true);
    } else if (b.kind === "image") put(cur && (cur as Piece).question === q ? (cur as Piece).kind : named ?? (q ? "approach" : "concept"), b, true);
    else {
      const link = /^\W*(\w+\W+){0,4}https?:\S+\W*$/.test(b.md.replace(/\[([^\]]*)\]\(([^)]*)\)/g, "$2")), text = named && !["solution", "attempt", "template"].includes(named) ? named : null;
      put(todo ? "todo" : link ? "reference" : text ?? (isCue(b.text, rules.cues) ? "mistake" : q ? "approach" : "concept"), b, !!text || link || todo);
    }
  }
  // headings with nothing under them: with what came before, or a piece of their own
  if (held.length) { if (opened) (opened as Piece).blocks.push(...held); else pieces.push({ id: `d${++n}`, kind: "other", question: null, path: [], title: doc.name, blocks: held, chars: 0, sure: false }); }
  return { pieces, questions };
}

/** the piece as markdown: its title is the last heading before it, so that one is not repeated */
export function pieceMd(doc: ParsedDoc, p: Pick<Piece, "blocks" | "title">, /** a heading its page already shows */ known: (h: DocBlock) => boolean = () => false): string {
  const out: string[] = []; let named = false;
  for (const id of p.blocks) { const b = doc.blocks[id]; if (b.kind !== "heading") { out.push(`[[${id}]]`); continue; } if (known(b)) continue; if (!named && b.text === p.title && !/\]\(/.test(b.md)) { named = true; continue; } out.push(`#### ${b.md.replace(/^\s*#+\s*/, "").replace(/\\([_*[\]<>#\-+=!|~`.(){}&^])/g, "$1").trim()}`); }
  return out.join("\n\n");
}

const squash = (s: string) => plain(s).replace(/[^\p{L}\p{N}]/gu, "");
/** Blocks whose words are in none of the notes. Headings count too. The check is on the notes' real text, not on what a step says it covered */
export function leftOut(doc: ParsedDoc, notes: string[]): string[] {
  const all = notes.map(squash).join("\n"), images = notes.join("\n");
  return doc.order.filter((id) => { const b = doc.blocks[id]; if (b.kind === "rule") return false; if (b.kind === "image") return !images.includes(`[[${id}]]`); const t = squash(b.kind === "code" ? b.text : b.md); return t.length >= 2 && !all.includes(t); });
}
