"use client";
// The looks drawn as one picture that can be zoomed: Tiles, Layers, Transit and Keys. Diagram.tsx puts the frame, the
// controls and the full-size view around them. Each takes what is marked (a step or a box) and lights it.
import type { KeyboardEvent, ReactNode } from "react";
import { HEAD, ISO, ROW, TILE, type KeysPlan, type Label, type LayersPlan, type Sheet, type Tile, type TilesPlan, type TransitPlan } from "@/lib/portfolio/shows/plans";
import { At, hue, ROLE_HUE } from "./roles";
import { Packet } from "./walk";

export interface Marks { at: number | null; node: string | null }
export interface Pic<T> { p: T; marks: Marks; pick?: (id: string | null) => void; uid: string; /** the first moment on screen */ intro?: boolean }
interface End { from: string; to: string }

/** which lines and boxes are lit, from the step being walked or the box being looked at */
export function lights(marks: Marks, edges: End[]) {
  const lit = (i: number) => (marks.at !== null ? marks.at === i : marks.node !== null && (edges[i].from === marks.node || edges[i].to === marks.node)), near = new Set(edges.flatMap((e, i) => (lit(i) ? [e.from, e.to] : []))); if (marks.node) near.add(marks.node);
  return { lit, near, some: marks.at !== null || marks.node !== null };
}
/** what makes a box in a picture behave like a button */
export const press = (id: string, label: string, marks: Marks, pick?: (id: string | null) => void) => (pick ? { role: "button", tabIndex: 0, "aria-pressed": marks.node === id, "aria-label": label, onClick: () => pick(marks.node === id ? null : id), onKeyDown: (e: KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(marks.node === id ? null : id); } } } : {});
export const Words = ({ lines, x, y, gap, anchor = "middle", className }: { lines: string[]; x: number; y: number; gap: number; anchor?: "middle" | "start" | "end"; className?: string }) => <text x={x} y={y} textAnchor={anchor} className={className}>{lines.map((l, i) => <tspan key={i} x={x} dy={i ? gap : 0}>{l}</tspan>)}</text>;
/** every line's light, one after another, when a drawing arrives */
export const Arrive = ({ paths, on }: { paths: { path: string }[]; on?: boolean }) => (on ? <g>{paths.slice(0, 24).map((e, i) => <Packet key={i} path={e.path} after={0.25 + (i * 2.2) / Math.min(24, paths.length)} />)}</g> : null);
const Said = ({ l, on }: { l: Label; on: boolean }) => <g className="dg-label" data-on={on ? "" : undefined}><rect x={l.x} y={l.y} width={l.w} height={l.h} rx={l.h > 24 ? 7 : l.h / 2} /><Words lines={l.lines} x={l.x + l.w / 2} y={l.y + 15} gap={15} /></g>;

