// "Bring in base updates" (req5 C10): a variant started as a copy of a base version. When the base changes, compare
// base-then (the version the variant came from) with base-now, item by item (ids survive the copy), and apply each
// change to the variant: automatically where the variant hasn't touched that item, as a choice where both changed it.
// Like a git merge of two branches, but on resume items rather than lines. Pure module so `node --test` can run it.

import type { ResumeContent, ResumeHeader, ResumeItem, ResumeSection } from "./model.ts";

export type ChangeKind = "added" | "changed" | "removed";
export interface BaseChange {
  key: string;                 // stable id for UI choices
  scope: "item" | "section" | "header" | "design";
  kind: ChangeKind;
  sectionId: string;
  sectionTitle: string;
  itemId?: string;
  field?: keyof ResumeHeader;
  label: string;               // plain words for the UI
  before?: unknown;            // base-then
  after?: unknown;             // base-now
  mine?: unknown;              // the variant's current value
  conflict: boolean;           // the variant changed this too
}

const eq = (a: unknown, b: unknown) => JSON.stringify(a ?? null) === JSON.stringify(b ?? null);
const itemLabel = (i: ResumeItem | undefined) => {
  const d = (i?.data ?? {}) as Record<string, unknown>;
  return String(d.role ? `${d.role}${d.org ? ` · ${d.org}` : ""}` : d.name ?? d.degree ?? d.school ?? d.text ?? "item").slice(0, 80);
};
const findItem = (c: ResumeContent, sid: string, iid: string) => c.sections.find((s) => s.id === sid)?.items.find((i) => i.id === iid);
const sectionOf = (c: ResumeContent, sid: string) => c.sections.find((s) => s.id === sid);

/** Everything about the look (template, code, style, your own design and its fonts): one change in the merge. */
const DESIGN_KEYS = ["template", "templateSource", "style", "render", "design", "pinned", "fonts"] as const;
const designOf = (c: ResumeContent) => Object.fromEntries(DESIGN_KEYS.map((k) => [k, c[k] ?? null]));

export function baseChanges(then: ResumeContent, now: ResumeContent, mine: ResumeContent): BaseChange[] {
  const out: BaseChange[] = [];
  const dThen = designOf(then), dNow = designOf(now), dMine = designOf(mine);
  if (!eq(dThen, dNow) && !eq(dMine, dNow)) out.push({ key: "design", scope: "design", kind: "changed", sectionId: "", sectionTitle: "Design", label: "Design: layout, fonts, colours or spacing", before: dThen, after: dNow, mine: dMine, conflict: !eq(dMine, dThen) });
  // header fields
  for (const f of Object.keys(now.header) as (keyof ResumeHeader)[]) {
    if (eq(then.header[f], now.header[f])) continue;
    out.push({ key: `h:${f}`, scope: "header", kind: "changed", sectionId: "", sectionTitle: "Header", field: f, label: `Header: ${f}`, before: then.header[f], after: now.header[f], mine: mine.header[f], conflict: !eq(mine.header[f], then.header[f]) && !eq(mine.header[f], now.header[f]) });
  }
  for (const sNow of now.sections) {
    const sThen = sectionOf(then, sNow.id), sMine = sectionOf(mine, sNow.id);
    if (!sThen) {
      if (!sMine) out.push({ key: `s+:${sNow.id}`, scope: "section", kind: "added", sectionId: sNow.id, sectionTitle: sNow.title, label: `New section: ${sNow.title}`, after: sNow, conflict: false });
      continue;
    }
    for (const iNow of sNow.items) {
      const iThen = sThen.items.find((i) => i.id === iNow.id), iMine = sMine?.items.find((i) => i.id === iNow.id);
      if (!iThen) {
        if (!iMine) out.push({ key: `i+:${iNow.id}`, scope: "item", kind: "added", sectionId: sNow.id, sectionTitle: sNow.title, itemId: iNow.id, label: `Added: ${itemLabel(iNow)}`, after: iNow, conflict: false });
      } else if (!eq(iThen, iNow)) {
        const conflict = !!iMine && !eq(iMine, iThen) && !eq(iMine, iNow);
        if (!iMine || !eq(iMine, iNow)) out.push({ key: `i~:${iNow.id}`, scope: "item", kind: "changed", sectionId: sNow.id, sectionTitle: sNow.title, itemId: iNow.id, label: `Changed: ${itemLabel(iNow)}`, before: iThen, after: iNow, mine: iMine, conflict });
      }
    }
    for (const iThen of sThen.items) {
      if (sNow.items.some((i) => i.id === iThen.id)) continue;
      const iMine = sMine?.items.find((i) => i.id === iThen.id);
      if (iMine) out.push({ key: `i-:${iThen.id}`, scope: "item", kind: "removed", sectionId: sNow.id, sectionTitle: sNow.title, itemId: iThen.id, label: `Removed: ${itemLabel(iThen)}`, before: iThen, mine: iMine, conflict: !eq(iMine, iThen) });
    }
  }
  return out;
}

/** Apply chosen changes. For conflicts, `take` says whether to take the base's version (default: keep yours). */
export function applyBaseChanges(mine: ResumeContent, changes: BaseChange[], take: Record<string, boolean> = {}): ResumeContent {
  const c: ResumeContent = structuredClone(mine);
  for (const ch of changes) {
    if (ch.conflict && !take[ch.key]) continue;
    if (!ch.conflict && take[ch.key] === false) continue;
    if (ch.scope === "design") {
      const d = ch.after as Record<string, unknown>;
      for (const k of DESIGN_KEYS) { if (d[k] === null || d[k] === undefined) delete (c as unknown as Record<string, unknown>)[k]; else (c as unknown as Record<string, unknown>)[k] = structuredClone(d[k]); }
      continue;
    }
    if (ch.scope === "header" && ch.field) { (c.header as unknown as Record<string, unknown>)[ch.field] = structuredClone(ch.after); continue; }
    if (ch.scope === "section" && ch.kind === "added") { c.sections.push(structuredClone(ch.after as ResumeSection)); continue; }
    const sec = sectionOf(c, ch.sectionId);
    if (!sec || !ch.itemId) continue;
    const idx = sec.items.findIndex((i) => i.id === ch.itemId);
    if (ch.kind === "added" && idx < 0) sec.items.push(structuredClone(ch.after as ResumeItem));
    else if (ch.kind === "changed") { if (idx >= 0) sec.items[idx] = structuredClone(ch.after as ResumeItem); else sec.items.push(structuredClone(ch.after as ResumeItem)); }
    else if (ch.kind === "removed" && idx >= 0) sec.items.splice(idx, 1);
  }
  return c;
}

export { findItem };
