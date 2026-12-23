// Portfolio content (req6 plan §4, P1, P2, P14): a section tree plus a theme, stored as a document of kind
// "portfolio" in the shared versioned-document engine (lib/career/docs.ts). Restoring a version restores its look too
// (personal-assistant ADR 0022). Pure functions only: seeding from profile facts, ids, diffs, base merges.
import type { Fact, SectionData } from "../career/types.ts";
import { normDate, showDate } from "../career/identity.ts";

export type ItemKind = "text" | "skill" | "metric" | "project" | "experience" | "education" | "certification" | "link";
export type SkillLevel = "beginner" | "intermediate" | "advanced" | "expert";

export interface PItem {
  id: string;
  kind: ItemKind;
  title: string;
  subtitle?: string;       // org, school, issuer
  description?: string;    // one sentence (the row's line)
  value?: string;          // metrics: "4 yrs", "12M"
  level?: SkillLevel;      // skills
  tags: string[];
  start?: string;          // "YYYY-MM" | "YYYY" | "present"
  end?: string;
  url?: string;
  image?: string;          // projects (gallery layout)
  bullets: string[];       // folded under "more"
  factId?: string;         // the profile fact it came from (for "updates from your profile")
  hidden?: boolean;
  verified?: string;       // skills: "Practised on Ascent: …" when your profile shows it strong (P13), set by the editor
  noVerify?: boolean;      // skills: you turned the practice-verified mark off for this one
}

export type SectionKind = "about" | "highlights" | "experience" | "projects" | "skills" | "education" | "certifications" | "links" | "custom";
export interface PSection { id: string; kind: SectionKind; title: string; items: PItem[]; subsections: PSection[]; hidden?: boolean }

export type Layout = "split" | "column" | "editorial" | "gallery" | "doors" | "folders" | "computer" | "meet" | "typewriter" | "planets" | "journey" | "room";
export type Typography = "default" | "editorial" | "terminal" | "poster" | "airy";
export type Ambience = "none" | "mesh" | "code-rain" | "snow" | "starfield" | "solar";
export const CAT_BEHAVIOURS = ["walk", "sit", "loaf", "look", "groom", "sniff", "swish", "pounce", "scratch", "knead", "yawn", "sleep"] as const;
export type CatBehaviour = (typeof CAT_BEHAVIOURS)[number];
export { CAT_COATS, type CatCoat } from "../cat/coat.ts";
import type { CatCoat } from "../cat/coat.ts";
import type { PersonLook } from "./person.ts";

export interface PTheme {
  layout: Layout | null;   // null = not picked yet: the editor opens on the layout picker
  mode: "system" | "light" | "dark";
  accent: string;
  typography: Typography;
  ambience: Ambience;      // off ("none") by default
  parallax?: boolean;      // the ambience drifts with scroll
  verified: boolean;       // practice-verified marks on skills (on by default)
  person?: PersonLook;     // the drawn owner, in the designs that have one
  hello?: string;          // Meet me: what they say first (written from the portfolio when empty)
  cat: { on: boolean; behaviours: CatBehaviour[]; color: string | null; size: "s" | "m" | "l"; sound: boolean; coat?: CatCoat }; // coat: "none" (line only) unless picked; `color` is used only for the line-only cat (a coat sets its own outline and fur colours)
}

export interface PortfolioContent {
  name: string;
  headline: string;        // role, e.g. "Backend engineer"
  pitch: string;           // one line
  location?: string;
  email?: string;
  socials: { label: string; url: string }[];
  sections: PSection[];
  stats: { label: string; value: string }[]; // custom proof strip (P12 adds AI grouping later)
  theme: PTheme;
}

export const DEFAULT_ACCENT = "#3d63dd";
export const ACCENTS = ["#3d63dd", "#2f7d6d", "#b4532a", "#8a4fd8", "#c2185b", "#3f3f46"];

export const defaultTheme = (): PTheme => ({
  layout: null, mode: "system", accent: DEFAULT_ACCENT, typography: "default", ambience: "none", verified: true,
  cat: { on: true, behaviours: [...CAT_BEHAVIOURS], color: null, size: "m", sound: true, coat: "none" },
});

