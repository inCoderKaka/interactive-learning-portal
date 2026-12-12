"use client";
// Versioned documents (req5 C9/C10, req6 R3): resumes now, portfolios later. A document has a working draft that is
// saved continuously; versions are snapshots made once per editing burst, when you name one, or when you restore.
// A variant remembers which base version it came from, so base changes can be brought in later.

import { careerConfig } from "./config";
import { createSynced } from "./synced";
import type { ResumeContent } from "./resume/model";
import { newId } from "./types";

export interface Doc<C = ResumeContent> {
  id: string;
  kind: "resume" | "portfolio";
  role: "base" | "variant";
  parentId?: string;         // variants: the base document
  basedOn?: string;          // variants: the base version this variant last synced with
  title: string;
  target?: string;           // e.g. "Razorpay · Backend SDE 2"
  draft: C;
  draftAt: number;           // when the draft last changed
  versionedAt?: number;      // draftAt of the last snapshot (draftAt > versionedAt ⇒ unsaved burst)
  activeVersion?: string;    // portfolios: the published version share links show (Save sets it; restore re-points it)
  linksOff?: boolean;        // portfolios: every share link of this document switched off at once
  created: number;
  updated: number;
  deleted?: number;
}

export interface DocVersion<C = ResumeContent> {
  id: string;
  docId: string;
  n: number;                 // 1, 2, 3… per document
  content: C;
  label?: string;
  cause: "auto" | "manual" | "restore" | "seed" | "base-update";
  frozen?: { at: number; note: string };
  created: number;
  updated: number;
}

export const useDocs = createSynced<Doc>({ db: "ascent-docs", store: "docs", stores: ["docs", "versions"], table: "documents", toRow: (d) => ({ kind: d.kind }) });
export const useVersions = createSynced<DocVersion>({ db: "ascent-docs", store: "versions", stores: ["docs", "versions"], table: "document_versions", toRow: (v) => ({ document_id: v.docId }) });

export const initDocs = () => { useDocs.getState().init(); useVersions.getState().init(); };

export const versionsOf = (all: Record<string, DocVersion>, docId: string) => Object.values(all).filter((v) => v.docId === docId).sort((a, b) => b.n - a.n);
export const latestVersion = (all: Record<string, DocVersion>, docId: string) => versionsOf(all, docId)[0];

const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

export function snapshot(doc: Doc, cause: DocVersion["cause"], label?: string): DocVersion | null {
  const vs = useVersions.getState().rows;
  const last = latestVersion(vs, doc.id);
  if (last && cause === "auto" && same(last.content, doc.draft)) return null;
  const now = Date.now();
  const v: DocVersion = { id: newId(), docId: doc.id, n: (last?.n ?? 0) + 1, content: structuredClone(doc.draft), label, cause, created: now, updated: now };
  useVersions.getState().write([v]);
  const cur = useDocs.getState().rows[doc.id] ?? doc;
  useDocs.getState().write([{ ...cur, versionedAt: cur.draftAt, updated: now }]);
  return v;
}

export function createDoc(content: ResumeContent, o: { title: string; role?: "base" | "variant"; parentId?: string; basedOn?: string; target?: string }): Doc {
  const now = Date.now();
  const d: Doc = { id: newId(), kind: "resume", role: o.role ?? "base", parentId: o.parentId, basedOn: o.basedOn, title: o.title, target: o.target, draft: content, draftAt: now, created: now, updated: now };
  useDocs.getState().write([d]);
  snapshot(d, "seed");
  return d;
}

export function updateDraft(doc: Doc, draft: ResumeContent): Doc {
  const now = Date.now();
  const d = { ...doc, draft, draftAt: now, updated: now };
  useDocs.getState().write([d]);
  return d;
}

/** A version is due when the draft changed and editing has paused for the configured idle time. */
export function versionDue(doc: Doc, now = Date.now()): boolean {
  return doc.draftAt > (doc.versionedAt ?? 0) && now - doc.draftAt >= careerConfig().versionIdleMin * 60_000;
}

export function restore(doc: Doc, v: DocVersion): Doc {
  const d = updateDraft(doc, structuredClone(v.content));
  snapshot(d, "restore", `Restored v${v.n}`);
  return d;
}

export function setVersion(v: DocVersion, patch: Partial<Pick<DocVersion, "label" | "frozen">>) {
  useVersions.getState().write([{ ...v, ...patch, updated: Date.now() }]);
}

export function removeDoc(doc: Doc) { useDocs.getState().write([{ ...doc, deleted: Date.now(), updated: Date.now() }]); }
export function renameDoc(doc: Doc, title: string, target?: string) { useDocs.getState().write([{ ...doc, title, target, updated: Date.now() }]); }
