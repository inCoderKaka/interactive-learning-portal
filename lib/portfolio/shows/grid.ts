// Boxes on a grid and the wires between them, for the looks that draw square corners (Tiles, Transit). dagre decides who
// stands where; the wires then find their own way along the free lanes, keeping off the boxes and off each other.
import dagre from "@dagrejs/dagre";
import type { Flow } from "./mermaid.ts";

export interface Cell { id: string; x: number; y: number }
export type P = [number, number];
/** lanes in one cell. A box fills the middle five, which leaves three lanes free between neighbours */
export const LANES = 8;

/** A place for every box, in whole or half cells: x along the flow, y across it. `main` is kept in a straight line. */
export function gridCells(d: Pick<Flow, "nodes" | "edges" | "groups">, main: string[]): Cell[] {
  const g = new dagre.graphlib.Graph({ compound: true, multigraph: true }), step = new Set(main.slice(1).map((id, i) => `${main[i]}>${id}`)); g.setGraph({ rankdir: "LR", nodesep: 40, ranksep: 60, edgesep: 10 }); g.setDefaultEdgeLabel(() => ({}));
  for (const n of d.nodes) g.setNode(n.id, { width: 100, height: 60 }); for (const x of d.groups) g.setNode(`g:${x.id}`, {});
  for (const x of d.groups) if (x.parent && d.groups.some((y) => y.id === x.parent)) g.setParent(`g:${x.id}`, `g:${x.parent}`); for (const n of d.nodes) if (n.group && d.groups.some((x) => x.id === n.group)) g.setParent(n.id, `g:${n.group}`);
  d.edges.forEach((e, i) => { if (e.from !== e.to) g.setEdge(e.from, e.to, { weight: step.has(`${e.from}>${e.to}`) ? 12 : 1 }, `e${i}`); }); dagre.layout(g);
  const at = d.nodes.map((n) => { const p = g.node(n.id) as unknown as { x: number; y: number }; return { id: n.id, px: p.x, py: p.y }; }), xs = [...new Set(at.map((n) => Math.round(n.px)))].sort((a, b) => a - b), top = Math.min(...at.map((n) => n.py));
  const cells = xs.flatMap((x, col) => { let last = -1; return at.filter((n) => Math.round(n.px) === x).sort((a, b) => a.py - b.py).map((n): Cell => { const y = Math.max(last + 1, Math.round(((n.py - top) / 100) * 2) / 2); last = y; return { id: n.id, x: col, y }; }); });
  // close up rows nobody stands in
  const ys = [...new Set(cells.map((c) => c.y))].sort((a, b) => a - b), to = new Map<number, number>(); let y = 0; ys.forEach((v, i) => { if (i) y += Math.min(1, v - ys[i - 1]); to.set(v, y); }); for (const c of cells) c.y = to.get(c.y)!;
  return cells;
}

const DIR: P[] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
class Heap { a: [number, number][] = []; push(k: number, v: number) { const a = this.a; let i = a.push([k, v]) - 1; while (i) { const p = (i - 1) >> 1; if (a[p][0] <= a[i][0]) break; [a[p], a[i]] = [a[i], a[p]]; i = p; } } pop() { const a = this.a, top = a[0], l = a.pop()!; if (a.length) { a[0] = l; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= a.length) break; if (c + 1 < a.length && a[c + 1][0] < a[c][0]) c++; if (a[i][0] <= a[c][0]) break; [a[c], a[i]] = [a[i], a[c]]; i = c; } } return top; } }

