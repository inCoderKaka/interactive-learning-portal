// Import planning (req5 C3–C5, req6 R1/R2): compare what an import found with the facts you already have, and decide
// per item: new, already there, adds detail (enrich), or disagrees (conflict). Nothing is written until the user accepts
// the plan; accepting supersedes old rows instead of editing them, so every import can be undone as a group.
// Pure module (no aliases) so `node --test` can run it.

import type { Candidate, Fact, FactSection, FactSource, SectionData } from "./types.ts";
import { newId } from "./types.ts";
import type { ConflictPolicy, DupMatch, ImportReview } from "./config.ts";
import { corpusOf, saidBy } from "./import/coverage.ts";
import { keyFor, linkKey, matchLine, normDate, normText, novelPart, sameEntity, similar, skillSaid, textSame, type LineMatch } from "./identity.ts";

export type PlanKind = "new" | "same" | "enrich" | "conflict";
export interface FieldDiff { field: string; old: string; new: string }
/** One line an import would add to a list (a bullet, a link, a tech tag), or one empty field it would fill. */
export interface AddedLine {
  text: string;
  accept: boolean;
  /** an existing line this one repeats with more detail: accepting swaps it in, in the same place */
  replaces?: string;
  /** an existing line this one rewords: offered unticked, so near-copies are not saved twice */
  similar?: string;
}
export interface AddedField { field: string; scalar?: boolean; items: AddedLine[] }

export interface PlanItem {
  id: string;
  kind: PlanKind;
  section: FactSection;
  candidate: Candidate;
  existing?: Fact;
  /** what gets saved if accepted (for enrich, and for conflicts once resolved) */
  merged: SectionData[FactSection];
  diffs: FieldDiff[];
  added: AddedField[];
  accept: boolean;
  /** conflicts: keep what you have (still adding new list items) or take the imported values */
  resolution?: "keep" | "replace";
  keepData?: SectionData[FactSection];
  takeData?: SectionData[FactSection];
  /** a new item that reads like one you already have (achievements, other details): starts unticked */
  similar?: string;
  /** the AI could not place this line, so it is kept word for word as an Other detail */
  unplaced?: boolean;
}

export interface PlanOpts { duplicateMatch: DupMatch; conflict: ConflictPolicy; importReview: ImportReview }

const DATE_FIELDS = new Set(["start", "end", "date"]);
/** Fields that name the thing: once two items match, these already agree (only spelling differs), so keep yours. */
const ID_FIELDS: Partial<Record<FactSection, string[]>> = {
  basics: ["field"], apply: ["field"], experience: ["org", "role", "start"], project: ["name"], skill: ["name"],
  education: ["school", "degree"], achievement: ["text"], certification: ["name"], link: ["url"], answer: ["question"],
  publication: ["title"], language: ["name"], other: ["text"],
};
/** Scalar fields that hold prose: two different versions found in one document are both kept. */
const PROSE = new Set(["description", "summary", "interests", "openTo", "answer"]);
/** List fields compared by skill name rather than wording. */
const TAG_FIELDS = new Set(["tech", "tags"]);
const isList = (v: unknown): v is string[] => Array.isArray(v);
/** "CGPA 8.1 / 10" and "8.1 / 10" are one grade. */
const gradeText = (s: string) => normText(s).replace(/\b(cgpa|gpa|percentage|marks|score|grade)\b/g, " ").replace(/\s+/g, " ").trim();
const scalarEq = (field: string, a: string, b: string) => (DATE_FIELDS.has(field) ? normDate(a) === normDate(b) : field === "grade" ? gradeText(a) === gradeText(b) : normText(a) === normText(b));

/** Compare one line of a list field with the lines already there. Returns what the line adds and how it relates. */
function compareLine(field: string, have: string[], line: string): { text: string; m: LineMatch } {
  if (field === "links") return { text: line, m: { kind: have.some((h) => linkKey(h) === linkKey(line)) ? "dup" : "new" } };
  if (TAG_FIELDS.has(field)) return { text: line, m: matchLine(have, line, true) };
  const text = novelPart(have, line);
  return { text, m: text ? matchLine(have, text) : { kind: "dup" } };
}

