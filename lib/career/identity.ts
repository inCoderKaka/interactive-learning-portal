// Identity keys (req6 R2): the same real-world thing gets the same key whatever the formatting, so a re-import never
// duplicates it. "Jun 2019", "06/2019", "June, 2019" and "2019-06" are one date; "PostgreSQL" and "postgres" one skill.
// Pure module (no aliases, .ts imports) so `node --test` can run it.

import type { Candidate, FactSection, SectionData } from "./types.ts";
import type { DupMatch } from "./config.ts";

const MONTHS = ["jan", "feb", "mar", "apr", "may", "jun", "jul", "aug", "sep", "oct", "nov", "dec"];

/** Lowercase, strip accents and punctuation, collapse spaces. */
export function normText(s: string | undefined): string {
  return (s ?? "")
    .normalize("NFKD").replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9+#.\s]/g, " ")
    .replace(/(?<![a-z0-9])\.|\.(?![a-z0-9])/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** Any common date spelling → "YYYY-MM" (or "YYYY", or "present", or "" when unknown). */
export function normDate(s: string | undefined): string {
  const t = (s ?? "").trim().toLowerCase();
  if (!t) return "";
  if (/^(present|current|now|till date|to date|ongoing|today)$/.test(t)) return "present";
  let m = t.match(/^(\d{4})[-/.](\d{1,2})(?:[-/.]\d{1,2})?$/);
  if (m) return `${m[1]}-${m[2].padStart(2, "0")}`;
  m = t.match(/^(\d{1,2})[-/.](\d{4})$/);
  if (m) return `${m[2]}-${m[1].padStart(2, "0")}`;
  m = t.match(/^(?:\d{1,2}\s+)?([a-z]{3,9})\.?,?\s+(?:\d{1,2},?\s+)?(\d{4})$/);
  if (m) {
    const k = MONTHS.indexOf(m[1].slice(0, 3));
    if (k >= 0) return `${m[2]}-${String(k + 1).padStart(2, "0")}`;
  }
  m = t.match(/^(\d{4})$/);
  if (m) return m[1];
  m = t.match(/(\d{4})/);
  return m ? m[1] : t;
}

/** "YYYY-MM" → display form. */
export function showDate(norm: string, style: "mon-yyyy" | "mm/yyyy" | "yyyy-mm" = "mon-yyyy"): string {
  if (!norm) return "";
  if (norm === "present") return "Present";
  const m = norm.match(/^(\d{4})-(\d{2})$/);
  if (!m) return norm;
  if (style === "yyyy-mm") return norm;
  if (style === "mm/yyyy") return `${m[2]}/${m[1]}`;
  const k = Number(m[2]) - 1;
  return `${MONTHS[k] ? MONTHS[k][0].toUpperCase() + MONTHS[k].slice(1) : m[2]} ${m[1]}`;
}

const SKILL_ALIASES: Record<string, string> = {
  postgres: "postgresql", "postgre sql": "postgresql", psql: "postgresql",
  k8s: "kubernetes", js: "javascript", ts: "typescript", "node.js": "nodejs", node: "nodejs", "react.js": "react", reactjs: "react",
  "next.js": "nextjs", golang: "go", "c plus plus": "c++", cpp: "c++", "aws cloud": "aws", "amazon web services": "aws",
  gcp: "google cloud", "google cloud platform": "google cloud", ml: "machine learning", dsa: "data structures and algorithms",
  "data structures and algorithm": "data structures and algorithms", "spring boot": "springboot", mongo: "mongodb",
};

export const skillKey = (name: string) => { const n = normText(name); return SKILL_ALIASES[n] ?? n; };

const host = (url: string | undefined) => { try { const u = new URL(/^https?:/.test(url ?? "") ? url! : `https://${url}`); return (u.host.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase(); } catch { return normText(url); } };

/** The identity key of a fact: which real-world thing it is, ignoring formatting. */
export function keyFor<S extends FactSection>(section: S, d: SectionData[S]): string {
  const x = d as unknown as Record<string, string>;
  switch (section) {
    case "basics": case "apply": return `${section}:${x.field}`;
    case "experience": return `experience:${normText(x.org)}|${normText(x.role)}|${normDate(x.start)}`;
    case "project": return `project:${normText(x.name)}`;
    case "skill": return `skill:${skillKey(x.name)}`;
    case "education": return `education:${normText(x.school)}|${normText(x.degree)}`;
    case "achievement": return `achievement:${normText(x.text).slice(0, 120)}`;
    case "certification": return `certification:${normText(x.name)}`;
    case "link": return `link:${host(x.url)}`;
    case "answer": return `answer:${normText(x.question)}`;
    default: return `${section}:${normText(JSON.stringify(d))}`;
  }
}

/** Similarity of two strings, 0..1 (Dice coefficient over character pairs). */
export function similar(a: string, b: string): number {
  if (a === b) return 1;
  if (a.length < 2 || b.length < 2) return 0;
  const pairs = (s: string) => { const m = new Map<string, number>(); for (let i = 0; i < s.length - 1; i++) { const p = s.slice(i, i + 2); m.set(p, (m.get(p) ?? 0) + 1); } return m; };
  const pa = pairs(a), pb = pairs(b);
  let hit = 0;
  for (const [p, n] of pa) hit += Math.min(n, pb.get(p) ?? 0);
  return (2 * hit) / (a.length - 1 + b.length - 1);
}

/** Do two keys of the same section name the same thing, under the chosen strictness? */
export function sameThing(a: string, b: string, mode: DupMatch): boolean {
  if (a === b) return true;
  if (mode !== "loose") return false;
  if (a.split(":")[0] !== b.split(":")[0]) return false;
  return similar(a, b) >= 0.85;
}

/** Exact-mode key: raw text, no normalisation beyond trimming. */
export function exactKey(c: Candidate): string {
  return `${c.section}:${JSON.stringify(c.data).trim()}`;
}
