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

/** "PostgreSQL (partitioning, replication)" and "PostgreSQL" are one skill: brackets hold detail, not identity. */
export const skillKey = (name: string) => { const n = normText((name ?? "").replace(/\(.*?\)|\[.*?\]/g, " ")) || normText(name); return SKILL_ALIASES[n] ?? n; };

const skillParts = (name: string) => name.replace(/\(.*?\)|\[.*?\]/g, " ").split(/,|&|\band\b/i).map(normText).filter(Boolean);
/** "REST, gRPC and SOAP APIs" already says "REST" or "gRPC and SOAP APIs", and the other way round. */
export function skillSaid(have: string[], name: string): boolean {
  const k = normText(name), parts = skillParts(name);
  if (have.some((h) => skillParts(h).length > 1 && ` ${normText(h)} `.includes(` ${k} `))) return true;
  if (parts.length < 2) return false;
  const said = have.flatMap((h) => [normText(h), ...skillParts(h)]);
  return parts.every((p) => said.includes(p));
}

const host = (url: string | undefined) => { try { const u = new URL(/^https?:/.test(url ?? "") ? url! : `https://${url}`); return (u.host.replace(/^www\./, "") + u.pathname.replace(/\/+$/, "")).toLowerCase(); } catch { return normText(url); } };

/** "Live: https://acme.dev/" and "Demo: acme.dev" are one link: the address is the identity, the label is not. */
export const linkKey = (line: string | undefined) => host((line ?? "").trim().split(/\s+/).pop());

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
    case "publication": return `publication:${coreName(x.title)}`;
    case "language": return `language:${coreName(x.name)}`;
    case "other": return `other:${normText(x.text).slice(0, 120)}`;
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

// ---------- same real-world thing (req: re-imports from another format must merge, not duplicate) ----------
// Keys above are exact after normalising. Documents name the same thing differently ("Acme Corp India Pvt Ltd · Pune"
// vs "Acme", "NIT Nagpur" vs "National Institute of Technology (NIT) Nagpur", a project table row "Orbit: Job Tracker"
// vs its own section "Orbit: Agentic Job-Search Platform"), so matching compares the data.

const tokens = (s: string) => s.split(" ").filter(Boolean);
/** Every token of the smaller set is in the larger one. */
const within = (a: string[], b: string[]) => a.length > 0 && a.every((t) => b.includes(t));

/** The identifying part of a name: brackets and anything after a subtitle separator are detail. */
export function coreName(s: string | undefined): string {
  const t = (s ?? "").replace(/\(.*?\)|\[.*?\]/g, " ");
  return normText(t.split(/\s[:–—|]\s|:\s|\s-\s/)[0]) || normText(s);
}
const hasSubtitle = (s: string | undefined) => /\s[:–—|]\s|:\s|\s-\s/.test(s ?? "");

const ORG_NOISE = /\b(pvt|private|ltd|limited|inc|incorporated|llc|llp|corp|corporation|co|company|gmbh|plc|technologies|solutions|services|india|global|international)\b/g;
/** "Acme Corp India Pvt Ltd · Pune" → "acme". Location after "·", "|" or a comma is dropped. */
export function orgCore(s: string | undefined): string {
  const head = (s ?? "").split(/\s[·|•]\s|,\s/)[0];
  const n = normText(head.replace(/\(.*?\)/g, " ")).replace(ORG_NOISE, " ").replace(/\s+/g, " ").trim();
  return n || normText(head);
}
const sameWords = (a: string, b: string, min = 0.85) => !!a && !!b && (a === b || within(tokens(a), tokens(b)) || within(tokens(b), tokens(a)) || similar(a, b) >= min);

function monthsApart(a: string, b: string): number {
  if (a === b) return 0;
  if (a === "present" || b === "present") return 999;
  const ya = Number(a.slice(0, 4)), yb = Number(b.slice(0, 4));
  if (!ya || !yb) return 999;
  if (a.length === 4 || b.length === 4) return ya === yb ? 0 : 12 * Math.abs(ya - yb); // year only: same year counts
  return Math.abs((ya * 12 + Number(a.slice(5, 7))) - (yb * 12 + Number(b.slice(5, 7))));
}

