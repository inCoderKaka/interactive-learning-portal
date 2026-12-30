"use client";
// Make an uploaded resume editable while keeping its look (req7 follow-up). One read gives three versions to choose from:
//   pinned    your PDF with the text removed, every line set back where it was (closest; for wording edits)
//   flow      your design measured from the PDF and rebuilt so text can move (for adding and reordering)
//   template  the nearest Ascent template (always works; also the way for Word files and scanned PDFs)
// The words come from the file's text (AI with your key, else heading rules); scanned PDFs are read with your key's
// vision model. Nothing is saved until you pick one.

import type { Settings } from "@/lib/types";
import { aiReady } from "@/lib/ai";
import { describeImage } from "@/lib/interview/providers/llm";
import type { CareerConfig } from "../config";
import { fromText } from "../import/run";
import { foldCandidates } from "../merge";
import { newId, type Fact } from "../types";
import type { UploadMeta } from "../docs";
import { buildFromFacts, type ResumeContent, type TemplateId } from "./model";
import { designFrom, pinFrom, type FlowDesign } from "./design";
import { measurePdf, type Measured } from "./measure";
import { resolveFont, type DesignFont, type FetchJson } from "./fonts";
import { stripText } from "./strip";
import { getFile, isPdf, putFile } from "./files";
import { primeFile, primedBytes } from "./render";

export interface ImportOptions { base: ResumeContent; pinned?: ResumeContent; flow?: ResumeContent; original: Uint8Array | null; notes: string[]; fonts: DesignFont[]; measured?: Measured }

async function pdfjs() {
  const p = await import("pdfjs-dist");
  if (!p.GlobalWorkerOptions.workerPort) p.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  return p;
}
type Pdfjs = Awaited<ReturnType<typeof pdfjs>>;
/** the reader every PDF shares: left to itself, closing one file would close the reader for all of them (see read.ts) */
const reader = (p: Pdfjs) => p.PDFWorker.create({ port: p.GlobalWorkerOptions.workerPort! });

/** A page of a PDF as an image (for the side-by-side view, the similarity score and the AI's eyes). */
export async function pageCanvas(pdf: Uint8Array, page = 1, width = 900): Promise<HTMLCanvasElement | null> {
  const p = await pdfjs();
  const task = p.getDocument({ data: pdf.slice(), worker: reader(p) });
  const doc = await task.promise;
  if (page > doc.numPages) { void task.destroy(); return null; }
  const pg = await doc.getPage(page);
  const vp = pg.getViewport({ scale: width / pg.getViewport({ scale: 1 }).width });
  const c = document.createElement("canvas");
  c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#fff"; ctx.fillRect(0, 0, c.width, c.height);
  await pg.render({ canvas: c, viewport: vp }).promise;
  void task.destroy();
  return c;
}

/** How alike two pages look, 0–100: grey levels compared at low resolution, so a point or two of drift barely counts. */
export function similarity(a: HTMLCanvasElement, b: HTMLCanvasElement): number {
  const W = 120, H = Math.round((W * a.height) / a.width);
  const grey = (c: HTMLCanvasElement) => {
    const t = document.createElement("canvas"); t.width = W; t.height = H;
    const x = t.getContext("2d")!; x.drawImage(c, 0, 0, W, H);
    const d = x.getImageData(0, 0, W, H).data, g = new Float32Array(W * H);
    for (let i = 0; i < g.length; i++) g[i] = 0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2];
    return g;
  };
  const A = grey(a), B = grey(b);
  let diff = 0, ink = 0;
  for (let i = 0; i < A.length; i++) { diff += Math.abs(A[i] - B[i]); ink += 255 - A[i] + (255 - B[i]); }
  return Math.max(0, Math.round(100 * (1 - diff / Math.max(1, ink))));
}

const blobOf = (c: HTMLCanvasElement) => new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("Could not read the page."))), "image/png"));

/** Scanned PDFs have no text layer: read the pages with your key's vision model. */
async function ocr(pdf: Uint8Array, s: Settings): Promise<string> {
  const out: string[] = [];
  for (let p = 1; p <= 3; p++) {
    const c = await pageCanvas(pdf, p, 1400);
    if (!c) break;
    out.push(await describeImage(s, await blobOf(c), "Transcribe every word on this resume page exactly as written, top to bottom (left column before right column). Put each heading on its own line and each bullet on its own line starting with '- '. Return only the text."));
  }
  return out.join("\n\n").trim();
}