/** The item without its empty fields. */
const without = (d: object) => Object.fromEntries(Object.entries(d).filter(([, v]) => v !== undefined && v !== ""));

/** An empty field the import would fill with something the item already says ("Pune" when the school is "ABC School, Pune"). */
function alreadySaid(field: string, value: string, item: Record<string, unknown>): boolean {
  if (field === "url") return isList(item.links) && item.links.some((l) => linkKey(l) === linkKey(value));
  if (field === "end") return !!item.start && normDate(value) === normDate(String(item.start));
  if (DATE_FIELDS.has(field)) return false;
  const n = normText(value);
  return n.length >= 3 && Object.values(item).some((v) => typeof v === "string" && ` ${normText(v)} `.includes(` ${n} `));
}
const precise = (d: string) => /^\d{4}-\d{2}$/.test(normDate(d));

/** Union two lists: repeats are dropped, a line with more detail replaces the shorter one in place. */
function unionLines(a: string[] = [], b: string[] = [], field = "bullets"): string[] {
  const out = [...a];
  for (const line of b) {
    if (!line?.trim()) continue;
    const { text, m } = compareLine(field, out, line);
    if (m.kind === "dup") continue;
    if (m.kind === "wider") out[out.indexOf(m.of)] = text;
    else out.push(text);
  }
  return out;
}

const weight = (d: unknown) => JSON.stringify(d ?? "").length;

/** Merge two mentions of the same thing found in one import (a summary table row and its own section, or two parts). */
export function fold(a: Candidate, b: Candidate): Candidate {
  const out: Record<string, unknown> = { ...(a.data as object) };
  const richer = weight(b.data) > weight(a.data);
  for (const [k, v] of Object.entries(b.data as object)) {
    const cur = out[k];
    if (isList(v)) { out[k] = unionLines(isList(cur) ? cur : [], v, k); continue; }
    if (v === undefined || v === null || String(v).trim() === "") continue;
    if (cur === undefined || cur === null || String(cur).trim() === "") { out[k] = v; continue; }
    const cs = String(cur), vs = String(v);
    if (DATE_FIELDS.has(k)) { if (!precise(cs) && precise(vs)) out[k] = v; continue; }
    if (normText(cs) === normText(vs)) continue;
    if (PROSE.has(k)) {
      const nc = normText(cs), nv = normText(vs);
      out[k] = nc.includes(nv) ? cs : nv.includes(nc) ? vs : `${cs}\n\n${vs}`;
      continue;
    }
    if (a.section === "project" && k === "url") { out.links = linkKey(vs) === linkKey(cs) ? out.links : unionLines((out.links as string[]) ?? [], [`Link: ${vs}`], "links"); continue; }
    // names: the longer one usually carries the full title ("Orbit: Agentic Job-Search Platform" over "Orbit"); other fields: the richer mention
    if (ID_FIELDS[a.section]?.includes(k)) { if (vs.length > cs.length) out[k] = v; }
    else if (richer) out[k] = v;
  }
  return { section: a.section, data: out as never, ...(a.note || b.note ? { note: a.note ?? b.note } : {}) };
}

/** Fold repeated mentions inside one import (keeps the order of first appearance). */
export function foldCandidates(candidates: Candidate[], mode: DupMatch = "normal"): Candidate[] {
  const out: Candidate[] = [];
  for (const c of candidates) {
    const i = out.findIndex((x) => x.section === c.section && sameEntity(c.section, x.data, c.data, mode));
    if (i < 0) out.push(c);
    else out[i] = fold(out[i], c);
  }
  return out.map(tidyLinks);
}

