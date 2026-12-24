// Suggestions for a portfolio, area by area: what to add from My details, what to take off, what changed. The rules part is
// worked out live from the page and the saved details, so it is always current and costs nothing. With a key, the AI adds its
// own once a portfolio is written and again when the details change (suggest.ts); those are kept on the document, never in the
// content visitors get. Nothing changes until the owner takes a suggestion, and one they dismiss stays gone.
// Pure module (no aliases) so `node --test` can run it.
import type { Fact, FactSection, SectionData } from "../career/types.ts";
import { normText } from "../career/identity.ts";
import { sameStory } from "../career/consolidate.ts";
import { clip, jobItem, LIMITS, pickCerts, pickLines, pickWins, plainLine, projectItem, provenNumbers, rankSkills, SIDE, socials, strength, tidied } from "./curate.ts";
import { orgName, roleName, shortName } from "./names.ts";
import { AREA_OF, awardFrom, itemFromFact, pid, profileUpdates, sec, SECTION_TITLE, type PItem, type PortfolioContent, type PSection, type SectionKind } from "./model.ts";

const brief = (s: string, n = 64) => (s.length <= n ? s : `${s.slice(0, n).replace(/\s+\S*$/, "")}…`);
export type Area = SectionKind | "intro";
export interface Idea {
  key: string;                 // the same suggestion keeps the same key, so that a dismissed one stays dismissed
  act: "add" | "remove" | "change";
  area: Area;
  label: string;               // what it is about: a title, or the words of the point
  sub?: string;                // where it goes ("Acme") or what the words would become
  why: string;
  fresh?: boolean;             // in My details since this portfolio was written
  ai?: boolean;
  item?: PItem;                // add: a whole entry
  group?: string;              // add: the skill group it belongs to
  to?: string;                 // the entry it is about
  lines?: string[];            // the points to add or take off
  next?: Partial<PItem>;       // change: the entry's new values
  was?: string;                // change: the words it replaces; the suggestion is over once those are gone
  head?: Partial<Pick<PortfolioContent, "headline" | "pitch">>;
  stat?: { value: string; label: string };
  social?: { label: string; url: string };
  section?: string;            // the section it turns into rows
}
/** Kept on the document: the AI's suggestions, the details they were made from, and what was dismissed. */
export interface IdeaStore { print: string; at: number; list: Idea[]; dropped: string[] }

const hash = (s: string) => { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); };
/** Which details there are. Editing one gives it a new id, so any change gives another print. */
export const printOf = (facts: Fact[]) => hash(facts.filter((f) => f.status === "active").map((f) => f.id).sort().join());
export const lineKey = (act: string, to: string, line: string) => `${act}:${to}:${hash(normText(line))}`;

const SCHOOL = /\b(class (x|xii|10|12)|10th|12th|icse|cbse|ssc|hsc)\b/i;
const flat = (s: PSection): PItem[] => [...s.items, ...s.subsections.flatMap(flat)];
export const allItems = (c: PortfolioContent) => c.sections.flatMap(flat);
const areaOf = (c: PortfolioContent, id: string): SectionKind => c.sections.find((s) => flat(s).some((i) => i.id === id))?.kind ?? "custom";
export const nameOf = (i: PItem) => i.subtitle && i.kind === "experience" ? i.subtitle : i.title || brief(i.description ?? "");

