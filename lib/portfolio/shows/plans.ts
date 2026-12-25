// Where everything goes in the looks that aren't plain boxes: Tiles, Transit, Layers, Orbit and Keys. Pure, like layout.ts.
import dagre from "@dagrejs/dagre";
import type { Edge, Flow, Node } from "./mermaid.ts";
import { flatten, mainPath, relationsOf, roleOf, statesOf, tiersOf, type Relation, type Role } from "./drawings.ts";
import { fixed, SMALL, wide, wrap, type Measure } from "./layout.ts";
import { gridCells, LANES, rounded, spot, wires, type P, type Rect } from "./grid.ts";

export interface Label extends Rect { lines: string[] }
export interface Wire extends Edge { path: string; label_?: Label }
const labelled = (e: Edge, line: P[], by: Measure, max: number, taken: Rect[], px = 12, others: P[][] = []): Label | undefined => { if (!e.label) return; const lines = wrap(e.label, max, px, by).slice(0, 3); return { ...spot(line, Math.max(...lines.map((l) => by(l, px))) + 14, lines.length * SMALL + 6, taken, others), lines }; };

// ---- Tiles: blocks standing on a floor, seen from above at an angle
export const ISO = { x: 0.866, y: 0.5 }, TILE = { half: 25, tall: 15, round: 8 };
export interface Tile { id: string; label: string; role: Role; x: number; y: number; lines: string[]; pill: Rect; under?: string }
export interface TilesPlan { type: "tiles"; w: number; h: number; tiles: Tile[]; wires: Wire[]; floor: string[]; rooms: { id: string; label: string; path: string; tag: Rect }[] }
export function placeTiles(d: Flow, by: Measure = wide): TilesPlan {
  const U = 16, main = mainPath(d.nodes, d.edges), cells = gridCells(d, main), at = new Map(cells.map((c) => [c.id, c])), /* rows half a step apart need more room */ F = cells.some((c) => c.y % 1) ? 1.4 : 1, iso = ([x, y]: P): P => [(x - y * F) * U * ISO.x, (x + y * F) * U * ISO.y], mid = (id: string): P => { const c = at.get(id)!; return [c.x * LANES + LANES / 2, c.y * LANES + LANES / 2]; };
  const taken: Rect[] = [], tiles = d.nodes.map((n): Tile => { const [x, y] = iso(mid(n.id)), two = wrap(n.label, 118, 13, by), lines = two.length < 3 ? two : wrap(n.label, 160, 13, by).slice(0, 3), w = Math.max(...lines.map((l) => by(l, 13)), 20) + 18, h = lines.length * 16 + 9, pill = { x: x - w / 2, y: y + TILE.half + 7, w, h }; taken.push(pill, { x: x - 44, y: y - 36, w: 88, h: 64 }); return { id: n.id, label: flatten(n.label), role: roleOf(n), x, y, lines, pill }; });
  // from behind, the block hides more of the floor: it stands up from it
  const reach = (TILE.half + 7) / U, behind = (TILE.half + TILE.tall + 8) / U, ways = wires(cells, d.edges, main).map((w, i) => {
    // the arrow stops at the block's foot, not in its middle
    const e = d.edges[i], b = mid(e.to), a = mid(e.from), cut = (p: P, q: P, c: P, by_: number): P => { const dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]); return dx ? [c[0] + dx * by_, p[1]] : dy ? [p[0], c[1] + (dy * by_) / F] : p; }, n = w.length; return n < 2 ? w : [cut(w[0], w[1], a, 1.2), ...w.slice(1, -1), cut(w[n - 1], w[n - 2], b, w[n - 2][0] < w[n - 1][0] || w[n - 2][1] < w[n - 1][1] ? behind : reach)];
  });
  const lines = ways.map((w) => w.map(iso)), order = d.edges.map((_, i) => i).sort((i, j) => (d.edges[j].label?.length ?? 0) - (d.edges[i].label?.length ?? 0)), says: (Label | undefined)[] = [];
  const sayAll = () => { for (const i of order) says[i] = labelled(d.edges[i], lines[i], by, 120, taken, 12, lines.filter((_, j) => j !== i)); };
  // a group is a marked-out part of the floor, when nobody else stands in it. Its name sits on its edge, where it covers nothing;
  // one with groups inside reaches a little further than they do
  const deep = (id: string): number => Math.max(0, ...d.groups.filter((x) => x.parent === id).map((x) => deep(x.id) + 1));
  const rooms = d.groups.flatMap((g) => {
    const inside = (id?: string): boolean => !!id && (id === g.id || inside(d.groups.find((x) => x.id === id)?.parent)), mine = d.nodes.filter((n) => inside(n.group)); if (!mine.length) return []; const m = mine.map((n) => mid(n.id)), k = 3.7 + deep(g.id) * 1.2, [x0, x1, y0, y1] = [Math.min(...m.map((p) => p[0])) - k, Math.max(...m.map((p) => p[0])) + k, Math.min(...m.map((p) => p[1])) - k / F, Math.max(...m.map((p) => p[1])) + k / F];
    if (d.nodes.some((n) => { const p = mid(n.id); return !mine.includes(n) && p[0] > x0 - 2 && p[0] < x1 + 2 && p[1] > y0 - 2 && p[1] < y1 + 2; })) { for (const n of mine) { const t = tiles.find((x) => x.id === n.id)!; t.under ??= flatten(g.label); } return []; }
    const c = ([[x0, y0], [x1, y0], [x1, y1], [x0, y1]] as P[]).map(iso), name = flatten(g.label), tag = spot([c[3], c[0], c[1]], by(name, 12.5) + 20, 22, taken, lines); return [{ id: g.id, label: flatten(g.label), path: `${rounded([[(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2], c[1], c[2], c[3], c[0], [(c[0][0] + c[1][0]) / 2, (c[0][1] + c[1][1]) / 2]], 16)}Z`, tag, c }];
  });
  sayAll();
  const cw = (Math.max(...cells.map((c) => c.x)) + 1) * LANES, ch = (Math.max(...cells.map((c) => c.y)) + 1) * LANES, floor: string[] = [], seg = (a: P, b: P) => { const p = iso(a), q = iso(b); floor.push(`M${p[0].toFixed(1)} ${p[1].toFixed(1)}L${q[0].toFixed(1)} ${q[1].toFixed(1)}`); }; for (let x = -8; x <= cw + 8; x += 2) seg([x, -8], [x, ch + 8]); for (let y = -8; y <= ch + 8; y += 2) seg([-8, y], [cw + 8, y]);
  const all = [...tiles.flatMap((t) => [t.pill, { x: t.x - 46, y: t.y - 52, w: 92, h: 84 }, ...(t.under ? [{ ...t.pill, h: t.pill.h + 18 }] : [])]), ...says.filter((x) => !!x), ...lines.flat().map(([x, y]) => ({ x: x - 6, y: y - 6, w: 12, h: 12 })), ...rooms.flatMap((r) => [r.tag, ...r.c.map(([x, y]) => ({ x, y, w: 0, h: 0 }))])], m = 22, L = Math.min(...all.map((r) => r.x)) - m, T = Math.min(...all.map((r) => r.y)) - m, w = Math.max(...all.map((r) => r.x + r.w)) + m - L, h = Math.max(...all.map((r) => r.y + r.h)) + m - T;
  const mv = (r: Rect) => ({ ...r, x: r.x - L, y: r.y - T }), mp = (s: string) => { let i = 0; return s.replace(/-?\d+(?:\.\d+)?/g, (n) => (Number(n) - (i++ % 2 ? T : L)).toFixed(1)); };
  return { type: "tiles", w, h, tiles: tiles.map((t) => ({ ...t, x: t.x - L, y: t.y - T, pill: mv(t.pill) })).sort((a, b) => a.y - b.y), wires: d.edges.map((e, i) => ({ ...e, path: rounded(lines[i].map(([x, y]): P => [x - L, y - T]), 9), label_: says[i] && { ...mv(says[i]!), lines: says[i]!.lines } })), floor: floor.map(mp), rooms: rooms.map((r) => ({ id: r.id, label: r.label, path: mp(r.path), tag: mv(r.tag) })) };
}

