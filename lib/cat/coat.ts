// Coats (2026-12-12, your review: "coat colour can be a portfolio option, but keep it to a few for now, like leopard
// print, white with brown spots, white with black spots"). A coat is a base colour filled inside the outline plus
// markings. Markings are placed in body coordinates (along the spine, a leg, the tail, or in head space), so when the
// cat moves they move with it. Each layer clips its markings to its own silhouette.
import { add, clamp, dist, lerp, mul, norm, perp, rot, sub, toWorld, type V } from "./geom.ts";
import type { Skeleton } from "./rig.ts";

export const CAT_COATS = ["none", "leopard", "white-brown", "white-black", "ginger-tabby"] as const;
export type CatCoat = (typeof CAT_COATS)[number];

/** A coat: base colour, marking colour (and a rosette centre for leopard). The outline keeps the portfolio's cat line
 * colour, so it stays visible on light and dark pages alike. */
export interface CoatInfo { id: CatCoat; name: string; base: string; mark: string; inner?: string }

export const COAT: Record<CatCoat, CoatInfo> = {
  none: { id: "none", name: "Line only", base: "", mark: "" },
  leopard: { id: "leopard", name: "Leopard print", base: "#e3b46a", mark: "#2e2218", inner: "#c98a3e" },
  "white-brown": { id: "white-brown", name: "White with brown spots", base: "#fbf8f2", mark: "#8a5733" },
  "white-black": { id: "white-black", name: "White with black spots", base: "#fbf8f2", mark: "#262321" },
  "ginger-tabby": { id: "ginger-tabby", name: "Ginger tabby", base: "#eaa660", mark: "#b0602a" },
};

/** The colours of a coat's interior lines (nose, mouth, whiskers, ear, haunch), fur and edge. The fur is exactly the
 * body colour so it reads as part of the coat; the lines are the base made deeper so they show on the coat. The edge is
 * the base only a little deeper (2026-12-13 review: "as close to the coat colour as possible"): it is drawn behind the
 * body, so only its outer half shows, just enough to set a white coat apart from a light page. It's never chosen
 * separately. The eyes keep their black outline (rig.ts EYE). */
export function coatInk(coat: CatCoat): { line: string; fur: string; edge: string } | null {
  if (coat === "none") return null;
  const deeper = (t: number) => "#" + [1, 3, 5].map((i) => Math.round(parseInt(COAT[coat].base.slice(i, i + 2), 16) * (1 - t)).toString(16).padStart(2, "0")).join("");
  return { line: deeper(0.34), fur: COAT[coat].base, edge: deeper(EDGE_DEEPER) };
}

/** How much darker than the coat its edge is (0 = the coat colour itself). */
export const EDGE_DEEPER = 0.15;

export interface Mark { d: string; fill: string }
/** Markings per drawing layer: far side, body, and a tail curled in front. */
export interface CoatMarks { far: Mark[]; body: Mark[]; front: Mark[] }

// ---- small geometry helpers ----

const rnd = (seed: number) => { let x = Math.sin(seed * 91.7 + 13.1) * 43758.5453; return () => { x = Math.sin(x * 12.9898 + 78.233) * 43758.5453; return x - Math.floor(x); }; };
const f1 = (n: number) => Math.round(n * 100) / 100;
const path = (pts: V[]) => `M${pts.map((p) => `${f1(p[0])} ${f1(-p[1])}`).join("L")}Z`;

/** Closed Catmull-Rom through key points. */
function closed(k: V[], per = 5): V[] {
  const n = k.length, out: V[] = [];
  for (let i = 0; i < n; i++) {
    const p0 = k[(i - 1 + n) % n], p1 = k[i], p2 = k[(i + 1) % n], p3 = k[(i + 2) % n];
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  return out;
}

/** An irregular, organic blob (never a circle): radii jitter around an ellipse. */
function blob(c: V, rx: number, ry: number, angle: number, r: () => number, jag = 0.28): string {
  const n = 9, k: V[] = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + r() * 0.3;
    const j = 1 - jag / 2 + r() * jag;
    k.push(add(c, rot([Math.cos(a) * rx * j, Math.sin(a) * ry * j], angle)));
  }
  return path(closed(k));
}

/** A tapered band (stripe) through points, as a filled outline. */
function band(pts: V[], w: number): string {
  if (pts.length < 2) return "";
  const L: V[] = [], R: V[] = [];
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const nn = perp(norm(sub(b, a)));
    const t = i / (pts.length - 1);
    const ww = w * (0.35 + 0.65 * Math.sin(Math.PI * clamp(t * 0.9 + 0.08, 0, 1)));
    L.push(add(p, mul(nn, ww / 2))); R.push(sub(p, mul(nn, ww / 2)));
  });
  return path(closed([...L, ...R.reverse()], 3));
}

