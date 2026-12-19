// Import planning (req5 C3–C5, req6 R1/R2): compare what an import found with the facts you already have, and decide
// per item: new, already there, adds detail (enrich), or disagrees (conflict). Nothing is written until the user accepts
// the plan; accepting supersedes old rows instead of editing them, so every import can be undone as a group.
// Pure module (no aliases) so `node --test` can run it.

import type { Candidate, Fact, FactSection, FactSource, SectionData } from "./types.ts";
import { newId } from "./types.ts";
import type { ConflictPolicy, DupMatch, ImportReview } from "./config.ts";
import { keyFor, matchLine, normDate, normText, sameEntity, similar, textSame } from "./identity.ts";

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
const scalarEq = (field: string, a: string, b: string) => (DATE_FIELDS.has(field) ? normDate(a) === normDate(b) : normText(a) === normText(b));
const precise = (d: string) => /^\d{4}-\d{2}$/.test(normDate(d));

/** Union two lists: repeats are dropped, a line with more detail replaces the shorter one in place. */
function unionLines(a: string[] = [], b: string[] = [], tags = false): string[] {
  const out = [...a];
  for (const line of b) {
    if (!line?.trim()) continue;
    const m = matchLine(out, line, tags);
    if (m.kind === "dup") continue;
    if (m.kind === "wider") out[out.indexOf(m.of)] = line;
    else out.push(line);
  }
  return out;
}

const weight = (d: unknown) => JSON.stringify(d ?? "").length;

/** Merge two mentions of the same thing found in one import (a summary table row and its own section, or two parts). */
function fold(a: Candidate, b: Candidate): Candidate {
  const out: Record<string, unknown> = { ...(a.data as object) };
  const richer = weight(b.data) > weight(a.data);
  for (const [k, v] of Object.entries(b.data as object)) {
    const cur = out[k];
    if (isList(v)) { out[k] = unionLines(isList(cur) ? cur : [], v, TAG_FIELDS.has(k)); continue; }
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
    if (a.section === "project" && k === "url") { out.links = unionLines((out.links as string[]) ?? [], [`Link: ${vs}`]); continue; }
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
  return out;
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

export function planImport(existing: Fact[], candidates: Candidate[], o: PlanOpts): PlanItem[] {
  const folded = foldCandidates(candidates, o.duplicateMatch);
  const active = existing.filter((f) => f.status === "active");
  const items: PlanItem[] = [];
  for (const c of folded) {
    const ex = active.find((f) => f.section === c.section && sameEntity(c.section, f.data, c.data, o.duplicateMatch));
    if (!ex) {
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
    for (const [field, v] of Object.entries(c.data as object)) {
      const old = (ex.data as unknown as Record<string, unknown>)[field];
      if (isList(v)) {
        const have = isList(old) ? [...old] : [];
        const lines: AddedLine[] = [];
        for (const line of v) {
          if (!line?.trim()) continue;
          const m = matchLine([...have, ...lines.filter((l) => !l.replaces).map((l) => l.text)], line, TAG_FIELDS.has(field));
          if (m.kind === "dup") continue;
          if (m.kind === "wider") {
            const j = lines.findIndex((l) => l.text === m.of);
            if (j >= 0) lines[j] = { ...lines[j], text: line };
            else if (!lines.some((l) => l.replaces === m.of)) lines.push({ text: line, accept: true, replaces: m.of });
            continue;
          }
          lines.push(m.kind === "near" ? { text: line, accept: false, similar: m.of } : { text: line, accept: true });
        }
        if (lines.length) added.push({ field, items: lines });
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
        if (!ov.trim()) { added.push({ field, scalar: true, items: [{ text: nv, accept: true }] }); continue; }
        if (scalarEq(field, ov, nv)) continue;
        if (PROSE.has(field) && textSame(ov, nv)) continue;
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