let seq = 0;
export const pid = (p = "s") => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const SECTION_TITLE: Record<SectionKind, string> = {
  about: "About", highlights: "Highlights", experience: "Experience", projects: "Projects", skills: "Skills",
  education: "Education", certifications: "Certifications", links: "Elsewhere", custom: "Section",
};

const active = (fs: Fact[]) => fs.filter((f) => f.status === "active");
const field = (fs: Fact[], s: "basics" | "apply", n: string) => (active(fs).find((f) => f.section === s && (f.data as { field: string }).field === n)?.data as { value: string } | undefined)?.value ?? "";
const firstSentence = (s: string | undefined) => { const t = (s ?? "").trim(); const m = t.match(/^(.{20,200}?[.!?])(\s|$)/); return m ? m[1] : t.slice(0, 200); };
const monthKey = (s: string | undefined) => { const n = normDate(s); return n === "present" ? "9999-99" : n || "0000"; };

/** Turn one fact into a portfolio item (the link back to the fact is kept). */
export function itemFromFact(f: Fact): PItem | null {
  const base = { id: pid("i"), tags: [] as string[], bullets: [] as string[], factId: f.id };
  switch (f.section) {
    case "experience": { const d = f.data as SectionData["experience"]; return { ...base, kind: "experience", title: d.role, subtitle: d.org, description: firstSentence(d.description || d.bullets[0]), start: normDate(d.start), end: normDate(d.end) || "present", tags: d.tech.slice(0, 6), bullets: d.bullets }; }
    case "project": { const d = f.data as SectionData["project"]; return { ...base, kind: "project", title: d.name, description: firstSentence(d.description), url: d.url, tags: d.tech.slice(0, 6), bullets: d.bullets, start: normDate(d.start), end: normDate(d.end), value: d.stars ? `★ ${d.stars}` : undefined }; }
    case "skill": { const d = f.data as SectionData["skill"]; const lv = (d.level ?? "").toLowerCase(); return { ...base, kind: "skill", title: d.name, subtitle: d.category, level: (["beginner", "intermediate", "advanced", "expert"] as const).find((x) => lv.startsWith(x.slice(0, 4))) }; }
    case "education": { const d = f.data as SectionData["education"]; return { ...base, kind: "education", title: [d.degree, d.field].filter(Boolean).join(", "), subtitle: d.school, start: normDate(d.start), end: normDate(d.end), description: d.grade ? `Grade: ${d.grade}` : undefined }; }
    case "certification": { const d = f.data as SectionData["certification"]; return { ...base, kind: "certification", title: d.name, subtitle: d.issuer, end: normDate(d.date), url: d.url, description: d.grade }; }
    case "link": { const d = f.data as SectionData["link"]; return { ...base, kind: "link", title: d.label || d.url.replace(/^https?:\/\/(www\.)?/, ""), url: d.url }; }
    case "achievement": { const d = f.data as SectionData["achievement"]; return { ...base, kind: "text", title: "", description: d.text }; }
    default: return null;
  }
}

const sec = (kind: SectionKind, items: PItem[], title = SECTION_TITLE[kind]): PSection => ({ id: pid("s"), kind, title, items, subsections: [] });