// ---- body coordinates ----

interface Frames {
  /** Torso: u 0 (rump) → 1 (withers); v 0 (back) → 1 (belly). */
  torso: (u: number, v: number) => V; torsoDir: (u: number) => number;
  /** A limb or the tail: u 0 (top) → 1 (paw / tip) along the chain; v −1..1 across, scaled by the local thickness. */
  chain: (pts: V[], u: number, v: number, r0: number, r1: number) => V; chainDir: (pts: V[], u: number) => number;
  head: (x: number, y: number) => V; headA: number;
}

function frames(s: Skeleton): Frames {
  const sp = s.spine, depth = 12.6 * (s.pose.chest ?? 1);
  const along = (pts: V[], u: number) => {
    const segs = pts.slice(1).map((p, i) => dist(pts[i], p));
    const total = segs.reduce((a, b) => a + b, 0);
    let d = clamp(u, 0, 1) * total, i = 0;
    while (i < segs.length - 1 && d > segs[i]) { d -= segs[i]; i++; }
    const t = segs[i] ? d / segs[i] : 0;
    return { p: lerp(pts[i], pts[i + 1], t), dir: norm(sub(pts[i + 1], pts[i])) };
  };
  const ang = (d: V) => (Math.atan2(d[1], d[0]) * 180) / Math.PI;
  return {
    torso: (u, v) => { const a = along(sp, u); return add(a.p, mul(perp(a.dir), -(v * depth - 0.6))); },
    torsoDir: (u) => ang(along(sp, u).dir),
    chain: (pts, u, v, r0, r1) => { const a = along(pts, u); return add(a.p, mul(perp(a.dir), v * (r0 + (r1 - r0) * u))); },
    chainDir: (pts, u) => ang(along(pts, u).dir),
    head: (x, y) => toWorld(s.headF, [x, y]), headA: s.headF.a,
  };
}

// ---- the coats ----

function patches(s: Skeleton, info: CoatInfo, seed: number): CoatMarks {
  const F = frames(s), r = rnd(seed), out: CoatMarks = { far: [], body: [], front: [] };
  const fill = info.mark;
  const tailLayer = s.pose.tailZ === "front" ? out.front : s.pose.tailZ === "behind" ? out.far : out.body;
  // two or three large patches on the body, one over an ear and eye, a dark tail with a light tip
  const body: [number, number, number, number][] = [[0.22, 0.25, 7.5, 5], [0.62, 0.18, 6.5, 4.5], [0.4, 0.62, 4, 3]];
  for (const [u, v, rx, ry] of body) out.body.push({ d: blob(F.torso(u, v), rx, ry, F.torsoDir(u) + (r() - 0.5) * 30, r, 0.35), fill });
  out.body.push({ d: blob(F.head(-0.8, 1.6), 2.6 * 1.62, 2.2 * 1.62, F.headA - 20, r, 0.3), fill });
  out.body.push({ d: blob(F.chain(s.legs.hn.slice(0, 3), 0.15, 0, 4, 2), 4, 3.2, 0, r, 0.3), fill });
  tailLayer.push({ d: band(s.tail.slice(0, 9), 3.6), fill });
  // and a scatter of smaller spots, so it reads as spotted rather than two-tone
  for (const [u, v, rr] of [[0.08, 0.55, 1.6], [0.5, 0.42, 1.3], [0.82, 0.5, 1.5], [0.3, 0.85, 1.1], [0.7, 0.8, 1.2], [0.95, 0.25, 1.0]] as const)
    out.body.push({ d: blob(F.torso(u, v), rr * 1.2, rr, r() * 180, r, 0.4), fill });
  out.body.push({ d: blob(F.chain(s.legs.fn.slice(0, 4), 0.55, 0, 2, 1), 1.0, 0.8, 0, r), fill });
  out.far.push({ d: blob(F.chain(s.legs.hf.slice(0, 4), 0.45, 0, 2, 1), 1.1, 0.8, 0, r), fill });
  return out;
}

