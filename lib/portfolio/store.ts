"use client";
// Portfolios on the shared document engine (req6 §4.5, §4.6; P1, P5–P8). A portfolio is a Doc of kind "portfolio":
//   draft          what the editor shows; kept on this device as you edit (never public)
//   versions       made only when you press Save (personal-assistant's "revision per chat edit" bloat designed out)
//   activeVersion  the published version: what share links show. Save sets it; restore re-points it (no new row).
// Share links live in Supabase only (they exist to be opened by others), so they need sign-in.

import { useDocs, useVersions, versionsOf, type Doc, type DocVersion } from "@/lib/career/docs";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { newId } from "@/lib/career/types";
import type { IdeaStore } from "./ideas";
import { normalize, type PortfolioContent } from "./model";
import { handleProblem, HANDLE_LIMIT, normalizeHandle } from "./handle";

export type PDoc = Doc<PortfolioContent>;
export type PVersion = DocVersion<PortfolioContent>;

export const asP = (d: Doc | undefined) => d as unknown as PDoc | undefined;
export const portfoliosOf = (rows: Record<string, Doc>) => Object.values(rows).filter((d) => d.kind === "portfolio" && !d.deleted) as unknown as PDoc[];
export const pVersionsOf = (all: Record<string, DocVersion>, id: string) => versionsOf(all, id) as unknown as PVersion[];

const writeDoc = (d: PDoc) => useDocs.getState().write([d as unknown as Doc]);
const writeVersion = (v: PVersion) => useVersions.getState().write([v as unknown as DocVersion]);

export function createPortfolio(content: PortfolioContent, o: { title: string; role?: "base" | "variant"; parentId?: string; basedOn?: string; target?: string; ideas?: IdeaStore }): PDoc {
  const now = Date.now();
  const d: PDoc = { id: newId(), kind: "portfolio", role: o.role ?? "base", parentId: o.parentId, basedOn: o.basedOn, title: o.title, target: o.target, ideas: o.ideas, draft: normalize(content), draftAt: now, created: now, updated: now };
  writeDoc(d);
  saveVersion(d, "seed", o.role === "variant" ? "Variant created" : "First version");
  return d;
}

export function setDraft(d: PDoc, draft: PortfolioContent): PDoc {
  const now = Date.now();
  const n = { ...d, draft, draftAt: now, updated: now };
  writeDoc(n);
  return n;
}

/** Save: a new version, which becomes the published one. */
export function saveVersion(d: PDoc, cause: DocVersion["cause"] = "manual", label?: string): PVersion {
  const all = useVersions.getState().rows;
  const last = pVersionsOf(all, d.id)[0];
  const now = Date.now();
  const v: PVersion = { id: newId(), docId: d.id, n: (last?.n ?? 0) + 1, content: structuredClone(normalize(d.draft)), label, cause, created: now, updated: now };
  writeVersion(v);
  const cur = asP(useDocs.getState().rows[d.id]) ?? d;
  writeDoc({ ...cur, activeVersion: v.id, versionedAt: cur.draftAt, updated: now });
  return v;
}

/** The first look chosen for a new portfolio is part of its first version, so it doesn't start out with "unsaved changes". */
export function settleFirst(d: PDoc, content: PortfolioContent) {
  const first = pVersionsOf(useVersions.getState().rows, d.id), now = Date.now(), draft = structuredClone(normalize(content));
  if (first.length !== 1 || first[0].cause !== "seed") { setDraft(d, content); return; }
  writeVersion({ ...first[0], content: draft, updated: now });
  writeDoc({ ...d, draft, draftAt: now, versionedAt: now, activeVersion: first[0].id, updated: now });
}
export function setIdeas(id: string, ideas: IdeaStore) { const d = asP(useDocs.getState().rows[id]); if (d) writeDoc({ ...d, ideas, updated: Date.now() }); }

/** Restore: the draft becomes that version, and links show it again. No new version row (personal-assistant ADR 0019). */
export function restoreVersion(d: PDoc, v: PVersion): PDoc {
  const now = Date.now();
  const n: PDoc = { ...d, draft: structuredClone(v.content), draftAt: now, versionedAt: now, activeVersion: v.id, updated: now };
  writeDoc(n);
  return n;
}

export function labelVersion(v: PVersion, label: string) { writeVersion({ ...v, label: label.trim() || undefined, updated: Date.now() }); }

/** Delete a version (never the published one, never a frozen one). Versions are removed for good. */
export async function deleteVersion(d: PDoc, v: PVersion) {
  if (d.activeVersion === v.id || v.frozen) return;
  await useVersions.getState().remove([v.id]);
}

export function freezeVersion(v: PVersion, note: string) { if (!v.frozen) writeVersion({ ...v, frozen: { at: Date.now(), note }, updated: Date.now() }); }

export function renamePortfolio(d: PDoc, title: string) { writeDoc({ ...d, title: title.trim() || d.title, updated: Date.now() }); }
/** Deleting hides it and stops its links at once; the row stays, so Undo brings everything back as it was. */
export function deletePortfolio(d: PDoc) { writeDoc({ ...d, deleted: Date.now(), updated: Date.now() }); }
export function undeletePortfolio(id: string) { const d = asP(useDocs.getState().rows[id]); if (d) { const back = { ...d, updated: Date.now() }; delete back.deleted; writeDoc(back); } }
/** A separate copy: what the original shows in its editor now, with its own versions and no links. */
export function duplicatePortfolio(d: PDoc): PDoc { const n = createPortfolio(structuredClone(d.draft), { title: freeTitle(`${d.title} copy`), target: d.target, ideas: d.ideas && structuredClone(d.ideas) }); return n; }
/** A name no other portfolio has: "Portfolio 7", "Portfolio 6 copy 2". */
export function freeTitle(want: string): string { const taken = new Set(portfoliosOf(useDocs.getState().rows).map((d) => d.title.toLowerCase())); let t = want; for (let n = 2; taken.has(t.toLowerCase()); n++) t = `${want} ${n}`; return t; }
export function nextTitle(): string { const all = portfoliosOf(useDocs.getState().rows); return all.length ? `Portfolio ${Math.max(all.length, ...all.map((d) => Number(d.title.match(/^Portfolio (\d+)$/)?.[1] ?? 0))) + 1}` : "My portfolio"; }
export function setLinksOff(d: PDoc, off: boolean) { writeDoc({ ...d, linksOff: off, updated: Date.now() }); }

