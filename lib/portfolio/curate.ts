// A first portfolio from My details. My details keeps everything, because resumes and applications need it; a portfolio is
// what a visitor reads. So this selects, but generously: every real job with its strongest results, every project worth a
// look, the skills with the proven ones first, awards, certificates and papers. Nothing is said twice, and the designs show
// the first few points of each and fold the rest, so a full record still reads quickly. What was left out is offered in
// the editor (lib/portfolio/ideas.ts).
// Works without AI. With a key, lib/portfolio/curator.ts writes over this and a judge checks it.
// Pure module (no aliases) so `node --test` can run it.
import type { Fact, SectionData } from "../career/types.ts";
import { normText } from "../career/identity.ts";
import { newestFirst } from "../career/order.ts";
import { applyTidy, planTidy, sameStory } from "../career/consolidate.ts";
import { monthOf } from "../profile/career.ts";
import { orgName, roleName, shortName } from "./names.ts";
import { active, defaultTheme, awardFrom, field, itemFromFact, pid, sec, type PItem, type PortfolioContent, type PSection } from "./model.ts";

/** How much a visitor is shown. The AI curator and its judge use the same limits. */
export const LIMITS = { jobs: 6, bulletsNow: 10, bullets: 5, projects: 8, projectBullets: 5, skills: 48, groups: 9, perGroup: 9, certs: 6, wins: 6, papers: 6, links: 5, pitch: 160, about: 600, line: 220, bullet: 240, headline: 60 } as const;

const tidyText = (s: string | undefined) => (s ?? "").replace(/\(promoted\)/gi, "").replace(/\s+/g, " ").trim();
/** Cut at the end of a sentence or clause, never in the middle of a word. */
export function clip(s: string | undefined, max: number): string {
  const t = cut(tidyText(s), max), open = t.lastIndexOf("("); // a bracket the cut left open goes, with what was in it
  return open > t.lastIndexOf(")") ? `${t.slice(0, open).replace(/[\s,;:–-]+$/, "")}.` : t;
}
function cut(t: string, max: number): string {
  if (t.length <= max) return t;
  const head = t.slice(0, max + 1), ends = [...head.matchAll(/[.!?](?=\s)/g)].map((m) => m.index! + 1).filter((i) => i > max * 0.35);
  if (ends.length) return head.slice(0, ends[ends.length - 1]);
  const clause = [...head.matchAll(/[,;](?=\s)|\s(?=and |by |using |with |while |including |ensuring |for )/g)].map((m) => m.index!).filter((i) => i > max * 0.45);
  return `${head.slice(0, clause.length ? clause[clause.length - 1] : head.lastIndexOf(" ")).replace(/[\s,;:–-]+$/, "").replace(/\s\w+ing$/, "")}.`;
}

const VERB = /^(achieved|architected|authored|automated|brought|built|created|cut|decreased|delivered|designed|developed|drove|eliminated|exported|founded|improved|increased|introduced|launched|led|migrated|moved|optimi[sz]ed|owned|produced|raised|reached|rebuilt|recovered|reduced|removed|replaced|restored|root-caused|saved|scaled|secured|shipped|solved|trained|turned|unblocked|won|wrote)\b/i;
/** "Dual-ID migration (2024–2025): Cut lookups from 30 s to 5 s." → "Cut lookups from 30 s to 5 s.": the label is for a document's
 * reader, the result is for a visitor. */
