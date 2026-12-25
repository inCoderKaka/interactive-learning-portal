// Portfolio content (req6 plan §4, P1, P2, P14): a section tree plus a theme, stored as a document of kind
// "portfolio" in the shared versioned-document engine (lib/career/docs.ts). Restoring a version restores its look too
// (personal-assistant ADR 0022). Pure functions only: seeding from profile facts, ids, diffs, base merges.
import type { Fact, SectionData } from "../career/types.ts";
import { normDate, normText, showDate } from "../career/identity.ts";
import { orgName, roleName, shortName } from "./names.ts";
import { readLooks, type Looks } from "./shows/drawings.ts";
import { readShows, type Show } from "./shows/model.ts";

export type ItemKind = "text" | "skill" | "metric" | "project" | "experience" | "education" | "certification" | "link" | "achievement" | "publication";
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
  shows?: Show[];          // projects: what a visitor can open (screens, live site, API, results, system design …)
}

export type SectionKind = "about" | "highlights" | "experience" | "projects" | "skills" | "education" | "certifications" | "achievements" | "publications" | "links" | "custom";
export interface PSection { id: string; kind: SectionKind; title: string; items: PItem[]; subsections: PSection[]; hidden?: boolean }

export type Layout = "split" | "column" | "editorial" | "gallery" | "doors" | "folders" | "computer" | "meet" | "typewriter" | "planets" | "journey" | "room";
export type Typography = "default" | "editorial" | "terminal" | "poster" | "airy";
export type Ambience = "none" | "mesh" | "code-rain" | "snow" | "starfield" | "solar";
/** Two cats to choose from: the pixel-art one (2026-12-24, the default) and the line drawing before it. */
export type CatStyle = "pixel" | "line";
const LINE_BEHAVIOURS = ["walk", "sit", "loaf", "look", "groom", "sniff", "swish", "pounce", "scratch", "knead", "yawn", "sleep"] as const;
export const CAT_BEHAVIOURS = LINE_BEHAVIOURS;
export type CatBehaviour = (typeof CAT_BEHAVIOURS)[number];
/** What each cat knows how to do. A saved choice keeps the others, so switching cats and back loses nothing. */
export const CAT_CAN: Record<CatStyle, readonly CatBehaviour[]> = { line: LINE_BEHAVIOURS, pixel: PIXEL_BEHAVIOURS };
/** The chosen behaviours this cat can do; all of them if none of the choice fits it. */
export function catDoes<S extends CatStyle>(style: S, chosen: readonly CatBehaviour[]) {
  const on = CAT_CAN[style].filter((b) => chosen.includes(b));
  return (on.length ? on : CAT_CAN[style]) as readonly (S extends "pixel" ? PixelBehaviour : (typeof LINE_BEHAVIOURS)[number])[];
}
export { FURS, type Fur } from "../cat/pixel/kinds.ts";
export { CAT_COATS, type CatCoat } from "../cat/coat.ts";
import type { CatCoat } from "../cat/coat.ts";
import { furFor, FURS, PIXEL_BEHAVIOURS, type Fur, type PixelBehaviour } from "../cat/pixel/kinds.ts";
import type { PersonLook } from "./person.ts";

export interface PTheme {
  layout: Layout | null;   // null = not picked yet: the editor opens on the layout picker
  mode: "system" | "light" | "dark";
  accent: string;
  typography: Typography;
  ambience: Ambience;      // off ("none") by default
  parallax?: boolean;      // the ambience drifts with scroll
  drawings?: Looks;        // how the drawings on design pages look; one that isn't here is plain
  verified: boolean;       // practice-verified marks on skills (on by default)
  person?: PersonLook;     // the drawn owner, in the designs that have one
  hello?: string;          // Meet me: what they say first (written from the portfolio when empty)
  cat: { on: boolean; behaviours: CatBehaviour[]; color: string | null; size: "s" | "m" | "l"; sound: boolean; style?: CatStyle; fur?: Fur; coat?: CatCoat; climb?: boolean }; // fur: the pixel cat's colours. The rest is the line cat's: coat: "none" (line only) unless picked; `color` is used only for the line-only cat (a coat sets its own outline and fur colours)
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
  /** the profile facts there were when it was written: what was left out on purpose is not offered again as new */
  known?: string[];
}

