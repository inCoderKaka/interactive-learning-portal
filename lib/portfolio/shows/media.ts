"use client";
// Pictures and recordings for project previews. They are made smaller here in the browser, then kept in a public bucket
// under a random name: anyone who has a file's address can open it, and nothing in the address says whose it is.
import { supabase } from "@/lib/supabase";
import { useDocs, useVersions } from "@/lib/career/docs";

const BUCKET = "portfolio-media", WIDE = 1600, MOST = 6 * 1024 * 1024, KEEP = /^image\/(png|jpeg|webp|gif|avif)$/;
export class NoRoom extends Error {}
const name = (ext: string) => `${[...crypto.getRandomValues(new Uint8Array(28))].map((b) => "abcdefghijklmnopqrstuvwxyz0123456789"[b % 36]).join("")}.${ext}`;

async function smaller(b: Blob): Promise<Blob> {
  if (b.type === "image/gif" && b.size < MOST) return b; // may be moving
  const url = URL.createObjectURL(b); try {
    const img = new Image(); img.src = url; await img.decode().catch(() => { throw new Error("That file isn't a picture this browser can read."); }); const w = img.naturalWidth || 1200, h = img.naturalHeight || 800, k = Math.min(1, WIDE / w, 5000 / h), c = document.createElement("canvas"); c.width = Math.round(w * k); c.height = Math.round(h * k); c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
    const out = await new Promise<Blob | null>((ok) => c.toBlob(ok, "image/webp", 0.88)); if (!out) throw new Error("That picture couldn't be read."); return KEEP.test(b.type) && k === 1 && b.size <= out.size ? b : out;
  } finally { URL.revokeObjectURL(url); }
}
async function put(b: Blob, ext: string): Promise<string> {
  const sb = supabase(), user = (await sb?.auth.getSession())?.data.session?.user; if (!sb || !user) throw new Error("Sign in to add your own files. Without an account, paste a picture's address instead."); if (b.size > MOST) throw new Error("That file is over 6 MB. Use a smaller one.");
  const at = name(ext), { error } = await sb.storage.from(BUCKET).upload(at, b, { contentType: b.type, cacheControl: "31536000" }); if (error) { if (/row-level|security|unauthor/i.test(error.message)) { const { data } = await sb.rpc("portfolio_media_room"); if (data === false) throw new NoRoom("Your room for pictures is full (300 files or 150 MB)."); } throw new Error(`Not uploaded: ${error.message}`); }
  return sb.storage.from(BUCKET).getPublicUrl(at).data.publicUrl;
}
export async function keepPicture(from: Blob | string): Promise<string> { const b = typeof from === "string" ? await (await fetch(from)).blob() : from; if (!/^image\//.test(b.type)) throw new Error("That file isn't a picture."); const s = await smaller(b); return put(s, s.type.split("/")[1].replace("jpeg", "jpg")); }
const SOUND: Record<string, [string, string]> = { "audio/mpeg": ["mp3", "audio/mpeg"], "audio/mp3": ["mp3", "audio/mpeg"], "audio/mp4": ["m4a", "audio/mp4"], "audio/x-m4a": ["m4a", "audio/mp4"], "audio/aac": ["m4a", "audio/mp4"], "audio/wav": ["wav", "audio/wav"], "audio/x-wav": ["wav", "audio/wav"], "audio/ogg": ["ogg", "audio/ogg"], "audio/webm": ["webm", "audio/webm"] };
export async function keepSound(f: File): Promise<string> { const [ext, type] = SOUND[f.type.split(";")[0]] ?? []; if (!ext) throw new Error("Use an MP3, M4A, WAV, OGG or WebM recording."); return put(new Blob([f], { type }), ext); }

/** Deletes files that no portfolio, draft or saved version uses any more. */
export async function clearUnused(): Promise<number> {
  const sb = supabase(); if (!sb) return 0; const used = JSON.stringify(Object.values(useDocs.getState().rows)) + JSON.stringify(Object.values(useVersions.getState().rows)), old = Date.now() - 86_400_000, gone: string[] = [];
  for (let offset = 0; offset < 1000; offset += 100) { const { data, error } = await sb.storage.from(BUCKET).list("", { limit: 100, offset }); if (error) throw new Error(error.message); gone.push(...(data ?? []).filter((f) => Date.parse(f.created_at ?? "") < old && !used.includes(f.name)).map((f) => f.name)); if ((data?.length ?? 0) < 100) break; }
  if (gone.length) { const { error } = await sb.storage.from(BUCKET).remove(gone); if (error) throw new Error(error.message); } return gone.length;
}