/** A project's other links, each address once and without its main link. */
function tidyLinks(c: Candidate): Candidate {
  const d = c.data as { url?: string; links?: string[] };
  if (c.section !== "project" || !d.links) return c;
  const links = unionLines([], d.links, "links").filter((l) => !d.url || linkKey(l) !== linkKey(d.url));
  return { ...c, data: { ...c.data, links: links.length ? links : undefined } as never };
}

/** Recompute what an item saves from its resolution and the added lines that are ticked. */
export function recompute(it: PlanItem): PlanItem {
  if (it.kind === "new" || it.kind === "same" || !it.existing) return it;
  const base: Record<string, unknown> = { ...((it.resolution === "replace" ? it.takeData : it.keepData) ?? it.existing.data) as object };
  for (const g of it.added) {
    if (g.scalar) { if (g.items[0]?.accept) base[g.field] = g.items[0].text; continue; }
    const list = [...((base[g.field] as string[] | undefined) ?? [])];
    for (const l of g.items) {
      if (!l.accept) continue;
      const at = l.replaces ? list.indexOf(l.replaces) : -1;
      if (at >= 0) list[at] = l.text; else list.push(l.text);
    }
    base[g.field] = list;
  }
  return { ...it, merged: base as never };
}

/** A job or project whose lines you mostly have under another name is that entry, read without its own heading: its lines go there. */
function rehome(c: Candidate, active: Fact[]): Candidate {
  if (c.section !== "experience" && c.section !== "project") return c;
  const d = c.data as { bullets?: string[]; tech?: string[]; start?: string };
  if (!d.bullets?.length || d.start || active.some((f) => f.section === c.section && sameEntity(c.section, f.data, c.data))) return c;
  const home = active.find((f) => f.section === c.section && d.bullets!.filter((b) => novelPart((f.data as { bullets?: string[] }).bullets ?? [], b) === "").length >= d.bullets!.length * 0.6);
  if (!home) return c;
  const { org, role, start, end, name, description } = home.data as unknown as Record<string, string>;
  return { section: c.section, data: { ...(c.section === "project" ? { name, description } : { org, role, start, end }), bullets: d.bullets, tech: d.tech ?? [] } as never };
}