export const DEFAULT_ACCENT = "#3d63dd";
export const ACCENTS = ["#3d63dd", "#2f7d6d", "#b4532a", "#8a4fd8", "#c2185b", "#3f3f46"];

export const defaultTheme = (): PTheme => ({
  layout: null, mode: "system", accent: DEFAULT_ACCENT, typography: "default", ambience: "none", verified: true,
  cat: { on: true, behaviours: [...CAT_BEHAVIOURS], color: null, size: "m", sound: true, style: "pixel", fur: "ginger-tabby", coat: "none" },
});

let seq = 0;
export const pid = (p = "s") => `${p}${Date.now().toString(36)}${(seq++).toString(36)}${Math.random().toString(36).slice(2, 6)}`;

export const SECTION_TITLE: Record<SectionKind, string> = {
  about: "About", highlights: "Highlights", experience: "Experience", projects: "Projects", skills: "Skills",
  education: "Education", certifications: "Certifications", achievements: "Achievements", publications: "Publications", links: "Elsewhere", custom: "Section",
};

export const active = (fs: Fact[]) => fs.filter((f) => f.status === "active");
export const field = (fs: Fact[], s: "basics" | "apply", n: string) => (active(fs).find((f) => f.section === s && (f.data as { field: string }).field === n)?.data as { value: string } | undefined)?.value ?? "";
export const firstSentence = (s: string | undefined) => { const t = (s ?? "").trim(); const m = t.match(/^(.{20,200}?[.!?])(\s|$)/); return m ? m[1] : t.slice(0, 200); };

const AWARDED = /\b(won|winner|1st|2nd|3rd|\d+th|placed?|award|rank(ed)?|finalist|gold|silver|bronze|medal|scholarship|highest|solved|secured)\b/i;
const upper = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
/** "Innovation Head, Robotics Hub: our arm placed 5th of 95 in the Acme Cup 2020 and became a paper." → what was won, where, when,
 * and what it was for, so that a page can show it as a row and not as a loose sentence. */