// ---- Tiles
const M = `${ISO.x} ${ISO.y} ${-ISO.x} ${ISO.y}`, A = TILE.half, R = TILE.round, EDGE = (2 * (A - R) + R * Math.SQRT2) * ISO.x;
const Face = ({ y = 0, className }: { y?: number; className: string }) => <rect transform={`matrix(${M} 0 ${y})`} x={-A} y={-A} width={A * 2} height={A * 2} rx={R} className={className} />;
/** a block: its foot, the wall between foot and top, and the top */
function Block({ tall, id }: { tall: number; id: string }) { return <><g fill={`url(#${id})`}><Face className="dw-wall" /><rect x={-EDGE} y={-tall} width={EDGE * 2} height={tall} className="dw-wall" /></g><Face y={-tall} className="dw-top" /></>; }
/** a store: three discs */
const Discs = ({ id }: { id: string }) => <>{[0, 1, 2].map((i) => { const y = -i * 10; return <g key={i}><path d={`M-31 ${y - 7}v7a31 16.5 0 0 0 62 0v-7`} fill={`url(#${id})`} className="dw-wall dw-line" /><ellipse cx={0} cy={y - 7} rx={31} ry={16.5} className="dw-top" /></g>; })}</>;
/** a queue: a tray of cards waiting their turn */
const Tray = ({ id }: { id: string }) => <><Block tall={6} id={id} />{[-15, -5, 5, 15].map((k) => { const x = k * ISO.x, y = -6 + k * ISO.y; return <path key={k} d={`M${x + 13} ${y - 7.5 + 2}l-26 15v-17l26 -15z`} className="dw-card" />; })}</>;
function Solid({ t, id }: { t: Tile; id: string }) {
  const flat = (y: number, size: number) => <g transform={`matrix(${M} 0 ${y})`}><At role={t.role} x={0} y={0} size={size} /></g>;
  if (t.role === "store") return <Discs id={id} />; if (t.role === "queue") return <Tray id={id} />;
  return <><Block tall={TILE.tall} id={id} />{flat(-TILE.tall, 27)}</>;
}
export function Tiles({ p, marks, pick, uid, intro }: Pic<TilesPlan>) {
  const { lit, near, some } = lights(marks, p.wires), roles = [...new Set(p.tiles.map((t) => t.role))];
  return <g data-some={some ? "" : undefined} className="dw-tiles">
    <defs>{roles.map((r) => <linearGradient key={r} id={`${uid}-w-${r}`} x1={-EDGE} x2={EDGE} y1="0" y2="0" gradientUnits="userSpaceOnUse" style={{ "--c": hue(ROLE_HUE[r]) } as never}><stop offset="0" className="dw-w1" /><stop offset=".47" className="dw-w1" /><stop offset=".53" className="dw-w2" /><stop offset="1" className="dw-w2" /></linearGradient>)}<radialGradient id={`${uid}-fade`}><stop offset=".35" stopColor="#fff" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient><mask id={`${uid}-m`} maskUnits="userSpaceOnUse" x={-p.w * 0.1} y={-p.h * 0.1} width={p.w * 1.2} height={p.h * 1.2}><ellipse cx={p.w / 2} cy={p.h / 2} rx={p.w * 0.62} ry={p.h * 0.66} fill={`url(#${uid}-fade)`} /></mask></defs>
    <path d={p.floor.join("")} className="dw-floor" mask={`url(#${uid}-m)`} />
    {p.rooms.map((r) => <g key={r.id} className="dw-room"><path d={r.path} /></g>)}
    {p.wires.map((e, i) => <path key={i} d={e.path} className="dg-edge" data-on={lit(i) ? "" : undefined} data-dashed={e.dashed ? "" : undefined} markerEnd={e.plain ? undefined : `url(#${uid}-${lit(i) ? "on" : "off"})`} />)}
    <Arrive paths={p.wires} on={intro} />{marks.at !== null && p.wires[marks.at] && <Packet key={marks.at} path={p.wires[marks.at].path} />}
    {p.tiles.map((t) => <g key={t.id} className="dg-node dw-tile" data-on={near.has(t.id) ? "" : undefined} data-at={marks.node === t.id ? "" : undefined} style={{ "--c": hue(ROLE_HUE[t.role]) } as never} {...press(t.id, t.label, marks, pick)}>
      <g transform={`translate(${t.x} ${t.y})`}><ellipse cx={0} cy={6} rx={46} ry={25} className="dw-shade" /><g className="dw-solid"><Solid t={t} id={`${uid}-w-${t.role}`} /></g></g>
    </g>)}
    {/* the names go over every block, so that none stands in front of one */}
    {p.tiles.map((t) => <g key={t.id} className="dg-node dw-tag" aria-hidden data-on={near.has(t.id) ? "" : undefined} data-at={marks.node === t.id ? "" : undefined} onClick={pick && (() => pick(marks.node === t.id ? null : t.id))}>
      <rect x={t.pill.x} y={t.pill.y} width={t.pill.w} height={t.pill.h} rx={t.lines.length > 1 ? 9 : t.pill.h / 2} className="dw-pill" /><Words lines={t.lines} x={t.x} y={t.pill.y + 17} gap={16} className="dw-name" />{t.under && <text x={t.x} y={t.pill.y + t.pill.h + 13} textAnchor="middle" className="dw-under">{t.under}</text>}
    </g>)}
    {p.rooms.map((r) => <g key={r.id} className="dw-sign"><rect x={r.tag.x} y={r.tag.y} width={r.tag.w} height={r.tag.h} rx={6} /><text x={r.tag.x + r.tag.w / 2} y={r.tag.y + 15.5} textAnchor="middle">{r.label}</text></g>)}
    {p.wires.map((e, i) => e.label_ && <Said key={i} l={e.label_} on={lit(i)} />)}
  </g>;
}

