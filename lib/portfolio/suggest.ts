// The AI's suggestions for a portfolio: what to add, take off or reword, area by area. It sees the page with an id on every
// entry and point, and the record it was made from, and can only point at those. Numbers are checked against the record.
// Pure module (the AI call is passed in) so `node --test` can run it.
import type { Fact } from "../career/types.ts";
import { normText } from "../career/identity.ts";
import { sameStory } from "../career/consolidate.ts";
import { clip, jobItem, LIMITS, projectItem, tidied } from "./curate.ts";
import { figures, leftOut, record } from "./curator.ts";
import { allItems, lineKey, nameOf, printOf, type Idea, type IdeaStore } from "./ideas.ts";
import { AREA_OF, itemFromFact, type PItem, type PortfolioContent, type SectionKind } from "./model.ts";

export const SUGGEST_SYSTEM = `You help a software engineer improve their portfolio page. You see the PAGE (every entry has an id like i3, every point an id like i3.2) and their RECORD with what is LEFT OUT of the page.
Suggest only changes that make a hiring manager think better of them. For each section consider: something strong from the record that is missing; a point that is weak, vague, repeated or hard for an outsider to follow and should go; a line or point worth rewording so that the result comes first.
RULES
- Use only facts and numbers in the record. Never invent, round up or combine.
- add: to is an entry id, text is one new point (12 to 28 words, a verb first, number near the front). Never something the page already says in other words.
- entries: ids from the record (e2, p4, a3, b1, c2) of whole things that deserve a place and are not on the page.
- remove: an entry id or a point id. Repeats, mistakes, and points that say little. A whole project goes only when it repeats another one: variety is good, so small or old is no reason.
- change: an entry id (its first line), a point id, "pitch" or "role". text is the full new wording.
- why: at most 9 plain words, said to the owner. Kind and matter of fact ("Says the same as the point above", "Shows the scale you worked at"). No jargon, no praise, nothing dismissive.
At most 8 add, 6 entries, 6 remove, 6 change. Fewer is fine; an empty list is fine.
Return ONLY JSON: {"add":[{"to":"i1","text":"","why":""}],"entries":[{"id":"p4","why":""}],"remove":[{"id":"i1.2","why":""}],"change":[{"id":"i1.3","text":"","why":""}]}`;

/** The page with an id on everything that can be pointed at. */
export function numbered(c: PortfolioContent): { text: string; at: Map<string, { item: PItem; line?: string; area: SectionKind }> } {
  const at = new Map<string, { item: PItem; line?: string; area: SectionKind }>(), out = [`role: ${c.headline}`, `pitch: ${c.pitch}`]; let n = 0;
  for (const s of c.sections) { out.push(`\n## ${s.title}`); if (s.kind === "skills") { out.push([...s.items, ...s.subsections.flatMap((g) => g.items)].map((i) => i.title).join(", ")); continue; }
    for (const i of [...s.items, ...s.subsections.flatMap((g) => g.items)]) { const id = `i${++n}`; at.set(id, { item: i, area: s.kind }); out.push(`${id} ${[i.title, i.subtitle].filter(Boolean).join(", ")}${i.description ? `: ${i.description}` : ""}`); i.bullets.forEach((b, k) => { at.set(`${id}.${k + 1}`, { item: i, line: b, area: s.kind }); out.push(`  ${id}.${k + 1} ${b}`); }); } }
  return { text: out.join("\n"), at };
}