export function ruleIdeas(c: PortfolioContent, all: Fact[], view = tidied(all)): Idea[] {
  const { facts, swap } = view, out: Idea[] = [], items = allItems(c), known = new Set(c.known ?? []);
  // follow an entry to the detail it stands for today
  const now = (id?: string): Fact | undefined => { let f = id ? swap.get(id) : undefined; for (let n = 0; f && f.status === "superseded" && f.supersededBy && n < 20; n++) f = swap.get(f.supersededBy); return f?.status === "active" ? f : undefined; };
  const shown = new Map<string, PItem>(); for (const i of items) { const f = now(i.factId); if (f && !shown.has(f.id)) shown.set(f.id, i); }
  const cameFrom = new Map<string, boolean>(); for (const f of all) { const t = now(f.id); if (t && known.has(f.id)) cameFrom.set(t.id, true); } const isFresh = (f: Fact) => !!c.known && !cameFrom.get(f.id);
  const of = (s: FactSection) => facts.filter((f) => f.section === s), titled = (kind: SectionKind) => c.sections.filter((s) => s.kind === kind).flatMap(flat);
  const told = items.filter((i) => i.kind !== "skill").flatMap((i) => [i.description ?? "", ...i.bullets]).filter((x) => x.length > 24);
  const put = (f: Fact, item: PItem, why: string, more: Partial<Idea> = {}) => out.push({ key: `add:${f.id}`, act: "add", area: AREA_OF[f.section] ?? "custom", label: item.title, sub: [item.subtitle, item.description].filter(Boolean).join(" · ") || undefined, why: isFresh(f) ? "New in My details" : why, fresh: isFresh(f) || undefined, item, ...more });

  // ---- jobs and projects: whole ones that are missing, then strong points of the ones that are there
  for (const f of [...of("experience"), ...of("project")]) {
    const job = f.section === "experience", d = f.data as SectionData["experience"] & SectionData["project"], name = job ? orgName(d.org) : shortName(d.name);
    const it = shown.get(f.id) ?? titled(job ? "experience" : "projects").find((i) => (job ? normText(orgName(i.subtitle ?? "")) === normText(name) && normText(roleName(i.title)) === normText(roleName(d.role)) : normText(shortName(i.title)) === normText(name)));
    if (!it) { const made = job ? jobItem(f) : projectItem(f); if (made.description || made.bullets.length) put(f, made, job ? (SIDE.test(d.role) ? "Shows what you do beyond the day job" : "A role that isn’t on the page") : made.bullets.length ? "A project with something to tell" : "A smaller project"); continue; }
    const room = (job && it.end === "present" ? LIMITS.bulletsNow + 3 : LIMITS.bullets + 1) - it.bullets.length; if (room <= 0) continue; // enough is enough: more points would bury the good ones
    for (const l of pickLines(d.bullets ?? [], Math.min(5, room), told)) if (strength(l) >= (it.bullets.length < 3 ? 1 : 6)) out.push({ key: lineKey("add", f.id, l), act: "add", area: job ? "experience" : "projects", label: l, sub: nameOf(it), why: /\d/.test(l) ? "A result with a number that isn’t on the page" : "Something you did that isn’t on the page", fresh: isFresh(f) || undefined, to: it.id, lines: [l] });
  }
  // ---- skills, as names to tap
  const have = new Set(titled("skills").map((i) => normText(i.title.replace(/\(.*?\)/g, ""))));
  for (const r of rankSkills(facts).filter((x) => { const n = normText((x.f.data as { name: string }).name.replace(/\(.*?\)/g, "")); return !shown.has(x.f.id) && !have.has(n); }).slice(0, Math.max(0, Math.min(16, 64 - have.size)))) { const it = itemFromFact(r.f)!; put(r.f, { ...it, title: it.title.replace(/\s*\(.*?\)/g, "") }, r.proven ? "Your work shows it" : "In your skills", { group: r.group, sub: undefined }); }
  // ---- awards, papers, certificates, education
  const words = [...titled("achievements"), ...titled("custom")].map((i) => `${i.title} ${i.subtitle ?? ""} ${i.description ?? ""}`);
  for (const f of pickWins(of("achievement"), true)) { if (shown.has(f.id)) continue; const t = (f.data as SectionData["achievement"]).text, a = awardFrom(t); if (words.some((w) => sameStory(w, t) || (/\d/.test(a.title) && (a.title.match(/\d+/g) ?? []).every((n) => new RegExp(`\\b${n}\\b`).test(w))))) continue; put(f, itemFromFact(f)!, "Not on the page yet"); }
  for (const f of of("publication")) if (!shown.has(f.id) && !titled("publications").some((i) => normText(i.title) === normText((f.data as { title: string }).title))) put(f, itemFromFact(f)!, "A paper is worth showing");
  for (const { f, weak } of pickCerts(facts)) if (!shown.has(f.id) && !titled("certifications").some((i) => normText(i.title) === normText((f.data as { name: string }).name))) put(f, itemFromFact(f)!, weak ? "A smaller certificate" : "A certificate that isn’t on the page");
  for (const f of of("education")) if (!shown.has(f.id) && !(SCHOOL.test((f.data as { degree: string }).degree) && titled("education").length) && !titled("education").some((i) => normText(i.subtitle ?? "") === normText((f.data as { school: string }).school))) put(f, itemFromFact(f)!, "Earlier education");
  const spoken = of("language").map((f) => f.data as SectionData["language"]); if (spoken.length > 1 && !c.sections.some((s) => /language/i.test(s.title))) { const text = `${spoken.map((l) => `${l.name}${l.level ? ` (${l.level})` : ""}`).join(", ")}.`; out.push({ key: "add:languages", act: "add", area: "custom", label: "Languages you speak", sub: text, why: "Useful to teams abroad", item: { id: pid("i"), kind: "text", title: "", description: text, tags: [], bullets: [] } }); }
  // ---- the top of the page
  for (const s of socials(facts)) if (!c.socials.some((x) => x.label.toLowerCase() === s.label.toLowerCase() || x.url.replace(/\/$/, "") === s.url.replace(/\/$/, ""))) out.push({ key: `add:link:${s.url}`, act: "add", area: "intro", label: s.label, sub: s.url.replace(/^https?:\/\/(www\.)?/, ""), why: "A link from My details", social: s });
  if (c.stats.length < 4) for (const x of provenNumbers(of("experience").slice(0, 3).flatMap((f) => { const d = f.data as SectionData["experience"]; return [d.description ?? "", ...d.bullets]; }))) if (!c.stats.some((s) => s.value === x.value || normText(s.label).split(" ").pop() === normText(x.label).split(" ").pop())) out.push({ key: `add:stat:${x.value}`, act: "add", area: "intro", label: `${x.value} ${x.label}`, why: "A number for the top of the page", stat: x });

  // ---- changed or gone in My details
  const up = profileUpdates(c, all);
  for (const u of up.updates) {
    const it = items.find((i) => i.id === u.itemId)!, area = areaOf(c, u.itemId);
    if (u.kind === "changed") { const keys = (["title", "subtitle", "start", "end", "url", "level"] as const).filter((k) => u.next![k] !== it[k]), say = (k: (typeof keys)[number]) => `${{ title: "", subtitle: "", start: "from ", end: "until ", url: "link ", level: "level " }[k]}${(it[k] ?? "").length > 40 ? "now" : `${it[k] || "none"} →`} ${u.next![k] || "none"}`; out.push({ key: `change:${u.next!.factId}`, act: "change", area, label: nameOf(it), sub: keys.map(say).join(", "), why: "You changed it in My details", to: it.id, next: Object.fromEntries([...keys.map((k) => [k, u.next![k]]), ["factId", u.next!.factId]]) }); }
    else if (it.kind !== "skill" || swap.get(it.factId!)?.status === "removed" || swap.get(it.factId!)?.status === "superseded") out.push({ key: `remove:${it.id}`, act: "remove", area, label: nameOf(it), why: "No longer in My details", to: it.id });
  }
  const going = new Set(out.filter((x) => x.act === "remove").map((x) => x.to));
  // ---- said twice, empty, or too long to read
  const seen = new Map<string, PItem>(), before: { text: string; at: PItem }[] = [];
  for (const s of c.sections) for (const it of flat(s)) {
    if (going.has(it.id) || s.kind === "about") continue;
    const f = now(it.factId), same = (f && seen.get(f.id)) || (it.kind === "skill" ? seen.get(`skill:${normText(it.title)}`) : undefined);
    if (same) { const size = (x: PItem) => JSON.stringify([x.title, x.description, x.bullets]).length, less = it.kind !== "skill" && size(it) > size(same) * 1.1 ? same : it, more = less === it ? same : it; if (f && more === it) seen.set(f.id, it); out.push({ key: `remove:${less.id}`, act: "remove", area: s.kind, label: nameOf(less), why: normText(nameOf(more)) === normText(nameOf(less)) ? "Listed twice; the fuller one stays" : `Already here as “${nameOf(more)}”`, to: less.id }); if (less === it) continue; }
    if (f) seen.set(f.id, it); if (it.kind === "skill") { seen.set(`skill:${normText(it.title)}`, it); continue; }
    if (!it.title && !it.description && !it.bullets.length) { out.push({ key: `remove:${it.id}`, act: "remove", area: s.kind, label: "An empty entry", why: "Nothing in it", to: it.id }); continue; }
    if (s.kind === "education" && SCHOOL.test(it.title) && flat(s).some((x) => x !== it && /bachelor|master|b\.?\s?tech|m\.?\s?tech|b\.?sc|m\.?sc|b\.?e\b|ph\.?d/i.test(x.title))) out.push({ key: `remove:${it.id}`, act: "remove", area: s.kind, label: nameOf(it), why: "Your degree says more than school does", to: it.id });
    if (it.bullets.length > LIMITS.bulletsNow + 4) { const best = new Set(pickLines(it.bullets, LIMITS.bulletsNow)), keep = it.bullets.filter((b) => best.has(clip(plainLine(b), LIMITS.bullet))); if (keep.length >= 3) { out.push({ key: `trim:${it.id}`, act: "remove", area: s.kind, label: `Keep the ${keep.length} strongest of ${it.bullets.length} points`, sub: nameOf(it), why: "Nobody opens a list this long", to: it.id, lines: it.bullets.filter((b) => !keep.includes(b)) }); before.push(...keep.map((text) => ({ text, at: it }))); continue; } }
    for (const l of it.bullets) { const twin = before.find((b) => sameStory(b.text, l)); if (twin && l.length > 30) out.push({ key: lineKey("remove", it.id, l), act: "remove", area: s.kind, label: l, sub: nameOf(it), why: twin.at === it ? "Said twice here" : `Said already under ${nameOf(twin.at)}`, to: it.id, lines: [l] }); else before.push({ text: l, at: it }); }
  }
  // awards kept as loose sentences by an older version of this app
  for (const s of c.sections) if (s.kind === "custom" && s.items.length && s.items.every((i) => i.kind === "text" && !i.title && !!i.description) && (/recognition|achievement|award/i.test(s.title) || s.items.some((i) => swap.get(i.factId ?? "")?.section === "achievement"))) out.push({ key: `rows:${s.id}`, act: "change", area: "custom", label: `Show “${s.title}” as rows`, sub: s.items.slice(0, 2).map((i) => awardFrom(i.description!).title).join(" · "), why: "What you won, where and when, instead of loose sentences", section: s.id });
  if (/[@|]/.test(c.headline) && c.headline.length > 40) { const j = titled("experience")[0]; if (j) out.push({ key: "change:headline", act: "change", area: "intro", label: c.headline, sub: `${roleName(j.title)}${j.subtitle ? ` at ${orgName(j.subtitle)}` : ""}`, why: "A page needs the role, not the whole LinkedIn line", was: c.headline, head: { headline: `${roleName(j.title)}${j.subtitle ? ` at ${orgName(j.subtitle)}` : ""}` } }); }
  const off = new Set(out.filter((x) => x.act === "remove" && !x.lines).map((x) => x.to)); return out.filter((x) => !x.to || !off.has(x.to) || (x.act === "remove" && !x.lines)); // no point polishing an entry that is on its way out
}

