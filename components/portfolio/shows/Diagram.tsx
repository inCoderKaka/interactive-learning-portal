"use client";
// A drawing from a design page, in the portfolio's own colours and in the look its owner chose (lib/portfolio/shows/drawings.ts).
// Read from Mermaid text (lib/portfolio/shows/mermaid.ts), so any README diagram works. The looks that are one picture are
// framed here: point at a box to see what it talks to, walk through the arrows one at a time, or open it full size. The
// others (Stage, Trace, Orbit, Focus) bring their own place and controls.
import { useContext, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from "react";
import { inWords, parse, type Drawing, type Flow } from "@/lib/portfolio/shows/mermaid";
import { flatten, kindOf, mainPath, roleOf, statesOf, unfit, type DrawingLook } from "@/lib/portfolio/shows/drawings";
import { LINE, placeFlow, placeSequence, SMALL, type FlowPlan, type Measure, type Placed, type SeqPlan, wide } from "@/lib/portfolio/shows/layout";
import { placeKeys, placeLayers, placeTiles, placeTransit, type KeysPlan, type LayersPlan, type TilesPlan, type TransitPlan } from "@/lib/portfolio/shows/plans";
import { Stage, Trace } from "./draw/Calls";
import { LooksCtx } from "./draw/ctx";
import { Focus } from "./draw/Focus";
import { Orbit } from "./draw/Orbit";
import { Arrive, Keys, Layers, Tiles, Transit, type Marks } from "./draw/Pictures";
import { At, hue, ROLE_HUE } from "./draw/roles";
import { Bar, Packet, useArrival, useMeasure, useWalk, useWidth } from "./draw/walk";
import "./draw/drawings.css";
export { useWidth };

/** room for an icon in the Signal look */
const ICON = 38;
const Lines = ({ lines, x, y, gap = LINE, anchor = "middle" }: { lines: string[]; x: number; y: number; gap?: number; anchor?: "middle" | "start" }) => <text x={x} y={y} textAnchor={anchor}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? gap : 0}>{l}</tspan>)}</text>;
const midY = (n: number, y: number, gap: number, px: number) => y - ((n - 1) * gap) / 2 + px * 0.35;

function Box({ n, icon }: { n: Placed; icon?: boolean }) {
  const x = n.x - n.w / 2, y = n.y - n.h / 2;
  if (n.shape === "dot") return <circle cx={n.x} cy={n.y} r={8} className="dg-dot" />;
  if (n.shape === "end") return <><circle cx={n.x} cy={n.y} r={9} className="dg-shape" /><circle cx={n.x} cy={n.y} r={4.5} className="dg-dot" /></>;
  if (n.shape === "table") return <><rect x={x} y={y} width={n.w} height={n.h} rx={7} className="dg-shape" /><path d={`M${x} ${y + 32}H${x + n.w}`} className="dg-rule" /><text x={x + 13} y={y + 21} className="dg-name">{n.label}</text>{(n.fields ?? []).slice(0, 14).map((f, i) => <g key={i} className="dg-field"><text x={x + 13} y={y + 51 + i * 21}>{f[0]}{f[2] && <tspan className="dg-key" dx={6}>{f[2]}</tspan>}</text><text x={x + n.w - 13} y={y + 51 + i * 21} textAnchor="end" className="dg-type">{f[1]}</text></g>)}</>;
  if (icon && n.shape !== "choice") { const r = roleOf(n); return <g style={{ "--c": hue(ROLE_HUE[r]) } as CSSProperties}><rect x={x} y={y} width={n.w} height={n.h} rx={10} className="dg-shape" /><path d={`M${x + 12} ${y + 0.6}H${x + n.w - 12}`} className="dw-shine" /><rect x={x + 9} y={n.y - 14} width={28} height={28} rx={7} className="dw-badge" /><At role={r} x={x + 23} y={n.y} size={16} /><Lines lines={n.lines} x={x + 47} y={midY(n.lines.length, n.y, LINE, 13.5)} anchor="start" /></g>; }
  const text = <Lines lines={n.lines} x={n.x} y={midY(n.lines.length, n.y + (n.shape === "store" ? 5 : 0), LINE, 13.5)} />;
  if (n.shape === "choice") { const c = Math.min(26, n.h / 2); return <><path d={`M${x + c} ${y}H${x + n.w - c}L${x + n.w} ${n.y}L${x + n.w - c} ${y + n.h}H${x + c}L${x} ${n.y}Z`} className="dg-shape dg-choice" />{text}</>; }
  if (n.shape === "store") { const r = 7; return <><path d={`M${x} ${y + r}a${n.w / 2} ${r} 0 0 1 ${n.w} 0V${y + n.h - r}a${n.w / 2} ${r} 0 0 1 ${-n.w} 0Z`} className="dg-shape" /><path d={`M${x} ${y + r}a${n.w / 2} ${r} 0 0 0 ${n.w} 0`} className="dg-rule" />{text}</>; }
  return <><rect x={x} y={y} width={n.w} height={n.h} rx={n.shape === "round" ? Math.min(n.h / 2, 20) : 7} className="dg-shape" />{text}</>;
}

