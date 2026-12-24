"use client";
// Versioned documents (req5 C9/C10, req6 R3): resumes now, portfolios later. A document has a working draft that is
// saved continuously; versions are snapshots made once per editing burst, when you name one, or when you restore.
// A variant remembers which base version it came from, so base changes can be brought in later.

import { careerConfig } from "./config";
import { createSynced } from "./synced";
import type { ResumeContent } from "./resume/model";
import { resumeLines } from "./resume/diff";
import { newId } from "./types";
import type { IdeaStore } from "@/lib/portfolio/ideas";

/** An uploaded resume file (req7): the file itself lives in lib/career/resume/files.ts; its text is kept for keywords. */
export interface UploadMeta { fileId: string; name: string; type: string; size: number; text: string; at: number }

export interface Doc<C = ResumeContent> {
  id: string;
  kind: "resume" | "portfolio";
  role: "base" | "variant";
  parentId?: string;         // variants: the base document
  basedOn?: string;          // variants: the base version this variant last synced with
  title: string;
  target?: string;           // e.g. "Razorpay · Backend SDE 2"
  jobId?: string;            // the job in Apply this is for: its keywords guide the editor
  upload?: UploadMeta;       // resumes: an uploaded file stands in for the editor (draft is then unused)
  origin?: UploadMeta;       // resumes made editable from an uploaded file: that file (to compare the design with)
  draft: C;
  draftAt: number;           // when the draft last changed
  versionedAt?: number;      // draftAt of the last snapshot (draftAt > versionedAt ⇒ unsaved burst)
  activeVersion?: string;    // portfolios: the published version share links show (Save sets it; restore re-points it)
  ideas?: IdeaStore;         // portfolios: the AI's suggestions and which ones were dismissed (never in the public content)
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
  upload?: UploadMeta;       // uploaded resumes: the file this version had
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
  if (last && cause === "auto" && same(last.content, doc.draft) && last.upload?.fileId === doc.upload?.fileId) return null;
  const now = Date.now();
  const v: DocVersion = { id: newId(), docId: doc.id, n: (last?.n ?? 0) + 1, content: structuredClone(doc.draft), label, cause, created: now, updated: now, ...(doc.upload ? { upload: doc.upload } : {}) };
  useVersions.getState().write([v]);
  const cur = useDocs.getState().rows[doc.id] ?? doc;
  useDocs.getState().write([{ ...cur, versionedAt: cur.draftAt, updated: now }]);
  return v;
}

export function createDoc(content: ResumeContent, o: { title: string; role?: "base" | "variant"; parentId?: string; basedOn?: string; target?: string; jobId?: string; upload?: UploadMeta }): Doc {
  const now = Date.now();
  const d: Doc = { id: newId(), kind: "resume", role: o.role ?? "base", parentId: o.parentId, basedOn: o.basedOn, title: o.title, target: o.target, jobId: o.jobId, upload: o.upload, draft: content, draftAt: now, created: now, updated: now };
  useDocs.getState().write([d]);
  snapshot(d, "seed", o.upload ? `Uploaded ${o.upload.name}` : undefined);
  return d;
}

/** A new file for an uploaded resume: a new version, so the old file stays with the versions (and applications) that used it. */
export function replaceUpload(doc: Doc, upload: UploadMeta): Doc {
  const now = Date.now();
  const d: Doc = { ...doc, upload, draftAt: now, updated: now };
  useDocs.getState().write([d]);
  snapshot(d, "manual", `Uploaded ${upload.name}`);
  return useDocs.getState().rows[d.id] ?? d;
}

/** Base or variant (req7): any resume can be marked either way. A variant may name the base it belongs to; the
 *  "updates from the base" flow then works when both are built in the editor. */
export function setRole(doc: Doc, role: "base" | "variant", parentId?: string) {
  const parent = parentId ? useDocs.getState().rows[parentId] : undefined;
  const syncable = role === "variant" && parent && !parent.upload && !doc.upload;
  const basedOn = syncable ? (doc.parentId === parentId && doc.basedOn ? doc.basedOn : latestVersion(useVersions.getState().rows, parent.id)?.id) : undefined;
  useDocs.getState().write([{ ...doc, role, parentId: role === "variant" ? parentId : undefined, basedOn, updated: Date.now() }]);
}

/** An uploaded resume becomes an editable one (same id, role, job and variants); the file stays as its origin and in
 *  the version history. */
export function convertUpload(doc: Doc, content: ResumeContent): Doc {
  const now = Date.now();
  const d: Doc = { ...doc, upload: undefined, origin: doc.upload ?? doc.origin, draft: content, draftAt: now, updated: now };
  useDocs.getState().write([d]);
  snapshot(d, "manual", `Made editable from ${doc.upload?.name ?? "the file"}`);
  return useDocs.getState().rows[d.id] ?? d;
}

export function setJob(doc: Doc, jobId: string | undefined) { useDocs.getState().write([{ ...doc, jobId, updated: Date.now() }]); }

/** The words of a resume, for keyword matching: the uploaded file's text, or the editor's content. */
export const docText = (d: Doc) => (d.upload ? d.upload.text : resumeLines(d.draft).join("\n"));
export const resumesOf = (rows: Record<string, Doc>) => Object.values(rows).filter((d) => d.kind === "resume" && !d.deleted)
  .sort((a, b) => (a.role === b.role ? a.created - b.created : a.role === "base" ? -1 : 1));
/** How a resume is named in lists: a lone base keeps the short "Base". */
export const resumeLabel = (d: Doc, all: Doc[]) => (d.role === "base" && all.filter((x) => x.role === "base").length === 1 && /^base( resume)?$/i.test(d.title) ? "Base" : d.title);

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
  const d = updateDraft(v.upload ? { ...doc, upload: v.upload } : doc, structuredClone(v.content));
  snapshot(d, "restore", `Restored v${v.n}`);
  return d;
}

export function setVersion(v: DocVersion, patch: Partial<Pick<DocVersion, "label" | "frozen">>) {
  useVersions.getState().write([{ ...v, ...patch, updated: Date.now() }]);
}

export function removeDoc(doc: Doc) { useDocs.getState().write([{ ...doc, deleted: Date.now(), updated: Date.now() }]); }
export function renameDoc(doc: Doc, title: string, target?: string) { useDocs.getState().write([{ ...doc, title, target, updated: Date.now() }]); }
