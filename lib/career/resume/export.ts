"use client";
// Compile a resume to PDF and download it (used by the studio, Apply and the extension).

import type { ResumeContent } from "./model";
import { compileContent } from "./render";

export async function compileResume(c: ResumeContent): Promise<{ pdf?: Uint8Array; error?: string; ms: number }> {
  const r = await compileContent(c);
  const err = r.diagnostics.find((d) => /error/i.test(d.severity));
  return { pdf: r.pdf, error: r.pdf ? undefined : err?.message ?? "The resume could not be built.", ms: r.ms };
}

export function downloadPdf(pdf: Uint8Array, name: string) {
  const url = URL.createObjectURL(new Blob([pdf.slice()], { type: "application/pdf" }));
  Object.assign(document.createElement("a"), { href: url, download: name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}