/** A first portfolio built from your profile facts (no AI). Empty sections are left out. */
export function seedFromFacts(facts: Fact[], o: { name?: string; years?: number } = {}): PortfolioContent {
  const act = active(facts);
  const by = (s: Fact["section"]) => act.filter((f) => f.section === s).map(itemFromFact).filter((x): x is PItem => !!x);
  const exp = by("experience").sort((a, b) => monthKey(b.start).localeCompare(monthKey(a.start)));
  const projects = by("project").sort((a, b) => Number(b.value?.replace(/\D/g, "") || 0) - Number(a.value?.replace(/\D/g, "") || 0));
  const skills = by("skill");
  const summary = field(facts, "basics", "summary");
  const links = by("link");
  const sections: PSection[] = [];
  if (summary) sections.push(sec("about", [{ id: pid("i"), kind: "text", title: "", description: summary, tags: [], bullets: [] }]));
  if (exp.length) sections.push(sec("experience", exp));
  if (projects.length) sections.push(sec("projects", projects));
  if (skills.length) {
    // group skills by their category; uncategorised ones go in one group
    const groups = new Map<string, PItem[]>();
    for (const s of skills) { const g = s.subtitle?.trim() || "Core"; groups.set(g, [...(groups.get(g) ?? []), s]); }
    const skillSec = sec("skills", []);
    skillSec.subsections = [...groups].map(([g, items]) => ({ ...sec("custom", items, g) }));
    if (skillSec.subsections.length === 1) { skillSec.items = skillSec.subsections[0].items; skillSec.subsections = []; }
    sections.push(skillSec);
  }
  const edu = by("education"); if (edu.length) sections.push(sec("education", edu));
  const certs = by("certification"); if (certs.length) sections.push(sec("certifications", certs));
  const ach = by("achievement"); if (ach.length) sections.push(sec("custom", ach, "Recognition"));
  const stats: PortfolioContent["stats"] = [];
  if (o.years && o.years >= 1) stats.push({ label: "years building software", value: `${Math.floor(o.years)}+` });
  const orgs = new Set(exp.map((e) => e.subtitle)).size; if (orgs > 1) stats.push({ label: "companies", value: String(orgs) });
  if (projects.length) stats.push({ label: "projects shipped", value: String(projects.length) });
  const stars = projects.reduce((n, p) => n + Number(p.value?.replace(/\D/g, "") || 0), 0); if (stars > 0) stats.push({ label: "GitHub stars", value: stars >= 1000 ? `${(stars / 1000).toFixed(1)}k` : String(stars) });
  return {
    name: field(facts, "basics", "name") || o.name || "Your name",
    headline: field(facts, "basics", "headline") || (exp[0] ? `${exp[0].title} at ${exp[0].subtitle}` : ""),
    pitch: firstSentence(summary) || "",
    location: field(facts, "basics", "location") || undefined,
    email: field(facts, "basics", "email") || undefined,
    socials: links.map((l) => ({ label: l.title, url: l.url! })).slice(0, 6),
    sections, stats: stats.slice(0, 4), theme: defaultTheme(),
  };
}

// ---- "updates from your profile" (P1, better than personal-assistant) ----
export interface FactUpdate { itemId: string; sectionTitle: string; title: string; kind: "changed" | "removed"; next?: PItem }
const PROFILE_FIELDS: (keyof PItem)[] = ["title", "subtitle", "start", "end", "url", "tags", "bullets", "level"];

/** Items whose fact changed (or was removed) since the item was made. New facts are offered separately. */
export function profileUpdates(c: PortfolioContent, facts: Fact[]): { updates: FactUpdate[]; added: Fact[] } {
  const byId = new Map(facts.map((f) => [f.id, f]));
  const act = active(facts);
  const updates: FactUpdate[] = [];
  const used = new Set<string>();
  const walk = (s: PSection) => {
    for (const it of s.items) {
      if (!it.factId) continue;
      used.add(it.factId);
      let f = byId.get(it.factId);
      while (f && f.status === "superseded" && f.supersededBy) { used.add(f.id); f = byId.get(f.supersededBy); if (f) used.add(f.id); }
      if (!f || f.status === "removed") { updates.push({ itemId: it.id, sectionTitle: s.title, title: it.title, kind: "removed" }); continue; }
      const next = itemFromFact(f);
      if (next && PROFILE_FIELDS.some((k) => JSON.stringify(next[k] ?? null) !== JSON.stringify(it[k] ?? null))) updates.push({ itemId: it.id, sectionTitle: s.title, title: it.title, kind: "changed", next: { ...next, id: it.id, factId: f.id, description: it.description, hidden: it.hidden } });
    }
    s.subsections.forEach(walk);
  };
  c.sections.forEach(walk);
  const added = act.filter((f) => ["experience", "project", "skill", "education", "certification"].includes(f.section) && !used.has(f.id));
  return { updates, added };
}

export function applyProfileUpdates(c: PortfolioContent, take: FactUpdate[]): PortfolioContent {
  const out = structuredClone(c);
  const by = new Map(take.map((u) => [u.itemId, u]));
  const walk = (s: PSection) => {
    s.items = s.items.flatMap((it) => { const u = by.get(it.id); return !u ? [it] : u.kind === "removed" ? [] : [u.next!]; });
    s.subsections.forEach(walk);
  };
  out.sections.forEach(walk);
  return out;
}