/** An AI suggestion still makes sense only while the words it is about are there. */
function stands(c: PortfolioContent, i: Idea): boolean {
  if (i.head) return (i.head.pitch ? c.pitch : c.headline) === i.was;
  const it = i.to ? allItems(c).find((x) => x.id === i.to) : undefined; if (i.to && !it) return false;
  if (i.act === "add" && i.lines) return !allItems(c).some((x) => [x.description ?? "", ...x.bullets].some((b) => b.length > 24 && sameStory(b, i.lines![0])));
  if (i.act === "add" && i.item) return !allItems(c).some((x) => (x.factId && x.factId === i.item!.factId) || (x.kind === i.item!.kind && normText(x.title) === normText(i.item!.title) && !!x.title));
  if (i.act === "change") return it!.description === i.was || it!.bullets.includes(i.was ?? "\0");
  if (i.lines) return i.lines.every((l) => it!.bullets.includes(l));
  return true;
}

export function ideasFor(c: PortfolioContent, facts: Fact[], kept?: IdeaStore, view?: ReturnType<typeof tidied>): Idea[] {
  const dropped = new Set(kept?.dropped ?? []), rules = ruleIdeas(c, facts, view), ai = (kept?.list ?? []).filter((i) => stands(c, i)), out: Idea[] = [];
  // the AI's wording of a point or a removal replaces the rules' version of the same one
  for (const i of [...ai, ...rules]) if (!dropped.has(i.key) && !out.some((o) => o.key === i.key || (o.act === i.act && o.to === i.to && !!i.to && (i.lines ? !!o.lines && o.lines.some((l) => i.lines!.some((m) => l === m || sameStory(l, m))) : !o.lines && i.act === "remove")) || (o.act === "add" && !!o.item?.factId && o.item.factId === i.item?.factId))) out.push(i);
  const rank = { change: 0, add: 1, remove: 2 }; return out.map((x, n) => ({ x, n })).sort((a, b) => rank[a.x.act] - rank[b.x.act] || Number(!!b.x.fresh) - Number(!!a.x.fresh) || a.n - b.n).map(({ x }) => x);
}

