"use client";
// Client side of the Typst worker: one worker per tab, compiles queued so only the latest request matters.

import type { Diag, FontSrc } from "./worker";
export type { Diag, FontSrc };

export interface CompileResult { pdf?: Uint8Array; diagnostics: Diag[]; ms: number }

let worker: Worker | null = null;
let seq = 0;
const waiting = new Map<number, (r: CompileResult) => void>();

function w(): Worker {
  if (!worker) {
    worker = new Worker(new URL("./worker.ts", import.meta.url), { type: "module" });
    worker.onmessage = ({ data }: MessageEvent<CompileResult & { id: number }>) => { waiting.get(data.id)?.(data); waiting.delete(data.id); };
    worker.onerror = (e) => { for (const f of waiting.values()) f({ diagnostics: [{ severity: "error", message: e.message || "The resume engine failed to start.", path: "", range: "" }], ms: 0 }); waiting.clear(); worker = null; };
  }
  return worker;
}

export function compileTypst(main: string, files: Record<string, string | Uint8Array>, fonts: FontSrc[]): Promise<CompileResult> {
  const id = ++seq;
  return new Promise((resolve) => { waiting.set(id, resolve); w().postMessage({ id, main, files, fonts }); });
}

/** Start the engine early (downloads and compiles the WebAssembly once per visit). */
export const warmTypst = () => { void compileTypst("/main.typ", { "/main.typ": "" }, []); };
