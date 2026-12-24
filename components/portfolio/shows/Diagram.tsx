"use client";
// A system design drawing in the portfolio's own colours. Point at a box to see what it talks to, or walk through the
// arrows one at a time. Read from Mermaid text (lib/portfolio/shows/mermaid.ts), so any README diagram works.
import { useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type RefObject } from "react";
import { inWords, parse, type Drawing, type Flow } from "@/lib/portfolio/shows/mermaid";
import { LINE, placeFlow, placeSequence, SMALL, type FlowPlan, type Measure, type Placed, type SeqPlan, wide } from "@/lib/portfolio/shows/layout";

/** The width there is for something, kept up to date. */
export function useWidth<E extends HTMLElement>() { const ref = useRef<E>(null), [w, setW] = useState(0); useEffect(() => { const el = ref.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); setW(el.clientWidth); return () => ro.disconnect(); }, []); return [ref, w] as const; }

/** Measures words in the font the drawing is shown in, once that font is there. */
function useMeasure(el: RefObject<HTMLElement | null>): Measure | undefined {
  const [by, setBy] = useState<Measure>();
  useEffect(() => {
    let on = true; const start = () => { const c = document.createElement("canvas").getContext("2d"), family = el.current && getComputedStyle(el.current).getPropertyValue("font-family"); if (!on || !c || !family) return; const seen = new Map<string, number>(); setBy(() => (s: string, px: number) => { let w = seen.get(s); if (w === undefined) { c.font = `600 100px ${family}`; seen.set(s, (w = c.measureText(s).width / 100)); } return w * px; }); };
    void document.fonts.ready.then(start); return () => { on = false; };
  }, [el]);
  return by;
}

const Lines = ({ lines, x, y, gap = LINE, anchor = "middle" }: { lines: string[]; x: number; y: number; gap?: number; anchor?: "middle" | "start" }) => <text x={x} y={y} textAnchor={anchor}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? gap : 0}>{l}</tspan>)}</text>;
const midY = (n: number, y: number, gap: number, px: number) => y - ((n - 1) * gap) / 2 + px * 0.35;

function Box({ n }: { n: Placed }) {
  const x = n.x - n.w / 2, y = n.y - n.h / 2;
  if (n.shape === "dot") return <circle cx={n.x} cy={n.y} r={8} className="dg-dot" />;
  if (n.shape === "end") return <><circle cx={n.x} cy={n.y} r={9} className="dg-shape" /><circle cx={n.x} cy={n.y} r={4.5} className="dg-dot" /></>;
  if (n.shape === "table") return <><rect x={x} y={y} width={n.w} height={n.h} rx={7} className="dg-shape" /><path d={`M${x} ${y + 32}H${x + n.w}`} className="dg-rule" /><text x={x + 13} y={y + 21} className="dg-name">{n.label}</text>{(n.fields ?? []).slice(0, 14).map((f, i) => <g key={i} className="dg-field"><text x={x + 13} y={y + 51 + i * 21}>{f[0]}{f[2] && <tspan className="dg-key" dx={6}>{f[2]}</tspan>}</text><text x={x + n.w - 13} y={y + 51 + i * 21} textAnchor="end" className="dg-type">{f[1]}</text></g>)}</>;
  const text = <Lines lines={n.lines} x={n.x} y={midY(n.lines.length, n.y + (n.shape === "store" ? 5 : 0), LINE, 13.5)} />;
  if (n.shape === "choice") { const c = Math.min(26, n.h / 2); return <><path d={`M${x + c} ${y}H${x + n.w - c}L${x + n.w} ${n.y}L${x + n.w - c} ${y + n.h}H${x + c}L${x} ${n.y}Z`} className="dg-shape dg-choice" />{text}</>; }
  if (n.shape === "store") { const r = 7; return <><path d={`M${x} ${y + r}a${n.w / 2} ${r} 0 0 1 ${n.w} 0V${y + n.h - r}a${n.w / 2} ${r} 0 0 1 ${-n.w} 0Z`} className="dg-shape" /><path d={`M${x} ${y + r}a${n.w / 2} ${r} 0 0 0 ${n.w} 0`} className="dg-rule" />{text}</>; }
  return <><rect x={x} y={y} width={n.w} height={n.h} rx={n.shape === "round" ? Math.min(n.h / 2, 20) : 7} className="dg-shape" />{text}</>;
}