/** Add new facts to the matching sections (creating a section when needed). */
export function addFacts(c: PortfolioContent, facts: Fact[]): PortfolioContent {
  const out = structuredClone(c);
  const KIND: Partial<Record<Fact["section"], SectionKind>> = { experience: "experience", project: "projects", skill: "skills", education: "education", certification: "certifications" };
  for (const f of facts) {
    const it = itemFromFact(f), k = KIND[f.section];
    if (!it || !k) continue;
    let s = out.sections.find((x) => x.kind === k);
    if (!s) { s = sec(k, []); out.sections.push(s); }
    (s.subsections[0] ?? s).items.push(it);
  }
  return out;
}

// ---- ids and shape (personal-assistant bugs designed out: duplicate section ids, empty saves) ----
/** A saved cat theme with defaults filled in; behaviours that no longer exist (chase-tail, removed 2026-12-13) drop out. */
function normCat(cat: Partial<PortfolioContent["theme"]["cat"]> | undefined): PortfolioContent["theme"]["cat"] {
  const d = defaultTheme().cat, known = new Set<string>(CAT_BEHAVIOURS);
  const behaviours = (cat?.behaviours ?? d.behaviours).filter((b) => known.has(b));
  return { ...d, ...cat, behaviours: behaviours.length ? behaviours : d.behaviours };
}

export function normalize(c: PortfolioContent): PortfolioContent {
  const seen = new Set<string>();
  const fix = (s: PSection): PSection => {
    const id = !s.id || seen.has(s.id) ? pid("s") : s.id; seen.add(id);
    return { ...s, id, items: (s.items ?? []).map((i) => ({ ...i, id: !i.id || seen.has(i.id) ? pid("i") : (seen.add(i.id), i.id), tags: i.tags ?? [], bullets: i.bullets ?? [] })), subsections: (s.subsections ?? []).map(fix) };
  };
  return { ...c, socials: c.socials ?? [], stats: c.stats ?? [], theme: { ...defaultTheme(), ...c.theme, cat: normCat(c.theme?.cat) }, sections: (c.sections ?? []).map(fix) };
}

export const isPortfolioContent = (x: unknown): x is PortfolioContent =>
  !!x && typeof x === "object" && Array.isArray((x as PortfolioContent).sections) && typeof (x as PortfolioContent).name === "string" && !!(x as PortfolioContent).theme;

export const countItems = (c: PortfolioContent) => { let n = 0; const w = (s: PSection) => { n += s.items.length; s.subsections.forEach(w); }; c.sections.forEach(w); return n; };

// ---- diff (P6) and base updates for variants (P7) ----
export type SectionStatus = "added" | "removed" | "changed";
export interface SectionDiff { id: string; title: string; status: SectionStatus }
const finger = (s: PSection) => JSON.stringify({ t: s.title, k: s.kind, h: s.hidden, i: s.items, n: s.subsections.map((x) => x.id) });

export function diffSections(before: PSection[], after: PSection[]): SectionDiff[] {
  const out: SectionDiff[] = [];
  const b = new Map(before.map((s) => [s.id, s])), a = new Map(after.map((s) => [s.id, s]));
  for (const s of after) {
    const p = b.get(s.id);
    if (!p) out.push({ id: s.id, title: s.title, status: "added" });
    else { if (finger(p) !== finger(s)) out.push({ id: s.id, title: s.title, status: "changed" }); out.push(...diffSections(p.subsections, s.subsections)); }
  }
  for (const s of before) if (!a.has(s.id)) out.push({ id: s.id, title: s.title, status: "removed" });
  return out;
}

