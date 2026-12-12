// Turning text (a resume, a LinkedIn profile PDF, a portfolio page, a paste) into candidate facts (req5 C3–C5).
// Two ways: simple heading rules that need no AI key (rough, by design), and an AI extraction with the user's key
// (task "career.extract"). Both return the same Candidate list, which goes to the import review.
// Pure module (no aliases) so `node --test` can run the rules.

import type { Candidate } from "../types.ts";

export interface ExtractResult { candidates: Candidate[]; method: "rules" | "ai"; notes: string[] }

// ---------- shared ----------

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+?\d{1,3}[\s-]?)?(?:\(?\d{2,5}\)?[\s-]?)\d{3,5}[\s-]?\d{3,5}/;
const URL_RE = /\b(?:https?:\/\/)?(?:www\.)?(?:[a-z0-9-]{2,}\.)+(?:com|io|dev|me|in|org|net|app|co|ai|xyz|tech|page|site)(?:\/[^\s)|,]*)?/gi;
const MONTH = "(?:jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\\.?";
const DATE = `(?:${MONTH}\\s*,?\\s*\\d{4}|\\d{1,2}[/.-]\\d{4}|\\d{4}[/.-]\\d{1,2}|\\d{4})`;
const RANGE = new RegExp(`(${DATE})\\s*(?:-|–|—|to|until)\\s*(${DATE}|present|current|now|till date|ongoing)`, "i");
const ROLE_WORDS = /\b(engineer|developer|intern|manager|lead|analyst|scientist|sde|architect|consultant|designer|founder|director|head|associate|programmer|researcher|specialist|administrator|officer|member of technical staff|mts)\b/i;
const DEGREE = /\b(b\.?\s?tech|m\.?\s?tech|b\.?\s?e\.?|m\.?\s?e\.?|b\.?\s?sc|m\.?\s?sc|b\.?\s?s\.?|m\.?\s?s\.?|bachelor|master|ph\.?\s?d|mba|bca|mca|diploma|high school|secondary|hsc|ssc|class (?:x|xii|10|12))\b/i;
const SCHOOL = /\b(university|college|institute|school|iit|nit|iiit|bits|academy|vidyalaya)\b/i;

const SECTIONS: [RegExp, string][] = [
  [/^(professional |work |employment )?(experience|history)$|^work$|^employment$|^career$/i, "experience"],
  [/^education(al)?( background| qualifications?)?$|^academics?$/i, "education"],
  [/^(personal |academic |key |selected |side )?projects?$/i, "project"],
  [/^(technical |core |key )?skills?( (and|&) (tools|technologies|interests))?$|^technologies$|^tech stack$|^tools$|^top skills$/i, "skill"],
  [/^(achievements?|awards?|honou?rs?|accomplishments?|awards and achievements|honors? (and|&) awards?)$/i, "achievement"],
  [/^(certifications?|certificates?|licenses? (and|&) certifications?|courses?)$/i, "certification"],
  [/^(summary|about( me)?|profile|objective|professional summary|career objective)$/i, "summary"],
  [/^(contact|links|social|profiles)$/i, "contact"],
];

const strip = (s: string) => s.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
const isBullet = (s: string) => /^\s*([-*•●▪◦–]|\d+[.)])\s+/.test(s);
const unbullet = (s: string) => strip(s.replace(/^\s*([-*•●▪◦–]|\d+[.)])\s+/, ""));

function sectionOf(line: string): string | null {
  const t = strip(line).replace(/[:|]+$/, "").trim();
  if (!t || t.length > 40) return null;
  for (const [re, k] of SECTIONS) if (re.test(t)) return k;
  return null;
}

// ---------- rules ----------