// ---- Transit: the usual way through as one line, everything else branching off it
export interface Stop { id: string; label: string; x: number; y: number; w: number; h: number; lines: string[]; main: number; final: boolean; start: boolean }
export interface TransitPlan { type: "transit"; w: number; h: number; stops: Stop[]; wires: (Wire & { main: boolean })[] }
export function placeTransit(d: Flow, down: boolean, by: Measure = wide): TransitPlan {
  const s = statesOf(d), main = mainPath(s.states, s.moves, s.start, s.final), cells = gridCells({ nodes: s.states, edges: s.moves, groups: [] }, main), at = new Map(cells.map((c) => [c.id, c])), [ux, uy] = down ? [23, 13] : [29, 12];
  const px = ([x, y]: P): P => (down ? [y * ux, x * uy] : [x * ux, y * uy]), taken: Rect[] = [];
  const stops = s.states.map((n): Stop => { const c = at.get(n.id)!, [x, y] = px([c.x * LANES + LANES / 2, c.y * LANES + LANES / 2]), lines = wrap(n.label, 104, 13.5, by).slice(0, 3), w = Math.max(52, ...lines.map((l) => by(l, 13.5) + 30)), h = lines.length * 17 + 17; taken.push({ x: x - w / 2, y: y - h / 2, w, h }); return { id: n.id, label: flatten(n.label), x, y, w, h, lines, main: main.indexOf(n.id), final: s.final.has(n.id), start: n.id === s.start }; });
  const on = new Set(main.slice(1).map((id, i) => `${main[i]}>${id}`)), seen = new Set<string>(), lines = wires(cells, s.moves, main).map((w) => w.map(px)), of = new Map(stops.map((x) => [x.id, x]));
  const ways = lines.map((w, i) => { const b = of.get(s.moves[i].to)!, n = w.length, p = w[n - 1], q = w[n - 2], dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]); return [...w.slice(0, -1), (dx ? [b.x + dx * (b.w / 2 + 9), p[1]] : [p[0], b.y + dy * (b.h / 2 + 9)]) as P]; });
  // for labels, only the part of the line that can be seen
  const bare = ways.map((w, i) => { const a = of.get(s.moves[i].from)!, p = w[0], q = w[1], dx = Math.sign(q[0] - p[0]), dy = Math.sign(q[1] - p[1]); return [(dx ? [a.x + dx * a.w / 2, p[1]] : [p[0], a.y + dy * a.h / 2]) as P, ...w.slice(1)]; });
  const says = s.moves.map((e, i) => labelled(e, bare[i], by, 104, taken, 12, bare.filter((_, j) => j !== i))), all = [...taken, ...ways.flat().map(([x, y]) => ({ x: x - 8, y: y - 8, w: 16, h: 16 }))], L = Math.min(...all.map((r) => r.x)) - 14, T = Math.min(...all.map((r) => r.y)) - 14;
  return { type: "transit", w: Math.max(...all.map((r) => r.x + r.w)) + 14 - L, h: Math.max(...all.map((r) => r.y + r.h)) + 14 - T, stops: stops.map((x) => ({ ...x, x: x.x - L, y: x.y - T })), wires: s.moves.map((e, i) => { const k = `${e.from}>${e.to}`, first = on.has(k) && !seen.has(k); if (first) seen.add(k); return { ...e, main: first, path: rounded(ways[i].map(([x, y]): P => [x - L, y - T]), 13), label_: says[i] && { ...says[i]!, x: says[i]!.x - L, y: says[i]!.y - T } }; }) };
}