export function planImport(existing: Fact[], candidates: Candidate[], o: PlanOpts): PlanItem[] {
  const active = existing.filter((f) => f.status === "active");
  const found = foldCandidates(candidates, o.duplicateMatch);
  const folded = o.duplicateMatch === "exact" ? found : foldCandidates(found.map((c) => rehome(c, active)), o.duplicateMatch);
  const items: PlanItem[] = [];
  const said = corpusOf(active);
  for (const c of folded) {
    const ex = active.find((f) => f.section === c.section && sameEntity(c.section, f.data, c.data, o.duplicateMatch));
    if (!ex) {
      if (c.section === "other" && active.length && o.duplicateMatch !== "exact" && saidBy((c.data as { text: string }).text, said)) {
        items.push({ id: newId(), kind: "same", section: c.section, candidate: c, merged: c.data, diffs: [], added: [], accept: false });
        continue;
      }
      if (c.section === "skill" && o.duplicateMatch !== "exact") {
        const skills = active.filter((f) => f.section === "skill");
        if (skillSaid(skills.map((f) => (f.data as { name: string }).name), (c.data as { name: string }).name)) {
          items.push({ id: newId(), kind: "same", section: c.section, candidate: c, existing: skills[0], merged: c.data, diffs: [], added: [], accept: false });
          continue;
        }
      }
      let similarTo: string | undefined;
      if (c.section === "achievement" || c.section === "other") {
        const t = normText((c.data as { text: string }).text);
        const near = active.filter((f) => f.section === c.section).map((f) => (f.data as { text: string }).text).find((h) => similar(normText(h), t) >= 0.72);
        similarTo = near;
      }
      items.push({ id: newId(), kind: "new", section: c.section, candidate: c, merged: c.data, diffs: [], added: [], accept: !similarTo, similar: similarTo, unplaced: c.note === "unplaced" });
      continue;
    }
    const diffs: FieldDiff[] = [], added: AddedField[] = [];
    const keep: Record<string, unknown> = { ...(ex.data as object) }, take: Record<string, unknown> = { ...(ex.data as object) };
    let widerText = false;
    const addLines = (field: string, items: AddedLine[]) => { const g = added.find((x) => x.field === field); if (g) g.items.push(...items); else added.push({ field, items }); };
    for (const [field, v] of Object.entries(c.data as object)) {
      const old = (ex.data as unknown as Record<string, unknown>)[field];
      if (isList(v)) {
        const have = isList(old) ? [...old] : [];
        const lines: AddedLine[] = [];
        const main = field === "links" ? [(ex.data as { url?: string }).url, (c.data as { url?: string }).url].filter((u): u is string => !!u) : [];
        for (const raw of v) {
          if (!raw?.trim()) continue;
          const { text: line, m } = compareLine(field, [...main, ...have, ...lines.filter((l) => !l.replaces).map((l) => l.text)], raw);
          if (m.kind === "dup") continue;
          if (m.kind === "wider") {
            const j = lines.findIndex((l) => l.text === m.of);
            if (j >= 0) lines[j] = { ...lines[j], text: line };
            else if (!lines.some((l) => l.replaces === m.of)) lines.push({ text: line, accept: true, replaces: m.of });
            continue;
          }
          lines.push(m.kind === "near" ? { text: line, accept: false, similar: m.of } : { text: line, accept: true });
        }
        if (lines.length) addLines(field, lines);
      } else if (typeof v === "string" || typeof v === "number") {
        const nv = String(v), ov = old === undefined || old === null ? "" : String(old);
        if (!nv.trim()) continue;
        if (ID_FIELDS[c.section]?.includes(field) && ov) {
          // free text that names itself (an achievement, an other detail): a version with more words replaces yours
          if ((c.section === "achievement" || c.section === "other") && field === "text" && normText(nv).includes(normText(ov)) && nv.length > ov.length + 15) {
            diffs.push({ field, old: ov, new: nv }); take[field] = v; widerText = true;
          }
          continue;
        }
        if (!ov.trim() && alreadySaid(field, nv, { start: (c.data as { start?: string }).start, ...without(ex.data) })) continue;
        if (!ov.trim()) { added.push({ field, scalar: true, items: [{ text: nv, accept: true }] }); continue; }
        if (scalarEq(field, ov, nv)) continue;
        // a shorter form of what you have ("Pune" for "Pune, India") is less detail, not a disagreement
        if (c.section !== "basics" && c.section !== "apply" && field !== "grade" && !DATE_FIELDS.has(field) && ` ${normText(ov)} `.includes(` ${normText(nv)} `)) continue;
        if (c.section === "link" && field === "label") continue; // the address is what matters; keep your label
        if (PROSE.has(field) && textSame(ov, nv)) continue;
        if (c.section === "project" && field === "url") { // another address of the same project: one more link, not a disagreement
          if (linkKey(ov) !== linkKey(nv) && !alreadySaid(field, nv, ex.data as never)) addLines("links", [{ text: `Link: ${nv}`, accept: true }]);
          continue;
        }
        diffs.push({ field, old: ov, new: nv }); take[field] = v;
      }
    }
    if (!diffs.length && !added.length) { items.push({ id: newId(), kind: "same", section: c.section, candidate: c, existing: ex, merged: ex.data, diffs, added, accept: false }); continue; }
    if (!diffs.length) { items.push(recompute({ id: newId(), kind: "enrich", section: c.section, candidate: c, existing: ex, merged: ex.data, diffs, added, accept: true, keepData: keep as never, takeData: take as never })); continue; }
    const resolution: "keep" | "replace" = widerText || o.conflict === "newest" ? "replace" : "keep";
    items.push(recompute({ id: newId(), kind: "conflict", section: c.section, candidate: c, existing: ex, merged: ex.data, diffs, added, accept: true, resolution, keepData: keep as never, takeData: take as never }));
  }
  return items;
}