// ---- Transit
export function Transit({ p, marks, pick, uid, intro }: Pic<TransitPlan>) {
  const { lit, near, some } = lights(marks, p.wires), order = p.wires.map((_, i) => i).sort((a, b) => Number(p.wires[a].main) - Number(p.wires[b].main));
  return <g data-some={some ? "" : undefined} className="dw-transit">
    <defs><marker id={`${uid}-big`} viewBox="0 0 10 10" refX="3.2" refY="5" markerWidth="15" markerHeight="15" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 .8L9 5L1 9.2Z" className="dg-tip-on" /></marker></defs>
    {order.map((i) => { const e = p.wires[i]; return <path key={i} d={e.path} className="dg-edge" data-main={e.main ? "" : undefined} data-on={lit(i) ? "" : undefined} markerEnd={`url(#${uid}-${e.main ? "big" : lit(i) ? "on" : "off"})`} />; })}
    <Arrive paths={p.wires.filter((e) => e.main)} on={intro} />{marks.at !== null && <Packet key={marks.at} path={p.wires[marks.at].path} />}
    {p.wires.map((e, i) => e.label_ && <Said key={i} l={e.label_} on={lit(i)} />)}
    {p.stops.map((s) => <g key={s.id} className="dg-node dw-stop" data-main={s.main >= 0 ? "" : undefined} data-final={s.final ? "" : undefined} data-on={near.has(s.id) ? "" : undefined} data-at={marks.node === s.id ? "" : undefined} {...press(s.id, `${s.label}${s.start ? ", where it starts" : ""}${s.final ? ", where it can end" : ""}`, marks, pick)}>
      <rect x={s.x - s.w / 2} y={s.y - s.h / 2} width={s.w} height={s.h} rx={Math.min(s.h / 2, 18)} className="dg-shape" />{s.final && <rect x={s.x - s.w / 2 + 4} y={s.y - s.h / 2 + 4} width={s.w - 8} height={s.h - 8} rx={Math.min(s.h / 2 - 4, 14)} className="dw-ring" />}{s.start && <circle cx={s.x - s.w / 2} cy={s.y} r={5.5} className="dw-begin" />}
      <Words lines={s.lines} x={s.x} y={s.y - ((s.lines.length - 1) * 17) / 2 + 4.8} gap={17} />
    </g>)}
  </g>;
}

// ---- Layers
export function Layers({ p, marks, pick, uid, intro, edges }: Pic<LayersPlan> & { edges: End[] }) {
  const { lit, near, some } = lights(marks, edges), draw: ReactNode[] = [];
  // from the ground up, so that each floor covers the beams that pass behind it
  for (let k = p.floors.length - 1; k >= 0; k--) {
    const f = p.floors[k], here = f.chips.some((c) => near.has(c.id));
    draw.push(<g key={f.id} className="dw-plate" data-on={here ? "" : undefined}><path d={f.plate} transform="translate(0 8)" className="dw-plate-foot" /><path d={f.plate} className="dw-plate-top" /><path d={f.edge} className="dw-plate-edge" /></g>);
    draw.push(<g key={`${f.id}b`}>{p.beams.filter((b) => Math.max(b.from, b.to) === k).map((b) => <path key={b.i} d={b.path} className="dg-edge" data-dashed={(edges[b.i] as { dashed?: boolean }).dashed ? "" : undefined} data-on={lit(b.i) ? "" : undefined} markerEnd={`url(#${uid}-${lit(b.i) ? "on" : "off"})`} />)}</g>);
    draw.push(<g key={`${f.id}c`}>{f.chips.map((c) => <g key={c.id} className="dg-node dw-chip" style={{ "--c": hue(ROLE_HUE[c.role]) } as never} data-on={near.has(c.id) ? "" : undefined} data-at={marks.node === c.id ? "" : undefined} onClick={pick && (() => pick(marks.node === c.id ? null : c.id))}><rect x={c.x - 14} y={c.y - 14} width={28} height={28} rx={8} /><At role={c.role} x={c.x} y={c.y} size={16} /></g>)}</g>);
  }
  const step = marks.at === null ? undefined : p.beams.find((b) => b.i === marks.at);
  return <g data-some={some ? "" : undefined} className="dw-layers">{draw}<Arrive paths={p.beams} on={intro} />{step && <Packet key={step.i} path={step.path} />}
    {p.floors.map((f, k) => { const end = f.side === "l" ? "end" as const : "start" as const; return <g key={f.id} className="dw-floor-name"><path d={f.lead} className="dw-lead" />{f.named && <text x={f.tx} y={f.ty} textAnchor={end} className="dw-title">{f.label}</text>}{f.names.map((n) => { const id = n.id, at = f.chips.find((c) => c.id === id)!; return <g key={id} className="dg-node dw-item" data-on={near.has(id) ? "" : undefined} data-at={marks.node === id ? "" : undefined} style={{ "--c": hue(ROLE_HUE[at.role]) } as never} {...press(id, n.lines.join(" "), marks, pick)}><circle cx={f.tx + (end === "end" ? -3 : 3)} cy={f.ty + n.y - 4.5} r={3.2} /><Words lines={n.lines} x={f.tx + (end === "end" ? -13 : 13)} y={f.ty + n.y} gap={16} anchor={end} /></g>; })}<title>{f.label || `Layer ${k + 1}`}</title></g>; })}
  </g>;
}