/** Header fields (name, headline, pitch, socials, stats) count as one pseudo-section "Intro" in diffs and merges. */
const intro = (c: PortfolioContent) => JSON.stringify([c.name, c.headline, c.pitch, c.location, c.email, c.socials, c.stats]);
export function diffContent(before: PortfolioContent, after: PortfolioContent): SectionDiff[] {
  const order = (c: PortfolioContent) => c.sections.map((s) => s.id).filter((id) => before.sections.some((x) => x.id === id) && after.sections.some((x) => x.id === id)).join();
  return [
    ...(intro(before) !== intro(after) ? [{ id: "intro", title: "Intro", status: "changed" as const }] : []),
    ...(order(before) !== order(after) ? [{ id: "order", title: "Section order", status: "changed" as const }] : []),
    ...diffSections(before.sections, after.sections),
  ];
}

export interface BaseChange { id: string; title: string; status: SectionStatus; conflict: boolean; base?: PSection; mine?: PSection }
/** What changed in the base (then → now), and whether the variant also changed that section since (a conflict). */
export function baseChanges(then: PortfolioContent, now: PortfolioContent, mine: PortfolioContent): BaseChange[] {
  const t = new Map(then.sections.map((s) => [s.id, s])), n = new Map(now.sections.map((s) => [s.id, s])), m = new Map(mine.sections.map((s) => [s.id, s]));
  const out: BaseChange[] = [];
  // the intro (name, role, pitch, links, numbers) merges as one part
  if (intro(then) !== intro(now)) out.push({ id: "intro", title: "Intro", status: "changed", conflict: intro(mine) !== intro(then) });
  for (const s of now.sections) {
    const old = t.get(s.id);
    if (!old) { if (!m.has(s.id)) out.push({ id: s.id, title: s.title, status: "added", conflict: false, base: s }); continue; }
    if (finger(old) === finger(s)) continue;
    const my = m.get(s.id);
    out.push({ id: s.id, title: s.title, status: "changed", conflict: !!my && finger(my) !== finger(old), base: s, mine: my });
  }
  for (const s of then.sections) if (!n.has(s.id) && m.has(s.id)) { const my = m.get(s.id)!; out.push({ id: s.id, title: s.title, status: "removed", conflict: finger(my) !== finger(s), mine: my }); }
  return out;
}

export function applyBaseChanges(mine: PortfolioContent, changes: BaseChange[], take: Record<string, boolean>, baseNow: PortfolioContent): PortfolioContent {
  const out = structuredClone(mine);
  for (const c of changes) {
    if (!(take[c.id] ?? !c.conflict)) continue;
    if (c.id === "intro") { Object.assign(out, { name: baseNow.name, headline: baseNow.headline, pitch: baseNow.pitch, location: baseNow.location, email: baseNow.email, socials: structuredClone(baseNow.socials), stats: structuredClone(baseNow.stats) }); continue; }
    const i = out.sections.findIndex((s) => s.id === c.id);
    if (c.status === "removed") { if (i >= 0) out.sections.splice(i, 1); continue; }
    if (i >= 0) out.sections[i] = structuredClone(c.base!);
    else { const at = baseNow.sections.findIndex((s) => s.id === c.id); out.sections.splice(Math.min(at, out.sections.length), 0, structuredClone(c.base!)); }
  }
  return out;
}

// ---- display helpers ----
export function dateRange(it: Pick<PItem, "start" | "end">): string {
  const s = it.start ? showDate(it.start) : "", e = it.end === "present" ? "Present" : it.end ? showDate(it.end) : "";
  const sy = s.replace(/^\w+ /, ""), ey = e.replace(/^\w+ /, "");
  if (s && e) return sy === ey && it.end !== "present" ? sy : `${sy} — ${e === "Present" ? "Now" : ey}`;
  return ey || sy;
}

/** Every visible word of a portfolio, for keyword matching (req7: a job's keywords guide the portfolio editor too). */
export function portfolioText(c: PortfolioContent): string {
  const out: string[] = [c.name, c.headline, c.pitch, ...c.stats.map((s) => `${s.value} ${s.label}`)];
  const walk = (s: PSection) => {
    if (s.hidden) return;
    out.push(s.title);
    for (const i of s.items) if (!i.hidden) out.push(i.title, i.subtitle ?? "", i.description ?? "", i.tags.join(", "), ...i.bullets);
    s.subsections.forEach(walk);
  };
  c.sections.forEach(walk);
  return out.filter(Boolean).join("\n");
}