/** Switch a conflict between keeping your values and taking the imported ones. */
export function resolve(item: PlanItem, resolution: "keep" | "replace"): PlanItem {
  return recompute({ ...item, resolution });
}

/** Tick or untick one added line of an item. */
export function toggleLine(item: PlanItem, field: string, index: number, accept: boolean): PlanItem {
  return recompute({ ...item, added: item.added.map((g) => (g.field !== field ? g : { ...g, items: g.items.map((l, i) => (i === index ? { ...l, accept } : l)) })) });
}

/** Which plan items the review screen shows, under the chosen review mode. Hidden items keep their default choice. */
export function shownItems(items: PlanItem[], mode: ImportReview): PlanItem[] {
  if (mode === "accept-all") return items.filter((i) => i.kind === "conflict" || i.similar || i.unplaced || i.added.some((g) => g.items.some((l) => l.similar)));
  if (mode === "conflicts-and-new") return items.filter((i) => i.kind === "conflict" || i.kind === "new" || i.added.some((g) => g.items.some((l) => l.similar)));
  return items.filter((i) => i.kind !== "same");
}

export interface ImportMeta { source: FactSource; sourceRef: string; sourceLabel: string; now?: number }

const sameData = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Turn accepted plan items into rows to write: new facts, plus old ones marked superseded. */
export function applyPlan(items: PlanItem[], meta: ImportMeta): Fact[] {
  const now = meta.now ?? Date.now();
  const out: Fact[] = [];
  let seq = 0; // keeps the document's order: facts are listed by creation time
  for (const raw of items) {
    if (!raw.accept || raw.kind === "same") continue;
    const it = recompute(raw);
    if (it.existing && sameData(it.merged, it.existing.data)) continue; // nothing ticked changes it
    const f: Fact = {
      id: newId(), section: it.section, key: keyFor(it.section, it.merged), data: it.merged,
      source: meta.source, sourceRef: meta.sourceRef, sourceLabel: meta.sourceLabel,
      status: "active", created: now + seq, updated: now + seq,
    };
    seq++;
    out.push(f);
    if (it.existing) out.push({ ...it.existing, status: "superseded", supersededBy: f.id, updated: now });
  }
  return out;
}

/** Undo one import: remove what it added and bring back what it replaced. */
export function undoImport(all: Fact[], sourceRef: string, now = Date.now()): Fact[] {
  const removed = all.filter((f) => f.sourceRef === sourceRef && f.status !== "removed");
  const gone = new Set(removed.map((f) => f.id));
  return [
    ...removed.map((f) => ({ ...f, status: "removed" as const, updated: now })),
    ...all.filter((f) => f.status === "superseded" && f.supersededBy && gone.has(f.supersededBy)).map((f) => ({ ...f, status: "active" as const, supersededBy: undefined, updated: now })),
  ];
}

/** A user edit: a new row from "you" that supersedes the old one, so history is kept. */
export function editFact<S extends FactSection>(old: Fact<S>, data: SectionData[S], now = Date.now()): Fact[] {
  const f: Fact = { id: newId(), section: old.section, key: keyFor(old.section, data), data, source: "user", sourceLabel: old.source === "user" ? old.sourceLabel : `edited, was from ${old.sourceLabel ?? old.source}`, status: "active", created: now, updated: now };
  return [f, { ...old, status: "superseded", supersededBy: f.id, updated: now } as Fact];
}

export function addFact<S extends FactSection>(section: S, data: SectionData[S], now = Date.now()): Fact {
  return { id: newId(), section, key: keyFor(section, data), data, source: "user", status: "active", created: now, updated: now };
}

export const removeFact = (f: Fact, now = Date.now()): Fact => ({ ...f, status: "removed", updated: now });