export function rulesExtract(md: string): ExtractResult {
  const notes: string[] = [];
  const out: Candidate[] = [];
  const field = (f: string, v: string) => v.trim() && out.push({ section: "basics", data: { field: f, value: v.trim() } });
  const raw = md.split(/\n/);
  // group lines under section headings
  const groups: { kind: string; lines: string[] }[] = [{ kind: "top", lines: [] }];
  for (const l of raw) {
    const k = sectionOf(l);
    if (k) groups.push({ kind: k, lines: [] });
    else if (l.trim()) groups[groups.length - 1].lines.push(l);
  }
  const all = raw.join("\n");
  const email = all.match(EMAIL)?.[0];
  if (email) field("email", email);
  const phone = all.replace(EMAIL, "").match(PHONE)?.[0];
  if (phone && phone.replace(/\D/g, "").length >= 10) field("phone", phone.trim());
  const urls = new Set<string>();
  for (const m of all.replace(EMAIL, " ").matchAll(URL_RE)) urls.add(m[0].replace(/[.,;]+$/, ""));
  for (const u of urls) out.push({ section: "link", data: { label: /linkedin/i.test(u) ? "LinkedIn" : /github/i.test(u) ? "GitHub" : "", url: u } });

  const top = groups[0].lines.map(strip).filter((l) => l && !EMAIL.test(l) && !(l.match(URL_RE)?.[0] === l));
  if (top[0] && top[0].length <= 40 && !/\d{3}/.test(top[0])) field("name", top[0].replace(/\|.*$/, "").trim());
  if (top[1] && top[1].length <= 120 && !EMAIL.test(top[1]) && !PHONE.test(top[1])) field("headline", top[1]);

  for (const g of groups.slice(1)) {
    if (g.kind === "summary") field("summary", g.lines.map(strip).join(" "));
    else if (g.kind === "experience") out.push(...experience(g.lines));
    else if (g.kind === "education") out.push(...education(g.lines));
    else if (g.kind === "project") out.push(...projects(g.lines));
    else if (g.kind === "skill") out.push(...skills(g.lines));
    else if (g.kind === "achievement") for (const l of g.lines) { const t = isBullet(l) ? unbullet(l) : strip(l); if (t.length > 3) out.push({ section: "achievement", data: { text: t } }); }
    else if (g.kind === "certification") for (const l of g.lines) { const t = isBullet(l) ? unbullet(l) : strip(l); if (t.length > 3) out.push({ section: "certification", data: { name: t.replace(RANGE, "").replace(/[–—-]\s*$/, "").trim() } }); }
  }
  if (groups.length === 1) notes.push("No section headings were found, so only contact details were read. With an AI key, the whole text is sorted into sections.");
  else notes.push("Read with simple heading rules (no AI key). Check each item; an AI key gives a cleaner split.");
  return { candidates: out, method: "rules", notes };
}

function splitHeader(h: string): { org: string; role: string } {
  const t = strip(h).replace(/[|,–—-]+\s*$/, "").trim();
  const at = t.match(/^(.*?)\s+(?:at|@)\s+(.*)$/i);
  if (at) return { role: at[1].trim(), org: at[2].trim() };
  const parts = t.split(/\s*(?:\||–|—|\s-\s|,)\s*/).filter(Boolean);
  if (parts.length >= 2) {
    const roleFirst = ROLE_WORDS.test(parts[0]) && !ROLE_WORDS.test(parts[1]);
    return roleFirst ? { role: parts[0], org: parts[1] } : { org: parts[0], role: parts[1] };
  }
  return ROLE_WORDS.test(t) ? { role: t, org: "" } : { org: t, role: "" };
}

