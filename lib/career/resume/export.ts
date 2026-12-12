"use client";
// Compile a resume to PDF and download it (used by the studio and the Apply kit).

import { compileTypst } from "../typst/engine";
import { templateData, type ResumeContent } from "./model";
import { TEMPLATE_FONTS, templateSource } from "./templates";

export async function compileResume(c: ResumeContent): Promise<{ pdf?: Uint8Array; error?: string; ms: number }> {
  const r = await compileTypst("/main.typ", { "/main.typ": c.templateSource ?? templateSource(c.template), "/data.json": new TextEncoder().encode(JSON.stringify(templateData(c))) }, TEMPLATE_FONTS[c.template]);
  const err = r.diagnostics.find((d) => /error/i.test(d.severity));
  return { pdf: r.pdf, error: r.pdf ? undefined : err?.message ?? "The resume could not be built.", ms: r.ms };
}

export function downloadPdf(pdf: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([pdf.slice()], { type: "application/pdf" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
