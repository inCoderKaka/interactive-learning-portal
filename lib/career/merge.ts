// Import planning (req5 C3–C5, req6 R1/R2): compare what an import found with the facts you already have, and decide
// per item: new, already there, adds detail (enrich), or disagrees (conflict). Nothing is written until the user accepts
// the plan; accepting supersedes old rows instead of editing them, so every import can be undone as a group.
// Pure module (no aliases) so `node --test` can run it.

import type { Candidate, Fact, FactSection, FactSource, SectionData } from "./types.ts";
import { newId } from "./types.ts";
import type { ConflictPolicy, DupMatch, ImportReview } from "./config.ts";
import { exactKey, keyFor, normDate, normText, sameThing } from "./identity.ts";

export type PlanKind = "new" | "same" | "enrich" | "conflict";
export interface FieldDiff { field: string; old: string; new: string }

export interface PlanItem {
  id: string;
  kind: PlanKind;
  section: FactSection;
  candidate: Candidate;
  existing?: Fact;
  /** what gets saved if accepted (for enrich, and for conflicts once resolved) */
  merged: SectionData[FactSection];
  diffs: FieldDiff[];
  added: { field: string; items: string[] }[];
  accept: boolean;
  /** conflicts: keep what you have (still adding new list items) or take the imported values */
  resolution?: "keep" | "replace";
  keepData?: SectionData[FactSection];
  takeData?: SectionData[FactSection];
}

export interface PlanOpts { duplicateMatch: DupMatch; conflict: ConflictPolicy; importReview: ImportReview }

const DATE_FIELDS = new Set(["start", "end", "date"]);
/** Fields that make up the identity key: once keys match, these already agree (only spelling differs), so keep yours. */
const ID_FIELDS: Partial<Record<FactSection, string[]>> = {
  basics: ["field"], apply: ["field"], experience: ["org", "role", "start"], project: ["name"], skill: ["name"],
  education: ["school", "degree"], achievement: ["text"], certification: ["name"], link: ["url"], answer: ["question"],
};
const isList = (v: unknown): v is string[] => Array.isArray(v);
const scalarEq = (field: string, a: string, b: string) => (DATE_FIELDS.has(field) ? normDate(a) === normDate(b) : normText(a) === normText(b));

function unionList(a: string[] = [], b: string[] = []): { out: string[]; added: string[] } {
  const seen = new Set(a.map(normText));
  const added = b.filter((x) => x.trim() && !seen.has(normText(x)) && (seen.add(normText(x)), true));
  return { out: [...a, ...added], added };
}

/** Merge two candidates for the same thing found twice in one import. */
function fold(a: Candidate, b: Candidate): Candidate {
  const out: Record<string, unknown> = { ...(a.data as object) };
  for (const [k, v] of Object.entries(b.data as object)) {
    if (isList(v)) out[k] = unionList(out[k] as string[], v).out;
    else if (!out[k] && v) out[k] = v;
  }
  return { section: a.section, data: out as never };
}

const keyOf = (section: FactSection, data: SectionData[FactSection], mode: DupMatch) =>
  mode === "exact" ? exactKey({ section, data }) : keyFor(section, data);

export function planImport(existing: Fact[], candidates: Candidate[], o: PlanOpts): PlanItem[] {
  // 1. fold duplicates inside the import itself
  const byKey = new Map<string, Candidate>();
  for (const c of candidates) {
    const k = keyOf(c.section, c.data, o.duplicateMatch);
    const hit = [...byKey.keys()].find((x) => sameThing(x, k, o.duplicateMatch));
    byKey.set(hit ?? k, hit ? fold(byKey.get(hit)!, c) : c);
  }
  const active = existing.filter((f) => f.status === "active");
  const items: PlanItem[] = [];
  for (const [k, c] of byKey) {
    const ex = active.find((f) => f.section === c.section && sameThing(o.duplicateMatch === "exact" ? exactKey(f) : f.key, k, o.duplicateMatch));
    if (!ex) { items.push({ id: newId(), kind: "new", section: c.section, candidate: c, merged: c.data, diffs: [], added: [], accept: true }); continue; }
    const diffs: FieldDiff[] = [], added: PlanItem["added"] = [];
    const keep: Record<string, unknown> = { ...(ex.data as object) }, take: Record<string, unknown> = { ...(ex.data as object) };
    for (const [field, v] of Object.entries(c.data as object)) {
      const old = (ex.data as unknown as Record<string, unknown>)[field];
      if (isList(v)) {
        const u = unionList(isList(old) ? old : [], v);
        if (u.added.length) { added.push({ field, items: u.added }); keep[field] = take[field] = u.out; }
      } else if (typeof v === "string" || typeof v === "number") {
        if (ID_FIELDS[c.section]?.includes(field) && old) continue;
        const nv = String(v), ov = old === undefined || old === null ? "" : String(old);
        if (!nv.trim()) continue;
        if (!ov.trim()) { keep[field] = take[field] = v; added.push({ field, items: [nv] }); }
        else if (!scalarEq(field, ov, nv)) { diffs.push({ field, old: ov, new: nv }); take[field] = v; }
      }
    }
    if (!diffs.length && !added.length) { items.push({ id: newId(), kind: "same", section: c.section, candidate: c, existing: ex, merged: ex.data, diffs, added, accept: false }); continue; }
    if (!diffs.length) { items.push({ id: newId(), kind: "enrich", section: c.section, candidate: c, existing: ex, merged: keep as never, diffs, added, accept: true }); continue; }
    const resolution: "keep" | "replace" = o.conflict === "newest" ? "replace" : "keep";
    items.push({ id: newId(), kind: "conflict", section: c.section, candidate: c, existing: ex, merged: (resolution === "replace" ? take : keep) as never, diffs, added, accept: true, resolution, keepData: keep as never, takeData: take as never });
  }
  return items;
}

/** Switch a conflict between keeping your values and taking the imported ones. */
export function resolve(item: PlanItem, resolution: "keep" | "replace"): PlanItem {
  return { ...item, resolution, merged: (resolution === "replace" ? item.takeData : item.keepData) ?? item.merged };
}

/** Which plan items the review screen shows, under the chosen review mode. Hidden items keep their default choice. */
export function shownItems(items: PlanItem[], mode: ImportReview): PlanItem[] {
  if (mode === "accept-all") return items.filter((i) => i.kind === "conflict");
  if (mode === "conflicts-and-new") return items.filter((i) => i.kind === "conflict" || i.kind === "new");
  return items.filter((i) => i.kind !== "same");
}

export interface ImportMeta { source: FactSource; sourceRef: string; sourceLabel: string; now?: number }

/** Turn accepted plan items into rows to write: new facts, plus old ones marked superseded. */
export function applyPlan(items: PlanItem[], meta: ImportMeta): Fact[] {
  const now = meta.now ?? Date.now();
  const out: Fact[] = [];
  let seq = 0; // keeps the document's order: facts are listed by creation time
  for (const it of items) {
    if (!it.accept || it.kind === "same") continue;
    if (it.kind === "conflict" && it.resolution === "keep" && !it.added.length) continue;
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