function experience(lines: string[]): Candidate[] {
  const out: Candidate<"experience">[] = [];
  let pending: string[] = [];
  for (const l of lines) {
    if (isBullet(l)) { if (out.length) out[out.length - 1].data.bullets.push(unbullet(l)); continue; }
    const m = l.match(RANGE);
    if (m) {
      const rest = strip(l.replace(RANGE, " ")).replace(/[|,–—-]+\s*$/, "");
      const head = [...pending, rest].filter(Boolean);
      const { org, role } = head.length >= 2 ? (ROLE_WORDS.test(head[0]) ? { role: head[0], org: head[1] } : { org: head[0], role: head[1] }) : splitHeader(head[0] ?? "");
      out.push({ section: "experience", data: { org: org.replace(/,\s*[A-Z][a-z]+(,.*)?$/, ""), role, start: m[1], end: m[2], bullets: [], tech: [] } });
      pending = [];
    } else {
      const t = strip(l);
      if (out.length && !pending.length && !out[out.length - 1].data.role && ROLE_WORDS.test(t)) out[out.length - 1].data.role = t;
      else if (out.length && !pending.length && !out[out.length - 1].data.org && t.length < 60) out[out.length - 1].data.org = t;
      else if (out.length && out[out.length - 1].data.bullets.length === 0 && t.length > 60) out[out.length - 1].data.bullets.push(t);
      else pending = [...pending, t].slice(-2);
    }
  }
  return out.filter((e) => e.data.org || e.data.role);
}

function education(lines: string[]): Candidate[] {
  const out: Candidate<"education">[] = [];
  for (const l of lines) {
    const t = isBullet(l) ? unbullet(l) : strip(l);
    const m = t.match(RANGE), single = t.match(/\b(19|20)\d{2}\b/);
    if (SCHOOL.test(t) && !DEGREE.test(t.replace(SCHOOL, ""))) out.push({ section: "education", data: { school: t.replace(RANGE, "").replace(/[|,–—-]+\s*$/, "").trim(), degree: "", start: m?.[1] ?? "", end: m?.[2] ?? single?.[0] ?? "" } });
    else if (DEGREE.test(t)) {
      const last = out[out.length - 1];
      const grade = t.match(/\b(?:cgpa|gpa|percentage|score)\s*[:-]?\s*[\d.]+(?:\s*\/\s*[\d.]+)?%?/i)?.[0];
      const deg = t.replace(RANGE, "").replace(grade ?? "\u0000", "").replace(/\b(19|20)\d{2}\b/, "").replace(/[\s|,–—-]+$/, "").trim();
      if (last && !last.data.degree) { last.data.degree = deg; if (grade) last.data.grade = grade; if (!last.data.end && (m || single)) { last.data.start = m?.[1] ?? ""; last.data.end = m?.[2] ?? single![0]; } }
      else out.push({ section: "education", data: { school: SCHOOL.test(t) ? deg : "", degree: deg, start: m?.[1] ?? "", end: m?.[2] ?? single?.[0] ?? "", grade } });
    }
  }
  return out.filter((e) => e.data.school || e.data.degree);
}

function projects(lines: string[]): Candidate[] {
  const out: Candidate<"project">[] = [];
  for (const l of lines) {
    if (isBullet(l) && out.length) { out[out.length - 1].data.bullets.push(unbullet(l)); continue; }
    const t = strip(l);
    if (!t) continue;
    if (out.length && t.length > 80) { out[out.length - 1].data.description ||= t; continue; }
    const [name, ...rest] = t.replace(RANGE, "").split(/\s*[|–—:]\s*/);
    const url = t.match(URL_RE)?.[0];
    const tech = rest.join(", ").split(/\s*,\s*/).filter((x) => x && x.length < 25 && !URL_RE.test(x));
    URL_RE.lastIndex = 0;
    out.push({ section: "project", data: { name: name.trim(), description: "", url, tech, bullets: [] } });
  }
  return out.filter((p) => p.data.name && p.data.name.length < 80);
}

function skills(lines: string[]): Candidate[] {
  const out: Candidate<"skill">[] = [];
  for (const l of lines) {
    let t = isBullet(l) ? unbullet(l) : strip(l);
    let category: string | undefined;
    const m = t.match(/^([A-Za-z &/]{2,30}):\s*(.+)$/);
    if (m) { category = m[1].trim(); t = m[2]; }
    for (const s of t.split(/\s*[,|;•·]\s*|\s{2,}/)) {
      const name = s.replace(/\(.*?\)/g, "").trim();
      if (name && name.length <= 40 && !/^and$/i.test(name)) out.push({ section: "skill", data: category ? { name, category } : { name } });
    }
  }
  return out;
}

