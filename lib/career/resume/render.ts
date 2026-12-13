"use client";
// Everything the Typst worker needs to render one resume: the template source, data.json, the design background and the
// fonts. Built-in templates bring their own fonts; designs read from your PDF use the fonts matched for them (and your
// own font files), plus Source Sans 3 as the fallback for any letter a font lacks.

import { compileTypst, type CompileResult, type FontSrc } from "../typst/engine";
import { renderData } from "./design";
import { fileBytes } from "./files";
import type { ResumeContent } from "./model";
import { FLOW_SOURCE, PINNED_SOURCE, TEMPLATE_FONTS, templateSource } from "./templates";

export const sourceFor = (c: ResumeContent) => c.templateSource ?? (c.render === "pinned" && c.pinned ? PINNED_SOURCE : c.render === "flow" && c.design ? FLOW_SOURCE : templateSource(c.template));

const bytesCache = new Map<string, Promise<Uint8Array | null>>();
/** Make a file usable for previews before it is saved (the import shows designs before you pick one). */
export const primeFile = (id: string, data: Uint8Array) => { bytesCache.set(id, Promise.resolve(data)); };
export const primedBytes = (id: string) => bytesCache.get(id) ?? Promise.resolve(null);
const cached = (id: string) => { if (!bytesCache.has(id)) bytesCache.set(id, fileBytes(id).then((b) => { if (!b) bytesCache.delete(id); return b; })); return bytesCache.get(id)!; };

export async function compileContent(c: ResumeContent, o: { preview?: boolean } = {}): Promise<CompileResult> {
  const files: Record<string, string | Uint8Array> = { "/main.typ": sourceFor(c), "/data.json": new TextEncoder().encode(JSON.stringify(renderData(c, o))) };
  let fonts: FontSrc[] = TEMPLATE_FONTS[c.template] ?? TEMPLATE_FONTS.classic;
  if (c.render) {
    fonts = [...TEMPLATE_FONTS.accent];
    for (const f of c.fonts ?? []) for (const file of f.files) {
      if (file.url) fonts.push(file.url);
      else if (file.fileId) { const data = await cached(file.fileId); if (data) fonts.push({ key: file.fileId, data }); }
    }
  }
  if (c.render === "pinned" && c.pinned) {
    const bg = await cached(c.pinned.bg.fileId);
    if (!bg) return { diagnostics: [{ severity: "error", message: "The design background isn't on this device. Sign in to fetch it, or switch this resume to the flow design.", path: "", range: "" }], ms: 0 };
    files["/bg.pdf"] = bg;
  }
  return compileTypst("/main.typ", files, fonts);
}
