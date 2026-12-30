// Keywords from job descriptions (req5 C12) and where they appear (C13). Pure module so `node --test` can run it.
// A keyword's weight is how many of the target's JDs mention it: in at least mustHavePct% of them it's a must-have;
// domain words ("payments", "fintech") are team signals; the rest are nice-to-have.

import { DICT, type KwCategory, type KwEntry } from "./dict.ts";

export type Importance = "must" | "nice" | "team";
export interface Keyword { term: string; category: KwCategory | "other"; importance: Importance; share: number; count: number; aliases: string[]; source: "list" | "ai" | "you" }

/** Short aliases and ordinary English words only match with their exact capitalisation ("Go", not "go"). */
const COMMON = new Set(["go", "spring", "express", "search", "scale", "ads", "agents", "lambda", "rust", "swift", "ruby", "flutter", "rails", "cache", "security", "monitoring", "optimization", "consistency", "replication", "ownership", "hiring", "documentation", "streaming", "gaming", "banking", "insurance", "lending", "trading", "marketplace", "logistics", "healthcare", "telecom", "node", "containers", "recommendations", "experimentation", "scalable", "algorithms", "mentored", "partitioning", "networking", "concurrency", "caching", "serverless"]);

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const pattern = new Map<string, RegExp>();
function aliasRe(alias: string): RegExp {
  let re = pattern.get(alias);
  if (!re) {
    const sensitive = alias.length <= 3 || COMMON.has(alias.toLowerCase());
    // word boundaries that also work for C++, C#, .NET, Node.js
    re = new RegExp(`(?<![A-Za-z0-9+#])${esc(alias)}(?![A-Za-z0-9+#]|\\.[A-Za-z])`, sensitive ? "g" : "gi");
    pattern.set(alias, re);
  }
  re.lastIndex = 0;
  return re;
}

/** How many times each dictionary term (any alias) appears in a text. */
export function findTerms(text: string, dict: KwEntry[] = DICT): Map<string, number> {
  const out = new Map<string, number>();
  for (const e of dict) {
    let n = 0;
    for (const a of e.aliases) n += (text.match(aliasRe(a)) ?? []).length;
    if (n) out.set(e.term, n);
  }
  return out;
}

/** Where each keyword is written in a text, in order and never overlapping (the longest name wins: "Spring Boot" over "Spring"). */
export function spansOf(text: string, kws: Pick<Keyword, "term" | "aliases">[]): { from: number; to: number; term: string }[] {
  const all = kws.flatMap((k) => (k.aliases.length ? k.aliases : [k.term]).flatMap((a) => [...text.matchAll(aliasRe(a))].map((m) => ({ from: m.index, to: m.index + m[0].length, term: k.term })))).sort((a, b) => a.from - b.from || b.to - a.to);
  const out: typeof all = []; for (const s of all) if (s.from >= (out.at(-1)?.to ?? 0)) out.push(s); return out;
}

export const entryOf = (term: string) => DICT.find((e) => e.term === term);

/** Does a text mention this keyword (or a synonym)? */
export function mentions(text: string, kw: Pick<Keyword, "term" | "aliases">): boolean {
  const names = kw.aliases.length ? kw.aliases : [kw.term];
  return names.some((a) => aliasRe(a).test(text));
}

export interface BankOpts { mustHavePct: number; max: number }

/** The keyword bank of a target: dictionary terms found in its JDs, ranked by share of JDs, then by count. */
export function buildBank(jds: string[], o: BankOpts): Keyword[] {
  const docs = jds.map((t) => findTerms(t));
  const n = Math.max(1, jds.length);
  const total = new Map<string, { count: number; in: number }>();
  for (const d of docs) for (const [term, c] of d) { const x = total.get(term) ?? { count: 0, in: 0 }; x.count += c; x.in += 1; total.set(term, x); }
  return [...total].map(([term, x]): Keyword => {
    const e = entryOf(term)!;
    const share = x.in / n;
    const importance: Importance = e.category === "domain" ? "team" : share * 100 >= o.mustHavePct ? "must" : "nice";
    return { term, category: e.category, importance, share, count: x.count, aliases: e.aliases, source: "list" };
  }).sort((a, b) => b.share - a.share || b.count - a.count || a.term.localeCompare(b.term)).slice(0, o.max);
}

/** Merge AI-found keywords into the list ones (same term or synonym = one keyword). */
export function mergeKeywords(list: Keyword[], extra: Keyword[]): Keyword[] {
  const out = [...list];
  for (const k of extra) {
    const hit = out.find((x) => x.term.toLowerCase() === k.term.toLowerCase() || x.aliases.some((a) => a.toLowerCase() === k.term.toLowerCase()));
    if (hit) { if (k.importance === "must" && hit.importance === "nice") hit.importance = "must"; continue; }
    const e = DICT.find((d) => d.aliases.some((a) => a.toLowerCase() === k.term.toLowerCase()));
    out.push(e ? { ...k, term: e.term, aliases: e.aliases, category: e.category } : k);
  }
  return out;
}

export type Cell = "present" | "evidence" | "practised" | "missing";