// ---- Layers: the system taken apart into floors, hanging one above the other
export interface Chip { id: string; role: Role; x: number; y: number }
export interface Floor { id: string; label: string; names: { id: string; lines: string[]; y: number }[]; plate: string; edge: string; chips: Chip[]; /** the words beside it */ side: "l" | "r"; tx: number; ty: number; lead: string; /** the label's own line, when the layer has a name */ named: boolean }
export interface LayersPlan { type: "layers"; w: number; h: number; floors: Floor[]; beams: { i: number; from: number; to: number; path: string }[] }
const ranks = (d: Flow) => { const g = new dagre.graphlib.Graph({ multigraph: true }); g.setGraph({ rankdir: "TB", nodesep: 10, ranksep: 50 }); g.setDefaultEdgeLabel(() => ({})); for (const n of d.nodes) g.setNode(n.id, { width: 60, height: 20 }); d.edges.forEach((e, i) => { if (e.from !== e.to) g.setEdge(e.from, e.to, {}, `e${i}`); }); dagre.layout(g); const pos = new Map(d.nodes.map((n) => [n.id, g.node(n.id) as unknown as { x: number; y: number }])), ys = [...new Set([...pos.values()].map((p) => Math.round(p.y)))].sort((a, b) => a - b); return { rank: new Map([...pos].map(([id, p]) => [id, ys.indexOf(Math.round(p.y))])), x: new Map([...pos].map(([id, p]) => [id, p.x])) }; };
export const tiersFor = (d: Flow) => tiersOf(d, ranks(d).rank);
export function placeLayers(d: Flow, width: number, by: Measure = wide): LayersPlan {
  const { rank, x } = ranks(d), tiers = tiersOf(d, rank), narrow = width > 0 && width < 640, most = Math.max(...tiers.map((t) => Math.ceil(t.nodes.length / (t.nodes.length > 4 ? 2 : 1)))), A = Math.max(narrow ? 118 : 190, most * (narrow ? 42 : 54) + 34), B = narrow ? 84 : 116, M = [0.92, 0.2, -0.56, 0.3], to = (a: number, b: number): P => [a * M[0] + b * M[2], a * M[1] + b * M[3]], text = narrow ? Math.max(120, Math.min(190, width - A * M[0] - B * 0.56 - 50)) : 196, name = new Map(d.nodes.map((n) => [n.id, n]));
  const pw = A * M[0] + B * -M[2], ph = A * M[1] + B * M[3], left = narrow ? 8 : text + 34, cx = left + B * -M[2]; let y = 14; const place = new Map<string, P>(), floor = new Map<string, number>();
  const floors = tiers.map((t, i): Floor => {
    const side = narrow || i % 2 === 0 ? "r" as const : "l" as const, ids = [...t.nodes].sort((a, b) => x.get(a)! - x.get(b)!), rows = ids.length > 4 ? 2 : 1, per = Math.ceil(ids.length / rows), names: Floor["names"] = []; let ny = t.label ? 21 : 0;
    for (const id of ids) { const lines = wrap(name.get(id)!.label, text - 16, 13, by).slice(0, 2); names.push({ id, lines, y: ny }); ny += lines.length * 16 + 4; }
    const h = Math.max(ph, ny + 4), top = y + (h - ph) / 2, o: P = [cx, top], q = (a: number, b: number): P => { const [px, py] = to(a, b); return [o[0] + px, o[1] + py]; }, c = [q(0, 0), q(A, 0), q(A, B), q(0, B)], m = q(A / 2, 0);
    const chips = ids.map((id, k): Chip => { const r = Math.floor(k / per), inRow = r === rows - 1 ? ids.length - per * (rows - 1) : per, a = (A * ((k % per) + 0.5)) / inRow, b = (B * (r + 0.5)) / rows, [px, py] = q(a, b); place.set(id, [px, py]); floor.set(id, i); return { id, role: roleOf(name.get(id)!), x: px, y: py }; });
    const tx = side === "r" ? left + pw + 34 : left - 34, ty = y + (h - ny) / 2 + 13, from = side === "r" ? q(A, B * 0.35) : q(0, B * 0.75), ly = Math.min(Math.max(from[1], ty - 4), ty + ny - 20);
    y += Math.max(h, ph) + (narrow ? 14 : 18); return { id: t.id, label: t.label ? flatten(t.label) : "", named: !!t.label, names, plate: `${rounded([m, c[1], c[2], c[3], c[0], m], 11)}Z`, edge: `${rounded([c[3], c[2], c[1]], 11)}`, chips, side, tx, ty, lead: `M${from[0].toFixed(1)} ${from[1].toFixed(1)}L${(tx + (side === "r" ? -10 : 10)).toFixed(1)} ${ly.toFixed(1)}` };
  });
  const beams = d.edges.flatMap((e, i) => { const a = place.get(e.from), b = place.get(e.to); if (!a || !b || e.from === e.to) return []; const fi = floor.get(e.from)!, fj = floor.get(e.to)!, k = fi === fj ? 0 : (b[1] - a[1]) * 0.45, s = Math.sign(b[0] - a[0]) || 1; return [{ i, from: fi, to: fj, path: fi === fj ? `M${(a[0] + s * 13).toFixed(1)} ${a[1].toFixed(1)}Q${((a[0] + b[0]) / 2).toFixed(1)} ${(Math.min(a[1], b[1]) - 20).toFixed(1)} ${(b[0] - s * 14).toFixed(1)} ${(b[1] - 6).toFixed(1)}` : `M${a[0].toFixed(1)} ${a[1].toFixed(1)}C${a[0].toFixed(1)} ${(a[1] + k).toFixed(1)} ${b[0].toFixed(1)} ${(b[1] - k).toFixed(1)} ${b[0].toFixed(1)} ${(b[1] - Math.sign(k) * 17).toFixed(1)}` }]; });
  return { type: "layers", w: narrow ? left + pw + 34 + text : left + pw + 34 + text, h: y, floors, beams };
}