const nearestTemplate = (m: Measured | undefined, d: FlowDesign | undefined): TemplateId => {
  const body = d ? m?.fonts[d.fonts.body] : undefined;
  if (body && /^(cmr|lmroman|computermodern|newcm)/i.test(d!.fonts.body)) return "classic";
  if (body && /serif/i.test(body.generic) && !/sans/i.test(body.generic)) return "elegant";
  const accent = d?.colors.heading ?? "#000000";
  return /^#(0|1|2)[0-9a-f]\1|^#000000|^#111111|^#222222/i.test(accent) ? "modern" : "accent";
};

export async function readUpload(meta: UploadMeta, s: Settings, cfg: CareerConfig, step: (msg: string) => void): Promise<ImportOptions> {
  const notes: string[] = [];
  const pdf = isPdf(meta) ? await getFile(meta.fileId).then((b) => (b ? b.arrayBuffer().then((x) => new Uint8Array(x)) : null)) : null;
  // 1. the words
  step("Reading the words…");
  let text = meta.text;
  if (!text.trim()) {
    if (!pdf) throw new Error("No text could be read from this file.");
    if (!aiReady(s)) throw new Error("This PDF has no text in it (it's a scan or an image). Add an AI key in Settings → AI and Ascent reads it with the AI, or upload a PDF exported from your editor.");
    step("This PDF is a picture of text: reading it with your AI…");
    text = await ocr(pdf, s);
    notes.push("The PDF had no text in it, so your AI read it from the page images. Check the words.");
  }
  // the resume's own words, not My details: no coverage pass, but parts of a long resume are folded together
  const r = await fromText(text, s, { ...cfg, noKeySplit: "rules", importCheck: "off" });
  r.candidates = foldCandidates(r.candidates);
  notes.push(r.method === "ai" ? "Your AI sorted the words into sections." : "Sorted into sections by headings (add an AI key for a more careful read).");
  const now = Date.now();
  const facts = r.candidates.map((c, i) => ({ id: newId(), key: "", section: c.section, data: c.data, source: "resume", status: "active", created: now + i, updated: now + i }) as Fact);
  const dateStyle = /\b(0?[1-9]|1[0-2])\/(19|20)\d{2}\b/.test(text) ? "mm/yyyy" : /\b(19|20)\d{2}-(0[1-9]|1[0-2])\b/.test(text) ? "yyyy-mm" : "mon-yyyy";
  let base = buildFromFacts(facts, { page: cfg.pageSize, dateStyle });
  for (const sec of base.sections) if (sec.kind === "summary") sec.hidden = false; // it was on the PDF, so it shows
  if (!pdf || !meta.text.trim()) return { base, original: pdf, notes: [...notes, pdf ? "Without a text layer the design can't be measured: pick a template." : "Word files keep their words; pick the template closest to yours."], fonts: [] };

  // 2. the design
  step("Measuring the design…");
  const p = await pdfjs();
  const task = p.getDocument({ data: pdf.slice(), fontExtraProperties: true, worker: reader(p) });
  const m = await measurePdf(await task.promise, p.OPS as unknown as Record<string, number>);
  void task.destroy();
  base = { ...base, style: { ...base.style, page: m.pages[0] && Math.abs(m.pages[0].w - 612) < 4 ? "letter" : "a4" } };
  const pinned = pinFrom(m, base);
  // sections in the order the PDF has them (by where each heading sits), not Ascent's default order
  const pos = new Map<string, number>();
  for (const r of pinned.runs) for (const p of r.parts) if ("key" in p && p.key.startsWith("s:")) pos.set(p.key.slice(2), r.page * 10000 + r.y);
  base = { ...base, sections: [...base.sections].sort((a, b) => (pos.get(a.id) ?? 1e9) - (pos.get(b.id) ?? 1e9)) };
  const design = designFrom(m, base, pinned);
  base = { ...base, template: nearestTemplate(m, design), style: { ...base.style, accent: design.colors.heading } };

  // 3. the fonts
  step("Finding the fonts…");
  const fetchJson: FetchJson = (u) => fetch(u).then((x) => (x.ok ? x.json() : null)).catch(() => null);
  const fonts = await Promise.all(Object.entries(m.fonts).map(async ([key, f]) => ({ ...(await resolveFont(f.original, f.uses.map((u) => ({ key, ...u })), f.generic, fetchJson)), key })));

  // 4. the background for pinned: the PDF with its text removed, checked to really have none left
  step("Preparing your design as a background…");
  let pinnedOk = false;
  const bgId = newId();
  try {
    const bg = await stripText(pdf);
    const checkTask = p.getDocument({ data: bg.pdf.slice(), worker: reader(p) });
    const check = await checkTask.promise;
    let left = 0;
    for (let i = 1; i <= check.numPages; i++) left += (await (await check.getPage(i)).getTextContent()).items.filter((it) => "str" in it && it.str.trim()).length;
    void checkTask.destroy();
    if (left === 0) { primeFile(bgId, bg.pdf); pinnedOk = true; }
    else notes.push("Some text in this PDF couldn't be removed from the design, so the pinned version isn't offered.");
  } catch (e) {
    notes.push(`The design couldn't be used as a background (${e instanceof Error ? e.message : String(e)}).`);
  }
  if (pinned.unplaced.length) notes.push(`${pinned.unplaced.length} piece${pinned.unplaced.length === 1 ? "" : "s"} of text couldn't be linked to the PDF. In the pinned version they stay exactly as printed, and editing them won't change the page.`);
  return {
    base,
    pinned: pinnedOk ? { ...base, render: "pinned", pinned: { ...pinned, bg: { fileId: bgId } }, fonts } : undefined,
    flow: { ...base, render: "flow", design, fonts },
    original: pdf, notes, fonts, measured: m,
  };
}

