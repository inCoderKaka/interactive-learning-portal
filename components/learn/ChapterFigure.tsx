"use client";
// The line drawing at the opening of a chapter (lib/learn/figures.ts). It moves only while it has somewhere to go.
import { useEffect, useMemo, useRef } from "react";
import { FIGURES, H, W, outline, proj, trace, type FigureId, type Shape } from "@/lib/learn/figures";
import { cn } from "@/components/ui";

const K = 100, C = 18; // spring: firm, no bounce

export function ChapterFigure({ name, className }: { name: FigureId; className?: string }) {
  const f = FIGURES[name], first = useMemo(() => f.draw(f.rest, f.bright), [f]), svg = useRef<SVGSVGElement>(null), api = useRef<{ aim: (x: number, y: number) => void; rest: () => void }>(null);
  useEffect(() => {
    const els = [...svg.current!.children] as SVGElement[], v = [...f.rest], u = v.map(() => 0); let to = f.rest, pick = f.bright, raf = 0, last = 0;
    const paint = () => f.draw(v, pick).forEach((s, i) => { const e = els[i]; e.toggleAttribute("data-hi", !!s.hi); if (s.k === "solid") { const [a, b] = outline(s); e.children[0].setAttribute("d", a); e.children[1].setAttribute("d", b); } else if (s.k === "line") e.setAttribute("d", trace(s.p)); else { const [x, y] = proj(s.p); e.setAttribute("cx", x.toFixed(1)); e.setAttribute("cy", y.toFixed(1)); } });
    const step = (t: number) => { const dt = Math.min(0.032, (t - last) / 1000 || 0.016); last = t; let moving = false; for (let i = 0; i < v.length; i++) { for (let k = 0; k < 2; k++) { u[i] += (K * (to[i] - v[i]) - C * u[i]) * (dt / 2); v[i] += u[i] * (dt / 2); } if (Math.abs(to[i] - v[i]) > 0.05 || Math.abs(u[i]) > 0.4) moving = true; else { v[i] = to[i]; u[i] = 0; } } paint(); raf = moving ? requestAnimationFrame(step) : 0; };
    const go = (t: number[], p: number) => { to = t; pick = p; if (matchMedia("(prefers-reduced-motion: reduce)").matches) { t.forEach((x, i) => { v[i] = x; u[i] = 0; }); paint(); } else if (!raf) { last = 0; raf = requestAnimationFrame((t0) => { last = t0; step(t0); }); } };
    api.current = { aim: (x, y) => { const a = f.aim(x, y); go(a.to, a.pick); }, rest: () => go(f.rest, f.bright) };
    return () => cancelAnimationFrame(raf);
  }, [f]);
  const el = (s: Shape, i: number) => { if (s.k === "solid") { const [a, b] = outline(s); return <g key={i} data-hi={s.hi ? "" : undefined}><path className="fig-solid" d={a} /><path className="fig-crease" d={b} /></g>; } if (s.k === "line") return <path key={i} className={s.soft ? "fig-crease" : "fig-line"} data-hi={s.hi ? "" : undefined} d={trace(s.p)} />; const [x, y] = proj(s.p); return <circle key={i} className="fig-dot" data-hi={s.hi ? "" : undefined} cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.9" />; };
  return (
    <svg ref={svg} viewBox={`0 0 ${W} ${H}`} aria-hidden data-figure={name} className={cn("figure touch-pan-y select-none", className)}
      onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); api.current?.aim(((e.clientX - r.left) / r.width) * W, ((e.clientY - r.top) / r.height) * H); }} onPointerLeave={() => api.current?.rest()}>{first.map(el)}</svg>
  );
}
