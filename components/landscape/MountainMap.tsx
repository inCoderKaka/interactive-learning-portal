"use client";
// The mountain as a map you can explore, on the two Journey pages. Drag turns it, scrolling or pinching zooms to where you
// point, Shift, the right button or two fingers slide it, and a double click goes closer. From above it is a flat map, and a
// drag moves it. What is labelled depends on how close you are: sides, then chapters, then pages.
import { useEffect, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight, Map as MapIcon, Minus, Mountain, Plus, Scan } from "lucide-react";
import { useLandscape } from "@/lib/landscape/store";
import { trailsOf, type TrailId } from "@/lib/landscape/scene";
import type { Place } from "@/lib/sitemap";
import { pct } from "@/lib/stage";
import { mapCentre } from "./Stage";
import { useSiteLook } from "@/lib/look";

/** what is in front of you after moving by hand: how close (0 = the whole mountain, 1 = a side, 2 = a stretch of it), and where */
export interface Sight { level: 0 | 1 | 2; trail: TrailId; t: number }
export function useSight(place: Place): Sight | null {
  const L = useLandscape((s) => s.L), [sight, setSight] = useState<Sight | null>(null);
  useEffect(() => {
    if (!L) return; let last = 0, pts: { id: TrailId; t: number; x: number; z: number }[] | null = null, was = "";
    return L.onFrame(() => {
      const now = performance.now(), G = L.here; if (now - last < 150 || !G || G.id !== place) return; last = now; const a = L.aim(); let s: Sight | null = null;
      if (a?.held) { pts ??= trailsOf(place).filter((id) => id !== "plan").flatMap((id) => Array.from({ length: 81 }, (_, i) => { const p = G.trails[id].point(i / 80); return { id, t: i / 80, x: p[0], z: p[2] }; })); let best = pts[0], d = 1e9; for (const p of pts) { const q = Math.hypot(p.x - a.tar[0], p.z - a.tar[2]); if (q < d) { d = q; best = p; } } s = { level: a.dist > 7.6 ? 0 : a.dist > 3.4 ? 1 : 2, trail: best.id, t: best.t }; if (!s.level) s = { ...s, trail: pts[0].id, t: 0 }; }
      const k = JSON.stringify(s); if (k !== was) { was = k; setSight(s); }
    });
  }, [L, place]);
  return sight;
}

