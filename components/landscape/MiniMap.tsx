"use client";
// The mountain you are on, from straight above, always in the menu: its trails, what you've walked, and a red dot where
// you are now. This is the only place the red dot appears. It opens that mountain's Journey page. On Home you are on neither,
// so the menu shows both, by name and without a dot.
import Link from "next/link";
import { useEffect, useMemo, useRef } from "react";
import { useStore } from "@/lib/store";
import { useAccent, useSiteLook, useTheme } from "@/lib/look";
import { lookOf } from "@/lib/looks/palettes";
import { AREAS } from "@/content";
import { CAMP_COUNT, CAREER, SIDES, walkedOf } from "@/lib/landscape/career";
import { PAGE_COUNT, STEPS, walkedSteps } from "@/lib/landscape/places";
import { useHere } from "@/lib/landscape/here";
import { useLandscape } from "@/lib/landscape/store";
import { MAPS, W, trailsOf, type TrailId } from "@/lib/landscape/scene";
import { pct, stageOf } from "@/lib/stage";
import type { Place } from "@/lib/sitemap";

const VW = 208, VH = 198;
const JOURNEY: Record<Place, string> = { learn: "/learn", career: "/career/journey" };

export function MiniMap({ place, home }: { place: Place; home?: boolean }) {
  const G = useLandscape((s) => s.grounds[place]), reached = useLandscape((s) => s.reached), upTo = useLandscape((s) => s.upTo), progress = useStore((s) => s.progress), theme = useTheme(), accent = useAccent(), look = useSiteLook(), paper = lookOf(accent, theme, look).paper, light = paper ? theme + accent + look : theme, cv = useRef<HTMLCanvasElement>(null), here = useHere(place), drawn = useRef<{ c: HTMLCanvasElement; theme: string } | null>(null), old = useRef<HTMLCanvasElement | null>(null);
  const [X0, Y0, X1, Y1] = MAPS[place].crop, px = ([u, v]: [number, number]) => [((u - X0) / (X1 - X0)) * VW, ((v - Y0) / (Y1 - Y0)) * VH] as const;
  useEffect(() => { // contour lines from the real heights
    const c = cv.current; if (!c || !G) return;
    // a change of light: the old drawing stays on top and fades with the rest of the page (html.relight in globals.css)
    if (drawn.current?.c === c && drawn.current.theme !== light && !matchMedia("(prefers-reduced-motion: reduce)").matches) {
      const o = c.cloneNode() as HTMLCanvasElement, y = o.getContext("2d")!, was = old.current; y.drawImage(c, 0, 0); if (was?.isConnected) { y.globalAlpha = +getComputedStyle(was).opacity; y.drawImage(was, 0, 0); was.remove(); }
      o.style.position = "absolute"; o.style.inset = "0"; c.after(o); old.current = o; o.animate({ opacity: [1, 0] }, { duration: 650, delay: 300, easing: "ease", fill: "both" }).onfinish = () => o.remove();
    }
    drawn.current = { c, theme: light }; const S = 2, w = (c.width = VW * S), h = (c.height = VH * S), x = c.getContext("2d")!, im = x.createImageData(w, h), dark = theme === "dark", own = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)), lo = paper ? own(paper.low) : dark ? [21, 31, 34] : [222, 234, 227], hi = paper ? own(paper.high) : dark ? [44, 60, 62] : [251, 247, 236], ln = paper ? own(paper.line) : dark ? [78, 100, 101] : [160, 184, 173], A = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) A[j * w + i] = G.alt(X0 + ((X1 - X0) * i) / w, Y0 + ((Y1 - Y0) * j) / h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const k = j * w + i, a = A[k], b = Math.floor(a * 14), edge = b !== Math.floor(A[Math.min(w * h - 1, k + 1)] * 14) || b !== Math.floor(A[Math.min(w * h - 1, k + w)] * 14), lake = a < 0.026, t = Math.min(1, a * 1.25); for (let q = 0; q < 3; q++) im.data[k * 4 + q] = lake ? (paper ? lo[q] + (ln[q] - lo[q]) * 0.55 : dark ? [33, 58, 70][q] : [176, 208, 214][q]) : edge ? ln[q] : lo[q] + (hi[q] - lo[q]) * t; im.data[k * 4 + 3] = 255; }
    x.putImageData(im, 0, 0);
  }, [G, light, X0, Y0, X1, Y1]); // eslint-disable-line react-hooks/exhaustive-deps
  const draw = useMemo(() => {
    const at = (id: TrailId, t: number) => { const p = G!.trails[id].point(t); return px([p[0] / W + 0.5, p[2] / W + 0.5]); }, line = (id: TrailId, a = 0, b = 1) => { const n = Math.max(2, Math.round((b - a) * 90)); return Array.from({ length: n + 1 }, (_, i) => { const [x, y] = at(id, a + ((b - a) * i) / n); return `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`; }).join(""); };
    if (!G) return null; const walked: [string, number][] = [], beads: (readonly [number, number])[] = [], join = (id: TrailId, l: [number, number, number][]) => { let r: [number, number, number] | null = null; for (const p of [...l, null]) { if (p && r && p[2] === r[2] && Math.abs(p[0] - r[1]) < 1e-6) { r[1] = p[1]; continue; } if (r) walked.push([line(id, r[0], r[1]), r[2]]); r = p && [...p]; } };
    if (place === "learn") for (const a of AREAS) { const parts = walkedSteps(a.id, progress); join(a.id, parts); const l = STEPS[a.id]; l.forEach((s, i) => { if (s.chapter === l[i + 1]?.chapter) return; const from = l.findIndex((x) => x.chapter === s.chapter); if (l.slice(from, i + 1).every((x) => progress[`t-${x.id}`]?.status === "done")) beads.push(at(a.id, (i + 1) / l.length)); }); }
    else for (const s of SIDES) { join(s, s === "jobs" && upTo !== null ? [[0, upTo, 1]] : walkedOf(s, reached?.[s])); CAREER[s].camps.forEach((c, i) => { if (s === "jobs" && upTo !== null ? c.t <= upTo + 1e-6 : reached?.[s][i]) beads.push(at(s, c.t)); }); }
    return { at, all: trailsOf(place).map((id) => line(id)), walked, beads };
  }, [G, place, progress, reached, upTo]); // eslint-disable-line react-hooks/exhaustive-deps
  const dot = !home && here && (here.at ? px(here.at) : draw && here.trail && G?.trails[here.trail] ? draw.at(here.trail, here.t ?? 0) : null), n = place === "learn" ? AREAS.reduce((s, a) => s + STEPS[a.id].filter((x) => stageOf(progress[`t-${x.id}`]) === "revised").length, 0) : SIDES.reduce((s, x) => s + (reached?.[x].filter(Boolean).length ?? 0), 0), of = place === "learn" ? PAGE_COUNT : CAMP_COUNT;
  return (
    <Link href={JOURNEY[place]} aria-label={`${home ? `The ${place === "learn" ? "Learn" : "Career"} mountain` : `You are at ${here?.name ?? "the foot"} on the ${place === "learn" ? "Learn" : "Career"} mountain`}, ${place === "learn" ? `${pct(n / of)} of its pages completed and revised` : `${n} of ${of} steps done`}. Open your journey`} className="mini">
      <span className="relative block"><canvas ref={cv} key={place} style={{ width: "100%", aspectRatio: `${VW} / ${VH}` }} />
        <svg viewBox={`0 0 ${VW} ${VH}`} aria-hidden>
          {draw?.all.map((d, i) => <path key={i} d={d} fill="none" stroke="var(--color-text)" strokeOpacity=".5" strokeWidth="1.1" strokeDasharray=".1 2.8" strokeLinecap="round" />)}
          {draw?.walked.map(([d, k], i) => <path key={i} d={d} fill="none" stroke="var(--color-accent)" strokeOpacity={k < 0.5 ? 0.38 : k < 1 ? 0.62 : 1} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />)}
          {draw?.beads.map(([x, y], i) => <circle key={i} cx={x} cy={y} r={place === "learn" ? 1.5 : 2.1} fill="var(--color-bg)" stroke="var(--color-accent)" strokeWidth={place === "learn" ? 1.2 : 1.5} />)}
          {dot && <g key={place} style={{ transform: `translate(${dot[0]}px,${dot[1]}px)`, transition: "transform .9s cubic-bezier(.77,0,.175,1)" }}><circle r="5" className="here-ping" /><circle r="5" fill="var(--here)" stroke="#fff" strokeWidth="1.8" /></g>}
        </svg></span>
      <span className="flex items-baseline gap-2 px-3 py-2 text-[13.5px] leading-[18px]"><span className="min-w-0 truncate font-semibold">{home ? (place === "learn" ? "Learn" : "Career") : here?.name ?? "At the foot"}</span><span className="num ml-auto shrink-0 text-mute">{place === "learn" ? pct(n / of) : `${n} of ${of}`}</span></span>
    </Link>
  );
}