/** A variant starts as a copy of the base's published version and remembers it, for "bring in base updates". */
export function makeVariant(base: PDoc, title: string, target?: string): PDoc {
  const vs = pVersionsOf(useVersions.getState().rows, base.id);
  const from = vs.find((v) => v.id === base.activeVersion) ?? vs[0];
  return createPortfolio(structuredClone(from?.content ?? base.draft), { title, role: "variant", parentId: base.id, basedOn: from?.id, target });
}

export const isDirty = (d: PDoc, vs: PVersion[]) => {
  const pub = vs.find((v) => v.id === d.activeVersion) ?? vs[0];
  return !pub || JSON.stringify(pub.content) !== JSON.stringify(d.draft);
};

// ---- share links (P8) ----
export interface ShareLink {
  id: string;
  token: string;
  document_id: string;
  visibility: "unlisted" | "public";
  has_password: boolean;
  expires_at: string | null;
  disabled: boolean;
  label: string | null;
  /** Custom address: the link also opens at /u/<handle> (req6 P16). */
  handle: string | null;
  views: number;
  created_at: string;
}

const tokenOf = () => { const b = new Uint8Array(16); crypto.getRandomValues(b); return btoa(String.fromCharCode(...b)).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, ""); };
export const shareUrl = (token: string) => `${typeof window === "undefined" ? "" : window.location.origin}/p/${token}`;

const sb = () => { const c = supabase(); const u = useStore.getState().user?.id; if (!c || !u) throw new Error("Sign in to share portfolios: links are stored in your account."); return { c, u }; };
const COLS = "id, token, document_id, visibility, password_hash, expires_at, disabled, label, handle, views, created_at";
const toLink = (r: Record<string, unknown>): ShareLink => ({ ...(r as unknown as ShareLink), has_password: !!r.password_hash });

export async function listLinks(): Promise<ShareLink[]> {
  const { c, u } = sb();
  const { data, error } = await c.from("share_links").select(COLS).eq("user_id", u).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  return (data ?? []).map(toLink);
}

export async function createLink(documentId: string, o: { visibility?: "unlisted" | "public"; label?: string; expires_at?: string | null; password?: string } = {}): Promise<ShareLink> {
  const { c, u } = sb();
  const row = { id: newId(), user_id: u, token: tokenOf(), document_id: documentId, visibility: o.visibility ?? "unlisted", label: o.label?.trim() || null, expires_at: o.expires_at ?? null };
  const { data, error } = await c.from("share_links").insert(row).select(COLS).single();
  if (error) throw new Error(error.message);
  if (o.password) await setLinkPassword(row.id, o.password);
  return toLink({ ...data, password_hash: o.password ? "x" : null });
}

export async function updateLink(id: string, p: Partial<Pick<ShareLink, "visibility" | "label" | "expires_at" | "disabled" | "document_id">> & { newToken?: boolean }) {
  const { c, u } = sb();
  const { newToken, ...rest } = p;
  const { error } = await c.from("share_links").update({ ...rest, ...(newToken ? { token: tokenOf() } : {}), updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", u);
  if (error) throw new Error(error.message);
}

export async function setLinkPassword(id: string, password: string) {
  const { c } = sb();
  const { error } = await c.rpc("set_share_password", { p_id: id, p_password: password });
  if (error) throw new Error(error.message);
}

export async function deleteLink(id: string) {
  const { c, u } = sb();
  const { error } = await c.from("share_links").delete().eq("id", id).eq("user_id", u);
  if (error) throw new Error(error.message);
}

/** Give a link a custom address (/u/<handle>), or remove it with null. Errors come back in plain words. */
export async function setLinkHandle(id: string, handle: string | null) {
  const { c, u } = sb();
  const h = handle === null ? null : normalizeHandle(handle);
  if (h !== null) { const why = handleProblem(h); if (why) throw new Error(why); }
  const { error } = await c.from("share_links").update({ handle: h, updated_at: new Date().toISOString() }).eq("id", id).eq("user_id", u);
  if (!error) return;
  if (error.code === "23505") throw new Error("That address is taken. Try another.");
  if (error.message.includes("handle limit")) throw new Error(`You can have up to ${HANDLE_LIMIT} custom addresses. Remove one first.`);
  if (error.code === "23514") throw new Error(error.message.includes("reserved") ? "That address is reserved." : "Use 3–30 lowercase letters, digits and single hyphens.");
  throw new Error(error.message);
}

/** True when someone else already uses this address. */
export async function handleTaken(handle: string): Promise<boolean> {
  const { c } = sb();
  const { data, error } = await c.rpc("portfolio_handle_taken", { p_handle: handle });
  if (error) throw new Error(error.message);
  return !!data;
}

/** "Live" = enabled, not expired, and the portfolio's links aren't switched off. */
export const isLive = (l: ShareLink, d?: PDoc) => !l.disabled && !d?.linksOff && !d?.deleted && (!l.expires_at || new Date(l.expires_at).getTime() > Date.now());