function leopard(s: Skeleton, info: CoatInfo): CoatMarks {
  const F = frames(s), r = rnd(7), out: CoatMarks = { far: [], body: [], front: [] };
  const rosette = (c: V, R: number, a0: number, to: Mark[]) => {
    to.push({ d: blob(c, R * 0.62, R * 0.5, a0, r, 0.3), fill: info.inner! });
    const arcs = 3 + Math.floor(r() * 2);
    for (let i = 0; i < arcs; i++) {
      const a = a0 + (i / arcs) * 360 + r() * 40;
      const p = add(c, rot([R, 0], a));
      to.push({ d: blob(p, R * 0.5, R * 0.22, a + 90, r, 0.35), fill: info.mark });
    }
  };
  // rosettes over the torso and haunch, in loose staggered rows
  for (let row = 0; row < 3; row++) for (let i = 0; i < 6; i++) {
    const u = 0.06 + (i + (row % 2) * 0.5) / 6.4 + (r() - 0.5) * 0.05, v = 0.14 + row * 0.27 + (r() - 0.5) * 0.06;
    if (u > 0.98) continue;
    rosette(F.torso(u, v), 1.35 + r() * 0.35, r() * 360, out.body);
  }
  // small solid spots on the head, chest and legs; rings toward the tail tip
  for (const [x, y] of [[-0.6, 2.1], [0.4, 2.4], [-1.6, 1.4], [-1.2, -0.4], [-0.2, -1.6]] as V[]) out.body.push({ d: blob(F.head(x, y), 0.55, 0.42, r() * 180, r), fill: info.mark });
  const legSpots = (leg: V[], to: Mark[]) => { for (let i = 0; i < 4; i++) to.push({ d: blob(F.chain(leg, 0.15 + i * 0.2, (r() - 0.5) * 1.1, 3, 1.2), 0.75, 0.55, r() * 180, r), fill: info.mark }); };
  legSpots(s.legs.fn.slice(0, 4), out.body); legSpots(s.legs.hn.slice(0, 4), out.body);
  legSpots(s.legs.ff.slice(0, 4), out.far); legSpots(s.legs.hf.slice(0, 4), out.far);
  const tailLayer = s.pose.tailZ === "front" ? out.front : s.pose.tailZ === "behind" ? out.far : out.body;
  for (let i = 0; i < 9; i++) {
    const u = 0.08 + i * 0.105, ring = u > 0.55;
    const c = F.chain(s.tail, u, 0, 1.3, 0.8);
    tailLayer.push({ d: ring ? band([F.chain(s.tail, u, -2, 1.3, 0.8), c, F.chain(s.tail, u, 2, 1.3, 0.8)], 0.9) : blob(F.chain(s.tail, u, (r() - 0.5) * 1.2, 1.3, 0.8), 0.7, 0.5, r() * 180, r), fill: info.mark });
  }
  return out;
}

function tabby(s: Skeleton, info: CoatInfo): CoatMarks {
  const F = frames(s), r = rnd(3), out: CoatMarks = { far: [], body: [], front: [] };
  // stripes run from the back down the flanks, leaning toward the tail
  for (let i = 0; i < 9; i++) {
    const u = 0.06 + i * 0.105;
    const pts: V[] = [0, 0.18, 0.36, 0.52].map((v, j) => F.torso(u - v * 0.06 + (j % 2 ? 0.012 : -0.01) * (r() + 0.5), v));
    out.body.push({ d: band(pts, 1.15), fill: info.mark });
  }
  // forehead "M", a cheek line from the eye, bars on the legs, rings on the tail
  for (const dx of [-0.5, 0.15, 0.75]) out.body.push({ d: band([F.head(dx, 3.0), F.head(dx + 0.1, 2.2), F.head(dx + 0.05, 1.6)], 0.35 * 1.62), fill: info.mark });
  out.body.push({ d: band([F.head(1.6, 0.25), F.head(0.6, -0.2), F.head(-0.6, -0.4)], 0.3 * 1.62), fill: info.mark });
  const bars = (leg: V[], to: Mark[]) => { for (let i = 0; i < 4; i++) { const u = 0.3 + i * 0.16; to.push({ d: band([F.chain(leg, u, -1.6, 3, 1.2), F.chain(leg, u + 0.02, 0, 3, 1.2), F.chain(leg, u, 1.6, 3, 1.2)], 0.7), fill: info.mark }); } };
  bars(s.legs.fn.slice(0, 4), out.body); bars(s.legs.hn.slice(0, 4), out.body);
  bars(s.legs.ff.slice(0, 4), out.far); bars(s.legs.hf.slice(0, 4), out.far);
  const tailLayer = s.pose.tailZ === "front" ? out.front : s.pose.tailZ === "behind" ? out.far : out.body;
  for (let i = 0; i < 7; i++) { const u = 0.12 + i * 0.13; tailLayer.push({ d: band([F.chain(s.tail, u, -2, 1.3, 0.8), F.chain(s.tail, u, 0, 1.3, 0.8), F.chain(s.tail, u, 2, 1.3, 0.8)], 1.0), fill: info.mark }); }
  return out;
}

/** The markings for a coat on a solved skeleton (empty for "none"). */
export function coatMarks(s: Skeleton, coat: CatCoat): CoatMarks {
  const info = COAT[coat];
  if (coat === "leopard") return leopard(s, info);
  if (coat === "ginger-tabby") return tabby(s, info);
  if (coat === "white-brown") return patches(s, info, 11);
  if (coat === "white-black") return patches(s, info, 29);
  return { far: [], body: [], front: [] };
}
