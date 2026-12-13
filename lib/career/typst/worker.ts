// Typst compiler in a Web Worker (Career → Resumes). Compiles one document to PDF from a main .typ file plus extra
// files (data.json, images, a PDF background), with exactly the fonts the template asks for. Fonts are URLs (fetched once
// and cached) or bytes with a key (your own uploaded font files).
//   in:  { id, main, files: Record<path, string | Uint8Array>, fonts: (string | { key, data })[] }
//   out: { id, pdf?: Uint8Array, diagnostics: Diag[], ms }

// Import the compiler module directly: the package index also pulls in the renderer, which we don't use.
import { createTypstCompiler, createTypstFontBuilder, type TypstCompiler } from "@myriaddreamin/typst.ts/dist/esm/compiler.mjs";
import { disableDefaultFontAssets } from "@myriaddreamin/typst.ts/dist/esm/options.init.mjs";

export interface Diag { severity: string; message: string; path: string; range: string }
export type FontSrc = string | { key: string; data: Uint8Array };
interface Req { id: number; main: string; files: Record<string, string | Uint8Array>; fonts: FontSrc[] }

const wasmUrl = new URL("@myriaddreamin/typst-ts-web-compiler/wasm", import.meta.url);
let cc: Promise<TypstCompiler> | null = null;
const fontCache = new Map<string, Promise<Uint8Array>>();
let fontKey = "";

function compiler() {
  if (!cc) cc = (async () => {
    const c = createTypstCompiler();
    await c.init({ getModule: () => wasmUrl, beforeBuild: [disableDefaultFontAssets()] });
    return c;
  })();
  return cc;
}

const font = (url: string) => {
  if (!fontCache.has(url)) fontCache.set(url, fetch(url).then((r) => { if (!r.ok) throw new Error(`Font ${url}: ${r.status}`); return r.arrayBuffer(); }).then((b) => new Uint8Array(b)));
  return fontCache.get(url)!;
};

async function setFonts(c: TypstCompiler, srcs: FontSrc[]) {
  const key = srcs.map((s) => (typeof s === "string" ? s : `bytes:${s.key}`)).sort().join("|");
  if (key === fontKey) return;
  const fb = createTypstFontBuilder();
  await fb.init({ getModule: () => wasmUrl });
  const all = await Promise.all(srcs.map((s) => (typeof s === "string" ? font(s).catch(() => null) : Promise.resolve(s.data))));
  for (const b of all) if (b) await fb.addFontData(b);
  await fb.build(async (resolver) => c.setFonts(resolver));
  fontKey = key;
}

self.onmessage = async ({ data }: MessageEvent<Req>) => {
  const t0 = performance.now();
  try {
    const c = await compiler();
    await setFonts(c, data.fonts);
    c.resetShadow();
    for (const [path, content] of Object.entries(data.files)) {
      if (typeof content === "string") c.addSource(path, content);
      else c.mapShadow(path, content);
    }
    const r = await c.compile({ mainFilePath: data.main, format: 1 /* pdf */, diagnostics: "full" });
    const diagnostics = ((r.diagnostics ?? []) as unknown as Diag[]).map((d) => ({ severity: d.severity, message: d.message, path: d.path, range: d.range }));
    const pdf = r.result;
    (self as unknown as Worker).postMessage({ id: data.id, pdf, diagnostics, ms: Math.round(performance.now() - t0) }, pdf ? [pdf.buffer] : []);
  } catch (e) {
    (self as unknown as Worker).postMessage({ id: data.id, diagnostics: [{ severity: "error", message: e instanceof Error ? e.message : String(e), path: "", range: "" }], ms: Math.round(performance.now() - t0) });
  }
};