export const plainLine = (s: string) => { const t = tidyText(s).replace(/^[-•*]\s*/, ""), m = t.match(/^[A-Z][^.:;]{2,70}?(?:\s*\([^)]*\))?:\s+(?=[A-Z0-9>~])(.+)$/); return m && m[1].length > 40 ? m[1] : t; };
/** How much a line proves: a result with a number, led by a verb, short enough to read. */
export function strength(said: string): number {
  const line = plainLine(said).replace(/\b(19|20)\d{2}\b/g, ""), nums = (line.match(/\d[\d,.]*\s?(%|x|×|k|m|b|gb|tb|ms|s|million|billion|\+)?/gi) ?? []).length;
  return Math.min(3, nums) * 2 + (/\b(from|to)\b.*\d|→|\d+%/.test(line) ? 2 : 0) + (VERB.test(line) ? 3 : 0) - (line.length > 260 ? 2 : 0) - (line.length < 40 ? 3 : 0) - (/^(i|i'm|it|this|fixes|these|the|they|was|worked|behind|during|many)\b/i.test(line) ? 3 : 0) - (/^[^.]*·/.test(line) ? 9 : 0) - (/:$/.test(line.trim()) ? 9 : 0) + (/\b(billion|million)\b|\d\s?(k|gb|tb)\b(?! lines)|\b(microservices|countries)\b/i.test(line) ? 2 : 0) - ((line.match(/,/g) ?? []).length > 6 ? 3 : 0) - (/\b(commits?|pull requests|tests)\b/i.test(line) && !VERB.test(line) ? 4 : 0) - (/\b(code reviews?|documentation|agile|scrum|meetings?)\b/i.test(line) ? 3 : 0);
}

/** The strongest lines, each telling a different story. */
export function pickLines(all: string[], n: number, not: string[] = []): string[] {
  const out: string[] = [], lines = all.map(plainLine), opening = (s: string) => normText(s).split(" ").filter((w) => w.length > 3).slice(0, 9);
  for (const l of lines.map((x, i) => ({ x, i, s: strength(x) })).sort((a, b) => b.s - a.s || a.i - b.i)) {
    if (out.length >= n || l.s <= (out.length < 2 ? -3 : 0)) break; // two plain lines beat an empty job
    const mine = opening(l.x);
    if ([...not, ...out].some((o) => sameStory(o, l.x) || opening(o).filter((w) => mine.includes(w)).length >= 4)) continue;
    out.push(l.x);
  }
  return out.map((x) => clip(x, LIMITS.bullet));
}

/** "SDE 2 @ Acme, ex Globex (Full stack, …)" is a LinkedIn headline; a page needs the role. */
function role(facts: Fact[], job: SectionData["experience"] | undefined): string {
  const own = tidyText(field(facts, "basics", "headline"));
  if (own && own.length <= LIMITS.headline && !/[@|(]/.test(own)) return own;
  return job ? `${job.role.replace(/\s*\(.*?\)/g, "")}${job.org ? ` at ${orgName(job.org)}` : ""}` : clip(own.split(/[@|(]/)[0], LIMITS.headline).replace(/\.$/, "");
}
/** Descriptions merged from two sources are kept as paragraphs; a page shows one of them. */
export const paragraph = (s: string) => s.split(/\n\s*\n/).map((x) => x.trim()).find((x) => x.length > 40) ?? s.split(/\n\s*\n/)[0];

const months = (d: SectionData["experience"]) => { const at = (s: string) => { const y = Number(s.match(/\d{4}/)?.[0] ?? 0), m = "janfebmaraprmayjunjulaugsepoctnovdec".indexOf(s.toLowerCase().slice(0, 3)); return y * 12 + (m >= 0 ? m / 3 : 0); }; return /present|current|now/i.test(d.end) ? 999 : d.end && d.start ? at(d.end) - at(d.start) : 0; };
export const SIDE = /\b(volunteer|sponsorship|coordinator|member|ambassador|club|society|advis[eo]r)\b/i;

function jobs(facts: Fact[]): Fact[] {
  const all = facts.filter((f) => f.section === "experience").sort((a, b) => newestFirst(a.data as object, b.data as object));
  const real = all.filter((f) => { const d = f.data as SectionData["experience"]; return !SIDE.test(d.role) && (d.bullets.length > 0 || !!d.description); });
  // a two-month stop between two longer jobs is dropped only when there is plenty without it
  let keep = real.length ? real : all;
  while (keep.length > LIMITS.jobs) { const short = keep.reduce((a, b) => (months(b.data as never) < months(a.data as never) ? b : a)); keep = keep.filter((f) => f !== short); }
  return keep;
}

function projects(facts: Fact[]): Fact[] {
  const worth = (f: Fact) => { const d = f.data as SectionData["project"]; return Math.min(6, d.bullets.length) * 2 + (d.url ? 3 : 0) + Math.min(4, d.tech.length) + (d.description.length > 40 ? 2 : 0) + (d.links?.length ? 1 : 0) + Math.min(8, Math.log2(1 + (d.stars ?? 0)) * 2) - (/\b(college|course|assignment|tutorial|follow-up|first)\b/i.test(`${d.name} ${d.description}`) ? 4 : 0); };
  const all = facts.filter((f) => f.section === "project").sort((a, b) => worth(b) - worth(a)), says = (f: Fact) => { const d = f.data as SectionData["project"]; return d.bullets.length > 0 || tidyText(d.description).length > 30; };
  const good = all.filter((f) => says(f) && worth(f) >= 4 && !/^(this|a) (notebook|repo|tutorial)\b/i.test((f.data as SectionData["project"]).description)); // the detailed ones first, the small ones after them
  return (good.length >= 2 ? good : all.filter((f) => (f.data as SectionData["project"]).description)).slice(0, LIMITS.projects);
}

const GROUP: [RegExp, string][] = [[/^(programming )?lang/i, "Languages"], [/front|^ui\b|web/i, "Frontend"], [/back|server|\bapi/i, "Backend"], [/\bai\b|\bml\b|llm|machine|deep learn/i, "AI and ML"], [/data|storage|sql|messag/i, "Data"], [/cloud|devops|infra|deploy|platform/i, "Cloud and DevOps"], [/reliab|test|observ|monitor/i, "Reliability and testing"], [/secur|auth/i, "Security"], [/mobile|android|ios/i, "Mobile"], [/embed|iot|hardware/i, "Embedded"], [/fundament|concept|cs\b|computer science/i, "Fundamentals"]];
const ABSTRACT = /\b(design|optimi[sz]ation|logging|alerting|response|workflows?|microservices|monolith|accessibility|integration|engineering|signatures?|ledgers?|evaluation|oop|solid|git|rate limiting)\b/i;
export const skillGroup = (category: string | undefined) => GROUP.find(([re]) => re.test(category ?? ""))?.[1] ?? (category?.trim() || "Tools");

/** Skills, the ones the work proves first, in named groups. A name in the list but nowhere in the work still counts, after them. */
export function rankSkills(facts: Fact[]): { f: Fact; group: string; proven: boolean; s: number }[] {
  const text = (f: Fact) => { const d = f.data as unknown as { bullets?: string[]; tech?: string[]; description?: string }; return ` ${normText([d.description, ...(d.bullets ?? []), ...(d.tech ?? [])].join(" "))} `; };
  const jobText = facts.filter((f) => f.section === "experience").map(text), projText = facts.filter((f) => f.section === "project").map(text);
  return facts.filter((f) => f.section === "skill").map((f, i) => {
    const d = f.data as SectionData["skill"], n = normText(d.name.replace(/\(.*?\)/g, "").replace(/^apache /i, ""));
    const hits = n ? jobText.reduce((m, t) => m + Math.min(4, t.split(` ${n} `).length - 1) * 2, 0) + projText.reduce((m, t) => m + Math.min(2, t.split(` ${n} `).length - 1), 0) : 0, vague = ABSTRACT.test(d.name);
    return { f, group: skillGroup(d.category), proven: hits > 0 && !vague, s: hits + (d.level ? 3 : 0) + (f.source === "user" ? 6 : 0) - (vague ? 5 : 0) - (d.name.length > 26 ? 4 : 0) - i / 1000 };
  }).sort((a, b) => b.s - a.s);
}
function skills(facts: Fact[]): PSection | null {
  const ranked = rankSkills(facts); if (!ranked.length) return null;
  // three rounds: the best few of every group, then the rest of what the work proves, then names to round a group off
  const few = ranked.length <= 24, groups = new Map<string, PItem[]>(), used = new Set<Fact>(); let total = 0;
  for (const [proven, most] of [[true, 4], [true, LIMITS.perGroup], [false, few ? LIMITS.perGroup : 5]] as const) for (const r of ranked) {
    if (total >= LIMITS.skills) break;
    if (used.has(r.f) || (proven && !r.proven) || (!few && r.s < -4)) continue; // practices ("incident response") are offered in the editor, not listed as tools
    const g = groups.get(r.group) ?? []; if (g.length >= most || (!g.length && groups.size >= LIMITS.groups)) continue;
    const it = itemFromFact(r.f)!; groups.set(r.group, [...g, { ...it, title: few ? it.title : it.title.replace(/\s*\(.*?\)/g, "") }]); used.add(r.f); total++;
  }
  const order = GROUP.map((g) => g[1]), subs = [...groups].sort((a, b) => (order.indexOf(a[0]) + 1 || 99) - (order.indexOf(b[0]) + 1 || 99)).map(([g, items]) => sec("custom", items, g));
  const s = sec("skills", []); if (subs.length === 1) s.items = subs[0].items; else s.subsections = subs;
  return s;
}

const HOSTS: [RegExp, string][] = [[/github\.com\/[^/]+\/?$/i, "GitHub"], [/linkedin\.com\/in\//i, "LinkedIn"], [/leetcode\.com/i, "LeetCode"], [/codeforces\.com|codechef\.com|kaggle\.com|stackoverflow\.com|medium\.com|dev\.to|substack\.com|(^|\/\/|\.)(x|twitter)\.com|youtube\.com/i, ""]];
/** Places to find someone: never a certificate in a drive folder, or another copy of this page. */
export function socials(facts: Fact[]): PortfolioContent["socials"] {
  const out: PortfolioContent["socials"] = [];
  for (const f of facts.filter((x) => x.section === "link")) {
    const d = f.data as SectionData["link"], h = HOSTS.findIndex(([re]) => re.test(d.url)), blog = /\b(blog|writing|website|newsletter)\b/i.test(d.label);
    if (h < 0 && !blog) continue;
    const label = (h >= 0 && HOSTS[h][1]) || d.label.replace(/\s*\(.*?\)/g, "") || d.url.replace(/^https?:\/\/(www\.)?/, "").split("/")[0];
    if (!out.some((x) => x.label === label)) out.push({ label, url: /^https?:/i.test(d.url) ? d.url : `https://${d.url}` });
  }
  return out;
}

const BORING = /^(i am|i'm|my name is|hi|hello)\b.*\b(working|student|from)\b|what i bring|table:|passion|\bmajors? in\b|interested in a lot/i;
/** The sentences of a summary worth reading, without the introduction that repeats the name and the role. */
function sentences(summary: string): string[] { const ps = summary.split(/\n\s*\n/), bullet = (p?: string) => /^\s*[-•*]/m.test(p ?? ""), wrapped = (i: number) => i > 0 && bullet(ps[i - 1]) && !/[.!?:]\s*$/.test(ps[i - 1]); // a bullet a PDF broke in two is still a bullet
  return ps.flatMap((p, i) => (wrapped(i) ? [] : /^\s*[-•*]/m.test(p) ? [] : tidyText(p).split(/(?<=[.!?])\s+(?=[A-Z])/))).filter((s) => s.length > 30 && !BORING.test(s)); }

/** Years in real jobs, overlaps counted once. Internships and volunteering are work, but a visitor would not count them as years of experience. */
export function workYears(facts: Fact[], now = new Date()): number {
  const spans = active(facts).filter((f) => f.section === "experience").map((f) => f.data as SectionData["experience"]).filter((d) => !SIDE.test(d.role) && !/\b(intern|internship|trainee|head of sponsorship)\b/i.test(d.role)).map((d) => [monthOf(d.start, false, now), monthOf(d.end, true, now)]).filter((x): x is [number, number] => x[0] !== null && x[1] !== null && x[1] >= x[0]).sort((a, b) => a[0] - b[0]);
  let months = 0, end = -1; for (const [a, b] of spans) { if (b <= end) continue; months += b - Math.max(a - 1, end); end = b; }
  return months / 12;
}

/** My details read through a tidy, in case they were never tidied: nothing is saved. An entry combined here goes by the id
 *  of a saved one it came from, so whatever points at it (a page's entry, a dismissed suggestion) still finds it next time. */
export function tidied(all: Fact[]): { facts: Fact[]; swap: Map<string, Fact> } {
  const swap = new Map(all.map((f) => [f.id, f])), rows = applyTidy(planTidy(all), "view"), alias = new Map<string, string>();
  for (const f of rows) if (!swap.has(f.id)) { const from = rows.filter((x) => x.supersededBy === f.id && swap.get(x.id)?.status === "active").map((x) => x.id).sort()[0]; if (from) alias.set(f.id, from); }
  const id = (x: string) => alias.get(x) ?? x, stands = new Set(alias.values());
  for (const f of rows) if (!stands.has(f.id)) swap.set(id(f.id), { ...f, id: id(f.id), ...(f.supersededBy ? { supersededBy: id(f.supersededBy) } : {}) });
  return { facts: active([...swap.values()]), swap };
}

/** A first portfolio built from your profile facts. Sections with nothing worth showing are left out. */
export function seedFromFacts(all: Fact[], o: { name?: string; now?: Date } = {}): PortfolioContent {
  const { facts } = tidied(all), js = jobs(facts), ps = projects(facts), top = js[0]?.data as SectionData["experience"] | undefined;
  const item = (f: Fact, more: Partial<PItem>): PItem => ({ ...itemFromFact(f)!, ...more });

  const exp = js.map((f, i) => jobItem(f, i === 0 ? LIMITS.bulletsNow : LIMITS.bullets, item));
  const proj = ps.map((f) => projectItem(f, item));
  const sum = sentences(field(facts, "basics", "summary")), whole = tidyText(field(facts, "basics", "summary")), pitch = clip(sum[0] ?? whole, LIMITS.pitch), about = clip(sum.slice(sum.length > 1 ? 1 : 0, 4).join(" ") || whole, LIMITS.about); // the pitch is already at the top of the page

  const sections: PSection[] = [];
  if (about) sections.push(sec("about", [{ id: pid("i"), kind: "text", title: "", description: about, tags: [], bullets: [] }]));
  if (exp.length) sections.push(sec("experience", exp));
  if (proj.length) sections.push(sec("projects", proj));
  const sk = skills(facts); if (sk && (sk.items.length || sk.subsections.length)) sections.push(sk);
  const wins = pickWins(facts.filter((f) => f.section === "achievement")).slice(0, LIMITS.wins);
  if (wins.length) sections.push(sec("achievements", wins.map((f) => item(f, {}))));
  const papers = facts.filter((f) => f.section === "publication").sort((a, b) => newestFirst(a.data as object, b.data as object)).slice(0, LIMITS.papers);
  if (papers.length) sections.push(sec("publications", papers.map((f) => item(f, {}))));
  const certs = pickCerts(facts).filter((x) => !x.weak).slice(0, LIMITS.certs);
  if (certs.length) sections.push(sec("certifications", certs.map(({ f }) => item(f, {}))));

  const edu = facts.filter((f) => f.section === "education").sort((a, b) => newestFirst(a.data as object, b.data as object)), higher = edu.filter((f) => !/\b(class|x|xii|10th|12th|icse|cbse|ssc|hsc|school|pure science)\b/i.test(`${(f.data as SectionData["education"]).degree} ${(f.data as SectionData["education"]).school}`));
  if (edu.length) sections.push(sec("education", (higher.length ? higher : edu.slice(0, 1)).map((f) => item(f, {}))));

  const stats: PortfolioContent["stats"] = [];
  const years = workYears(facts, o.now); if (years >= 1) stats.push({ label: "years building software", value: `${Math.floor(years)}+` });
  for (const x of provenNumbers(js.slice(0, 1).flatMap((f) => { const d = f.data as SectionData["experience"]; return [d.description ?? "", ...d.bullets]; }))) if (stats.length < 4) stats.push(x);
  const stars = ps.reduce((n, f) => n + ((f.data as SectionData["project"]).stars ?? 0), 0); if (stars >= 25 && stats.length < 4) stats.push({ label: "GitHub stars", value: stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : String(stars) });
  return { name: field(facts, "basics", "name") || o.name || "Your name", headline: role(facts, top), pitch, location: field(facts, "basics", "location").split(",")[0].trim() || undefined, email: field(facts, "basics", "email") || undefined, socials: socials(facts).slice(0, LIMITS.links), sections, stats, theme: defaultTheme(), known: all.filter((f) => f.status === "active").map((f) => f.id) };
}

type Item = (f: Fact, more: Partial<PItem>) => PItem;
/** A job as a visitor meets it: the plain role and company, what it was about, and its strongest results. */
export function jobItem(f: Fact, most: number = LIMITS.bullets, item: Item = (x, more) => ({ ...itemFromFact(x)!, ...more })): PItem {
  const d = f.data as SectionData["experience"], bullets = pickLines(d.bullets, most), line = clip(tidyText(d.description).replace(/^(agile( \(scrum\))? team|\(promoted\))$/i, ""), LIMITS.line), said = line.length > 25;
  return item(f, { title: roleName(d.role), subtitle: orgName(d.org), description: said ? line : bullets[0], bullets: said ? bullets : bullets.slice(1), tags: d.tech.filter((t) => t.length <= 18 && !ABSTRACT.test(t)).slice(0, 8) });
}
/** A project as a visitor meets it: a short name, what it is, and what it does. */
export function projectItem(f: Fact, item: Item = (x, more) => ({ ...itemFromFact(x)!, ...more })): PItem {
  const d = f.data as SectionData["project"], about = tidyText(paragraph(d.description)), said = /[^:]:$/.test(about) || normText(about) === normText(d.name) ? "" : about, bullets = pickLines(d.bullets, LIMITS.projectBullets);
  return item(f, { title: shortName(d.name).replace(/^[a-z]/, (x) => (/[-_]|[A-Z]/.test(d.name) ? x : x.toUpperCase())), description: said ? clip(said, LIMITS.line) : bullets[0], bullets: said ? bullets : bullets.slice(1), tags: d.tech.filter((t) => t.length <= 18 && !/^jupyter/i.test(t)).slice(0, 6) });
}

/** Certificates, newest and most telling first. `weak` ones (no issuer, a course anyone can finish) are offered in the editor only. */
export function pickCerts(facts: Fact[]): { f: Fact; weak: boolean }[] {
  const words = (d: SectionData["certification"]) => new Set(normText(`${d.name} ${d.issuer ?? ""}`).split(" ").filter((w) => w.length > 3 && !/^(certificate|certification|course|introduction|using|with|training|associate)$/.test(w)));
  const all = facts.filter((f) => f.section === "certification").map((f) => ({ f, d: f.data as SectionData["certification"] })).sort((a, b) => Number(!!b.d.issuer) - Number(!!a.d.issuer) || newestFirst(a.d, b.d) || Number(!!b.d.url) - Number(!!a.d.url)), out: { f: Fact; weak: boolean; w: Set<string> }[] = [];
  for (const { f, d } of all) { const w = words(d); if (out.some((o) => { const hit = [...w].filter((x) => o.w.has(x)).length; return hit >= 2 && hit / Math.min(w.size, o.w.size) >= 0.6; })) continue; out.push({ f, w, weak: !d.issuer || /sololearn|internshala|hackerrank skill|great learning/i.test(d.issuer) }); }
  return out.sort((a, b) => Number(a.weak) - Number(b.weak)).map(({ f, weak }) => ({ f, weak }));
}

/** Awards, places and things reached, not a list of work numbers ("Scale: 3.5 billion records · …") that the jobs already tell. */
export function pickWins(fs: Fact[], every = false): Fact[] {
  const t = (f: Fact) => (f.data as SectionData["achievement"]).text, score = (s: string) => (/\b(won|winner|1st|2nd|3rd|\d+th|place[d]?|award|rank(ed)?|finalist|gold|medal|scholarship|highest)\b/i.test(s) ? 5 : 0) + (/\b\d+\s?\/\s?\d+|\bof \d+\b/.test(s) ? 2 : 0) + (/\d{3,}\+?/.test(s) ? 1 : 0) - (/·.*·/.test(s) ? 9 : 0) - (/\b(member|coordinator|competed|internal)\b/i.test(s) ? 4 : 0);
  const words = (s: string) => new Set(normText(s).split(" ").filter((w) => w.length > 5)), nums = (s: string) => new Set(s.match(/\d+/g) ?? []), shared = (a: Set<string>, b: Set<string>) => [...a].filter((x) => b.has(x)).length, head = (f: Fact) => { const a = awardFrom(t(f)); return `${a.title} ${a.end ?? ""}`; }, out: Fact[] = [];
  for (const f of fs.filter((x) => (every ? !/·.*·/.test(t(x)) : score(t(x)) > 0)).sort((a, b) => score(t(b)) - score(t(a)) || t(b).length - t(a).length)) if (!out.some((o) => sameStory(t(o), t(f)) || shared(nums(head(o)), nums(head(f))) >= 2 || shared(words(head(o)), words(head(f))) >= 2)) out.push(f);
  return out;
}

const COUNTED = "records|devices|users|customers|countries|microservices|services|requests|payments|transactions|orders|engineers|people|teams|downloads|students|sales|REST APIs|APIs|commits|tests";
const COUNT = new RegExp(`[>~]?(\\d[\\d,.]*)\\s?(k|M|B|million|billion|\\+)?\\s+((?:[a-z-]+\\s){0,3}?(?:${COUNTED}))\\b(?:\\s(a day|a week|a month|daily|weekly|monthly))?`, "gi");
/** Up to three numbers for the top of the page: only counts of things a visitor understands, never a number out of its sentence. */
export function provenNumbers(lines: string[]): { value: string; label: string }[] {
  const found: { value: string; label: string; size: number; noun: string }[] = [];
  for (const l of lines) for (const m of l.matchAll(COUNT)) {
    const unit = (m[2] ?? "").replace(/million/i, "M").replace(/billion/i, "B").replace("+", ""), n = Number(m[1].replace(/,/g, "")), size = n * ({ k: 1e3, m: 1e6, b: 1e9 }[unit.toLowerCase()] ?? 1), noun = m[3].trim().split(" ").pop()!.toLowerCase();
    if (!(size >= 10) || /\b(of|and|or|to|in|per)\b/i.test(m[3])) continue;
    const value = unit ? `${m[1]}${unit}` : n >= 10_000 ? `${Math.round(n / 1000)}k` : m[1];
    const old = found.find((x) => x.noun === noun); const x = { value: `${value}${/[>~+]/.test(m[0]) ? "+" : ""}`, label: `${m[3]}${m[4] ? ` ${m[4]}` : ""}`.replace(/\b(secure|low-latency|internal|major|critical|global)\b\s*(and\s)?/gi, "").trim(), size, noun };
    if (!old) found.push(x); else if (size > old.size) Object.assign(old, x);
  }
  const rank = COUNTED.toLowerCase().split("|"); return found.sort((a, b) => rank.indexOf(a.noun) - rank.indexOf(b.noun)).slice(0, 3).map(({ value, label }) => ({ value, label }));
}
