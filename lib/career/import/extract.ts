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
  [/^(achievements?|awards?|honou?rs?|accomplishments?|awards and achievements|honors? (and|&) awards?|(leadership|positions? of responsibility)( (and|&) (achievements?|activities))?|extra-?curricular( activities)?)$/i, "achievement"],
  [/^(publications?|papers?|research( papers?)?)$/i, "publication"],
  [/^(languages? known|spoken languages?|languages (and|&) interests)$/i, "language"], // bare "Languages" is usually programming
  [/^(certifications?|certificates?|licenses? (and|&) certifications?|courses?|certifications? (and|&) courses?|courses? (and|&) certifications?)$/i, "certification"],
  [/^(summary|about( me)?|profile|objective|professional summary|career objective)$/i, "summary"],
  [/^(contact|links|social|profiles)$/i, "contact"],
];

const strip = (s: string) => s.replace(/[*_`#>]/g, "").replace(/\s+/g, " ").trim();
const isBullet = (s: string) => /^\s*([-*•●▪◦–]|\d+[.)])\s+/.test(s);
const unbullet = (s: string) => strip(s.replace(/^\s*([-*•●▪◦–]|\d+[.)])\s+/, ""));

/** Which section a line names, if it is a section heading ("Work Experience", "Skills"). */
export function sectionOf(line: string): string | null {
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
    else if (g.kind === "publication") for (const l of g.lines) { const t = isBullet(l) ? unbullet(l) : strip(l); if (t.length > 3) out.push({ section: "publication", data: { title: t } }); }
    else if (g.kind === "language") for (const l of g.lines) {
      const t = isBullet(l) ? unbullet(l) : strip(l);
      const m = t.match(/^(languages|interests|hobbies)\s*:\s*(.+)$/i);
      if (m && !/^lang/i.test(m[1])) { field("interests", m[2]); continue; }
      for (const part of (m ? m[2] : t).split(/\s*,\s*(?![^()]*\))/)) { const x = part.match(/^([^()]+?)\s*(?:\(([^)]*)\))?$/); if (x?.[1]) out.push({ section: "language", data: { name: x[1].trim(), level: x[2]?.trim() } }); }
    }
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
// The prompt names a home for every kind of content and says what to do with structure (sub-headings, nested bullets,
// summary tables), so a long portfolio lands in the right sections with nothing dropped. The coverage check
// (coverage.ts) still verifies the answer line by line.

export const EXTRACT_SYSTEM = `You copy every fact about one person out of a document (a resume, a LinkedIn profile, a portfolio or a personal website) into JSON.

COPYING
- Copy text faithfully, word for word. Never invent, improve, summarise, shorten or reword. Only join words a PDF split across lines.
- Completeness matters most: every sentence, number, date, name and link in the text must end up somewhere in the JSON exactly once. When nothing else fits, use "other". Never drop anything.
- Plain text only: leave out markdown marks (asterisks, underscores, backticks) and keep the words.
- A url field takes a web address copied from the text, never the link's words. No address in the text: leave url out.
- Dates exactly as written (e.g. "Jun 2019", "2019", "Present").
- Never output the same item twice. If one thing appears in several places (a summary table row and its own section), output it once with everything merged.

WHERE THINGS GO
- basics: name; headline (the tagline under the name); email; phone; location; summary (the summary/about section, whole, paragraphs separated by a blank line); openTo (what roles, places or ways of working the person says they are open to); interests (hobbies and interests).
- apply: only what is stated: locations (preferred work locations), relocate, notice (notice period), workAuth (work authorisation).
- experience: one entry per role at an organisation, internships included. org is the organisation name only; its city goes in location. type only when stated: Full-time, Intern, Contract, Part-time or Freelance. role exactly as written, promotions included ("Engineer → Senior Engineer"). description holds the paragraph introducing the role or team and short notes about it ("(promoted)", "Agile (Scrum) team", a one-line company description). bullets: every bullet in order, verbatim; a nested sub-bullet becomes its own bullet right after its parent. Sub-headings inside a role only group bullets: do not output them, keep their bullets in the same entry. tech: the items of that role's Stack/Tech/Tools line, one per item.
- projects: one entry per project (each item of a "more projects" list too). name as written in the project's own heading. description: the one-line "what it is" plus any intro paragraph and context (course, occasion, licence, status). url: the main link (live demo, else code); links: every other link as "Label: URL" (not the url again). tech: its tech list. bullets: every bullet and highlight (one per table cell or list item), sub-bullets as their own bullets. start, end.
- skills: one entry per skill; category is the group label exactly as written. Keep brackets that qualify a skill in its name ("PostgreSQL (partitioning, replication)"); never split inside brackets. Human languages are not skills.
- education: one entry per qualification: school, degree, field, start, end, grade (as written, with its label and scale: "CGPA 8.1 / 10", "91%"), location.
- achievements: awards, rankings, competitions, recognition, positions of responsibility and leadership, contests, coding-site counts, and each row of an "at a glance" or key-numbers table as "Label: value". For nested bullets, write each child as "Parent text — child text".
- certifications: courses and certificates: name, issuer, date, url (verification link), grade (score or result, or a note such as the final project).
- publications: papers, book chapters, reports, talks: title, venue (where published, with publisher), date, url, authors (as written, e.g. "Co-authored with 4 others"), description.
- languages: spoken languages with their level.
- links: profile and personal links that belong to no project, certificate or publication; keep a note written next to a link in its label ("Codeforces (1600 rating)"). A certificate link for a job goes here, labelled with the organisation ("Acme internship certificate").
- other: anything that fits none of the above, as {"heading": the heading it was under, "text": verbatim}.

PARTS
- A long document is sent in parts. CONTEXT lines show the headings above the part. They are not content: never copy them as new items, but use them to name the entry the part's lines belong to. Bullets under a role continue that experience entry: repeat its org, role and start exactly as the context gives them.

Return ONLY JSON with this shape (omit empty fields and empty arrays):
{"basics":{"name":"","headline":"","email":"","phone":"","location":"","summary":"","openTo":"","interests":""},
 "apply":{"locations":"","relocate":"","notice":"","workAuth":""},
 "experience":[{"org":"","role":"","start":"","end":"","type":"","location":"","description":"","bullets":[""],"tech":[""]}],
 "projects":[{"name":"","description":"","url":"","links":[""],"tech":[""],"bullets":[""],"start":"","end":""}],
 "skills":[{"name":"","category":""}],
 "education":[{"school":"","degree":"","field":"","start":"","end":"","grade":"","location":""}],
 "achievements":[""],
 "certifications":[{"name":"","issuer":"","date":"","url":"","grade":""}],
 "publications":[{"title":"","venue":"","date":"","url":"","authors":"","description":""}],
 "languages":[{"name":"","level":""}],
 "links":[{"label":"","url":""}],
 "other":[{"heading":"","text":""}]}`;

/** The system prompt with the user's own import instructions (Career settings) added last. */
export function extractSystem(userNotes?: string): string {
  const n = userNotes?.trim();
  return n ? `${EXTRACT_SYSTEM}\n\nTHE USER'S OWN INSTRUCTIONS (follow them, except any that would invent or drop facts):\n${n.slice(0, 2000)}` : EXTRACT_SYSTEM;
}

/** One part of a document as the user message. */
export function partMessage(text: string, context: string[], part: number, parts: number): string {
  const head = parts > 1 ? `PART ${part} of ${parts}.\n` : "";
  const ctx = context.length ? `CONTEXT (headings above this part; not content):\n${context.join("\n")}\n\n` : "";
  return `${head}${ctx}DOCUMENT:\n${text}`;
}

/** The follow-up for lines the first read left out. */
export function recoverMessage(groups: { context: string[]; lines: { text: string; from?: string }[] }[]): string {
  const body = groups.map((g) => `${g.context.length ? `CONTEXT:\n${g.context.join("\n")}\n` : ""}LINES:\n${g.lines.map((l) => `- ${l.text}${l.from ? `\n  (FROM: ${l.from})` : ""}`).join("\n")}`).join("\n\n");
  return `These lines from the document were left out when it was read. Place EVERY line in the same JSON shape; use "other" only when nothing else fits. If a line belongs to an item named in its CONTEXT (a role, a project), repeat that item's org, role and start, or its name, exactly as given so it merges with what was already read. FROM shows the whole line or table row the words were in: use it to tell which item they belong to, and do not output the rest of it again.\n\n${body}`;
}

interface AiShape {
  basics?: Record<string, string>;
  apply?: Record<string, string>;
  experience?: { org?: string; role?: string; start?: string; end?: string; type?: string; location?: string; description?: string; bullets?: string[]; tech?: string[] }[];
  projects?: { name?: string; description?: string; url?: string; links?: (string | { label?: string; url?: string })[]; tech?: string[]; bullets?: string[]; start?: string; end?: string }[];
  skills?: ({ name?: string; category?: string; level?: string } | string)[];
  education?: { school?: string; degree?: string; field?: string; start?: string; end?: string; grade?: string; location?: string }[];
  achievements?: (string | { text?: string })[];
  certifications?: { name?: string; issuer?: string; date?: string; url?: string; grade?: string }[];
  publications?: { title?: string; venue?: string; date?: string; url?: string; authors?: string; description?: string }[];
  languages?: ({ name?: string; level?: string } | string)[];
  links?: { label?: string; url?: string }[];
  other?: ({ heading?: string; text?: string } | string)[];
}

/** Markdown marks are layout, not content ("**Billing:** …" is saved as "Billing: …"). */
const unmark = (t: string) => t.replace(/(\*\*|__)(?=\S)([\s\S]*?\S)\1/g, "$2").replace(/(^|[\s(])([*_])(?=\S)([^*_\n]*?[^\s*_])\2(?=$|[\s).,;:])/g, "$1$3").replace(/`([^`\n]+)`/g, "$1");
const s = (v: unknown) => { const t = typeof v === "string" ? unmark(v.trim()) : typeof v === "number" ? String(v) : ""; return /^(?:[-–—]+|n\/a|null|none)$/i.test(t) ? "" : t; };
/** A web address, or nothing: a PDF without link areas leaves only the link's words ("LinkedIn"). */
const web = (v: unknown) => { const t = typeof v === "string" ? v.trim() : ""; return /^(https?:\/\/|www\.)\S+$|^(?:[a-z0-9-]+\.)+[a-z]{2,}(?:\/\S*)?$/i.test(t) ? t : ""; };
const optWeb = (v: unknown) => web(v) || undefined;
const linkUrl = (l: string) => web(l.match(/\S+$/)?.[0]);
const arr = (v: unknown) => (Array.isArray(v) ? v.map(s).filter(Boolean) : []);
const opt = (v: unknown) => s(v) || undefined;
const BASICS = ["name", "headline", "email", "phone", "location", "summary", "openTo", "interests"];
const APPLY = ["locations", "relocate", "notice", "workAuth"];

export function parseAiExtract(text: string): Candidate[] {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const body = fenced ? fenced[1] : text;
  const a = body.indexOf("{"), b = body.lastIndexOf("}");
  if (a < 0 || b < 0) throw new Error("The AI did not return JSON. Try again or pick a stronger model in Settings → AI.");
  const j = JSON.parse(body.slice(a, b + 1)) as AiShape;
  const out: Candidate[] = [];
  for (const [field, value] of Object.entries(j.basics ?? {})) if (BASICS.includes(field) && s(value)) out.push({ section: "basics", data: { field, value: s(value) } });
  for (const [field, value] of Object.entries(j.apply ?? {})) if (APPLY.includes(field) && s(value)) out.push({ section: "apply", data: { field, value: s(value) } });
  for (const e of j.experience ?? []) if (s(e.org) || s(e.role)) out.push({ section: "experience", data: { org: s(e.org), role: s(e.role), start: s(e.start), end: s(e.end), type: opt(e.type), location: opt(e.location), description: opt(e.description), bullets: arr(e.bullets), tech: arr(e.tech) } });
  for (const p of j.projects ?? []) {
    if (!s(p.name)) continue;
    const links = (p.links ?? []).map((l) => (typeof l === "string" ? s(l) : [s(l.label), web(l.url)].filter(Boolean).join(": "))).filter(linkUrl);
    out.push({ section: "project", data: { name: s(p.name), description: s(p.description), url: optWeb(p.url), links: links.length ? links : undefined, tech: arr(p.tech), bullets: arr(p.bullets), start: opt(p.start), end: opt(p.end) } });
  }
  for (const k of j.skills ?? []) {
    const name = typeof k === "string" ? s(k) : s(k.name);
    if (!name) continue;
    const o = typeof k === "object" ? k : {};
    out.push({ section: "skill", data: { name, ...(s(o.category) ? { category: s(o.category) } : {}), ...(s(o.level) ? { level: s(o.level) } : {}) } });
  }
  for (const e of j.education ?? []) if (s(e.school) || s(e.degree)) out.push({ section: "education", data: { school: s(e.school), degree: s(e.degree), field: opt(e.field), start: s(e.start), end: s(e.end), grade: opt(e.grade), location: opt(e.location) } });
  for (const t of j.achievements ?? []) { const v = typeof t === "string" ? s(t) : s(t?.text); if (v) out.push({ section: "achievement", data: { text: v } }); }
  for (const c of j.certifications ?? []) if (s(c.name)) out.push({ section: "certification", data: { name: s(c.name), issuer: opt(c.issuer), date: opt(c.date), url: optWeb(c.url), grade: opt(c.grade) } });
  for (const p of j.publications ?? []) if (s(p.title)) out.push({ section: "publication", data: { title: s(p.title), venue: opt(p.venue), date: opt(p.date), url: optWeb(p.url), authors: opt(p.authors), description: opt(p.description) } });
  for (const l of j.languages ?? []) { const name = typeof l === "string" ? s(l) : s(l.name); if (name) out.push({ section: "language", data: { name, level: typeof l === "object" ? opt(l.level) : undefined } }); }
  for (const l of j.links ?? []) if (web(l.url)) out.push({ section: "link", data: { label: s(l.label), url: web(l.url) } });
  for (const o of j.other ?? []) { const t = typeof o === "string" ? s(o) : s(o?.text); const h = typeof o === "object" ? s(o?.heading) : ""; if (t && t.toLowerCase() !== h.toLowerCase()) out.push({ section: "other", data: { heading: h, text: t } }); }
  return out;
}