const SCHOOL_STOP = new Set(["of", "the", "and", "institute", "university", "college", "school", "public", "model", "national", "technology", "engineering", "science", "sciences", "academy", "senior", "secondary", "higher", "high", "vidyalaya", "campus"]);
const schoolWords = (s: string) => tokens(normText(s)).filter((t) => !SCHOOL_STOP.has(t));
function degreeLevel(s: string | undefined): string {
  const t = ` ${normText(s)} `;
  if (/\b(ph ?d|doctorate)\b/.test(t)) return "phd";
  if (/\b(m ?tech|m ?e|m ?s|m ?sc|msc|mba|mca|master|masters)\b/.test(t)) return "master";
  if (/\b(b ?tech|b ?e|b ?s|b ?sc|bsc|bca|bachelor|bachelors|honours|honors)\b/.test(t)) return "bachelor";
  if (/\bdiploma\b/.test(t)) return "diploma";
  if (/\b(xii|12th|12|hsc|intermediate|senior secondary|isc)\b/.test(t)) return "12";
  if (/\b(x|10th|10|ssc|matric|matriculation|icse)\b/.test(t)) return "10";
  return "";
}
const yearOf = (d: string | undefined) => normDate(d).slice(0, 4);

/** Does an imported item name the same real-world thing as another one? `normal` is the default strictness. */
export function sameEntity<S extends FactSection>(section: S, a: SectionData[S], b: SectionData[S], mode: DupMatch = "normal"): boolean {
  if (mode === "exact") return exactKey({ section, data: a }) === exactKey({ section, data: b });
  const loose = mode === "loose";
  const x = a as unknown as Record<string, string>, y = b as unknown as Record<string, string>;
  const textMin = loose ? 0.75 : 0.85;
  switch (section) {
    case "basics": case "apply": return x.field === y.field;
    case "experience": {
      const oa = orgCore(x.org), ob = orgCore(y.org);
      if ((oa || ob) && !sameWords(oa, ob, loose ? 0.75 : 0.85)) return false;
      const sa = normDate(x.start), sb = normDate(y.start);
      if (sa && sb) return monthsApart(sa, sb) <= (loose ? 3 : 2);
      const ra = normText(x.role), rb = normText(y.role);
      return !ra || !rb || sameWords(ra, rb, loose ? 0.7 : 0.8);
    }
    case "project": {
      if (x.url && y.url && host(x.url) === host(y.url)) return true;
      const ca = coreName(x.name), cb = coreName(y.name);
      if (ca && ca === cb) {
        // "Course project: A" and "Course project: B" share a generic prefix: only merge when one has no subtitle
        // or the shared part is distinctive.
        const generic = tokens(ca).every((t) => /^(project|projects|app|course|assignment|final|capstone|mini|side|personal|website|site|portfolio|tool|api|system|platform|my|the|a)$/.test(t));
        return !generic || !hasSubtitle(x.name) || !hasSubtitle(y.name);
      }
      return similar(normText(x.name), normText(y.name)) >= textMin;
    }
    case "skill": return skillKey(x.name) === skillKey(y.name);
    case "education": {
      const ya = yearOf(x.end), yb = yearOf(y.end);
      if (ya && yb && ya !== yb) return false;
      const la = degreeLevel(x.degree), lb = degreeLevel(y.degree);
      if (la && lb && la !== lb) return false;
      const wa = schoolWords(x.school), wb = schoolWords(y.school);
      if (wa.length && wb.length) return within(wa, wb) || within(wb, wa) || similar(normText(x.school), normText(y.school)) >= textMin;
      return !!(la && la === lb) || sameWords(normText(x.degree), normText(y.degree));
    }
    case "achievement": case "other": return textSame(x.text, y.text, textMin);
    case "certification": {
      const ca = coreName(x.name), cb = coreName(y.name);
      if (!(ca === cb || similar(ca, cb) >= textMin)) return false;
      return !x.issuer || !y.issuer || sameWords(orgCore(x.issuer), orgCore(y.issuer), 0.6) || ca === cb;
    }
    case "link": return host(x.url) === host(y.url);
    case "publication": return (!!x.url && !!y.url && host(x.url) === host(y.url)) || similar(coreName(x.title), coreName(y.title)) >= textMin;
    case "language": return coreName(x.name) === coreName(y.name);
    case "answer": return similar(normText(x.question), normText(y.question)) >= 0.9;
    default: return keyFor(section, a) === keyFor(section, b);
  }
}

