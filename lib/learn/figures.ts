/**
 * Small line drawings of solid things for the openings of chapters. Each is an object that answers the pointer: `aim`
 * turns a pointer position into targets, springs carry the parts there, `draw` places the solids for the current
 * values. Hit areas always use the resting pose, so nothing slips out from under the pointer. One part is bright.
 */
export type P3 = [number, number, number];
export type Shape =
  | { k: "solid"; b: [number, number, number, number]; r: number; z: [number, number]; hi?: boolean }
  | { k: "line"; p: P3[]; hi?: boolean; soft?: boolean }
  | { k: "dot"; p: P3; hi?: boolean };
export type Figure = { rest: number[]; bright: number; aim: (sx: number, sy: number) => { to: number[]; pick: number }; draw: (v: number[], pick: number) => Shape[] };

export const W = 320, H = 240;
const CX = 160, CY = 146, A = 0.866;
export const proj = ([x, y, z]: P3): [number, number] => [CX + (x - y) * A, CY + (x + y) * 0.5 - z];
const ground = (sx: number, sy: number) => { const u = (sx - CX) / A, v = (sy - CY) * 2; return [(u + v) / 2, (v - u) / 2]; };
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v)), range = (n: number) => Array.from({ length: n }, (_, i) => i);
const nearest = (n: number, d: (i: number) => number) => range(n).reduce((a, i) => (d(i) < d(a) ? i : a), 0);

