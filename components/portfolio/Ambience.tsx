"use client";
// Ambience backgrounds (req6 P15, personal-assistant's themes kept but demoted): a quiet layer behind any layout, off by
// default. Mesh and solar are CSS; starfield, snow and code rain are one small canvas. All pause when the tab is
// hidden and stay still under reduced motion.
import { useEffect, useRef } from "react";
import type { Ambience as Kind } from "@/lib/portfolio/model";

export const AMBIENCES: { id: Kind; name: string }[] = [
  { id: "none", name: "None" }, { id: "mesh", name: "Gradient mesh" }, { id: "starfield", name: "Starfield" },
  { id: "snow", name: "Snow" }, { id: "code-rain", name: "Code rain" }, { id: "solar", name: "Solar system" },
];

/** the most a background canvas may hold: about a 4K window */
const MOST_PIXELS = 8_000_000;

const reduced = () => typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

function useCanvas(kind: Kind, dark: boolean, accent: string, still: boolean) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv || !["starfield", "snow", "code-rain"].includes(kind)) return;
    const ctx = cv.getContext("2d")!;
    let w = 0, h = 0, raf = 0, t0 = performance.now();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const fit = () => {
      w = cv.clientWidth; h = cv.clientHeight;
      const k = Math.min(dpr, Math.sqrt(MOST_PIXELS / Math.max(1, w * h))); // whatever the page does, the canvas stays small enough to redraw
      cv.width = Math.round(w * k); cv.height = Math.round(h * k); ctx.setTransform(k, 0, 0, k, 0, 0);
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(cv);
    const ink = dark ? "255,255,255" : "20,20,30";
    const n = kind === "code-rain" ? Math.ceil(w / 18) : kind === "snow" ? 90 : 160;
    const pts = Array.from({ length: n }, (_, i) => ({ x: kind === "code-rain" ? i * 18 + 4 : Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + 0.3, v: Math.random() * 0.6 + 0.2, p: Math.random() * Math.PI * 2 }));
    const glyphs = "{}[]()<>=+-*/;:01λΣ∂∆";
    const draw = (now: number) => {
      const dt = Math.min(50, now - t0); t0 = now;
      if (kind === "code-rain") { ctx.fillStyle = dark ? "rgba(13,13,16,0.18)" : "rgba(251,250,247,0.22)"; ctx.fillRect(0, 0, w, h); ctx.font = "12px ui-monospace, monospace"; }
      else ctx.clearRect(0, 0, w, h);
      for (const s of pts) {
        if (kind === "starfield") {
          const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(s.p + now / 900));
          ctx.fillStyle = `rgba(${ink},${(dark ? a : a * 0.35).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          if (!still) { s.x += s.v * dt * 0.004; if (s.x > w) s.x = 0; }
        } else if (kind === "snow") {
          ctx.fillStyle = `rgba(${ink},${dark ? 0.55 : 0.18})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.3, 0, Math.PI * 2); ctx.fill();
          if (!still) { s.y += s.v * dt * 0.05; s.x += Math.sin(s.p + now / 1500) * 0.2; if (s.y > h) { s.y = -4; s.x = Math.random() * w; } }
        } else {
          ctx.fillStyle = accent; ctx.globalAlpha = dark ? 0.45 : 0.25;
          ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], s.x, s.y);
          ctx.globalAlpha = 1;
          if (!still) { s.y += s.v * dt * 0.12; if (s.y > h + 20) s.y = -Math.random() * 200; }
        }
      }
      if (!still && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const vis = () => { cancelAnimationFrame(raf); if (!document.hidden && !still) raf = requestAnimationFrame(draw); };
    draw(performance.now());
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [kind, dark, accent, still]);
  return ref;
}

export function Ambience({ kind, dark, accent, embedded, motion, parallax }: { kind: Kind; dark: boolean; accent: string; embedded?: boolean; motion: boolean; parallax?: boolean }) {
  const still = !motion || reduced();
  const canvas = useCanvas(kind, dark, accent, still);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!parallax || still || embedded) return;
    const on = () => { if (layer.current) layer.current.style.transform = `translateY(${window.scrollY * -0.15}px)`; };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [parallax, still, embedded]);
  if (kind === "none") return null;
  // In the editor the page can be 20,000 px tall. A canvas that size (105 megapixels, cleared every frame) froze the whole
  // tab, so the layer there is one window tall and sticks to the top of the scrolling box instead of filling the page.
  return (
    <div aria-hidden className="pf-amb" style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: 0, pointerEvents: "none", overflow: embedded ? "clip" : "hidden" }}>
      <div ref={layer} style={embedded ? { position: "sticky", top: 0, height: "min(100%, 1100px)", overflow: "hidden" } : { position: "absolute", inset: parallax ? "-20% 0" : 0 }}>
        {kind === "mesh" && <div className={`pf-amb-mesh${still ? "" : " moving"}`} style={{ ["--a" as string]: accent, opacity: dark ? 0.5 : 0.38 }} />}
        {kind === "solar" && (
          <div className={`pf-amb-solar${still ? "" : " moving"}`} style={{ ["--a" as string]: accent, opacity: dark ? 0.5 : 0.3 }}>
            {[180, 300, 440, 620].map((r, i) => <div key={r} className="orbit" style={{ width: r * 2, height: r * 2, animationDuration: `${60 + i * 40}s` }}><i style={{ width: 6 + i * 2, height: 6 + i * 2 }} /></div>)}
          </div>
        )}
        {["starfield", "snow", "code-rain"].includes(kind) && <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block" }} />}
      </div>
    </div>
  );
}
