// Places a drawing: boxes and arrows for a flowchart (dagre does the ranking), columns and rows for a sequence. Text is
// measured by an average letter width, so this also runs on the server and in tests. The browser passes its own measure,
// because the portfolio's font may be much wider than average.
import dagre from "@dagrejs/dagre";
import type { Edge, Flow, Node, Sequence } from "./mermaid.ts";

export interface Placed extends Node { x: number; y: number; w: number; h: number; lines: string[] }
export interface Route extends Edge { path: string; lines: string[]; lx?: number; ly?: number; lw: number; lh: number }
export interface Frame { id: string; label: string; x: number; y: number; w: number; h: number; depth: number }
export interface FlowPlan { type: "flow"; w: number; h: number; nodes: Placed[]; edges: Route[]; groups: Frame[] }

export const LINE = 18, SMALL = 15;
const WIDE = /[mwMW@%]/, THIN = /[iljtfrI.,:;'|()[\] ]/;
/** how wide a piece of text is at a size in pixels */
export type Measure = (s: string, px: number) => number;
export const wide: Measure = (s, px) => [...s].reduce((n, c) => n + (WIDE.test(c) ? 0.86 : THIN.test(c) ? 0.34 : /[A-Z0-9]/.test(c) ? 0.64 : 0.54), 0) * px;
/** Lines of at most `max` pixels; a word longer than that is cut. */
export function wrap(text: string, max: number, px: number, wide_: Measure = wide): string[] {
  return text.split("\n").flatMap((para) => { const out: string[] = []; let line = ""; for (let w of para.split(/\s+/).filter(Boolean)) { while (wide_(w, px) > max) { let n = w.length - 1; while (n > 4 && wide_(w.slice(0, n), px) > max) n--; if (line) { out.push(line); line = ""; } out.push(w.slice(0, n)); w = w.slice(n); } const next = line ? `${line} ${w}` : w; if (line && wide_(next, px) > max) { out.push(line); line = w; } else line = next; } return line ? [...out, line] : out; });
}

export const fixed: Measure = (s, px) => s.length * px * 0.605; // a table's fields are always in the code font
function size(n: Node, wide: Measure, icon = 0): { w: number; h: number; lines: string[] } {
  if (n.shape === "dot" || n.shape === "end") return { w: 20, h: 20, lines: [] };
  if (n.shape === "table") { const rows = (n.fields ?? []).slice(0, 14), w = Math.max(wide(n.label, 14) + 28, ...rows.map((f) => fixed(f[0], 12.5) + fixed(f[1], 12.5) + (f[2] ? 28 : 0) + 44), 130); return { w: Math.min(w, 340), h: 34 + rows.length * 21 + (rows.length ? 8 : 0), lines: [n.label] }; }
  const choice = n.shape === "choice", lines = wrap(n.label, choice ? 160 : 200, 13.5, wide).slice(0, 7), w = Math.max(...lines.map((l) => wide(l, 13.5)), 24), h = lines.length * LINE;
  return choice ? { w: Math.max(96, w + 58), h: h + 36, lines } : icon ? { w: Math.max(96, w + 30 + icon), h: Math.max(46, h + 22), lines } : { w: Math.max(76, w + 32), h: h + (n.shape === "store" ? 34 : 22), lines };
}

/** a line through the points with softened corners */
function curve(p: { x: number; y: number }[]): string {
  if (p.length < 3) return p.map((q, i) => `${i ? "L" : "M"}${q.x.toFixed(1)} ${q.y.toFixed(1)}`).join(""); let d = `M${p[0].x.toFixed(1)} ${p[0].y.toFixed(1)}`;
  for (let i = 1; i < p.length - 1; i++) { const a = p[i], b = p[i + 1], end = i === p.length - 2, mx = end ? b.x : (a.x + b.x) / 2, my = end ? b.y : (a.y + b.y) / 2; d += `Q${a.x.toFixed(1)} ${a.y.toFixed(1)} ${mx.toFixed(1)} ${my.toFixed(1)}`; }
  return d;
}

/** icon: room for one beside the words of each box */
export function placeFlow(d: Flow, dir: Flow["dir"] = d.dir, by: Measure = wide, icon = 0): FlowPlan {
  const g = new dagre.graphlib.Graph({ compound: true, multigraph: true }); g.setGraph({ rankdir: dir, nodesep: dir === "LR" ? 22 : 30, ranksep: dir === "LR" ? 46 : 42, edgesep: 14, marginx: 14, marginy: 14 }); g.setDefaultEdgeLabel(() => ({}));
  const of = new Map(d.nodes.map((n) => [n.id, size(n, by, icon)]));
  for (const n of d.nodes) { const s = of.get(n.id)!; g.setNode(n.id, { width: s.w, height: s.h }); }
  for (const x of d.groups) g.setNode(`g:${x.id}`, {});
  for (const x of d.groups) if (x.parent && d.groups.some((y) => y.id === x.parent)) g.setParent(`g:${x.id}`, `g:${x.parent}`);
  for (const n of d.nodes) if (n.group && d.groups.some((x) => x.id === n.group)) g.setParent(n.id, `g:${n.group}`);
  const labels = d.edges.map((e) => { const lines = e.label ? wrap(e.label, 150, 12, by).slice(0, 4) : []; return { lines, w: lines.length ? Math.max(...lines.map((l) => by(l, 12))) + 12 : 0, h: lines.length ? lines.length * SMALL + 4 : 0 }; });
  d.edges.forEach((e, i) => g.setEdge(e.from, e.to, { width: labels[i].w, height: labels[i].h, labelpos: "c" }, `e${i}`));
  dagre.layout(g);
  const depth = (id?: string): number => { const x = d.groups.find((y) => y.id === id); return x?.parent ? 1 + depth(x.parent) : 0; };
  const nodes = d.nodes.map((n) => { const p = g.node(n.id) as unknown as { x: number; y: number }, s = of.get(n.id)!; return { ...n, ...s, x: p.x, y: p.y }; });
  const edges = d.edges.map((e, i) => { const r = g.edge(e.from, e.to, `e${i}`) as unknown as { points: { x: number; y: number }[]; x?: number; y?: number }; return { ...e, path: curve(r.points), lines: labels[i].lines, lx: r.x, ly: r.y, lw: labels[i].w, lh: labels[i].h }; });
  // room above the first box for the group's name
  const groups = d.groups.map((x) => { const p = g.node(`g:${x.id}`) as unknown as { x: number; y: number; width: number; height: number }, w = Math.max(p.width, by(x.label, 12) + 28); return { id: x.id, label: x.label, x: p.x - w / 2, y: p.y - p.height / 2 - 14, w, h: p.height + 18, depth: depth(x.id) }; }).sort((a, b) => a.depth - b.depth);
  const left = Math.min(0, ...groups.map((x) => x.x - 4)), top = Math.min(0, ...groups.map((x) => x.y - 4)), info = g.graph() as unknown as { width: number; height: number };
  const w = Math.max(info.width, ...groups.map((x) => x.x + x.w + 4)) - left, h = Math.max(info.height, ...groups.map((x) => x.y + x.h + 4)) - top;
  return { type: "flow", w, h, nodes: nodes.map((n) => ({ ...n, x: n.x - left, y: n.y - top })), edges: edges.map((e) => ({ ...e, path: shift(e.path, -left, -top), lx: e.lx === undefined ? undefined : e.lx - left, ly: e.ly === undefined ? undefined : e.ly - top })), groups: groups.map((x) => ({ ...x, x: x.x - left, y: x.y - top })) };
}
const shift = (d: string, dx: number, dy: number) => { if (!dx && !dy) return d; let i = 0; return d.replace(/-?\d+(?:\.\d+)?/g, (n) => (Number(n) + (i++ % 2 ? dy : dx)).toFixed(1)); };

export interface Line { i: number; x1: number; x2: number; y: number; lines: string[]; ty: number; reply?: boolean; note?: boolean; self?: boolean; inside?: string; iy?: number }
export interface SeqPlan { type: "sequence"; w: number; h: number; head: number; actors: { id: string; x: number; w: number; lines: string[] }[]; steps: Line[] }
export function placeSequence(d: Sequence, by: Measure = wide, icon = 0): SeqPlan {
  const at = new Map(d.actors.map((a, i) => [a.id, i])), heads = d.actors.map((a) => { const lines = wrap(a.label, 128, 13.5, by).slice(0, 3); return { lines, w: Math.max(72, ...lines.map((l) => by(l, 13.5) + 24 + icon)) }; });
  // columns as far apart as their longest short message needs
  const gap = d.actors.slice(1).map((_, i) => Math.max((heads[i].w + heads[i + 1].w) / 2 + 26, 116, ...d.steps.filter((s) => !s.note && Math.min(at.get(s.from)!, at.get(s.to)!) === i && Math.abs(at.get(s.from)! - at.get(s.to)!) === 1).map((s) => Math.min(220, by(s.label, 12.5) + 30))));
  const xs = [heads[0].w / 2 + 14]; gap.forEach((g, i) => xs.push(xs[i] + g));
  const head = Math.max(...heads.map((h) => h.lines.length)) * LINE + 20; let y = head + 26, inside: string | undefined, right = xs.at(-1)! + heads.at(-1)!.w / 2 + 14;
  const steps = d.steps.map((s, i): Line => {
    const a = xs[at.get(s.from)!], b = xs[at.get(s.to)!], self = a === b, room = s.note ? Math.max(150, Math.abs(b - a) + 90) : self ? 170 : Math.max(96, Math.abs(b - a) - 18), lines = wrap(s.label, room, 12.5, by).slice(0, 4); let iy: number | undefined;
    if (s.inside !== inside) { inside = s.inside; if (inside) { iy = y; y += 24; } }
    const ty = y; y += lines.length * SMALL + (s.note ? 14 : 8); const line = { i, x1: a, x2: b, y: s.note ? ty : y, lines, ty, reply: s.reply, note: s.note, self: self && !s.note, inside: iy === undefined ? undefined : inside, iy };
    if (self) right = Math.max(right, a + (s.note ? room / 2 : 40 + Math.max(...lines.map((l) => by(l, 12.5)), 0)) + 14); y += s.note ? 12 : self ? 24 : 20; return line;
  });
  const under = Math.min(0, ...steps.filter((s) => s.note && s.x1 === s.x2).map((s) => s.x1 - 84)); // a note beside the first column
  return { type: "sequence", w: right - under, h: y + 6, head, actors: d.actors.map((a, i) => ({ id: a.id, x: xs[i] - under, ...heads[i] })), steps: steps.map((s) => ({ ...s, x1: s.x1 - under, x2: s.x2 - under })) };
}
