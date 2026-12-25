"use client";
// A state machine you can run: the states stand in a ring, the one you are in is lit, and the buttons are what can happen
// next. Play follows the usual way through.
import { useEffect, useId, useMemo, useState } from "react";
import { ArrowRight, Pause, Play, RotateCcw } from "lucide-react";
import type { Flow } from "@/lib/portfolio/shows/mermaid";
import { inWords } from "@/lib/portfolio/shows/mermaid";
import { flatten } from "@/lib/portfolio/shows/drawings";
import { placeOrbit } from "@/lib/portfolio/shows/plans";
import type { Plain } from "./Calls";
import { Words } from "./Pictures";
import { Packet, useMeasure, useWidth } from "./walk";

export function Orbit({ d, title, bare }: Plain<Flow>) {
  const [box, width] = useWidth<HTMLDivElement>(), by = useMeasure(box), wide = width >= 660, p = useMemo(() => placeOrbit(d, wide ? Math.min(560, width - 300) : width - 26, by), [d, wide, width, by]);
  const uid = useId().replace(/[^a-zA-Z0-9]/g, ""), [way, setWay] = useState<number[]>([]), [playing, setPlaying] = useState(false), last = way.at(-1), now = last === undefined ? p.start : p.wires[last].to, name = (id: string) => p.stops.find((s) => s.id === id)?.label ?? id, next = p.wires.flatMap((e, i) => (e.from === now ? [{ ...e, i }] : [])), here = p.stops.find((s) => s.id === now);
  // the usual way first; off it, whatever leads on
  const usual = useMemo(() => { const k = p.main.indexOf(now), to = k >= 0 ? p.main[k + 1] : undefined; return next.find((e) => e.to === to) ?? (k >= 0 ? undefined : next.find((e) => e.to !== now)); }, [p, now, next]);
  const go = (i: number) => setWay((x) => [...x, i].slice(-40));
  useEffect(() => { if (!playing) return; const t = setTimeout(() => { if (usual && way.length < 30) go(usual.i); else setPlaying(false); }, usual ? 1500 : 200); return () => clearTimeout(t); }, [playing, usual, way.length]);
  const been = new Set(way.flatMap((i) => [p.wires[i].from, p.wires[i].to])), path = [p.start, ...way.map((i) => p.wires[i].to)], shown = path.slice(-5);
  return <figure className="dg-fig" data-look="orbit">
    <div className="dg-pane dw-orbit" ref={box} data-wide={wide ? "" : undefined}>
      <svg viewBox={`0 0 ${p.w} ${p.h}`} className="dg" style={{ width: p.w, maxWidth: "100%" }} role="group" aria-label={`${title ?? "State machine"}. ${inWords(d)}`}>
        <defs>{(["off", "on"] as const).map((k) => <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9Z" className={`dg-tip-${k}`} /></marker>)}</defs>
        <ellipse cx={p.ring.x} cy={p.ring.y} rx={p.ring.rx} ry={p.ring.ry} className="dw-circle" />
        {p.wires.map((e, i) => { const out = e.from === now; return <path key={i} d={e.path} className="dg-edge" data-out={out ? "" : undefined} markerEnd={`url(#${uid}-${out ? "on" : "off"})`} />; })}
        {last !== undefined && !bare && <Packet key={way.length} path={p.wires[last].path} />}
        {p.stops.map((s) => { const can = next.find((e) => e.to === s.id && s.id !== now); return <g key={s.id} className="dw-state" data-now={s.id === now ? "" : undefined} data-can={can ? "" : undefined} data-been={been.has(s.id) ? "" : undefined} onClick={can && !bare ? () => { setPlaying(false); go(can.i); } : undefined}>{s.id === now && <rect x={s.x - s.w / 2 - 6} y={s.y - s.h / 2 - 6} width={s.w + 12} height={s.h + 12} rx={Math.min(s.h / 2 + 6, 24)} className="dw-halo" />}<rect x={s.x - s.w / 2} y={s.y - s.h / 2} width={s.w} height={s.h} rx={Math.min(s.h / 2, 18)} className="dg-shape" />{s.final && <rect x={s.x - s.w / 2 + 3.5} y={s.y - s.h / 2 + 3.5} width={s.w - 7} height={s.h - 7} rx={Math.min(s.h / 2 - 3.5, 14.5)} className="dw-ring" />}<Words lines={s.lines} x={s.x} y={s.y - ((s.lines.length - 1) * 16) / 2 + 4.6} gap={16} /></g>; })}
      </svg>
      <div className="dw-panel">
        <div aria-live="polite"><small>Now in</small><h5>{here?.label}</h5></div>
        {next.length > 0 ? <div className="dw-next"><small>What can happen</small>{next.map((e) => <button key={e.i} type="button" tabIndex={bare ? -1 : 0} onClick={() => { setPlaying(false); go(e.i); }}><b>{e.label ? flatten(e.label) : "Next"}</b><span><ArrowRight size={13} aria-label="leads to" />{e.to === now ? "stays here" : name(e.to)}</span></button>)}{here?.final && <p>It can also end here.</p>}</div> : <p>{here?.final ? "This is where it ends." : "Nothing leads on from here."}</p>}
        {!bare && <><div className="dg-walk"><button type="button" onClick={() => { if (!playing && !usual) setWay([]); setPlaying(!playing); }}>{playing ? <Pause size={15} aria-hidden /> : <Play size={15} aria-hidden />}{playing ? "Pause" : "Run it"}</button><button type="button" disabled={!way.length} onClick={() => { setPlaying(false); setWay([]); }}><RotateCcw size={14} aria-hidden />Start again</button></div>
          <p className="dw-path"><span>Way so far:</span> {path.length > 5 && "… → "}{shown.map((id, i) => <span key={i}>{i > 0 && " → "}{name(id)}</span>)}</p></>}
      </div>
    </div>
    {title && <figcaption>{title}</figcaption>}
  </figure>;
}