export function awardFrom(text: string): Pick<PItem, "title" | "subtitle" | "description" | "end"> {
  const t = text.replace(/\s*:\s*[–—-]\s*/g, ": ").replace(/\s+/g, " ").trim(), parts = t.split(/:\s+/), who: string[] = [];
  while (parts.length > 1 && parts[0].length < 80 && !AWARDED.test(parts[0]) && !/[.!?]\s/.test(parts[0])) who.push(parts.shift()!);
  const rest = upper(parts.join(": ")), said = rest.split(/(?<=[.!?])\s+(?=[A-Z])/), at = Math.max(0, said.findIndex((x) => AWARDED.test(x))), one = said[at].replace(/[.!]$/, "");
  const year = t.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? t.match(/['’](\d{2})\b/)?.[1]?.replace(/^/, "20"), place = one.match(/\b((?:1st|2nd|3rd|\d+th)(?:\s+place)?(?:\s*(?:of|out of|\/)\s*\d+(?:\s+teams)?)?|winner|finalist|runner-up)\b.*?\b(?:in|at|of)\s+(?:the\s+)?([A-Z0-9][^.,;]*?)(?=\s+(?:and|which|with|for)\b|[.,;]|$)/);
  let title: string, line = "";
  if (place) { title = `${upper(place[1].replace(/\s*\/\s*/, " of "))}, ${place[2].trim()}`; const before = one.slice(0, place.index).replace(/\s*\b(and\s+)?(was\s+|were\s+)?(placed|secured|won|ranked|came|finished|took|the team|we)?\s*$/i, "").trim(), after = one.slice(place.index! + place[0].length).replace(/^\s*(and|which)\s+/i, "").trim(); line = [...said.slice(0, at), before.length > 18 ? upper(before) : "", after.length > 18 ? upper(after) : ""].filter(Boolean).map((x) => x.replace(/[.\s]+$/, "")).join(". "); }
  else { const cut = one.search(/\s(?:covering|as|which|through|by|while|with|spanning)\s|,\s/), head = cut > 24 ? one.slice(0, cut) : one; title = upper(head.length > 90 ? `${head.slice(0, 90).replace(/\s+\S*$/, "")}…` : head); const tail = head.length > 90 ? one : cut > 24 ? one.slice(cut).replace(/^[\s,]+/, "") : ""; line = tail ? upper(tail) : said.filter((_, i) => i !== at).join(" "); }
  return { title, subtitle: who.join(", ") || undefined, description: line ? `${line.replace(/[.\s]+$/, "")}.` : undefined, end: year };
}

/** Turn one fact into a portfolio item (the link back to the fact is kept). */
export function itemFromFact(f: Fact): PItem | null {
  const base = { id: pid("i"), tags: [] as string[], bullets: [] as string[], factId: f.id };
  switch (f.section) {
    case "experience": { const d = f.data as SectionData["experience"]; return { ...base, kind: "experience", title: d.role, subtitle: d.org, description: firstSentence(d.description || d.bullets[0]), start: normDate(d.start), end: normDate(d.end) || "present", tags: d.tech.slice(0, 6), bullets: d.bullets }; }
    case "project": { const d = f.data as SectionData["project"]; return { ...base, kind: "project", title: d.name, description: firstSentence(d.description), url: d.url, tags: d.tech.slice(0, 6), bullets: d.bullets, start: normDate(d.start), end: normDate(d.end), value: d.stars ? `★ ${d.stars}` : undefined }; }
    case "skill": { const d = f.data as SectionData["skill"]; const lv = (d.level ?? "").toLowerCase(); return { ...base, kind: "skill", title: d.name, subtitle: d.category, level: (["beginner", "intermediate", "advanced", "expert"] as const).find((x) => lv.startsWith(x.slice(0, 4))) }; }
    case "education": { const d = f.data as SectionData["education"]; return { ...base, kind: "education", title: [d.degree, d.field].filter(Boolean).join(", "), subtitle: d.school, start: normDate(d.start), end: normDate(d.end), description: d.grade ? (/^[a-z]{2}/i.test(d.grade) ? d.grade : /%/.test(d.grade) ? `Score: ${d.grade}` : `Grade: ${d.grade}`) : undefined }; }
    case "certification": { const d = f.data as SectionData["certification"]; return { ...base, kind: "certification", title: d.name, subtitle: d.issuer, end: /\d/.test(d.date ?? "") ? normDate(d.date) : undefined, url: d.url, description: d.grade && !/^(completed|passed|done)\b/i.test(d.grade) ? (/^[\d.]+\s*(%|\/)/.test(d.grade) ? `Score: ${d.grade}` : d.grade) : undefined }; }
    case "link": { const d = f.data as SectionData["link"]; return { ...base, kind: "link", title: d.label || d.url.replace(/^https?:\/\/(www\.)?/, ""), url: d.url }; }
    case "achievement": { const d = f.data as SectionData["achievement"]; return { ...base, kind: "achievement", ...awardFrom(d.text) }; }
    case "publication": { const d = f.data as SectionData["publication"]; return { ...base, kind: "publication", title: d.title, subtitle: d.venue, end: normDate(d.date), url: d.url, description: [d.description, d.authors].map((x) => x?.trim().replace(/\.$/, "")).filter(Boolean).join(". ") || undefined }; }
    default: return null;
  }
}

export const sec = (kind: SectionKind, items: PItem[], title = SECTION_TITLE[kind]): PSection => ({ id: pid("s"), kind, title, items, subsections: [] });

// ---- "updates from your profile" (P1, better than personal-assistant) ----
export interface FactUpdate { itemId: string; sectionTitle: string; title: string; kind: "changed" | "removed"; next?: PItem }

const PLAIN = ["title", "subtitle", "start", "end", "url", "level"] as const;
/** What a value says once decoration is gone: "Software Engineer 2 (Full Stack)" and "Software Engineer 2" are the same role. */
const core = (k: (typeof PLAIN)[number], v: string | undefined) => { const s = v ?? ""; return k === "title" ? normText(shortName(roleName(s)).replace(/^apache /i, "")) : k === "subtitle" ? normText(orgName(roleName(s))) : k === "url" ? s.replace(/^https?:\/\/(www\.)?|\/$/g, "").toLowerCase() : s; };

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
      // the words here were chosen and shortened on purpose, so only what changed between the two versions of the fact comes over
      const was = byId.get(it.factId), old = was && was !== f ? itemFromFact(was) : null, now = itemFromFact(f);
      if (!old || !now || now.kind !== it.kind) continue;
      const next: PItem = { ...it, factId: f.id }; let differs = false;
      for (const k of PLAIN) if (!(k === "subtitle" && it.kind === "skill") && core(k, old[k]) !== core(k, now[k]) && core(k, it[k]) === core(k, old[k])) { Object.assign(next, { [k]: now[k] }); differs = true; }
      if (differs) updates.push({ itemId: it.id, sectionTitle: s.title, title: it.title, kind: "changed", next });
    }
    s.subsections.forEach(walk);
  };
  c.sections.forEach(walk);
  const known = new Set(c.known ?? []);
  for (const f of facts) { let x: Fact | undefined = f; const was = known.has(f.id); while (was && x?.supersededBy && !known.has(x.supersededBy)) { known.add(x.supersededBy); x = byId.get(x.supersededBy); } }
  const added = act.filter((f) => !known.has(f.id)).filter((f) => ["experience", "project", "skill", "education", "certification", "achievement", "publication"].includes(f.section) && !used.has(f.id));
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
export const AREA_OF: Partial<Record<Fact["section"], SectionKind>> = { experience: "experience", project: "projects", skill: "skills", education: "education", certification: "certifications", achievement: "achievements", publication: "publications" };
export function addFacts(c: PortfolioContent, facts: Fact[]): PortfolioContent {
  const out = structuredClone(c), KIND = AREA_OF;
  for (const f of facts) {
    const it = itemFromFact(f), k = KIND[f.section];
    if (!it || !k) continue;
    let s = out.sections.find((x) => x.kind === k);
    if (!s) { s = sec(k, []); out.sections.push(s); }
    // a skill goes to the group with its own name when there is one
    (s.subsections.find((g) => it.subtitle && normText(g.title) === normText(it.subtitle)) ?? s.subsections[0] ?? s).items.push(it);
  }
  return out;
}

