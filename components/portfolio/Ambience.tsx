"use client";
// Ambience backgrounds (req6 P15, personal-assistant's themes kept but demoted): a quiet layer behind any layout, off by
// default. Mesh and solar are CSS; starfield, snow and code rain are one small canvas. All pause when the tab is
// hidden and stay still under reduced motion.
import { useEffect, useRef, type RefObject } from "react";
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
    fit(); let seen = true;
    const io = new IntersectionObserver(([x]) => { const was = seen; seen = x.isIntersecting; if (seen && !was) vis(); }); io.observe(cv); // out of sight, it rests
    const ro = new ResizeObserver(fit); ro.observe(cv);
    const ink = dark ? "255,255,255" : "20,20,30";
    const n = kind === "code-rain" ? Math.ceil(w / 30) : kind === "snow" ? 90 : 160;
    const pts = Array.from({ length: n }, (_, i) => ({ x: kind === "code-rain" ? i * 30 + 8 : Math.random() * w, y: Math.random() * h, r: Math.random() * 1.6 + 0.5, v: Math.random() * 0.6 + 0.2, p: Math.random() * Math.PI * 2 }));
    const head = dark ? "#ffffff" : accent, tail = dark ? `color-mix(in oklab, ${accent} 60%, white)` : accent;
    const glyphs = "{}[]()<>=+-*/;:01λΣ∂∆";
    const draw = (now: number) => {
      if (kind === "code-rain" && !still && now - t0 < 45 && now > t0) { raf = requestAnimationFrame(draw); return; } // a grid of characters needs no more than 20 steps a second
      const dt = Math.min(50, now - t0); t0 = now;
      ctx.clearRect(0, 0, w, h); if (kind === "code-rain") ctx.font = "500 14px ui-monospace, monospace";
      for (const s of pts) {
        if (kind === "starfield") {
          const a = 0.25 + 0.35 * (0.5 + 0.5 * Math.sin(s.p + now / 900));
          ctx.fillStyle = `rgba(${ink},${(dark ? Math.min(1, a * 1.5) : a * 0.75).toFixed(3)})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
          if (!still) { s.x += s.v * dt * 0.004; if (s.x > w) s.x = 0; }
        } else if (kind === "snow") {
          ctx.fillStyle = `rgba(${dark ? ink : "104,134,170"},${dark ? 0.75 : 0.5})`;
          ctx.beginPath(); ctx.arc(s.x, s.y, s.r * 1.7, 0, Math.PI * 2); ctx.fill();
          if (!still) { s.y += s.v * dt * 0.05; s.x += Math.sin(s.p + now / 1500) * 0.2; if (s.y > h) { s.y = -4; s.x = Math.random() * w; } }
        } else {
          // a column of characters on a grid: the first is bright, the ones it leaves behind fade
          const row = Math.floor(s.y / 17);
          for (let k = 0; k < 11 && row - k >= 0; k++) { ctx.globalAlpha = (1 - k / 11) ** 1.4 * (dark ? 0.62 : 0.4); ctx.fillStyle = k ? tail : head; ctx.fillText(glyphs[((row - k) * 7 + Math.round(s.x) * 3 + (k ? 0 : Math.floor(now / 160))) % glyphs.length], s.x, (row - k) * 17 + 14); }
          ctx.globalAlpha = 1;
          if (!still) { s.y += s.v * dt * 0.16; if (s.y > h + 190) s.y = -Math.random() * 200; }
        }
      }
      if (!still && !document.hidden && seen) raf = requestAnimationFrame(draw);
    };
    function vis() { cancelAnimationFrame(raf); if (!document.hidden && !still) { t0 = performance.now(); raf = requestAnimationFrame(draw); } }
    draw(performance.now());
    document.addEventListener("visibilitychange", vis);
    return () => { cancelAnimationFrame(raf); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", vis); };
  }, [kind, dark, accent, still]);
  return ref;
}

export function Ambience({ kind, dark, accent, embedded, motion, parallax, inside, over }: { kind: Kind; dark: boolean; accent: string; embedded?: boolean; motion: boolean; parallax?: boolean; /** part of a drawn scene: fills that scene, on top of its picture and under its words */ inside?: boolean; /** the picture is a canvas or drawing in the same box: go on top of it */ over?: boolean }) {
  const still = !motion || reduced();
  const canvas = useCanvas(kind, dark, accent, still);
  const layer = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!parallax || still || embedded || inside) return;
    const on = () => { if (layer.current) layer.current.style.transform = `translateY(${window.scrollY * -0.15}px)`; };
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, [parallax, still, embedded, inside]);
  if (kind === "none") return null;
  if (inside) return <div aria-hidden className={`pf-amb pf-amb-in${over ? " over" : ""}`}><Layer kind={kind} dark={dark} accent={accent} still={still} canvas={canvas} /></div>;
  // In the editor the page can be 20,000 px tall. A canvas that size (105 megapixels, cleared every frame) froze the whole
  // tab, so the layer there is one window tall and sticks to the top of the scrolling box instead of filling the page.
  return (
    <div aria-hidden className="pf-amb" style={{ position: embedded ? "absolute" : "fixed", inset: 0, zIndex: 0, pointerEvents: "none", overflow: embedded ? "clip" : "hidden" }}>
      <div ref={layer} style={embedded ? { position: "sticky", top: 0, height: "min(100%, 1100px)", overflow: "hidden" } : { position: "absolute", inset: parallax ? "-20% 0" : 0 }}>
        <Layer kind={kind} dark={dark} accent={accent} still={still} canvas={canvas} />
      </div>
    </div>
  );
}

function Layer({ kind, dark, accent, still, canvas }: { kind: Kind; dark: boolean; accent: string; still: boolean; canvas: RefObject<HTMLCanvasElement | null> }) {
  return (
    <>
        {kind === "mesh" && <div className={`pf-amb-mesh${still ? "" : " moving"}`} style={{ ["--a" as string]: accent, opacity: dark ? 0.6 : 0.5 }} />}
        {kind === "solar" && (
          <div className={`pf-amb-solar${still ? "" : " moving"}`} style={{ ["--a" as string]: accent, opacity: dark ? 0.75 : 0.6 }}>
            {[180, 300, 440, 620].map((r, i) => <div key={r} className="orbit" style={{ width: r * 2, height: r * 2, animationDuration: `${60 + i * 40}s` }}><i style={{ width: 6 + i * 2, height: 6 + i * 2 }} /></div>)}
          </div>
        )}
        {["starfield", "snow", "code-rain"].includes(kind) && <canvas ref={canvas} style={{ width: "100%", height: "100%", display: "block" }} />}
    </>
  );
}

/** A still picture of an ambience, for choosing one. */
export function AmbienceSwatch({ kind, accent }: { kind: Kind; accent: string }) {
  const dots = Array.from({ length: 26 }, (_, i) => ({ x: 50 + 49 * Math.sin(i * 12.9898 + 1), y: 24 + 23 * Math.sin(i * 78.233 + 2), r: 0.5 + ((i * 7) % 5) * 0.22 }));
  return (
    <svg viewBox="0 0 100 48" className="block w-full" aria-hidden style={{ background: kind === "none" ? "var(--color-panel2)" : "#11131c" }}>
      {kind === "none" && <path d="M38 24H62" stroke="currentColor" strokeWidth="1.5" className="text-faint" />}
      {kind === "mesh" && <><defs><radialGradient id="am1"><stop stopColor={accent} /><stop offset="1" stopColor={accent} stopOpacity="0" /></radialGradient></defs><ellipse cx="24" cy="14" rx="46" ry="30" fill="url(#am1)" /><ellipse cx="86" cy="40" rx="38" ry="26" fill="url(#am1)" opacity=".7" /></>}
      {kind === "starfield" && dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r * 0.8} fill="#fff" opacity={0.35 + (i % 4) * 0.2} />)}
      {kind === "snow" && dots.map((d, i) => <circle key={i} cx={d.x} cy={d.y} r={d.r * 1.7} fill="#dfe9f5" opacity=".8" />)}
      {kind === "code-rain" && Array.from({ length: 11 }, (_, i) => <text key={i} x={4 + i * 9} y={(i * 17) % 30} fontSize="7" fontFamily="monospace" fill={accent} opacity={0.6 + (i % 3) * 0.2}>{[..."{}();<>=+01"].slice(i % 6, (i % 6) + 4).map((g, k) => <tspan key={k} x={4 + i * 9} dy="8">{g}</tspan>)}</text>)}
      {kind === "solar" && <g fill="none" stroke={accent}>{[9, 16, 23].map((r, i) => <g key={r}><circle cx="50" cy="24" r={r} opacity=".6" /><circle cx={50 + r * Math.cos(i * 2.2)} cy={24 + r * Math.sin(i * 2.2)} r="2" fill={accent} /></g>)}</g>}
    </svg>
  );
}