// ---- Orbit: the states around a ring, with the one you are in lit
export interface OrbitPlan { type: "orbit"; w: number; h: number; stops: Stop[]; wires: (Edge & { path: string })[]; start: string; main: string[]; ring: { x: number; y: number; rx: number; ry: number } }
export function placeOrbit(d: Flow, width: number, by: Measure = wide): OrbitPlan {
  const s = statesOf(d), main = mainPath(s.states, s.moves, s.start, s.final), rest = s.states.filter((n) => !main.includes(n.id)), n = s.states.length, w = Math.max(300, Math.min(width || 520, 560)), small = w < 420, max = small ? 84 : 112;
  // the usual way round first; a state off it stands after the last one that leads there
  const ring = [...main]; for (const r of rest) { const k = Math.max(-1, ...s.moves.filter((e) => e.to === r.id).map((e) => ring.indexOf(e.from))); ring.splice(k < 0 ? ring.length : k + 1, 0, r.id); }
  const size = new Map(s.states.map((x) => { const lines = wrap(x.label, max, 13, by).slice(0, 3); return [x.id, { lines, w: Math.max(48, ...lines.map((l) => by(l, 13) + 26)), h: lines.length * 16 + 15 }]; })), big = Math.max(...[...size.values()].map((x) => x.w)), tall = Math.max(...[...size.values()].map((x) => x.h)), rx = (w - big) / 2 - 8, ry = Math.max(118, Math.min(rx * 0.86, 46 + n * 17)), h = ry * 2 + tall + 24, cx = w / 2, cy = h / 2;
  const stops = ring.map((id, i): Stop => { const t = -Math.PI / 2 + (i / n) * Math.PI * 2, z = size.get(id)!, x = s.states.find((y) => y.id === id)!; return { id, label: flatten(x.label), x: cx + Math.cos(t) * rx, y: cy + Math.sin(t) * ry, ...z, main: main.indexOf(id), final: s.final.has(id), start: id === s.start }; }), of = new Map(stops.map((x) => [x.id, x]));
  const out = (a: Stop, tx: number, ty: number, gap: number): P => { const dx = tx - a.x, dy = ty - a.y, k = Math.min((a.w / 2 + gap) / (Math.abs(dx) || 1e-6), (a.h / 2 + gap) / (Math.abs(dy) || 1e-6)); return [a.x + dx * k, a.y + dy * k]; };
  const ways = s.moves.map((e) => { const a = of.get(e.from)!, b = of.get(e.to)!; if (a === b) { const u = Math.sign(cy - a.y) || 1, y = a.y - u * a.h / 2; return { ...e, path: `M${(a.x - 10).toFixed(1)} ${y.toFixed(1)}C${(a.x - 22).toFixed(1)} ${(y - u * 24).toFixed(1)} ${(a.x + 22).toFixed(1)} ${(y - u * 24).toFixed(1)} ${(a.x + 10).toFixed(1)} ${(y - u * 6).toFixed(1)}` }; } const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, l = Math.hypot(b.x - a.x, b.y - a.y) || 1, q: P = [mx + (cx - mx) * 0.5 + (-(b.y - a.y) / l) * 16, my + (cy - my) * 0.5 + ((b.x - a.x) / l) * 16], p = out(a, q[0], q[1], 0), r = out(b, q[0], q[1], 7); return { ...e, path: `M${p[0].toFixed(1)} ${p[1].toFixed(1)}Q${q[0].toFixed(1)} ${q[1].toFixed(1)} ${r[0].toFixed(1)} ${r[1].toFixed(1)}` }; });
  return { type: "orbit", w, h, stops, wires: ways, start: s.start, main, ring: { x: cx, y: cy, rx, ry } };
}