// ---------- AI ----------

export const EXTRACT_SYSTEM = `You copy facts about one person out of a document (a resume, a LinkedIn profile, or a personal website) into JSON.
Rules: copy text faithfully. Do not invent, improve, summarise or reword anything. Leave out what is not in the document.
Dates exactly as written (e.g. "Jun 2019", "2019", "Present"). Bullets verbatim, one string each.
Return ONLY JSON with this shape (omit empty fields and empty arrays):
{"basics":{"name":"","headline":"","email":"","phone":"","location":"","summary":""},
 "experience":[{"org":"","role":"","start":"","end":"","location":"","bullets":[""],"tech":[""]}],
 "projects":[{"name":"","description":"","url":"","tech":[""],"bullets":[""],"start":"","end":""}],
 "skills":[{"name":"","category":""}],
 "education":[{"school":"","degree":"","field":"","start":"","end":"","grade":""}],
 "achievements":[""],
 "certifications":[{"name":"","issuer":"","date":"","url":""}],
 "links":[{"label":"","url":""}]}`;

interface AiShape {
  basics?: Record<string, string>;
  experience?: { org?: string; role?: string; start?: string; end?: string; location?: string; bullets?: string[]; tech?: string[] }[];
  projects?: { name?: string; description?: string; url?: string; tech?: string[]; bullets?: string[]; start?: string; end?: string }[];
  skills?: ({ name?: string; category?: string } | string)[];
  education?: { school?: string; degree?: string; field?: string; start?: string; end?: string; grade?: string }[];
  achievements?: string[];
  certifications?: { name?: string; issuer?: string; date?: string; url?: string }[];
  links?: { label?: string; url?: string }[];
}

const s = (v: unknown) => (typeof v === "string" ? v.trim() : "");
const arr = (v: unknown) => (Array.isArray(v) ? v.map(s).filter(Boolean) : []);
const opt = (v: unknown) => s(v) || undefined;

export function parseAiExtract(text: string): Candidate[] {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const a = body.indexOf("{"), b = body.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("The AI did not return JSON. Try again or pick a stronger model in Settings → AI.");
  const j = JSON.parse(body.slice(a, b + 1)) as AiShape;
  const out: Candidate[] = [];
  for (const [field, value] of Object.entries(j.basics ?? {})) if (["name", "headline", "email", "phone", "location", "summary"].includes(field) && s(value)) out.push({ section: "basics", data: { field, value: s(value) } });
  for (const e of j.experience ?? []) if (s(e.org) || s(e.role)) out.push({ section: "experience", data: { org: s(e.org), role: s(e.role), start: s(e.start), end: s(e.end), location: opt(e.location), bullets: arr(e.bullets), tech: arr(e.tech) } });
  for (const p of j.projects ?? []) if (s(p.name)) out.push({ section: "project", data: { name: s(p.name), description: s(p.description), url: opt(p.url), tech: arr(p.tech), bullets: arr(p.bullets), start: opt(p.start), end: opt(p.end) } });
  for (const k of j.skills ?? []) { const name = typeof k === "string" ? s(k) : s(k.name); if (name) out.push({ section: "skill", data: typeof k === "object" && s(k.category) ? { name, category: s(k.category) } : { name } }); }
  for (const e of j.education ?? []) if (s(e.school) || s(e.degree)) out.push({ section: "education", data: { school: s(e.school), degree: s(e.degree), field: opt(e.field), start: s(e.start), end: s(e.end), grade: opt(e.grade) } });
  for (const t of arr(j.achievements)) out.push({ section: "achievement", data: { text: t } });
  for (const c of j.certifications ?? []) if (s(c.name)) out.push({ section: "certification", data: { name: s(c.name), issuer: opt(c.issuer), date: opt(c.date), url: opt(c.url) } });
  for (const l of j.links ?? []) if (s(l.url)) out.push({ section: "link", data: { label: s(l.label), url: s(l.url) } });
  return out;
}