/** A way for every wire, as corner points in lanes, from the middle of one box to the middle of the other. */
export function wires(cells: Cell[], edges: { from: string; to: string }[], main: string[] = []): P[][] {
  const pad = 5, W = Math.round((Math.max(...cells.map((c) => c.x)) + 1) * LANES) + pad * 2, H = Math.round((Math.max(...cells.map((c) => c.y)) + 1) * LANES) + pad * 2, id = (x: number, y: number) => y * W + x, mid = new Map(cells.map((c): [string, P] => [c.id, [c.x * LANES + LANES / 2 + pad, c.y * LANES + LANES / 2 + pad]]));
  const box = new Uint8Array(W * H), along = [new Uint8Array(W * H), new Uint8Array(W * H)], port = new Uint8Array(W * H); for (const [x, y] of mid.values()) for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) box[id(x + i, y + j)] = 1;
  const out: P[][] = Array(edges.length), on = new Set(main.slice(1).map((n, i) => `${main[i]}>${n}`)), far = (e: { from: string; to: string }) => { const a = mid.get(e.from)!, b = mid.get(e.to)!; return Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]); };
  const order = edges.map((_, i) => i).sort((i, j) => Number(on.has(`${edges[j].from}>${edges[j].to}`)) - Number(on.has(`${edges[i].from}>${edges[i].to}`)) || far(edges[i]) - far(edges[j]));
  // the points just outside a box where a wire may leave it: the middle of a side first, then a lane to either hand
  const doors = (c: P) => DIR.flatMap(([dx, dy], k) => [0, -1, 1].map((o) => ({ p: [c[0] + dx * 3 + (dy ? o : 0), c[1] + dy * 3 + (dx ? o : 0)] as P, k, cost: Math.abs(o) * 1.5, foot: [c[0] + (dy ? o : 0), c[1] + (dx ? o : 0)] as P })));
  for (const i of order) {
    const e = edges[i], a = mid.get(e.from)!, b = mid.get(e.to)!;
    if (e.from === e.to) { out[i] = [[a[0] + 1, a[1]], [a[0] + 1, a[1] - 4], [a[0] + 4, a[1] - 4], [a[0] + 4, a[1]], [a[0], a[1]]]; continue; }
    const best = new Float64Array(W * H * 4).fill(Infinity), from = new Int32Array(W * H * 4).fill(-1), h = new Heap(), goal = new Map<number, { k: number; cost: number; foot: P }>(), start = new Map<number, P>(), guess = (x: number, y: number) => Math.max(0, Math.abs(x - b[0]) + Math.abs(y - b[1]) - 4);
    for (const q of doors(b)) goal.set(id(...q.p) * 4 + ((q.k + 2) % 4), { k: q.k, cost: q.cost + port[id(...q.p)] * 9, foot: q.foot });
    for (const q of doors(a)) { const [x, y] = q.p; if (x < 0 || y < 0 || x >= W || y >= H || box[id(x, y)]) continue; const s = id(x, y) * 4 + q.k, c = q.cost + port[id(x, y)] * 9 + (q.k === 2 ? 3 : q.k % 2 ? 1.5 : 0); if (c < best[s]) { best[s] = c; start.set(s, q.foot); h.push(c + guess(x, y), s); } }
    let end = -1;
    while (h.a.length) {
      const [f, s] = h.pop(); const k = s & 3, n = s >> 2, x = n % W, y = (n - x) / W; if (f > best[s] + guess(x, y) + 1e-6) continue; if (goal.has(s) && goal.get(s)!.cost >= 0) { end = s; break; }
      for (let t = 0; t < 4; t++) { if (t === (k + 2) % 4) continue; const nx = x + DIR[t][0], ny = y + DIR[t][1]; if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue; const m = id(nx, ny); if (box[m]) continue; const ns = m * 4 + t, g = goal.get(ns), c = best[s] + 1 + (t !== k ? 4 : 0) + along[t & 1][m] * 7 + along[1 - (t & 1)][m] * 1.2 + (g?.cost ?? 0); if (c < best[ns]) { best[ns] = c; from[ns] = s; h.push(c + guess(nx, ny), ns); } }
    }
    if (end < 0) { out[i] = [a, [b[0], a[1]], b]; continue; }
    const pts: P[] = [], g = goal.get(end)!; let s = end; for (;;) { const n = s >> 2, x = n % W, y = (n - x) / W; pts.push([x, y]); along[s & 1][n]++; if (from[s] < 0) { port[n]++; break; } s = from[s]; } port[end >> 2]++;
    const way: P[] = [start.get(s)!, ...pts.reverse(), g.foot]; out[i] = way.filter((p, j) => !j || j === way.length - 1 || (way[j - 1][0] - p[0]) * (way[j + 1][1] - p[1]) !== (way[j - 1][1] - p[1]) * (way[j + 1][0] - p[0]));
  }
  return out.map((w) => w.map(([x, y]): P => [x - pad, y - pad]));
}