/** Save the files a chosen design needs (the background was only kept in memory for the previews). */
export async function saveDesignFiles(c: ResumeContent): Promise<void> {
  if (c.render === "pinned" && c.pinned) {
    const bytes = await primedBytes(c.pinned.bg.fileId);
    if (bytes) await putFile(bytes, "application/pdf", c.pinned.bg.fileId);
  }
}

/** Use your own font file for one of the PDF's fonts. */
export async function ownFont(fonts: DesignFont[], key: string, files: File[]): Promise<DesignFont[]> {
  const { fontInfo } = await import("./fonts");
  const out: DesignFont["files"] = [];
  let family = "";
  for (const f of files) {
    const bytes = new Uint8Array(await f.arrayBuffer());
    const info = fontInfo(bytes);
    if (!info) throw new Error(`${f.name} isn't a TTF or OTF font file.`);
    family ||= info.family;
    const id = await putFile(bytes, /\.otf$/i.test(f.name) ? "font/otf" : "font/ttf");
    primeFile(id, bytes);
    out.push({ weight: info.weight, italic: info.italic, fileId: id });
  }
  return fonts.map((x) => (x.key === key ? { ...x, family, source: "user" as const, note: "your own font file", files: out } : x));
}

/** Let your AI double-check the parts of the measured design that are about structure (never the numbers). */
export async function aiCheckDesign(s: Settings, original: Uint8Array, c: ResumeContent): Promise<FlowDesign> {
  const d = c.design!;
  const canvas = await pageCanvas(original, 1, 1100);
  if (!canvas) return d;
  const sections = c.sections.map((x) => `${x.id}: ${x.title}`).join("; ");
  const out = await describeImage(s, await blobOf(canvas), `This is page 1 of a resume. Ascent measured its layout as:
${JSON.stringify({ side: d.side && { at: d.side.at, sections: d.side.sections }, header: d.header, contacts: { where: d.contacts.where }, heading: d.heading, datesRight: d.datesRight, orgInline: d.orgInline, orgItalic: d.orgItalic })}
Section ids: ${sections}.
Correct ONLY what is wrong about the structure: which sections sit in the side column (by id), where the header and contact details are, whether headings are UPPERCASE and underlined, whether dates are right-aligned, whether the company is on the job title's line, whether the company is italic. Return ONLY JSON with the same keys.`);
  const j = JSON.parse(out.slice(out.indexOf("{"), out.lastIndexOf("}") + 1)) as Partial<{ side: { at: "left" | "right"; sections: string[] } | null; header: FlowDesign["header"]; contacts: { where: "header" | "side" }; heading: FlowDesign["heading"]; datesRight: boolean; orgInline: boolean; orgItalic: boolean }>;
  const ids = new Set(c.sections.map((x) => x.id));
  const next: FlowDesign = structuredClone(d);
  if (j.side && next.side && (j.side.at === "left" || j.side.at === "right")) { next.side.at = j.side.at; if (Array.isArray(j.side.sections)) next.side.sections = j.side.sections.filter((x) => ids.has(x)); }
  if (j.header && ["top", "main", "side"].includes(j.header.where) && ["left", "center"].includes(j.header.align)) next.header = { where: j.header.where, align: j.header.align };
  if (j.contacts && (j.contacts.where === "header" || j.contacts.where === "side")) next.contacts = { ...next.contacts, where: j.contacts.where };
  if (j.heading) next.heading = { upper: !!j.heading.upper, rule: !!j.heading.rule };
  for (const k of ["datesRight", "orgInline", "orgItalic"] as const) if (typeof j[k] === "boolean") next[k] = j[k]!;
  return next;
}