// ---- Keys
function Foot({ at, many, className }: { at: { x: number; y: number; dir: number }; many: string; className: string }) {
  const { x, y, dir: d } = at; return <path className={className} d={many === "many" ? `M${x + d * 13} ${y}L${x} ${y - 6.5}M${x + d * 13} ${y}L${x} ${y + 6.5}M${x + d * 17} ${y - 5.5}v11` : many === "1" ? `M${x + d * 9} ${y - 5.5}v11M${x + d * 14} ${y - 5.5}v11` : `M${x + d * 9} ${y - 5.5}v11M${x + d * 14} ${y}a4 4 0 1 0 ${d * 8} 0a4 4 0 1 0 ${-d * 8} 0`} />;
}
export function Keys({ p, marks, pick, intro, uid }: Pic<KeysPlan>) {
  const { lit, near, some } = lights(marks, p.links), row = (s: Sheet, k: number) => p.links.some((l, i) => (lit(i) || !some) && ((l.from === s.id && l.field === k) || (l.to === s.id && l.key === k)));
  return <g data-some={some ? "" : undefined} className="dw-keys">
    {p.links.map((l, i) => <g key={i} className="dw-link" data-on={lit(i) ? "" : undefined} style={{ "--c": hue(l.hue) } as never}><path d={l.path} className="dg-edge" data-on={lit(i) ? "" : undefined} /><Foot at={l.a} many={l.ends[0]} className="dw-foot" /><Foot at={l.b} many={l.ends[1]} className="dw-foot" /></g>)}
    <Arrive paths={p.links} on={intro} />{marks.at !== null && p.links[marks.at] && <Packet key={marks.at} path={p.links[marks.at].path} />}
    {p.sheets.map((s) => <g key={s.id} className="dg-node dw-sheet" data-on={near.has(s.id) ? "" : undefined} data-at={marks.node === s.id ? "" : undefined} style={{ "--c": hue(s.hue) } as never} {...press(s.id, s.label, marks, pick)}>
      <clipPath id={`${uid}-s${s.hue}-${Math.round(s.x)}-${Math.round(s.y)}`}><rect x={s.x} y={s.y} width={s.w} height={s.h} rx={9} /></clipPath>
      <rect x={s.x} y={s.y} width={s.w} height={s.h} rx={9} className="dw-paper" /><g clipPath={`url(#${uid}-s${s.hue}-${Math.round(s.x)}-${Math.round(s.y)})`}><rect x={s.x} y={s.y} width={s.w} height={HEAD} className="dw-head" /></g><rect x={s.x} y={s.y} width={s.w} height={s.h} rx={9} className="dg-shape dw-frame" />
      <text x={s.x + 14} y={s.y + 23} className="dg-name">{s.label}</text>
      {s.fields.map((f, k) => { const y = s.y + HEAD + 4 + k * ROW; return <g key={k} className="dg-field" data-key={f[2] || undefined}>{f[2] && row(s, k) && <rect x={s.x + 5} y={y + 1} width={s.w - 10} height={ROW - 2} rx={5} className="dw-row" />}<text x={s.x + 14} y={y + 16}>{f[0]}{f[2] && <tspan className="dg-key" dx={7}>{f[2]}</tspan>}</text><text x={s.x + s.w - 14} y={y + 16} textAnchor="end" className="dg-type">{f[1]}</text></g>; })}{s.more > 0 && <text x={s.x + 14} y={s.y + HEAD + 4 + s.fields.length * ROW + 16} className="dg-type">and {s.more} more</text>}
    </g>)}
    {p.links.map((l, i) => l.label_ && <Said key={i} l={l.label_} on={lit(i)} />)}
  </g>;
}