/** A line through corner points with the corners rounded. */
export function rounded(p: P[], r: number): string {
  const f = (n: number) => n.toFixed(1); let d = `M${f(p[0][0])} ${f(p[0][1])}`;
  for (let i = 1; i < p.length - 1; i++) { const [a, b, c] = [p[i - 1], p[i], p[i + 1]], la = Math.hypot(a[0] - b[0], a[1] - b[1]), lc = Math.hypot(c[0] - b[0], c[1] - b[1]), q = Math.min(r, la / 2, lc / 2) || 0; if (!la || !lc) continue; d += `L${f(b[0] + ((a[0] - b[0]) / la) * q)} ${f(b[1] + ((a[1] - b[1]) / la) * q)}Q${f(b[0])} ${f(b[1])} ${f(b[0] + ((c[0] - b[0]) / lc) * q)} ${f(b[1] + ((c[1] - b[1]) / lc) * q)}`; }
  return `${d}L${f(p.at(-1)![0])} ${f(p.at(-1)![1])}`;
}

export interface Rect { x: number; y: number; w: number; h: number }
const over = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y));
/** The best spot for a label along a line: on nothing else if there is one, off the line's own corners and other lines, and
 * near the middle. It sits on the line, or right beside it when the line is too short to carry it. */
export function spot(line: P[], w: number, h: number, taken: Rect[], others: P[][] = []): Rect {
  const dots = others.flatMap((o) => o.slice(1).flatMap((p, i) => { const a = o[i], n = Math.ceil(Math.hypot(p[0] - a[0], p[1] - a[1]) / 9); return Array.from({ length: n + 1 }, (_, k): P => [a[0] + ((p[0] - a[0]) * k) / (n || 1), a[1] + ((p[1] - a[1]) * k) / (n || 1)]); })), bends = line.slice(1, -1).filter((b, i) => { const a = line[i], c = line[i + 2], u = Math.atan2(b[1] - a[1], b[0] - a[0]), v = Math.atan2(c[1] - b[1], c[0] - b[0]); return Math.cos(u - v) < 0.7; }), holds = (r: Rect, [x, y]: P, m = 0) => x > r.x - m && x < r.x + r.w + m && y > r.y - m && y < r.y + r.h + m, size = w * h;
  let best: Rect | undefined, low = Infinity; const len = line.slice(1).map((p, i) => Math.hypot(p[0] - line[i][0], p[1] - line[i][1])), all = len.reduce((a, b) => a + b, 0); let gone = 0;
  line.slice(1).forEach((p, i) => { const a = line[i]; for (let k = 0; k <= 8; k++) for (const side of [0, 1, -1]) { const t = k / 8, r = { x: a[0] + (p[0] - a[0]) * t - w / 2 + side * (w / 2 + 5), y: a[1] + (p[1] - a[1]) * t - h / 2, w, h }, c = taken.reduce((s, q) => s + over(r, q), 0) + (Math.abs((gone + len[i] * t) / (all || 1) - 0.5) * size) / 6 + (side ? size * 0.16 : 0) + bends.filter((b) => holds(r, b, side ? 0 : 4)).length * size * 0.22 + Math.min(4, dots.filter((q) => holds(r, q)).length) * size * 0.07; if (c < low) { low = c; best = r; } } gone += len[i]; });
  taken.push(best!); return best!;
}