/** Two pieces of free text say the same thing: equal, nearly equal, or one is the other with a little added. */
export function textSame(a: string | undefined, b: string | undefined, min = 0.85): boolean {
  const na = normText(a), nb = normText(b);
  if (!na || !nb) return false;
  if (na === nb) return true;
  const [s, l] = na.length <= nb.length ? [na, nb] : [nb, na];
  if (s.length >= 40 && l.includes(s) && s.length / l.length >= 0.4) return true; // the same words, with more added
  // lines built on one template ("Placed 5th of 95", "Placed 7th of 54") are different facts
  return numbersOf(na) === numbersOf(nb) && similar(na, nb) >= min;
}

/** The numbers in a text, in order: two lines that differ in a number say different things. */
export const numbersOf = (s: string) => (s.match(/\d+(?:[.,]\d+)*/g) ?? []).join(" ");

/**
 * What a line adds to the lines you have. Some formats run several bullets into one paragraph: sentences you already
 * have, spread over different lines, are taken out, so only the new ones remain ("" when nothing is new).
 */
export function novelPart(have: string[], line: string): string {
  const all = ` ${have.map(normText).join(" ")} `;
  const n = normText(line);
  if (n.length >= 20 && all.includes(` ${n} `)) return "";
  const parts = line.split(/(?<=[A-Za-z0-9)%"]{2}[.!?])\s+(?=[A-Z0-9"(])/);
  if (parts.length < 2) return line;
  const known = parts.map((p) => { const k = normText(p); return !k || all.includes(` ${k} `); });
  if (known.every(Boolean)) return "";
  const repeats = parts.filter((_, i) => known[i]);
  // every repeat sits in one line: that line plus more detail, which replaces it (see matchLine)
  if (!repeats.length || have.some((h) => repeats.every((p) => normText(h).includes(normText(p))))) return line;
  return parts.filter((_, i) => !known[i]).join(" ");
}

export type LineMatch = { kind: "dup" } | { kind: "wider"; of: string } | { kind: "near"; of: string } | { kind: "new" };
/**
 * How one list line (a bullet, a highlight) relates to the lines you have:
 *   dup    already there (same words, or a shorter piece of an existing line): skip it
 *   wider  an existing line plus more detail: replace that line with it
 *   near   reworded version of an existing line: offered, but unticked
 *   new    nothing like it
 */
export function matchLine(have: string[], line: string, tags = false): LineMatch {
  if (tags) return have.some((h) => skillKey(h) === skillKey(line)) ? { kind: "dup" } : { kind: "new" };
  const n = normText(line);
  if (!n) return { kind: "dup" };
  let best = 0, bestOf = "";
  for (const h of have) {
    const m = normText(h);
    if (!m) continue;
    if (m === n) return { kind: "dup" };
    if (n.length >= 20 && m.includes(n)) return { kind: "dup" };
    if (m.length >= 20 && n.includes(m)) return { kind: "wider", of: h };
    const sc = similar(m, n);
    if (sc > best) { best = sc; bestOf = h; }
  }
  if (best >= 0.9 && numbersOf(normText(bestOf)) === numbersOf(n)) return { kind: "dup" };
  if (best >= 0.72) return { kind: "near", of: bestOf };
  return { kind: "new" };
}