type Raw = { add?: { to?: string; text?: string; why?: string }[]; entries?: { id?: string; why?: string }[]; remove?: { id?: string; why?: string }[]; change?: { id?: string; text?: string; why?: string }[] };
export function readIdeas(raw: string, c: PortfolioContent, facts: Fact[], ids: Map<string, Fact>, known: string): Idea[] {
  const a = raw.indexOf("{"), b = raw.lastIndexOf("}"); if (a < 0 || b < 0) throw new Error("The AI did not return JSON."); const d = JSON.parse(raw.slice(a, b + 1)) as Raw, { at } = numbered(c), out: Idea[] = [], have = new Set(figures(known));
  const arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []), str = (x: unknown) => (typeof x === "string" ? x.trim() : ""), why = (x: unknown, or: string) => clip(str(x), 80).replace(/\.$/, "") || or, honest = (t: string) => figures(t).every((n) => have.has(n)), lines = allItems(c).flatMap((i) => [i.description ?? "", ...i.bullets]).filter((x) => x.length > 24);
  for (const x of arr(d.add).slice(0, 10)) { const t = clip(str(x.text), LIMITS.bullet), to = at.get(str(x.to).split(".")[0]); if (t.length < 25 || !to || !honest(t) || lines.some((l) => sameStory(l, t))) continue; lines.push(t); out.push({ key: lineKey("add", to.item.factId ?? to.item.id, t), act: "add", area: to.area, label: t, sub: nameOf(to.item), why: why(x.why, "Strong, and not on the page"), to: to.item.id, lines: [t], ai: true }); }
  const on = new Set(allItems(c).map((i) => i.factId)); for (const x of arr(d.entries).slice(0, 8)) { const f = ids.get(str(x.id)), area = f && AREA_OF[f.section]; if (!f || !area || on.has(f.id)) continue; const item = f.section === "experience" ? jobItem(f) : f.section === "project" ? projectItem(f) : itemFromFact(f); if (item) out.push({ key: `add:${f.id}`, act: "add", area, label: item.title, sub: [item.subtitle, item.description].filter(Boolean).join(" · ") || undefined, why: why(x.why, "Not on the page yet"), item, ai: true }); }
  for (const x of arr(d.remove).slice(0, 8)) { const to = at.get(str(x.id)); if (!to || (!to.line && !/repeat|duplicat|same|twice|already|again/i.test(str(x.why)))) continue; /* a whole entry goes only as a repeat: variety is worth showing */ out.push({ key: to.line ? lineKey("remove", to.item.id, to.line) : `remove:${to.item.id}`, act: "remove", area: to.area, label: to.line ?? nameOf(to.item), sub: to.line ? nameOf(to.item) : undefined, why: why(x.why, "The page reads better without it"), to: to.item.id, lines: to.line ? [to.line] : undefined, ai: true }); }
  for (const x of arr(d.change).slice(0, 8)) {
    const id = str(x.id), intro = id === "pitch" || id === "role", to = at.get(id), was = intro ? (id === "pitch" ? c.pitch : c.headline) : to?.line ?? to?.item.description, t = clip(str(x.text), intro ? (id === "pitch" ? LIMITS.pitch : LIMITS.headline) : to?.line ? LIMITS.bullet : LIMITS.line).replace(id === "role" ? /\.$/ : /$^/, "");
    if (!t || !was || !honest(t) || normText(t) === normText(was)) continue;
    out.push(intro ? { key: lineKey("change", id, was), act: "change", area: "intro", label: was, sub: t, why: why(x.why, "Clearer"), was, head: id === "pitch" ? { pitch: t } : { headline: t }, ai: true } : { key: lineKey("change", to!.item.id, was), act: "change", area: to!.area, label: was, sub: t, why: why(x.why, "The result comes first"), was, to: to!.item.id, lines: [t], ai: true });
  }
  return out;
}

export async function suggestIdeas(c: PortfolioContent, all: Fact[], ask: (system: string, user: string) => Promise<string>, dropped: string[] = []): Promise<IdeaStore> {
  const { facts } = tidied(all), { text, ids } = record(facts), page = numbered(c).text;
  // the left-out list is worked out here, so the model reads what is missing and not the whole record a second time
  const raw = await ask(SUGGEST_SYSTEM, `PAGE\n${page}\n\nLEFT OUT\n${leftOut(c, ids, 40).map((x) => `- ${x}`).join("\n") || "- nothing"}\n\nRECORD\n${text}`);
  return { print: printOf(all), at: Date.now(), list: readIdeas(raw, c, facts, ids, text), dropped };
}