const flat = flatten;
function FlowPicture({ p, d, marks, pick, uid, icon, intro }: { p: FlowPlan; d: Flow; marks: Marks; pick?: (id: string | null) => void; uid: string; icon?: boolean; intro?: boolean }) {
  const lit = (i: number) => (marks.at !== null ? marks.at === i : marks.node !== null && (d.edges[i].from === marks.node || d.edges[i].to === marks.node)), some = marks.at !== null || marks.node !== null;
  const near = new Set(d.edges.flatMap((e, i) => (lit(i) ? [e.from, e.to] : []))); if (marks.node) near.add(marks.node);
  const key = (id: string) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick?.(marks.node === id ? null : id); } };
  return <g data-some={some ? "" : undefined}>
    {p.groups.map((g) => <g key={g.id} className="dg-group" data-depth={g.depth % 2}><rect x={g.x} y={g.y} width={g.w} height={g.h} rx={11} /><text x={g.x + 13} y={g.y + 17}>{flat(g.label)}</text></g>)}
    {p.edges.map((e, i) => <path key={i} d={e.path} className="dg-edge" data-on={lit(i) ? "" : undefined} data-dashed={e.dashed ? "" : undefined} markerEnd={e.plain ? undefined : `url(#${uid}-${lit(i) ? "on" : "off"})`} />)}
    <Arrive paths={p.edges} on={intro} />{marks.at !== null && p.edges[marks.at] && <Packet key={marks.at} path={p.edges[marks.at].path} />}
    {p.edges.map((e, i) => e.lines.length > 0 && e.lx !== undefined && <g key={i} className="dg-label" data-on={lit(i) ? "" : undefined}><rect x={e.lx - e.lw / 2} y={e.ly! - e.lh / 2} width={e.lw} height={e.lh} rx={4} /><Lines lines={e.lines} x={e.lx} y={midY(e.lines.length, e.ly!, SMALL, 12)} gap={SMALL} /></g>)}
    {p.nodes.map((n) => <g key={n.id} className="dg-node" data-on={near.has(n.id) ? "" : undefined} data-at={marks.node === n.id ? "" : undefined} {...(pick && n.shape !== "dot" && n.shape !== "end" ? { role: "button", tabIndex: 0, "aria-pressed": marks.node === n.id, "aria-label": flat(n.label), onClick: () => pick(marks.node === n.id ? null : n.id), onKeyDown: key(n.id) } : {})}><Box n={n} icon={icon} /></g>)}
  </g>;
}
function SequencePicture({ p, marks, uid, by, icon }: { p: SeqPlan; marks: Marks; uid: string; by: Measure; icon?: boolean }) {
  let n = 0;
  return <g data-some={marks.at !== null ? "" : undefined}>
    {p.actors.map((a) => <path key={a.id} d={`M${a.x} ${p.head}V${p.h}`} className="dg-life" />)}
    {p.actors.map((a) => { const on = marks.at !== null && [p.steps[marks.at].x1, p.steps[marks.at].x2].includes(a.x); return <g key={a.id} className="dg-node" data-on={on ? "" : undefined}><rect x={a.x - a.w / 2} y={1} width={a.w} height={p.head - 2} rx={7} className="dg-shape" />{icon ? (() => { const r = roleOf({ label: a.lines.join(" ") }); return <g style={{ "--c": hue(ROLE_HUE[r]) } as CSSProperties}><At role={r} x={a.x - a.w / 2 + 19} y={p.head / 2} size={16} /><Lines lines={a.lines} x={a.x + 12} y={midY(a.lines.length, p.head / 2, LINE, 13.5)} /></g>; })() : <Lines lines={a.lines} x={a.x} y={midY(a.lines.length, p.head / 2, LINE, 13.5)} />}</g>; })}
    {p.steps.map((s) => { const on = marks.at === s.i, dir = Math.sign(s.x2 - s.x1), mid = (s.x1 + s.x2) / 2, no = s.note ? 0 : ++n; return <g key={s.i} className="dg-step" data-on={on ? "" : undefined}>
      {s.inside && <text x={12} y={s.iy! + 9} className="dg-inside">{s.inside}</text>}
      {s.note ? (() => { const w = Math.max(...s.lines.map((l) => by(l, 12))) + 22, h = s.lines.length * SMALL + 12; return <g className="dg-note"><rect x={mid - w / 2} y={s.ty - 12} width={w} height={h} rx={5} /><Lines lines={s.lines} x={mid} y={s.ty + 5} gap={SMALL} /></g>; })()
        : s.self ? <><path d={`M${s.x1} ${s.y - 6}h26v16h-20`} className="dg-edge" data-on={on ? "" : undefined} data-dashed={s.reply ? "" : undefined} markerEnd={`url(#${uid}-${on ? "on" : "off"})`} /><g className="dg-say"><Lines lines={s.lines} x={s.x1 + 34} y={s.ty + 6} gap={SMALL} anchor="start" /></g></>
        : <><path d={`M${s.x1} ${s.y}H${s.x2 - dir * 3}`} className="dg-edge" data-on={on ? "" : undefined} data-dashed={s.reply ? "" : undefined} markerEnd={`url(#${uid}-${on ? "on" : "off"})`} /><g className="dg-say"><Lines lines={s.lines} x={mid} y={s.ty + 9} gap={SMALL} /></g>{on && <Packet key={`p${s.i}`} path={`M${s.x1} ${s.y}H${s.x2}`} reply={s.reply} />}</>}
      {icon && !s.note && <g className="dw-no"><circle cx={s.x1} cy={s.self ? s.y - 6 : s.y} r={9} /><text x={s.x1} y={(s.self ? s.y - 6 : s.y) + 3.6} textAnchor="middle">{no}</text></g>}
    </g>; })}
  </g>;
}