// ---- ids and shape (personal-assistant bugs designed out: duplicate section ids, empty saves) ----
/** A saved cat theme with defaults filled in; behaviours that no longer exist (chase-tail, roll, play) drop out.
 * One saved before the pixel cat becomes the pixel cat, in the fur nearest its coat; if it did everything, it still does. */
function normCat(cat: Partial<PortfolioContent["theme"]["cat"]> | undefined): PortfolioContent["theme"]["cat"] {
  const d = defaultTheme().cat, known = new Set<string>(CAT_BEHAVIOURS);
  const saved = (cat?.behaviours ?? d.behaviours).filter((b) => known.has(b));
  const all = !saved.length || (!cat?.style && LINE_BEHAVIOURS.every((b) => saved.includes(b)));
  const fur = cat?.fur && FURS.includes(cat.fur) ? cat.fur : furFor(cat?.coat);
  return { ...d, ...cat, style: cat?.style === "line" ? "line" : "pixel", fur, behaviours: all ? d.behaviours : saved };
}

export function normalize(c: PortfolioContent): PortfolioContent {
  const seen = new Set<string>();
  const fix = (s: PSection): PSection => {
    const id = !s.id || seen.has(s.id) ? pid("s") : s.id; seen.add(id);
    return { ...s, id, items: (s.items ?? []).map((i) => ({ ...i, id: !i.id || seen.has(i.id) ? pid("i") : (seen.add(i.id), i.id), tags: i.tags ?? [], bullets: i.bullets ?? [], ...(i.shows ? { shows: readShows(i.shows) } : {}) })), subsections: (s.subsections ?? []).map(fix) };
  };
  return { ...c, socials: c.socials ?? [], stats: c.stats ?? [], theme: { ...defaultTheme(), ...c.theme, ...(c.theme?.drawings ? { drawings: readLooks(c.theme.drawings) } : {}), cat: normCat(c.theme?.cat) }, sections: (c.sections ?? []).map(fix) };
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