// ---- Keys: tables whose lines run from the very field to the very key
export interface Sheet { id: string; label: string; x: number; y: number; w: number; h: number; fields: string[][]; more: number; hue: number }
export interface KeysPlan { type: "keys"; w: number; h: number; sheets: Sheet[]; links: (Relation & { path: string; hue: number; a: { x: number; y: number; dir: number }; b: { x: number; y: number; dir: number }; label_?: Label })[] }
export const ROW = 24, HEAD = 36, FIELDS = 16;
export function placeKeys(d: Flow, by: Measure = wide): KeysPlan {
  const rel = relationsOf(d), g = new dagre.graphlib.Graph({ multigraph: true }); g.setGraph({ rankdir: "LR", nodesep: 34, ranksep: 92, marginx: 16, marginy: 16 }); g.setDefaultEdgeLabel(() => ({}));
  const size = new Map(d.nodes.map((n) => { const f = (n.fields ?? []).slice(0, FIELDS), w = Math.max(150, by(n.label, 14) + 46, ...f.map((x) => fixed(x[0], 12.5) + fixed(x[1], 11.5) + 62)), more = Math.max(0, (n.fields?.length ?? 0) - FIELDS); return [n.id, { f, more, w: Math.min(w, 330), h: HEAD + f.length * ROW + (more ? ROW : 0) + (f.length ? 8 : 0) }]; }));
  for (const n of d.nodes) g.setNode(n.id, { width: size.get(n.id)!.w, height: size.get(n.id)!.h }); rel.forEach((r, i) => { if (r.from !== r.to) g.setEdge(r.to, r.from, {}, `e${i}`); }); dagre.layout(g);
  const sheets = d.nodes.map((n, i): Sheet => { const p = g.node(n.id) as unknown as { x: number; y: number }, s = size.get(n.id)!; return { id: n.id, label: flatten(n.label), x: p.x - s.w / 2, y: p.y - s.h / 2, w: s.w, h: s.h, fields: s.f, more: s.more, hue: (i % 8) + 1 }; }), of = new Map(sheets.map((s) => [s.id, s])), taken: Rect[] = sheets.map((s) => ({ x: s.x, y: s.y, w: s.w, h: s.h }));
  const port = (s: Sheet, k?: number) => s.y + (k === undefined || k >= s.fields.length ? HEAD / 2 : HEAD + 4 + k * ROW + ROW / 2);
  const links = rel.map((r, i) => {
    const s = of.get(r.from)!, t = of.get(r.to)!, ya = port(s, r.field), yb = port(t, r.key), right = t.x > s.x + s.w - 4, left = t.x + t.w < s.x + 4, da = right ? 1 : left ? -1 : 1, db = right ? -1 : 1, a = { x: da > 0 ? s.x + s.w : s.x, y: ya, dir: da }, b = { x: db > 0 ? t.x + t.w : t.x, y: yb, dir: db }, k = Math.max(38, Math.abs(b.x - a.x) * 0.42); let line: P[], path: string;
    const via = r.from === r.to ? [] : ((g.edge(r.to, r.from, `e${i}`) as unknown as { points: { x: number; y: number }[] }).points.map((p): P => [p.x, p.y]).reverse().filter((p) => p[0] > Math.min(a.x, b.x) + 60 && p[0] < Math.max(a.x, b.x) - 60)), between = sheets.some((q) => q !== s && q !== t && q.x < Math.max(a.x, b.x) && q.x + q.w > Math.min(a.x, b.x));
    if (between && via.length) { const pts: P[] = [[a.x, a.y], [a.x + da * 34, a.y], ...via, [b.x + db * 34, b.y], [b.x, b.y]]; path = rounded(pts, 40); line = pts; }
    else { const far = da === db ? 46 : k; path = `M${a.x.toFixed(1)} ${a.y.toFixed(1)}C${(a.x + da * far).toFixed(1)} ${a.y.toFixed(1)} ${(b.x + db * far).toFixed(1)} ${b.y.toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; line = Array.from({ length: 9 }, (_, j): P => { const u = j / 8, v = 1 - u; return [v * v * v * a.x + 3 * v * v * u * (a.x + da * far) + 3 * v * u * u * (b.x + db * far) + u * u * u * b.x, v * v * v * a.y + 3 * v * v * u * a.y + 3 * v * u * u * b.y + u * u * u * b.y]; }); }
    return { ...r, path, hue: t.hue, a, b, label_: labelled({ from: r.from, to: r.to, label: r.label || undefined }, line, by, 90, taken, 11.5) };
  });
  const all = [...taken, ...links.flatMap((l) => (l.a.dir === l.b.dir ? [{ x: Math.max(l.a.x, l.b.x), y: Math.min(l.a.y, l.b.y), w: 42, h: 1 }] : []))], L = Math.min(...all.map((r) => r.x)) - 12, T = Math.min(...all.map((r) => r.y)) - 12; const mv = (s: string) => { let i = 0; return s.replace(/-?\d+(?:\.\d+)?/g, (n) => (Number(n) - (i++ % 2 ? T : L)).toFixed(1)); };
  return { type: "keys", w: Math.max(...all.map((r) => r.x + r.w)) + 12 - L, h: Math.max(...all.map((r) => r.y + r.h)) + 12 - T, sheets: sheets.map((s) => ({ ...s, x: s.x - L, y: s.y - T })), links: links.map((l) => ({ ...l, path: mv(l.path), a: { ...l.a, x: l.a.x - L, y: l.a.y - T }, b: { ...l.b, x: l.b.x - L, y: l.b.y - T }, label_: l.label_ && { ...l.label_, x: l.label_.x - L, y: l.label_.y - T } })) };
}
export type { Node };
