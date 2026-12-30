"use client";
// A PDF read once, for everything that needs it: the words with their places (to find a line on the page), the sizes of the
// pages, and the plain text an applicant system would see.
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Run } from "./anchor";

export async function openPdf(pdf: Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerPort) pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  // one reader for all of them, named here: a reader pdf.js makes by itself is closed along with the first file that is closed
  return pdfjs.getDocument({ data: pdf.slice(), worker: pdfjs.PDFWorker.create({ port: pdfjs.GlobalWorkerOptions.workerPort }) }).promise;
}
export interface Printed { runs: Run[]; pages: { w: number; h: number }[]; text: string }
export async function readPrinted(doc: PDFDocumentProxy): Promise<Printed> {
  const runs: Run[] = [], pages: Printed["pages"] = [], lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const g = await doc.getPage(p), [, , w, h] = g.view; pages.push({ w, h }); let y: number | null = null, cur = "";
    for (const i of (await g.getTextContent()).items as { str?: string; transform: number[]; width: number }[]) {
      if (typeof i.str !== "string") continue;
      const iy = i.transform[5]; if (y !== null && Math.abs(iy - y) > 2) { lines.push(cur.trim()); cur = ""; }
      cur += (cur && !cur.endsWith(" ") && !i.str.startsWith(" ") ? " " : "") + i.str; y = iy;
      if (i.str.trim()) runs.push({ page: p - 1, x: i.transform[4], y: h - iy, w: i.width, size: Math.hypot(i.transform[2], i.transform[3]), text: i.str });
    }
    if (cur.trim()) lines.push(cur.trim()); lines.push("");
  }
  return { runs, pages, text: lines.join("\n").replace(/\n{3,}/g, "\n\n").trim() };
}