const Defs = ({ uid }: { uid: string }) => <defs>{(["off", "on"] as const).map((k) => <marker key={k} id={`${uid}-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="8" markerHeight="8" markerUnits="userSpaceOnUse" orient="auto-start-reverse"><path d="M1 1L9 5L1 9Z" className={`dg-tip-${k}`} /></marker>)}</defs>;

/** Drawn small and without words, for a project's preview strip. */
export function MiniDiagram({ code }: { code: string }) {
  const p = useMemo(() => { const d = parse(code); return d && (d.type === "flow" ? placeFlow(d) : placeSequence(d)); }, [code]); if (!p) return null;
  // a very tall or wide drawing shows its first part instead of shrinking to threads
  const w = Math.min(p.w, Math.max(p.h * 3, 460), 1150), h = Math.min(p.h, Math.max(w * 0.6, 300)), pad = w * 0.05;
  return <svg viewBox={`${-pad} ${-pad} ${w + pad * 2} ${h + pad * 2}`} preserveAspectRatio={p.h > h ? "xMidYMin slice" : "xMidYMid meet"} className="dg dg-mini" aria-hidden>{p.type === "flow" ? <>{p.groups.map((g) => <g key={g.id} className="dg-group" data-depth={g.depth % 2}><rect x={g.x} y={g.y} width={g.w} height={g.h} rx={11} /></g>)}{p.edges.map((e, i) => <path key={i} d={e.path} className="dg-edge" />)}{p.nodes.map((n, i) => <g key={n.id} className="dg-node" data-lead={i % 5 === 0 ? "" : undefined}><Box n={{ ...n, lines: [], fields: [], label: "" }} />{n.lines.slice(0, 2).map((l, k) => <rect key={k} className="dg-ink" x={n.x - Math.min(n.w * 0.36, l.length * 3)} y={n.y - 5 + k * 13 - (Math.min(2, n.lines.length) - 1) * 6} width={Math.min(n.w * 0.72, l.length * 6)} height={6} rx={3} />)}</g>)}</> : <>{p.actors.map((a, i) => <g key={a.id} className="dg-node" data-lead={i ? undefined : ""}><path d={`M${a.x} ${p.head}V${p.h}`} className="dg-life" /><rect x={a.x - a.w / 2} y={1} width={a.w} height={p.head - 2} rx={7} className="dg-shape" /><rect className="dg-ink" x={a.x - a.w * 0.3} y={p.head / 2 - 3} width={a.w * 0.6} height={6} rx={3} /></g>)}{p.steps.filter((s) => !s.note && !s.self).map((s) => <path key={s.i} d={`M${s.x1} ${s.y}H${s.x2}`} className="dg-edge" data-dashed={s.reply ? "" : undefined} />)}</>}</svg>;
}

const about = (d: Drawing, id: string): string => { if (d.type !== "flow") return ""; const n = new Map(d.nodes.map((x) => [x.id, flat(x.label)])), say = (es: typeof d.edges, k: "from" | "to") => [...new Set(es.map((e) => `${n.get(e[k])}${e.label ? ` (${flat(e.label)})` : ""}`))].join(", "), ins = d.edges.filter((e) => e.to === id), outs = d.edges.filter((e) => e.from === id); return [ins.length ? `Comes from ${say(ins, "from")}.` : "", outs.length ? `Goes to ${say(outs, "to")}.` : ""].filter(Boolean).join(" "); };


type Plan = FlowPlan | SeqPlan | TilesPlan | LayersPlan | TransitPlan | KeysPlan;
/** where the first box stands, across: a drawing that has to scroll opens there and not on an empty corner */
function firstX(p: Plan, d: Drawing): number | undefined {
  if (d.type !== "flow") return undefined; const id = d.what === "states" ? statesOf(d).start : mainPath(d.nodes, d.edges)[0];
  return p.type === "flow" ? (p.nodes.find((n) => !d.edges.some((e) => e.to === n.id && e.from !== n.id)) ?? p.nodes[0])?.x : p.type === "tiles" ? p.tiles.find((t) => t.id === id)?.x : p.type === "transit" ? p.stops.find((t) => t.id === id)?.x : undefined;
}

/** The looks that are one picture. */
function Sheet({ d, look, title, bare }: { d: Drawing; look: DrawingLook; title?: string; bare?: boolean }) {
  const [box, width] = useWidth<HTMLDivElement>(), uid = useId().replace(/[^a-zA-Z0-9]/g, ""), by = useMeasure(box), pane = useRef<HTMLDivElement>(null), full = useRef<HTMLDialogElement>(null);
  const [node, setNode] = useState<string | null>(null), [big, setBig] = useState(false), [zoom, setZoom] = useState(1), icon = look === "signal", intro = useArrival(box, bare || look === "plain" || d.type === "sequence");
  // a wide drawing in a narrow place is laid out again from top to bottom, so its words stay readable
  const p = useMemo((): Plan => {
    if (d.type === "sequence") return placeSequence(d, by, icon ? 28 : 0); if (look === "tiles") return placeTiles(d, by); if (look === "layers") return placeLayers(d, width ? width - 42 : 0, by); if (look === "keys") return placeKeys(d, by);
    if (look === "transit") { const a = placeTransit(d, false, by); return !width || a.w * 0.8 <= width - 42 ? a : placeTransit(d, true, by); }
    const pad = icon && d.what === undefined ? ICON : 0, a = placeFlow(d, d.dir, by, pad); if (!width) return a;
    // tall and thin, with room to lie down
    if (icon && a.h > 600) { const b = placeFlow(d, d.dir === "LR" ? "TB" : "LR", by, pad); if (b.w * 0.75 <= width - 42 && b.h < a.h * 0.8) return b; }
    if (a.w * 0.7 <= width - 42) return a; const b = placeFlow(d, d.dir === "LR" ? "TB" : "LR", by, pad); return b.w < a.w * 0.94 ? b : a;
  }, [d, look, icon, width, by]);
  const walked = useMemo(() => (d.type === "sequence" ? d.steps : p.type === "transit" ? p.wires : d.edges), [d, p]), steps = walked.length, names = useMemo(() => new Map(d.type === "flow" ? d.nodes.map((n) => [n.id, flat(n.label)]) : d.actors.map((a) => [a.id, flat(a.label)])), [d]);
  const w = useWalk(steps, (i) => walked[i]?.label ?? ""), at = w.at !== null && w.at < steps ? w.at : null, marks: Marks = { at, node: at === null ? node : null }, pick = bare ? undefined : (n: string | null) => { w.stop(); setNode(n); };
  // keep the arrow being walked in view when the drawing is wider or taller than its place
  useEffect(() => { if (at === null) return; const host = pane.current, el = host?.querySelector<SVGGraphicsElement>("path.dg-edge[data-on]"); if (!el || !host || (host.scrollWidth <= host.clientWidth + 1 && host.scrollHeight <= host.clientHeight + 1)) return; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; host.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, top: a.top + a.height / 2 - b.top - b.height / 2, behavior: calm ? "auto" : "smooth" }); }, [at, big]);
  useEffect(() => { const el = full.current; if (big && el && !el.open) el.showModal(); }, [big]);
  useEffect(() => { const host = pane.current, x = firstX(p, d); if (!host || x === undefined || host.scrollWidth <= host.clientWidth + 1) return; host.scrollLeft = (x / p.w) * host.scrollWidth - host.clientWidth / 2; }, [p, d, width, big]);
  const step = at === null ? null : walked[at], said = step ? <><b>{names.get(step.from)}{step.from !== step.to && <> <span aria-label="to">→</span> {names.get(step.to)}</>}</b>{step.label && <span>{flat(step.label)}</span>}</> : marks.node ? <><b>{names.get(marks.node)}</b><span>{about(d, marks.node)}</span></> : <span>{d.type === "sequence" ? "Walk through it one message at a time." : `Choose a ${d.what === "states" ? "state" : d.what === "data" ? "table" : "box"} to see what it ${d.what === "states" ? "leads to" : d.what === "data" ? "is tied to" : "talks to"}, or walk through the ${d.what === "data" ? "lines" : "arrows"}.`}</span>;
  // the pane's padding and edge are 42. A drawing that nearly fits is shrunk to fit; a wider one keeps readable words and scrolls
  const room = width - 42, whole = room / p.w, fit = width ? (whole >= (look === "plain" ? 0.58 : 0.66) ? Math.min(1, whole) : 0.72) : 1;
  // a little smaller, when that shows all of a tall one at once
  const high = look !== "plain" && width ? (Math.min(innerHeight * 0.68, 720) - 42) / p.h : 1, scale = high < fit && high >= 0.68 ? high : fit;
  const view = (k: number) => { const u = `${uid}${big ? "b" : ""}`, all = { marks, pick, uid: u, intro: intro && !big }; return <svg viewBox={`0 0 ${p.w} ${bare ? Math.min(p.h, p.w * 0.95) : p.h}`} {...(bare ? { width: "100%", height: "100%" } : { width: p.w * k, height: p.h * k })} className="dg" role="group" aria-label={`${title ?? "Diagram"}. ${inWords(d)}`}><Defs uid={u} />{p.type === "flow" ? <FlowPicture p={p} d={d as Flow} icon={icon && (d as Flow).what === undefined} {...all} /> : p.type === "sequence" ? <SequencePicture p={p} by={by ?? wide} icon={icon} marks={marks} uid={u} /> : p.type === "tiles" ? <Tiles p={p} {...all} /> : p.type === "layers" ? <Layers p={p} edges={(d as Flow).edges} {...all} /> : p.type === "transit" ? <Transit p={p} {...all} /> : <Keys p={p} {...all} />}</svg>; };
  const bar = <Bar w={{ ...w, at, go: (n) => { setNode(null); w.go(n); }, play: () => { setNode(null); w.play(); } }} steps={steps} said={said} end={big ? <div className="dg-walk"><button type="button" aria-label="Smaller" onClick={() => setZoom((z) => Math.max(0.4, z / 1.25))}>−</button><button type="button" aria-label="Larger" onClick={() => setZoom((z) => Math.min(3, z * 1.25))}>+</button><button type="button" autoFocus onClick={() => full.current?.close()}>Close</button></div> : <button type="button" onClick={() => { setZoom(1); setBig(true); }}>Full size</button>} />;
  if (bare) return <div className="dg-fig" ref={box}><div className="dg-pane" data-look={look}>{view(1)}</div></div>;
  return (
    <figure className="dg-fig" ref={box as never}>
      {!big && <><div className="dg-pane" data-look={look} ref={pane} data-wide={p.w * scale > room + 1 ? "" : undefined} tabIndex={p.w * scale > room + 1 || (width && p.h * scale > innerHeight * 0.68 - 40) ? 0 : undefined}>{view(scale)}</div>{bar}</>}
      {title && <figcaption>{title}</figcaption>}
      {big && <dialog ref={full} className="dg-full" aria-label={title ?? "Diagram, full size"} onClose={(e) => { e.stopPropagation(); setBig(false); }} style={{ "--w": p.w } as CSSProperties}><div className="dg-pane" data-look={look} ref={pane}>{view(zoom)}</div>{bar}</dialog>}
    </figure>
  );
}

/** look: shown in this one whatever the owner chose (the pickers). bare: a small still picture */
export function Diagram({ code, title, look, bare }: { code: string; title?: string; look?: DrawingLook; bare?: boolean }) {
  const d = useMemo(() => parse(code), [code]), chosen = useContext(LooksCtx); if (!d) return <pre className="pv-code"><code>{code}</code></pre>;
  const kind = kindOf(d), want = look ?? chosen[kind] ?? "plain", l = unfit(d, want) ? "plain" : want;
  if (l === "stage" && d.type === "sequence") return <Stage d={d} title={title} bare={bare} />; if (l === "trace" && d.type === "sequence") return <Trace d={d} title={title} bare={bare} />;
  if (l === "orbit" && d.type === "flow") return <Orbit d={d} title={title} bare={bare} />; if (l === "focus" && d.type === "flow") return <Focus d={d} title={title} bare={bare} />;
  return <Sheet d={d} look={l} title={title} bare={bare} />;
}