const ORDER: SectionKind[] = ["about", "highlights", "experience", "projects", "skills", "achievements", "publications", "certifications", "education", "links", "custom"];
/** Takes one suggestion. The result is the page as it will be; Undo in the editor brings the old one back. */
export function applyIdea(c: PortfolioContent, i: Idea): PortfolioContent {
  const out = structuredClone(c), each = (f: (items: PItem[]) => PItem[]) => { const w = (s: PSection) => { s.items = f(s.items); s.subsections.forEach(w); }; out.sections.forEach(w); };
  if (i.head) return { ...out, ...i.head };
  if (i.stat) return { ...out, stats: [...out.stats, i.stat].slice(0, 4) };
  if (i.social) return { ...out, socials: [...out.socials, i.social] };
  if (i.section) { const s = out.sections.find((x) => x.id === i.section); if (s) { s.kind = "achievements"; if (/^(recognition|section)$/i.test(s.title)) s.title = SECTION_TITLE.achievements; s.items = s.items.map((x) => { const { description: text, ...rest } = x; return { ...rest, kind: "achievement", ...awardFrom(text ?? "") }; }); } return out; }
  if (i.act === "add" && i.item) {
    const item = { ...structuredClone(i.item), id: pid("i") };
    if (i.area === "custom") { out.sections.push(sec("custom", [item], i.key === "add:languages" ? "Languages" : i.label)); return out; }
    let s = out.sections.find((x) => x.kind === i.area);
    if (!s) { s = sec(i.area as SectionKind, []); const k = ORDER.indexOf(i.area as SectionKind), at = out.sections.findIndex((x) => ORDER.indexOf(x.kind) > k); out.sections.splice(at < 0 ? out.sections.length : at, 0, s); }
    if (i.area === "skills" && (s.subsections.length || i.group)) {
      if (!s.subsections.length && s.items.length) { s.items.push(item); return out; }
      const g = s.subsections.find((x) => normText(x.title) === normText(i.group ?? "")) ?? s.subsections.find((x) => normText(x.title).split(" ").some((w) => w.length > 1 && normText(i.group ?? "").split(" ").includes(w) && w !== "and")); if (g) g.items.push(item); else s.subsections.push(sec("custom", [item], i.group ?? "More")); return out;
    }
    if (i.area === "experience" || i.area === "education") { const at = s.items.findIndex((x) => x.end !== "present" && (item.end === "present" || (x.end ?? x.start ?? "") < (item.end ?? item.start ?? ""))); s.items.splice(at < 0 ? s.items.length : at, 0, item); } else s.items.push(item);
    return out;
  }
  if (i.act === "add" && i.lines) each((xs) => xs.map((x) => (x.id === i.to ? { ...x, bullets: [...x.bullets, ...i.lines!] } : x)));
  if (i.act === "remove") each((xs) => (i.lines ? xs.map((x) => (x.id === i.to ? { ...x, bullets: x.bullets.filter((b) => !i.lines!.includes(b)) } : x)) : xs.filter((x) => x.id !== i.to)));
  if (i.act === "change") each((xs) => xs.map((x) => (x.id !== i.to ? x : i.next ? { ...x, ...i.next } : x.bullets.includes(i.was ?? "\0") ? { ...x, bullets: x.bullets.map((b) => (b === i.was ? i.lines![0] : b)) } : { ...x, description: i.lines![0] })));
  if (i.act === "remove" && !i.lines) out.sections = out.sections.map((s) => ({ ...s, subsections: s.subsections.filter((g) => g.items.length || c.sections.some((o) => o.subsections.some((y) => y.id === g.id && !y.items.length))) })).filter((s) => s.items.length || s.subsections.length || c.sections.some((o) => o.id === s.id && !flat(o).length));
  return out;
}
