"use client";
// What every look of a drawing shares: walking through it step by step, the row of controls under it, and the small light
// that travels along a line. Nothing moves until someone asks, apart from one short pass when a drawing first comes into view.
import { useEffect, useLayoutEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, X } from "lucide-react";
import type { Measure } from "@/lib/portfolio/shows/layout";

export const calm = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The width there is for something, kept up to date. */
export function useWidth<E extends HTMLElement>() { const ref = useRef<E>(null), [w, setW] = useState(0); useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, []); return [ref, w] as const; }

/** Measures words in the font the drawing is shown in, once that font is there. */
export function useMeasure(el: RefObject<HTMLElement | null>): Measure | undefined {
  const [by, setBy] = useState<Measure>();
  useEffect(() => {
    let on = true; const start = () => { const c = document.createElement("canvas").getContext("2d"), family = el.current && getComputedStyle(el.current).getPropertyValue("font-family"); if (!on || !c || !family) return; const seen = new Map<string, number>(); setBy(() => (s: string, px: number) => { let w = seen.get(s); if (w === undefined) { c.font = `600 100px ${family}`; seen.set(s, (w = c.measureText(s).width / 100)); } return w * px; }); };
    void document.fonts.ready.then(start); return () => { on = false; };
  }, [el]);
  return by;
}

export interface Walk { at: number | null; playing: boolean; go: (n: number) => void; play: () => void; pause: () => void; stop: () => void }
/** say: the words of a step, which set how long it stays */
export function useWalk(steps: number, say: (i: number) => string, first: number | null = null): Walk {
  const [at, setAt] = useState<number | null>(first), [playing, setPlaying] = useState(false), words = useRef(say);
  useEffect(() => { words.current = say; });
  useEffect(() => {
    if (!playing || at === null) return; const t = setTimeout(() => { if (at + 1 >= steps) setPlaying(false); else setAt(at + 1); }, 1250 + Math.min(2600, words.current(at).length * 38)); return () => clearTimeout(t);
  }, [playing, at, steps]);
  return { at, playing, go: (n) => { setPlaying(false); setAt((n + steps) % steps); }, play: () => { setAt((x) => (x === null || x >= steps - 1 ? 0 : x)); setPlaying(true); }, pause: () => setPlaying(false), stop: () => { setPlaying(false); setAt(first); } };
}

/** Play, back, forward, and what is going on in words. */
export function Bar({ w, steps, said, end, stop = true }: { w: Walk; steps: number; said: ReactNode; end?: ReactNode; stop?: boolean }) {
  const on = w.at !== null;
  return <div className="dg-bar">
    <div className="dg-walk">
      <button type="button" onClick={w.playing ? w.pause : w.play} aria-label={w.playing ? "Pause" : on ? "Play from here" : undefined}>{w.playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{!on && "Walk through it"}</button>
      {on && <><button type="button" aria-label="Previous step" onClick={() => w.go(w.at! - 1)}><ChevronLeft size={17} aria-hidden /></button><span className="dg-count">{w.at! + 1} of {steps}</span><button type="button" aria-label="Next step" onClick={() => w.go(w.at! + 1)}><ChevronRight size={17} aria-hidden /></button>{stop && <button type="button" aria-label="Stop walking through it" onClick={w.stop}><X size={15} aria-hidden /></button>}</>}
    </div>
    <p aria-live={w.playing ? "off" : "polite"}>{said}</p>{end}
  </div>;
}

/** A light that runs along a line once, `after` seconds from now. */
export function Packet({ path, after = 0, reply }: { path: string; after?: number; reply?: boolean }) {
  const move = useRef<SVGAnimateMotionElement>(null), fade = useRef<SVGAnimateElement>(null);
  useLayoutEffect(() => {
    const m = move.current, f = fade.current; if (!m || !f || calm()) return; const p = document.createElementNS("http://www.w3.org/2000/svg", "path"); p.setAttribute("d", path); const s = `${Math.min(1.15, Math.max(0.5, p.getTotalLength() / 380)).toFixed(2)}s`;
    for (const x of [m, f]) { x.setAttribute("dur", s); x.beginElementAt(after); }
  }, [path, after]);
  return <circle r={4.5} className="dw-packet" data-reply={reply ? "" : undefined} opacity={0} aria-hidden><animateMotion ref={move} path={path} dur="1s" begin="indefinite" calcMode="spline" keyTimes="0;1" keySplines=".45 .05 .35 1" /><animate ref={fade} attributeName="opacity" values="0;1;1;0" keyTimes="0;.08;.88;1" dur="1s" begin="indefinite" /></circle>;
}

/** True for a moment, the first time something is on screen. */
export function useArrival(el: RefObject<HTMLElement | null>, off?: boolean) {
  const [on, setOn] = useState(false);
  useEffect(() => { const x = el.current; if (!x || off || calm()) return; let t: ReturnType<typeof setTimeout> | undefined; const io = new IntersectionObserver((l) => { if (!l.some((e) => e.isIntersecting)) return; io.disconnect(); setOn(true); t = setTimeout(() => setOn(false), 3800); }, { threshold: 0.4 }); io.observe(x); return () => { io.disconnect(); clearTimeout(t); }; }, [el, off]);
  return on;
}