// ---------- outlines ----------
const ring = ([x0, y0, x1, y1]: [number, number, number, number], r: number, z: number): [number, number][] => {
  const k = Math.min(r, (x1 - x0) / 2, (y1 - y0) / 2), n = k > 20 ? 10 : 5, at: [number, number, number][] = [[x1 - k, y1 - k, 0], [x0 + k, y1 - k, 1], [x0 + k, y0 + k, 2], [x1 - k, y0 + k, 3]];
  return at.flatMap(([x, y, q]) => range(n + 1).map((i) => { const a = (q + i / n) * (Math.PI / 2); return proj([x + k * Math.cos(a), y + k * Math.sin(a), z]); }));
};
const hull = (pts: [number, number][]) => {
  const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l: [number, number][]) => { const o: [number, number][] = []; for (const p of l) { while (o.length > 1 && (o[o.length - 1][0] - o[o.length - 2][0]) * (p[1] - o[o.length - 2][1]) - (o[o.length - 1][1] - o[o.length - 2][1]) * (p[0] - o[o.length - 2][0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; };
  return [...half(s), ...half(s.reverse())];
};
const path = (p: [number, number][], shut = false) => p.map((q, i) => `${i ? "L" : "M"}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join("") + (shut ? "Z" : "");
/** a solid is its outline and one dim crease: the near edge of its top */
export function outline(s: Extract<Shape, { k: "solid" }>): [string, string] {
  const inset = 2, [x0, y0, x1, y1] = s.b, top = ring([x0 + inset, y0 + inset, x1 - inset, y1 - inset], Math.max(1, s.r - inset), s.z[1]), n = top.length;
  let l = 0, r = 0; top.forEach((p, i) => { if (p[0] < top[l][0]) l = i; if (p[0] > top[r][0]) r = i; });
  const walk = (from: number, to: number) => { const o = [top[from]]; for (let i = from; i !== to;) { i = (i + 1) % n; o.push(top[i]); } return o; }, a = walk(l, r), b = walk(r, l), low = (q: [number, number][]) => q.reduce((m, p) => m + p[1], 0) / q.length;
  return [path(hull([...ring(s.b, s.r, s.z[0]), ...ring(s.b, s.r, s.z[1])]), true), path(low(a) > low(b) ? a : b)];
}
export const trace = (p: P3[]) => path(p.map(proj));

// ---------- the objects ----------
const box = (x: number, y: number, w: number, d: number, z0: number, z1: number, r: number, hi?: boolean): Shape => ({ k: "solid", b: [x - w / 2, y - d / 2, x + w / 2, y + d / 2], r, z: [z0, z1], hi });

/** a field of pillars: the ground rises under the pointer */
const pillars = ((): Figure => {
  const n = 5, g = 27, at = range(n * n).map((i) => [((i % n) - 2) * g, (Math.floor(i / n) - 2) * g]).sort((a, b) => a[0] + a[1] - b[0] - b[1]), hump = (x: number, y: number, h: number, s: number) => at.map(([a, b]) => 9 + h * Math.exp(-((a - x) ** 2 + (b - y) ** 2) / s));
  const rest = hump(-26, 8, 50, 1500).map((v, i) => v + hump(40, -40, 24, 900)[i] - 9), bright = nearest(at.length, (i) => -rest[i]);
  return { rest, bright, aim: (sx, sy) => { const [x, y] = ground(sx, sy + 12), cx = clamp(x, -2 * g, 2 * g), cy = clamp(y, -2 * g, 2 * g); return { to: hump(cx, cy, 58, 1700), pick: nearest(at.length, (i) => (at[i][0] - cx) ** 2 + (at[i][1] - cy) ** 2) }; }, draw: (v, p) => at.map(([x, y], i) => box(x, y, 21, 21, 0, v[i], 4, i === p)) };
})();

/** a pile of plates: the one you point at slides out */
const plates = ((): Figure => {
  const n = 7, gap = 14, z = (i: number) => i * gap - 14, lean = [0, 5, -3, 4, -5, 2, -2], rest = range(n).map((i) => (i === 4 ? 26 : 0));
  return { rest, bright: 4, aim: (_, sy) => { const p = nearest(n, (i) => Math.abs(CY + 28 - z(i) - 5 - sy)); return { to: range(n).map((i) => (i === p ? 42 : 0)), pick: p }; }, draw: (v, p) => range(n).map((i) => box(lean[i] + v[i], -lean[i] * 0.6, 96, 96, z(i), z(i) + 9, 16, i === p)) };
})();

/** a family tree on a table: the way from a piece back to the first one rises */
const tree = ((): Figure => {
  const node = range(7).map((i) => { const l = Math.floor(Math.log2(i + 1)), k = i + 1 - 2 ** l, u = ((k - (2 ** l - 1) / 2) * 290) / 2 ** l, v = -104 + l * 96; return [(u + v) / 2, (v - u) / 2] as const; }), up = (i: number) => { const o = [i]; while (o[0] > 0) o.unshift((o[0] - 1) >> 1); return o; }, lift = (p: number, h: number) => range(7).map((i) => (up(p).includes(i) ? h : 0) + 13);
  return { rest: lift(4, 13), bright: 4, aim: (sx, sy) => { const p = nearest(7, (i) => { const [a, b] = proj([node[i][0], node[i][1], 14]); return (a - sx) ** 2 + (b - sy) ** 2; }); return { to: lift(p, 24), pick: p }; },
    draw: (v, p) => { const way = up(p); return [...range(6).map((j): Shape => { const i = j + 1, a = node[(i - 1) >> 1], b = node[i]; return { k: "line", p: [[a[0], a[1], 0], [b[0], b[1], 0]], hi: way.includes(i) }; }), ...range(7).map((i) => box(node[i][0], node[i][1], 34, 34, 0, v[i], 8, i === p))]; } };
})();

/** pegs joined by string: a peg and the ones it's tied to stand up */
const pegs = ((): Figure => {
  const at = [[-78, -40], [-28, -74], [-38, 8], [22, -26], [74, -62], [-52, 66], [12, 46], [66, 14], [58, 74]].map(([x, y]) => [x, y] as const), tie = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4], [2, 5], [2, 6], [3, 7], [4, 7], [6, 7], [6, 8], [5, 6]], order = range(9).sort((a, b) => at[a][0] + at[a][1] - at[b][0] - at[b][1]);
  const near = (p: number) => range(9).map((i) => (i === p ? 46 : tie.some((t) => t.includes(p) && t.includes(i)) ? 30 : 15));
  return { rest: near(2), bright: 2, aim: (sx, sy) => { const p = nearest(9, (i) => { const [a, b] = proj([at[i][0], at[i][1], 12]); return (a - sx) ** 2 + (b - sy) ** 2; }); return { to: near(p), pick: p }; },
    draw: (v, p) => [...tie.map((t): Shape => ({ k: "line", p: [[...at[t[0]], 0], [...at[t[1]], 0]], hi: t.includes(p) })), ...order.map((i) => box(at[i][0], at[i][1], 22, 22, 0, v[i], 11, i === p))] };
})();

/** a rack of machines: one comes out on its rails */
const rack = ((): Figure => {
  const n = 5, h = 21, gap = 25, z = (i: number) => i * gap - 28, rest = [0, 30, 0, 0, 9];
  return { rest, bright: 1, aim: (_, sy) => { const p = nearest(n, (i) => Math.abs(CY + 24 - z(i) - h / 2 - sy)); return { to: range(n).map((i) => (i === p ? 48 : 0)), pick: p }; },
    draw: (v, p) => range(n).flatMap((i): Shape[] => { const y = v[i] - 6, f = y + 42, m = z(i) + h / 2; return [box(-4, y, 92, 84, z(i), z(i) + h, 5, i === p), { k: "line", p: [[-38, f, m + 4], [-8, f, m + 4]], soft: true }, { k: "line", p: [[-38, f, m - 3], [-8, f, m - 3]], soft: true }, { k: "dot", p: [30, f, m], hi: i === p }]; }) };
})();

/** a stack of disks: it opens at the one you point at */
const disks = ((): Figure => {
  const n = 5, h = 15, gap = 19, z = (i: number) => i * gap - 28, open = (p: number, g: number) => range(n).map((i) => (i > p ? g : 0));
  return { rest: open(2, 20), bright: 2, aim: (_, sy) => { const p = nearest(n, (i) => Math.abs(CY + 34 - z(i) - h / 2 - sy)); return { to: open(p, 34), pick: p }; },
    draw: (v, p) => range(n).flatMap((i): Shape[] => { const a = z(i) + v[i]; return [box(0, 0, 128, 128, a, a + h, 64, i === p), { k: "line", p: range(17).map((j): P3 => { const q = (j / 16) * Math.PI * 2; return [15 * Math.cos(q), 15 * Math.sin(q), a + h]; }), soft: true }]; }) };
})();

/** crates on a belt: the one you point at is picked up and the others make room */
const belt = ((): Figure => {
  const n = 5, g = 41, size = [26, 32, 22, 30, 26], tall = [24, 34, 18, 28, 22], x = (i: number) => (i - 2) * g, pose = (p: number, h: number) => range(2 * n).map((k) => (k < n ? (k === p ? h : 0) : Math.sign(k - n - p) * (h / 7)));
  return { rest: pose(1, 20), bright: 1, aim: (sx, sy) => { const p = nearest(n, (i) => { const [a, b] = proj([x(i), 0, 18]); return (a - sx) ** 2 + ((b - sy) / 2.5) ** 2; }); return { to: pose(p, 36), pick: p }; },
    draw: (v, p) => [box(0, 0, 226, 58, -12, 0, 16), ...range(n).map((i) => box(x(i) + v[n + i], 0, size[i], 34, v[i], v[i] + tall[i], 4, i === p))] };
})();

/** thin sheets with a grid of points: they part, and one is chosen */
const layers = ((): Figure => {
  const n = 4, z = (i: number, g: number) => (i - 1.5) * g + 18, rest = range(n).map((i) => z(i, 30));
  return { rest, bright: 2, aim: (sx, sy) => { const g = 22 + 15 * clamp(sx / W, 0, 1); return { to: range(n).map((i) => z(i, g)), pick: nearest(n, (i) => Math.abs(CY + 14 - rest[i] - sy)) }; },
    draw: (v, p) => range(n).flatMap((i): Shape[] => [...(i ? [[-48, 48], [48, 48], [48, -48]].map(([x, y]): Shape => ({ k: "line", p: [[x, y, v[i - 1] + 4], [x, y, v[i]]], soft: true })) : []), box(0, 0, 116, 116, v[i], v[i] + 4, 14, i === p), ...range(9).map((d): Shape => ({ k: "dot", p: [((d % 3) - 1) * 33, (Math.floor(d / 3) - 1) * 33, v[i] + 4], hi: i === p }))]) };
})();

/** a tray of cards: the one you point at stands up */
const cards = ((): Figure => {
  const n = 9, g = 18, x = (i: number) => (i - 4) * g, pose = (p: number, h: number) => range(2 * n).map((k) => (k < n ? (k === p ? h : 0) : Math.sign(k - n - p) * (h / 6)));
  return { rest: pose(5, 22), bright: 5, aim: (sx, sy) => { const u = (sx - CX) / A, w = (sy - CY + 30) * 2, p = nearest(n, (i) => Math.abs(x(i) - clamp((u + w) / 2, x(0), x(8)))); return { to: pose(p, 34), pick: p }; },
    draw: (v, p) => [box(0, 0, 196, 104, -16, -6, 12), ...range(n).flatMap((i): Shape[] => { const a = x(i) + v[n + i]; return [box(a, 0, 5, 88, v[i] - 6, v[i] + 50, 2, i === p), { k: "line", p: [[a + 2.5, 34, v[i] + 40], [a + 2.5, 6, v[i] + 40]], soft: true }]; })] };
})();

export const FIGURES = { pillars, plates, tree, pegs, rack, disks, belt, layers, cards };
export type FigureId = keyof typeof FIGURES;

const BY: Record<FigureId, string> = {
  pillars: "complexity arrays-hashing two-pointers sliding-window binary-search bits math strings range-queries matrix sorting greedy intervals dp-1d dp-2d dp-knapsack dp-advanced advanced-techniques estimation ai-math ai-ml-basics ai-metrics ai-recsys ai-evals",
  plates: "stack mono-deque linked-list design-ds lld-quality patterns-creational-structural ai-context-engineering ai-prompting",
  tree: "trees bst tries heap backtracking union-find ai-classic-models ai-decoding ai-reasoning oop-solid",
  pegs: "graph-traversal topo-sort shortest-paths advanced-graphs networking multi-region ai-kg-rag-case ai-agents ai-mcp patterns-behavioral ai-embeddings",
  rack: "hld-framework load-balancing reliability google-papers security ai-production ai-inference ai-system-design ai-at-google lld-framework",
  disks: "databases caching replication partitioning transactions storage-search ai-vector-search ai-rag ai-data",
  belt: "messaging stream-processing rate-limiting-concept frontend-design ai-tokenization ai-rnn ai-pytorch concurrency concurrency-practice ai-safety",
  layers: "ai-history ai-neural-nets ai-cnn ai-transformers ai-llm-training ai-alignment ai-fine-tuning ai-multimodal ai-generative-images",
  cards: "",
};
const OF = new Map(Object.entries(BY).flatMap(([f, ids]) => ids.split(" ").filter(Boolean).map((id) => [id, f as FigureId])));
/** the drawing for a chapter: what it's about if we have it, otherwise a tray of cards */
export const figureOf = (chapter: string): FigureId => OF.get(chapter) ?? "cards";
export const PLACED = [...OF.keys()];
