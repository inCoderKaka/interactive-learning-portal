"use client";
// Uploaded resume files (req7): kept as blobs in IndexedDB so they work signed out, and mirrored to the private
// `career-files` bucket (<user id>/<file id>) when signed in, so other devices can open them. A file is never
// overwritten: a new upload gets a new id, so versions and logged applications keep the exact file they had.

import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { readFile } from "@/lib/notes/import/read";
import { newId } from "../types";
import type { UploadMeta } from "../docs";

const BUCKET = "career-files";
export const MAX_BYTES = 10 * 1024 * 1024;
export const ACCEPT = ".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document";
const DOCX = "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

interface FileRec { blob: Blob; uploaded?: boolean }

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  dbp ??= new Promise<IDBDatabase>((ok, fail) => {
    if (typeof indexedDB === "undefined") return fail(new Error("IndexedDB is not available in this browser."));
    const req = indexedDB.open("ascent-career-files", 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains("files")) req.result.createObjectStore("files"); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}
function tx<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> {
  return db().then((d) => new Promise<T | undefined>((ok, fail) => {
    const t = d.transaction("files", mode);
    const r = fn(t.objectStore("files"));
    t.oncomplete = () => ok(r ? (r.result as T) : undefined);
    t.onerror = () => fail(t.error);
  }));
}
const get = (id: string) => tx<FileRec>("readonly", (s) => s.get(id));
const put = (id: string, rec: FileRec) => tx("readwrite", (s) => { s.put(rec, id); });

const uid = () => useStore.getState().user?.id;

async function upload(id: string): Promise<void> {
  const sb = supabase(), u = uid();
  if (!sb || !u) return;
  const rec = await get(id);
  if (!rec || rec.uploaded) return;
  const { error } = await sb.storage.from(BUCKET).upload(`${u}/${id}`, rec.blob, { contentType: rec.blob.type || "application/octet-stream", upsert: true });
  if (!error) await put(id, { ...rec, uploaded: true });
}

/** Files added while signed out go up once you sign in (called when the Resumes tab opens). */
export async function syncFiles(ids: string[]) { for (const id of ids) await upload(id).catch(() => {}); }

/** Read a resume file: keep the bytes, pull out its text for keyword matching. Throws a plain-words error if unusable. */
export async function addResumeFile(f: File): Promise<UploadMeta> {
  const ext = f.name.split(".").pop()?.toLowerCase();
  if (ext !== "pdf" && ext !== "docx") throw new Error("Upload a PDF or a Word (.docx) file.");
  if (f.size > MAX_BYTES) throw new Error("That file is over 10 MB. Resumes are usually well under 1 MB: export it again with smaller images.");
  const read = await readFile(f);
  const text = read.md.replace(/\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/^\|[\s:|-]*\|$/gm, "").replace(/ ?\| ?/g, " ").replace(/[#*_`>]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  const type = ext === "pdf" ? "application/pdf" : DOCX;
  const id = newId();
  await put(id, { blob: new Blob([await f.arrayBuffer()], { type }) });
  void upload(id).catch(() => {});
  return { fileId: id, name: f.name, type, size: f.size, text, at: Date.now() };
}

/** Store any file Ascent made for a resume (a design background, a font you uploaded); returns its id. */
export async function putFile(data: Uint8Array | Blob, type: string, id = newId()): Promise<string> {
  const blob = data instanceof Blob ? data : new Blob([data.slice()], { type });
  await put(id, { blob });
  void upload(id).catch(() => {});
  return id;
}

export async function fileBytes(id: string): Promise<Uint8Array | null> {
  const b = await getFile(id);
  return b ? new Uint8Array(await b.arrayBuffer()) : null;
}

/** The file's bytes: this device first, then the cloud copy. */
export async function getFile(id: string): Promise<Blob | null> {
  const rec = await get(id).catch(() => undefined);
  if (rec) return rec.blob;
  const sb = supabase(), u = uid();
  if (!sb || !u) return null;
  const { data } = await sb.storage.from(BUCKET).download(`${u}/${id}`);
  if (!data) return null;
  await put(id, { blob: data, uploaded: true }).catch(() => {});
  return data;
}

export const isPdf = (m: Pick<UploadMeta, "type">) => m.type === "application/pdf";

export async function downloadUpload(m: UploadMeta, name = m.name) {
  const blob = await getFile(m.fileId);
  if (!blob) throw new Error("The file isn't on this device, and it couldn't be fetched from your account. Sign in on the device you uploaded it from.");
  const url = URL.createObjectURL(blob);
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export const fileSize = (n: number) => (n < 1024 * 1024 ? `${Math.max(1, Math.round(n / 1024))} KB` : `${(n / 1024 / 1024).toFixed(1)} MB`);
