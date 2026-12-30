"use client";
// Live PDF preview: renders every page of the compiled PDF to canvases with pdf.js, sized to the pane.

import { useEffect, useRef, useState } from "react";

export function PdfPreview({ pdf, onPages }: { pdf: Uint8Array | null; onPages?: (n: number) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width)));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const el = box.current;
    if (!el || !pdf || !width) return;
    let cancelled = false;
    (async () => {
      const pdfjs = await import("pdfjs-dist");
      if (!pdfjs.GlobalWorkerOptions.workerPort) pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
      const doc = await pdfjs.getDocument({ data: pdf.slice(), worker: pdfjs.PDFWorker.create({ port: pdfjs.GlobalWorkerOptions.workerPort }) }).promise;
      if (cancelled) return;
      onPages?.(doc.numPages);
      const canvases: HTMLCanvasElement[] = [];
      for (let p = 1; p <= doc.numPages; p++) {
        const page = await doc.getPage(p);
        const base = page.getViewport({ scale: 1 });
        const scale = width / base.width, dpr = Math.min(2, window.devicePixelRatio || 1);
        const vp = page.getViewport({ scale: scale * dpr });
        const c = document.createElement("canvas");
        c.width = Math.floor(vp.width); c.height = Math.floor(vp.height);
        c.style.width = `${width}px`; c.style.height = `${Math.floor(vp.height / dpr)}px`;
        c.className = "rounded-md bg-white shadow-[0_8px_30px_-12px_rgba(0,0,0,0.6)]";
        await page.render({ canvas: c, viewport: vp }).promise;
        canvases.push(c);
      }
      if (cancelled) return;
      el.replaceChildren(...canvases.flatMap((c, i) => (i ? [Object.assign(document.createElement("div"), { className: "h-4", ariaHidden: "true" }), c] : [c])));
    })().catch(() => {});
    return () => { cancelled = true; };
  }, [pdf, width, onPages]);

  return <div ref={box} aria-label="Resume preview" className="w-full" />;
}
