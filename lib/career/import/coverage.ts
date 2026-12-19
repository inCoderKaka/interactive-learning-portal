// "Nothing gets missed" (import coverage ledger): split the source into small pieces of content and check that each one
// is in what the import found. Pieces the AI left out are sent back once or twice; whatever is still missing is kept
// word for word as an Other detail, so an import never silently drops a line.
// Pure module (no aliases) so `node --test` can run it.

import type { Candidate } from "../types.ts";
import { normText } from "../identity.ts";

export interface Unit {
  /** 1-based source line */
  line: number;
  text: string;
  /** the headings it sat under, e.g. "Experience › Acme Corp · Pune › Reliability" */
  path: string;
}

const HEADING = /^(#{1,6})\s+(.*)$/;
const URL_IN = /\bhttps?:\/\/[^\s)>\]]+|\b(?:www\.)?(?:[a-z0-9-]+\.)+(?:com|io|dev|me|in|org|net|app|co|ai|xyz|tech|page|site)(?:\/[^\s)>\]]*)?/gi;

/** Markdown inline syntax → plain text; a link keeps both its words and its address. */
export function plain(s: string): string {
  return s
    .replace(/!\[([^\]]*)\]\(([^)]*)\)/g, "$1")
    .replace(/\[([^\]]*)\]\(([^)]*)\)/g, "$1 $2")
    .replace(/<\/?[a-z][^>]*>/gi, " ")
    .replace(/(\*\*|__|\*|`|~~)/g, "")
    .replace(/(^|\s)_([^_]+)_(?=\s|$|[.,;:])/g, "$1$2")
    .replace(/^\s*(?:[-*+•●▪◦–]|\d+[.)])\s+/, "")
    .replace(/^>\s?/, "")
    .replace(/\s+/g, " ")
    .trim();
}

/** A heading is structure when it is a short label ("Experience", "Data ingestion and pipelines"), not a fact. */
const isLabel = (t: string) => !/[\d:·|@/]/.test(t) && t.split(/\s+/).length <= 6;

/** The source as small content pieces: sentences, " · " parts and table cells. Labels and table headers are skipped. */
export function contentUnits(md: string): Unit[] {
  const lines = md.replace(/\r\n?/g, "\n").split("\n");
  const units: Unit[] = [];
  const trail: { level: number; text: string }[] = [];
  const path = () => trail.filter((t) => t.level > 1).map((t) => t.text).join(" › ");
  const push = (line: number, t: string) => {
    t = t.replace(/^[\s,;:–—-]+|[\s,;–—-]+$/g, "");
    if (t && /[a-z0-9]{2,}/i.test(t)) units.push({ line, text: t, path: path() });
  };
  const add = (line: number, raw: string) => {
    for (const part of raw.split(/\s+[·•|]\s+/)) {
      for (const sentence of plain(part).split(/(?<=[A-Za-z0-9)%]{2}[.!?])\s+(?=[A-Z0-9"(])/)) {
        // a list ("Stack: Java, Spring Boot, Kafka") is checked item by item: imports keep each item on its own
        const m = sentence.match(/^([^:,]{1,40}):\s+(.*)$/);
        const items = (m ? m[2] : sentence).split(/,\s+(?![^()]*\))|;\s+/);
        if (items.length >= 3 && items.every((x) => x.replace(/\([^()]*\)/g, " ").trim().split(/\s+/).length <= 6)) {
          if (m) push(line, m[1]);
          items.forEach((x) => push(line, x.replace(/^(and|or)\s+/i, "")));
        } else push(line, sentence);
      }
    }
  };
  lines.forEach((l, i) => {
    const t = l.trim();
    if (!t || /^([-*_])\1{2,}$/.test(t.replace(/\s/g, ""))) return;
    const h = t.match(HEADING);
    if (h) {
      const level = h[1].length, text = plain(h[2]);
      while (trail.length && trail[trail.length - 1].level >= level) trail.pop();
      if (level === 1 || !isLabel(text)) add(i + 1, h[2]);
      trail.push({ level, text });
      return;
    }
    if (t.startsWith("|")) {
      if (/^\|?[\s:|-]+\|?$/.test(t)) return; // separator row
      if (/^\|?[\s:|-]+\|?$/.test(lines[i + 1]?.trim() ?? "")) return; // header row (the row above a separator)
      for (const cell of t.replace(/^\||\|$/g, "").split("|")) if (cell.trim()) add(i + 1, cell.trim());
      return;
    }
    add(i + 1, t);
  });
  return units;
}

/** Everything an import found, as one searchable text plus its word pairs. */
export function corpusOf(candidates: { data: unknown }[]) {
  const strings: string[] = [];
  const walk = (v: unknown) => {
    if (typeof v === "string" || typeof v === "number") strings.push(String(v));
    else if (Array.isArray(v)) v.forEach(walk);
    else if (v && typeof v === "object") Object.values(v).forEach(walk);
  };
  candidates.forEach((c) => walk(c.data));
  const norm = strings.map(normText);
  const words = new Set<string>(), pairs = new Set<string>();
  for (const s of norm) {
    const w = s.split(" ").filter(Boolean);
    w.forEach((x, k) => { words.add(x); if (k) pairs.add(`${w[k - 1]} ${x}`); });
  }
  const urls = new Set<string>();
  for (const s of strings) for (const m of s.matchAll(URL_IN)) urls.add(urlKey(m[0]));
  return { text: ` ${norm.join(" | ")} `, words, pairs, urls };
}

const urlKey = (u: string) => u.toLowerCase().replace(/^https?:\/\//, "").replace(/^www\./, "").replace(/[/.,;]+$/, "");
const STOP = new Set(["a", "an", "the", "and", "or", "of", "to", "in", "on", "for", "with", "at", "by", "from", "as", "is", "it", "its", "my", "i", "into", "that", "this", "cgpa", "gpa"]);
/** Words that only name a link ("Live", "Code"): once the address itself is in, they say nothing more. */
const LINK_WORD = /^(live|live demo|demo|code|source|repo|repository|link|links|website|portfolio|github|gitlab|linkedin|leetcode|report|paper|certificate|view|docs|api)$/;

/** Is this piece of the source in what the import found? */
export function isCovered(u: Unit, corpus: ReturnType<typeof corpusOf>): boolean {
  for (const m of u.text.matchAll(URL_IN)) if (!corpus.urls.has(urlKey(m[0]))) return false;
  const n = normText(u.text.replace(URL_IN, " "));
  if (!n || LINK_WORD.test(n)) return true;
  if (corpus.text.includes(` ${n} `) || corpus.text.includes(n)) return true;
  const w = n.split(" ").filter((x) => x && !STOP.has(x));
  if (!w.length) return true;
  const wordHit = w.filter((x) => corpus.words.has(x)).length / w.length;
  if (w.length <= 6) return wordHit === 1;
  const all = n.split(" ").filter(Boolean);
  let hit = 0;
  for (let k = 1; k < all.length; k++) if (corpus.pairs.has(`${all[k - 1]} ${all[k]}`)) hit++;
  const run = hit / Math.max(1, all.length - 1);
  // a short line split over several fields ("Intern, Acme (Pune, remote)") keeps every word but not their order
  return (wordHit >= 0.9 && run >= 0.75) || (wordHit === 1 && w.length <= 14 && run >= 0.5);
}

/** Is a loose line already said by these facts? Stricter than the coverage check: a short line must appear as it is. */
export function saidBy(text: string, corpus: ReturnType<typeof corpusOf>): boolean {
  const n = normText(text);
  if (LINK_WORD.test(n) || corpus.text.includes(` ${n} `)) return true;
  return n.split(" ").length > 6 && isCovered({ line: 0, path: "", text }, corpus);
}

export function uncovered(units: Unit[], candidates: Candidate[]): Unit[] {
  const corpus = corpusOf(candidates);
  return units.filter((u) => !isCovered(u, corpus));
}

/** What is still missing becomes Other details: one per source line, under the heading it sat under. */
export function keepUnplaced(missing: Unit[]): Candidate<"other">[] {
  const byLine = new Map<number, Unit[]>();
  for (const u of missing) byLine.set(u.line, [...(byLine.get(u.line) ?? []), u]);
  return [...byLine.values()].map((us) => ({
    section: "other" as const,
    data: { heading: us[0].path.split(" › ").pop() || "Imported", text: us.map((u) => u.text).join(" · ") },
    note: "unplaced" as const,
  }));
}