const HINT = "ascent:map-hint";
const B = ({ on, label, off, children }: { on: () => void; label: string; off?: boolean; children: ReactNode }) => <button onClick={on} aria-label={label} title={label} disabled={off} className="icon-b disabled:opacity-35">{children}</button>;
export function MountainMap({ label, crumbs, onHome, away }: { label: string; /** what you're looking at, from the whole mountain down */ crumbs: { label: string; go: () => void }[]; onHome: () => void; /** not at the starting view */ away: boolean }) {
  const L = useLandscape((s) => s.L), box = useRef<HTMLDivElement>(null), fingers = useRef(new Map<number, [number, number]>()), [hint, setHint] = useState(false), [turned, setFlat] = useState(false), paper = useSiteLook() === "desk", /* a sheet of paper is always flat */ flat = turned || paper, [held, setHeld] = useState(false);
  const used = () => { if (!hint) return; setHint(false); localStorage.setItem(HINT, "seen"); };
  useEffect(() => { setHint(!localStorage.getItem(HINT)); return () => useLandscape.setState({ hot: null }); }, []);
  // the wheel zooms, unless the page itself has to scroll (a small window): then only a pinch does
  useEffect(() => {
    if (!L) return; const f = (e: WheelEvent) => { const t = e.target as Element; if (!box.current?.contains(t) && !t.closest?.(".stage-flags")) return; if (!e.ctrlKey && document.documentElement.scrollHeight > innerHeight + 8) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 18 : 1); L.zoom(Math.exp(-Math.max(-160, Math.min(160, d)) * (e.ctrlKey ? 0.011 : 0.0022)), e.clientX, e.clientY); setHint(false); };
    addEventListener("wheel", f, { passive: false }); return () => removeEventListener("wheel", f);
  }, [L]);
  // keep the mountain in the middle of its part of the window
  useEffect(() => { if (!L || !box.current) return; let first = true; const ro = new ResizeObserver(() => { if (first) { first = false; return; } const c = mapCentre(); if (c) L.centre(c[0], c[1] - 0.02); }); ro.observe(box.current); return () => ro.disconnect(); }, [L]);
  const pair = () => { const [a, b] = [...fingers.current.values()]; return { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1 }; };
  const lift = (e: React.PointerEvent) => { fingers.current.delete(e.pointerId); if (!fingers.current.size) setHeld(false); };
  const middle = (): [number, number] => { const r = box.current!.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, zoom = (f: number) => { used(); L?.zoom(f, ...middle()); };
  const key = (e: KeyboardEvent) => {
    if (e.target !== e.currentTarget || e.metaKey || e.ctrlKey || e.altKey || !L) return; const step = 70, go: Record<string, () => void> = { ArrowLeft: () => L.orbit(step, 0), ArrowRight: () => L.orbit(-step, 0), ArrowUp: () => L.orbit(0, step), ArrowDown: () => L.orbit(0, -step), "+": () => zoom(1.35), "=": () => zoom(1.35), "-": () => zoom(1 / 1.35), "0": onHome };
    if (go[e.key]) { e.preventDefault(); used(); go[e.key](); }
  };
  return (
    <div ref={box} data-map data-head className="absolute inset-x-0 -top-20 h-[62vh] lg:fixed lg:inset-y-0 lg:left-[calc(var(--pl)+408px)] lg:right-0 lg:top-0 lg:h-auto">
      <div role="application" aria-label={`${label}. Arrow keys turn it, plus and minus zoom, 0 shows all of it. Every place on it is also in the contents.`} tabIndex={0} onKeyDown={key} className={`absolute inset-0 touch-pan-y outline-none focus-visible:shadow-[inset_0_0_0_2px_var(--color-accent)] ${held ? "cursor-grabbing" : "cursor-grab"}`}
        onContextMenu={(e) => e.preventDefault()} onDoubleClick={(e) => { used(); L?.zoom(2, e.clientX, e.clientY); }}
        onPointerDown={(e) => { if (e.button === 1 || !L) return; fingers.current.set(e.pointerId, [e.clientX, e.clientY]); e.currentTarget.setPointerCapture(e.pointerId); setHeld(true); }}
        onPointerMove={(e) => {
          const was = fingers.current.get(e.pointerId); if (!was || !L) return; const now: [number, number] = [e.clientX, e.clientY];
          if (fingers.current.size === 2) { const a = pair(); fingers.current.set(e.pointerId, now); const b = pair(); L.zoom(b.d / a.d, b.x, b.y); L.slide(b.x - a.x, b.y - a.y); used(); return; }
          fingers.current.set(e.pointerId, now); const dx = now[0] - was[0], dy = now[1] - was[1]; if (!dx && !dy) return; if (e.buttons & 2 || e.shiftKey) L.slide(dx, dy); else L.orbit(dx, e.pointerType === "touch" ? 0 : dy); used();
        }} onPointerUp={lift} onPointerCancel={lift} />
      {crumbs.length > 1 && (
        <nav data-sky aria-label="What you're looking at" className="glass absolute left-4 top-[88px] z-[4] flex max-w-[calc(100%-32px)] items-center rounded-[14px] px-1.5 py-1 text-[14.5px] font-medium lg:bottom-5 lg:left-2 lg:top-auto lg:max-w-[calc(100%-96px)]">
          {crumbs.map((c, i) => <span key={c.label} className="flex min-w-0 items-center">{i > 0 && <ChevronRight size={14} aria-hidden className="shrink-0 text-faint" />}<button onClick={c.go} aria-current={i === crumbs.length - 1 ? "true" : undefined} className="truncate rounded-lg px-2 py-1 text-mute hover:text-text aria-[current]:text-text">{c.label}</button></span>)}
        </nav>
      )}
      <div data-sky className="glass absolute bottom-4 right-3 z-[4] grid gap-0.5 rounded-[18px] p-1 lg:bottom-[84px] lg:right-5">
        <B on={() => zoom(1.6)} label="Closer"><Plus size={19} /></B><B on={() => zoom(1 / 1.6)} label="Further"><Minus size={19} /></B>
        {!paper && <B on={() => { used(); L?.setFlat(!flat); setFlat(!flat); }} label={flat ? "Show the mountain" : "Show the flat map"}>{flat ? <Mountain size={18} /> : <MapIcon size={18} />}</B>}<B on={onHome} off={!away} label="Show the whole mountain"><Scan size={18} /></B>
      </div>
      <p className={`pointer-events-none absolute inset-x-4 bottom-6 text-center text-[14.5px] text-text transition-opacity duration-500 max-lg:hidden ${hint && crumbs.length < 2 ? "" : "opacity-0"}`}><span className="glass inline-block rounded-full px-4 py-1.5">{flat ? "Drag to move, scroll to zoom." : "Drag to turn, scroll to zoom. Hold Shift and drag to move."}</span></p>
    </div>
  );
}

/** the contents beside the map; on a phone, below it */
export function Beside({ children }: { children: ReactNode }) {
  return <section data-sky aria-label="Contents" className="plate beside relative z-[4] mt-[calc(62vh-118px)] flex flex-col overflow-hidden lg:fixed lg:bottom-4 lg:left-[var(--pl)] lg:top-4 lg:mt-0 lg:w-[392px] lg:rounded-[28px]">{children}</section>;
}
/** the head of the contents: how far you are, and what comes next */
export function JourneyTop({ done, known, of, what, next }: { done: number; /** Learn: completed pages, revised or not. `done` then holds the revised ones */ known?: number; of: number; what: string; next?: { href: string; label: string; sub: string } | null }) {
  return (
    <header className="px-5 pb-4 pt-5">
      <h1 className="display text-[clamp(22px,6.6vw,29px)] font-semibold leading-[1.15]"><span className="num">{pct(done / of)}</span> {known === undefined ? "of your journey done" : "completed and revised"}</h1>
      <p className="mt-1 text-[15px] text-mute">{known === undefined ? <><span className="num">{done}</span> of <span className="num">{of}</span> {what}</> : known > done ? <><span className="num">{pct(known / of)}</span> completed: the lighter part of the trail turns full once you revise it</> : "Every page you finish lights more of the trail"}</p>
      {next && (
        <Link href={next.href} className="group mt-4 flex items-center gap-3 rounded-2xl bg-text/6 py-2.5 pl-4 pr-2.5 transition-colors hover:bg-text/10">
          <span className="min-w-0 flex-1"><span className="block truncate text-[13.5px] leading-[18px] text-mute">{next.sub}</span><span className="block truncate text-[15.5px] font-semibold leading-[21px]">{next.label}</span></span>
          <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-fill text-onfill"><ArrowRight size={17} className="transition-transform duration-200 group-hover:translate-x-0.5" /></span>
        </Link>
      )}
    </header>
  );
}