const flat = (s: string) => s.replace(/\n/g, " ");
interface Marks { at: number | null; node: string | null }
function FlowPicture({ p, d, marks, pick, uid }: { p: FlowPlan; d: Flow; marks: Marks; pick?: (id: string | null) => void; uid: string }) {
  const lit = (i: number) => (marks.at !== null ? marks.at === i : marks.node !== null && (d.edges[i].from === marks.node || d.edges[i].to === marks.node)), some = marks.at !== null || marks.node !== null;
  const near = new Set(d.edges.flatMap((e, i) => (lit(i) ? [e.from, e.to] : []))); if (marks.node) near.add(marks.node);
  const key = (id: string) => (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick?.(marks.node === id ? null : id); } };
  return <g data-some={some ? "" : undefined}>
    {p.groups.map((g) => <g key={g.id} className="dg-group" data-depth={g.depth % 2}><rect x={g.x} y={g.y} width={g.w} height={g.h} rx={11} /><text x={g.x + 13} y={g.y + 17}>{flat(g.label)}</text></g>)}
    {p.edges.map((e, i) => <path key={i} d={e.path} className="dg-edge" data-on={lit(i) ? "" : undefined} data-dashed={e.dashed ? "" : undefined} markerEnd={e.plain ? undefined : `url(#${uid}-${lit(i) ? "on" : "off"})`} />)}
    {p.edges.map((e, i) => e.lines.length > 0 && e.lx !== undefined && <g key={i} className="dg-label" data-on={lit(i) ? "" : undefined}><rect x={e.lx - e.lw / 2} y={e.ly! - e.lh / 2} width={e.lw} height={e.lh} rx={4} /><Lines lines={e.lines} x={e.lx} y={midY(e.lines.length, e.ly!, SMALL, 12)} gap={SMALL} /></g>)}
    {p.nodes.map((n) => <g key={n.id} className="dg-node" data-on={near.has(n.id) ? "" : undefined} data-at={marks.node === n.id ? "" : undefined} {...(pick && n.shape !== "dot" && n.shape !== "end" ? { role: "button", tabIndex: 0, "aria-pressed": marks.node === n.id, "aria-label": flat(n.label), onClick: () => pick(marks.node === n.id ? null : n.id), onKeyDown: key(n.id) } : {})}><Box n={n} /></g>)}
  </g>;
}
function SequencePicture({ p, marks, uid, by }: { p: SeqPlan; marks: Marks; uid: string; by: Measure }) {
  return <g data-some={marks.at !== null ? "" : undefined}>
    {p.actors.map((a) => <path key={a.id} d={`M${a.x} ${p.head}V${p.h}`} className="dg-life" />)}
    {p.actors.map((a) => { const on = marks.at !== null && [p.steps[marks.at].x1, p.steps[marks.at].x2].includes(a.x); return <g key={a.id} className="dg-node" data-on={on ? "" : undefined}><rect x={a.x - a.w / 2} y={1} width={a.w} height={p.head - 2} rx={7} className="dg-shape" /><Lines lines={a.lines} x={a.x} y={midY(a.lines.length, p.head / 2, LINE, 13.5)} /></g>; })}
    {p.steps.map((s) => { const on = marks.at === s.i, dir = Math.sign(s.x2 - s.x1), mid = (s.x1 + s.x2) / 2; return <g key={s.i} className="dg-step" data-on={on ? "" : undefined}>
      {s.inside && <text x={12} y={s.iy! + 9} className="dg-inside">{s.inside}</text>}
      {s.note ? (() => { const w = Math.max(...s.lines.map((l) => by(l, 12))) + 22, h = s.lines.length * SMALL + 12; return <g className="dg-note"><rect x={mid - w / 2} y={s.ty - 12} width={w} height={h} rx={5} /><Lines lines={s.lines} x={mid} y={s.ty + 5} gap={SMALL} /></g>; })()
        : s.self ? <><path d={`M${s.x1} ${s.y - 6}h26v16h-20`} className="dg-edge" data-on={on ? "" : undefined} data-dashed={s.reply ? "" : undefined} markerEnd={`url(#${uid}-${on ? "on" : "off"})`} /><g className="dg-say"><Lines lines={s.lines} x={s.x1 + 34} y={s.ty + 6} gap={SMALL} anchor="start" /></g></>
        : <><path d={`M${s.x1} ${s.y}H${s.x2 - dir * 3}`} className="dg-edge" data-on={on ? "" : undefined} data-dashed={s.reply ? "" : undefined} markerEnd={`url(#${uid}-${on ? "on" : "off"})`} /><g className="dg-say"><Lines lines={s.lines} x={mid} y={s.ty + 4} gap={SMALL} /></g></>}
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

export function Diagram({ code, title }: { code: string; title?: string }) {
  const d = useMemo(() => parse(code), [code]), [box, width] = useWidth<HTMLDivElement>(), uid = useId().replace(/[^a-zA-Z0-9]/g, ""), by = useMeasure(box);
  const [marks, setMarks] = useState<Marks>({ at: null, node: null }), [big, setBig] = useState(false), [zoom, setZoom] = useState(1), full = useRef<HTMLDialogElement>(null), pane = useRef<HTMLDivElement>(null);
  // a wide drawing in a narrow place is laid out again from top to bottom, so its words stay readable
  const p = useMemo(() => { if (!d) return null; if (d.type === "sequence") return placeSequence(d, by); const a = placeFlow(d, d.dir, by); if (!width || a.w * 0.7 <= width - 42) return a; const b = placeFlow(d, d.dir === "LR" ? "TB" : "LR", by); return b.w < a.w * 0.94 ? b : a; }, [d, width, by]);
  const steps = d ? (d.type === "flow" ? d.edges.length : d.steps.length) : 0, names = useMemo(() => new Map(d?.type === "flow" ? d.nodes.map((n) => [n.id, flat(n.label)]) : d?.actors.map((a) => [a.id, flat(a.label)]) ?? []), [d]);
  // keep the arrow being walked in view when the drawing is wider or taller than its place
  useEffect(() => { if (marks.at === null) return; const el = pane.current?.querySelector<SVGGraphicsElement>("path.dg-edge[data-on]"), host = pane.current; if (!el || !host) return; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(), calm = matchMedia("(prefers-reduced-motion: reduce)").matches; host.scrollBy({ left: a.left + a.width / 2 - b.left - b.width / 2, top: a.top + a.height / 2 - b.top - b.height / 2, behavior: calm ? "auto" : "smooth" }); }, [marks.at, big]);
  useEffect(() => { const el = full.current; if (big && el && !el.open) el.showModal(); }, [big]);
  // a drawing that has to scroll opens on its first box, not on an empty corner
  useEffect(() => { const host = pane.current, first = p?.type === "flow" ? p.nodes.find((n) => !(d as Flow).edges.some((e) => e.to === n.id && e.from !== n.id)) ?? p.nodes[0] : null; if (!host || !p || !first || host.scrollWidth <= host.clientWidth + 1) return; host.scrollLeft = (first.x / p.w) * host.scrollWidth - host.clientWidth / 2; }, [p, d, width, big]);
  if (!d || !p) return <pre className="pv-code"><code>{code}</code></pre>;
  const go = (n: number) => setMarks({ at: (n + steps) % steps, node: null }), step = marks.at === null ? null : d.type === "flow" ? d.edges[marks.at] : d.steps[marks.at];
  const said = step ? <><b>{names.get(step.from)}{step.from !== step.to && <> <span aria-label="to">→</span> {names.get(step.to)}</>}</b>{step.label && <span>{flat(step.label)}</span>}</> : marks.node ? <><b>{names.get(marks.node)}</b><span>{about(d, marks.node)}</span></> : <span>{d.type === "flow" ? "Choose a box to see what it talks to, or walk through the arrows." : "Walk through it one message at a time."}</span>;
  // the pane's padding and edge are 42. A drawing that nearly fits is shrunk to fit; a wider one keeps readable words and scrolls
  const room = width - 42, whole = room / p.w, fit = width ? (whole >= 0.58 ? Math.min(1, whole) : 0.72) : 1;
  const view = (scale: number) => <svg viewBox={`0 0 ${p.w} ${p.h}`} width={p.w * scale} height={p.h * scale} className="dg" role="group" aria-label={`${title ?? "Diagram"}. ${inWords(d)}`}><Defs uid={`${uid}${big ? "b" : ""}`} />{p.type === "flow" ? <FlowPicture p={p} d={d as Flow} marks={marks} pick={(node) => setMarks({ at: null, node })} uid={`${uid}${big ? "b" : ""}`} /> : <SequencePicture p={p} by={by ?? wide} marks={marks} uid={`${uid}${big ? "b" : ""}`} />}</svg>;
  const bar = <div className="dg-bar"><div className="dg-walk">{marks.at === null ? <button type="button" onClick={() => go(0)}>Walk through it</button> : <><button type="button" aria-label="Previous step" onClick={() => go(marks.at! - 1)}>←</button><span className="dg-count">{marks.at + 1} of {steps}</span><button type="button" aria-label="Next step" onClick={() => go(marks.at! + 1)}>→</button><button type="button" onClick={() => setMarks({ at: null, node: null })}>Stop</button></>}</div><p aria-live="polite">{said}</p>{big ? <div className="dg-walk"><button type="button" aria-label="Smaller" onClick={() => setZoom((z) => Math.max(0.4, z / 1.25))}>−</button><button type="button" aria-label="Larger" onClick={() => setZoom((z) => Math.min(3, z * 1.25))}>+</button><button type="button" autoFocus onClick={() => full.current?.close()}>Close</button></div> : <button type="button" onClick={() => { setZoom(1); setBig(true); }}>Full size</button>}</div>;
  return (
    <figure className="dg-fig" ref={box as never}>
      {!big && <><div className="dg-pane" ref={pane} data-wide={p.w * fit > room + 1 ? "" : undefined} tabIndex={p.w * fit > room + 1 ? 0 : undefined}>{view(fit)}</div>{bar}</>}
      {title && <figcaption>{title}</figcaption>}
      {big && <dialog ref={full} className="dg-full" aria-label={title ?? "Diagram, full size"} onClose={(e) => { e.stopPropagation(); setBig(false); }} style={{ "--w": p.w } as CSSProperties}><div className="dg-pane" ref={pane}>{view(zoom)}</div>{bar}</dialog>}
    </figure>
  );
}
