// The cat rig (req6 §5.1–5.2). A pose (a few numbers) → a skeleton (joints solved with inverse kinematics) → a body made
// of soft shapes that blend into each other (signed distance fields) → its outline traced as one continuous contour and
// inked with a variable-width line. Interior lines (haunch, elbow, eye, nose, mouth, inner ear) are separate tapered
// strokes. Everything is one colour. Units are centimetres of a domestic short-haired cat, y up, the cat faces +x.
import {
  add, angleOf, clamp, cubic, gridContours, dir, dist, ik2, lerp, loopRibbon, mix, mul, norm, perp, resample, rot,
  sdRoundCone, sdTriangle, smin, smoothLoop, spline, strokeRibbon, sub, toWorld, type Frame, type V,
} from "./geom.ts";
import { furTufts, outlineScale } from "./fur.ts";

// ---- proportions (cm), from domestic-cat skeletal measurements ----
export const DIM = {
  scapula: 6.5, humerus: 9.5, radius: 9.5, metacarpus: 3.2, frontToe: 1.9,
  femur: 10.5, tibia: 11.5, metatarsus: 6.8, hindToe: 2.2,
  neck: 4.4, tailSeg: 2.7, tailN: 10,
};

/** Head scale: head-local units → cm. Slightly above life size, as illustrators do, so the face reads at small sizes. */
const HEAD = 1.62;

export interface LegPose {
  /** Where the paw's pad sits (ground contact point when standing). */
  paw: V;
  /** Direction of the lowest bone (metacarpus/metatarsus), degrees, measured from the paw up toward the wrist/hock. */
  low: number;
  /** Direction the toes point, degrees (0 = flat forward). */
  toe?: number;
}

export interface Pose {
  /** Sacrum: top of the pelvis, where the spine meets the tail. */
  rump: V;
  /** Withers: top of the shoulder blades. */
  withers: V;
  /** Spine arch in cm (+ bows the back upward, − sags it). */
  arch?: number;
  /** Shoulder-blade angle (deg) from the spine's down-normal toward the head; each side can swing during a stride. */
  scapNear?: number; scapFar?: number;
  /** Neck direction (deg) and head angle (deg, 0 = nose forward and level). */
  neck: number; head: number;
  /** Head turned to look back over the shoulder (drawn mirrored). */
  lookBack?: boolean;
  /** Head detail: eyes 1 open → 0 shut; jaw 0 closed → 1 wide open; ears 0 up → 1 flattened back. */
  eye?: number; jaw?: number; ears?: number;
  /** Tail: angle at the base (deg) and per-segment bend (deg), or explicit segment angles (relative bends). */
  tail: { base: number; bend: number; curl?: number; wave?: number; phase?: number } | { base: number; bends: number[] };
  /** Where the tail is drawn: blended into the body (default), behind it, or curled in front of it. */
  tailZ?: "behind" | "front";
  legs: { fn: LegPose; ff: LegPose; hn: LegPose; hf: LegPose };
  /** Chest depth multiplier (breathing, crouch). */
  chest?: number;
}

export interface Skeleton {
  spine: V[];               // rump → withers, sampled
  hip: V; shoulderN: V; shoulderF: V;
  withersN: V;
  neckBase: V; atlas: V; headF: Frame;
  legs: Record<"fn" | "ff" | "hn" | "hf", V[]>; // top, mid, low, pad, toe
  tail: V[];
  pose: Pose;
}

const spinePoint = (p: Pose) => {
  const a = p.rump, b = p.withers;
  const n = perp(norm(sub(b, a)));
  const L = dist(a, b);
  const up = n[1] >= 0 ? n : mul(n, -1); // the side of the chord that faces "up" for this pose
  const arch = p.arch ?? 0;
  const c1 = add(lerp(a, b, 1 / 3), mul(up, arch));
  const c2 = add(lerp(a, b, 2 / 3), mul(up, arch));
  return { at: (t: number) => cubic(a, c1, c2, b, t), up, L };
};

function leg(top: V, lp: LegPose, l1: number, l2: number, l3: number, toeLen: number, bend: 1 | -1): V[] {
  const low = add(lp.paw, mul(dir(lp.low), l3));
  const mid = ik2(top, low, l1, l2, bend);
  const toe = add(lp.paw, mul(dir(lp.toe ?? 0), toeLen));
  return [top, mid, low, lp.paw, toe];
}

export function solve(p: Pose): Skeleton {
  const sp = spinePoint(p);
  const spine = Array.from({ length: 9 }, (_, i) => sp.at(i / 8));
  const tA = norm(sub(spine[1], spine[0]));
  const tB = norm(sub(spine[8], spine[7]));
  const downA = mul(perp(tA), -1), downB = mul(perp(tB), -1);
  // hip joint sits below and a little behind the sacrum; the shoulder joint hangs off the scapula
  const hip = add(add(p.rump, mul(downA, 4.2)), mul(tA, 0.2));
  const scap = (deg: number) => add(p.withers, mul(norm(rot(downB, deg)), DIM.scapula));
  const shoulderN = scap(p.scapNear ?? 28), shoulderF = scap(p.scapFar ?? 28);
  const neckBase = add(add(p.withers, mul(tB, 1.6)), mul(downB, 2.2));
  const atlas = add(neckBase, mul(dir(p.neck), DIM.neck));
  const back = !!p.lookBack;
  const ha = back ? 180 - p.head : p.head;
  const headF: Frame = { o: add(atlas, rot([2.6 * HEAD, back ? -1.15 * HEAD : 1.15 * HEAD], ha)), a: ha, s: HEAD, flipY: back };
  const legs = {
    fn: leg(shoulderN, p.legs.fn, DIM.humerus, DIM.radius, DIM.metacarpus, DIM.frontToe, -1),
    ff: leg(shoulderF, p.legs.ff, DIM.humerus, DIM.radius, DIM.metacarpus, DIM.frontToe, -1),
    hn: leg(hip, p.legs.hn, DIM.femur, DIM.tibia, DIM.metatarsus, DIM.hindToe, 1),
    hf: leg(hip, p.legs.hf, DIM.femur, DIM.tibia, DIM.metatarsus, DIM.hindToe, 1),
  };
  // tail: a chain of segments from just behind the sacrum
  const tail: V[] = [add(p.rump, mul(tA, -1.4))];
  let ang = p.tail.base;
  for (let i = 0; i < DIM.tailN; i++) {
    const t = i / (DIM.tailN - 1);
    if ("bends" in p.tail) ang += p.tail.bends[i] ?? 0;
    else ang += (i ? p.tail.bend : 0) + (p.tail.curl ?? 0) * t * t * t + (p.tail.wave ?? 0) * Math.sin((p.tail.phase ?? 0) - t * 3) * t;
    const segL = DIM.tailSeg * (1 - 0.15 * t);
    tail.push(add(tail[tail.length - 1], mul(dir(ang), segL)));
  }
  // the tail rests on the floor rather than passing through it
  for (let i = 1; i < tail.length; i++) if (tail[i][1] < 1.25) tail[i] = [tail[i][0], 1.25];
  return { spine, hip, shoulderN, shoulderF, withersN: p.withers, neckBase, atlas, headF, legs, tail, pose: p };
}

// ---- the body as blended shapes ----

interface Prim { d: (q: V) => number; k: number; ink: (q: V) => number; g?: V[]; r?: number[]; part?: string; at?: (q: V) => number; len?: number; seed?: number }

/** Names the body part of a group of shapes (fur.ts reads it). */
const tag = (part: string, ps: Prim[], seed = 0): Prim[] => ps.map((p, i) => ({ ...p, part, seed: seed + i * 0.37 }));

const cone = (a: V, b: V, ra: number, rb: number, k: number, ia: number, ib = ia): Prim => {
  const ab = sub(b, a), L2 = ab[0] * ab[0] + ab[1] * ab[1] || 1;
  return {
    d: (q) => sdRoundCone(q, a, b, ra, rb), k,
    ink: (q) => mix(ia, ib, clamp(((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / L2, 0, 1)),
    at: (q) => clamp(((q[0] - a[0]) * ab[0] + (q[1] - a[1]) * ab[1]) / L2, 0, 1), len: Math.sqrt(L2),
    g: [a, b], r: [ra, rb],
  };
};
const tri = (a: V, b: V, c: V, r: number, k: number, ink: number): Prim => ({ d: (q) => sdTriangle(q, a, b, c, r), k, ink: () => ink, g: [a, b, c] });

/** Head-local shapes (x toward the nose, origin at the skull's centre; the frame scales them to centimetres). */
const HINGE: V = [-1.0, -1.0];
/** Ear in head space: the base corners stay rooted on the skull. Flattening (0 → 1) doesn't rotate the whole ear (that
 * lifted its back corner off the skull); like a real cat's ear turning outward and back, the tip lowers backward and the
 * ear looks shorter from the side. `dx` shifts the far ear forward, `k` scales its height. */
const EAR_FRONT: V = [0.95, 2.7], EAR_BACK: V = [-2.3, 2.35];
function earLocal(ears: number, dx = 0, k = 1): { front: V; back: V; tip: V; at: (u: number, h: number) => V } {
  const front: V = [EAR_FRONT[0] + dx, EAR_FRONT[1]], back: V = [EAR_BACK[0] + dx, EAR_BACK[1]];
  const mid: V = [(front[0] + back[0]) / 2, (front[1] + back[1]) / 2];
  const lean = -1.5 - 60 * ears;                   // degrees from upright: upright at rest (as approved), back when flattened
  const h = 3.38 * k * (1 - 0.45 * ears);          // looks shorter as it turns outward
  const up = dir(90 + lean);
  const tip: V = [mid[0] + up[0] * h, mid[1] + up[1] * h];
  // a point inside the ear: u along the base (0 = front, 1 = back), hh from the base (0) to the tip (1)
  const at = (u: number, hh: number): V => lerp(lerp(front, back, u), tip, hh);
  return { front, back, tip, at };
}
function headPrims(s: Skeleton): { prims: Prim[]; farEar: Prim[] } {
  const f = s.headF, H = (x: number, y: number) => toWorld(f, [x, y]);
  const jaw = s.pose.jaw ?? 0, ears = s.pose.ears ?? 0;
  const J = (x: number, y: number) => add(H(...HINGE), rot(sub(H(x, y), H(...HINGE)), -jaw * 26)); // jaw swings down
  const near = earLocal(ears), far = earLocal(ears, 0.6, 0.94);
  const [ea, eb, ec] = [H(...near.front), H(...near.back), H(...near.tip)];
  const [fa, fb, fc] = [H(...far.front), H(...far.back), H(...far.tip)];
  return {
    prims: [
      ...tag("cranium", [cone(H(-1.3, 0.5), H(0.3, 0.7), 2.75, 2.65, 0.9, 0.62, 0.58)]), // cranium (longer than tall, not a circle)
      cone(H(0.7, 1.0), H(1.3, 0.55), 2.2, 2.0, 0.8, 0.56, 0.54),      // rounded forehead
      cone(H(1.9, -0.85), H(2.55, -1.0), 1.35, 1.0, 0.6, 0.48, 0.42),  // short muzzle, nose leather at the tip
      ...tag("cheek", [cone(H(-1.5, -0.9), H(1.2, -1.5), 2.3, 1.35, 1.3, 0.54, 0.46)]), // cheek and jowl
      ...tag("jaw", [cone(J(-0.6, -1.85), J(2.3, -2.0), 1.05, 0.6, 0.9, 0.46, 0.4)]), // lower jaw and chin
      tri(ea, eb, ec, 0.34, 1.3, 0.42),                                  // near ear
    ],
    farEar: [tri(fa, fb, fc, 0.26, 0.4, 0.34)],
  };
}

function bodyPrims(s: Skeleton): Prim[] {
  const p = s.pose, sp = s.spine, chest = p.chest ?? 1;
  const out: Prim[] = [];
  // torso: a core line below the spine; thickness profile rump → waist → chest
  const prof = [6.0, 6.3, 6.35, 6.25, 6.2, 6.25, 6.4, 6.6 * chest, 6.6 * chest];
  const core = sp.map((c, i) => {
    const t = norm(sub(sp[Math.min(8, i + 1)], sp[Math.max(0, i - 1)]));
    const down = mul(perp(t), -1);
    return add(c, mul(down, prof[i] - 0.6));
  });
  for (let i = 0; i < 8; i++) out.push(...tag("torso", [cone(core[i], core[i + 1], prof[i], prof[i + 1], i ? -1 : 0, mix(0.75, 0.82, i / 8))], i * 0.21));
  // chest/brisket: forward and down from the shoulder joint; the neck rises from the top of the chest
  const tB = norm(sub(sp[8], sp[7])), downB = mul(perp(tB), -1);
  const sternum = add(add(s.shoulderN, mul(tB, 1.6)), mul(downB, 2.4));
  out.push(...tag("chest", [cone(add(core[7], mul(tB, -1)), sternum, 5.6 * chest, 3.3, 2.0, 0.8, 0.72)]));
  out.push(...tag("neck", [cone(s.neckBase, s.atlas, 4.5, 2.7, 2.0, 0.72, 0.6)]));
  // haunch: the thigh is a broad wedge from the pelvis to the knee
  const [, knee, hock, pad, toe] = s.legs.hn;
  const tA = norm(sub(sp[1], sp[0]));
  const buttock = add(add(s.hip, mul(tA, -2.4)), mul(perp(tA), -0.4));
  out.push(...tag("thigh", [cone(add(s.hip, mul(tA, 0.6)), knee, 5.6, 2.55, 2.2, 0.85, 0.66)]));
  out.push(...tag("britches", [cone(buttock, lerp(knee, hock, 0.62), 4.0, 1.6, 2.0, 0.82, 0.58)]));
  out.push(...lowerHind(knee, hock, pad, toe, 1));
  // near front leg: upper arm hides in the chest; forearm, wrist, paw
  const [sh, elbow, wrist, fpad, ftoe] = s.legs.fn;
  out.push(...tag("arm", [cone(sh, elbow, 3.6, 2.25, 1.8, 0.74, 0.62)]));
  out.push(...lowerFront(elbow, wrist, fpad, ftoe, 1));
    return out;
}

const lowerHind = (knee: V, hock: V, pad: V, toe: V, w: number): Prim[] => {
  const heel = add(hock, mul(norm(sub(hock, knee)), 0.5));
  return [
    ...tag("shin", [cone(knee, hock, 1.95 * w, 1.2 * w, 1.0, 0.6, 0.5)]),
    cone(heel, pad, 1.18 * w, 1.08 * w, -1, 0.48, 0.44),
    cone(add(pad, [-0.3, 0.55]), toe, 1.08 * w, 0.88 * w, 0.4, 0.44, 0.4),
  ];
};
const lowerFront = (elbow: V, wrist: V, pad: V, toe: V, w: number): Prim[] => [
  ...tag("forearm", [cone(elbow, wrist, 1.8 * w, 1.2 * w, 1.0, 0.6, 0.5)]),
  cone(wrist, pad, 1.2 * w, 1.08 * w, -1, 0.46, 0.44),
  cone(add(pad, [-0.2, 0.55]), toe, 1.08 * w, 0.88 * w, 0.4, 0.44, 0.4),
];
const tailPrims = (t: V[], w: number): Prim[] =>
  t.slice(0, -1).map((a, i) => {
    const u = i / (t.length - 1), u2 = (i + 1) / (t.length - 1);
    const r = (x: number) => (1.38 - 0.28 * x - 0.4 * x ** 4) * w;
    return { ...cone(a, t[i + 1], r(u), r(u2), i === 0 ? 1.2 : -1, mix(0.66, 0.36, u), mix(0.66, 0.36, u2)), part: "tail", seed: i * 0.53 };
  });

function farPrims(s: Skeleton): Prim[] {
  const [hip, knee, hock, pad, toe] = s.legs.hf;
  const [sh, elbow, wrist, fpad, ftoe] = s.legs.ff;
  return [
    ...tag("thigh", [cone(hip, knee, 4.3, 2.1, 1.6, 0.62, 0.52)], 0.4),
    ...lowerHind(knee, hock, pad, toe, 0.96),
    ...tag("arm", [cone(sh, elbow, 3.1, 1.9, 1.6, 0.6, 0.52)], 0.4),
    ...lowerFront(elbow, wrist, fpad, ftoe, 0.96),
  ];
}

// ---- field → contour → ink ----

/** A prim with k < 0 continues the previous prim's chain (hard union, so joints don't bulge); any other prim starts a
 * new part, smooth-blended into everything before it with its own k. Blending part by part keeps the outline tight. */
function field(prims: Prim[]) {
  return (x: number, y: number) => {
    const q: V = [x, y];
    let acc = Infinity, cur = Infinity, curK = 0;
    for (const pr of prims) {
      const d = pr.d(q);
      if (pr.k < 0) { cur = Math.min(cur, d); continue; }
      acc = acc === Infinity ? cur : cur === Infinity ? acc : smin(acc, cur, curK);
      cur = d; curK = pr.k;
    }
    return acc === Infinity ? cur : smin(acc, cur, curK);
  };
}

function bounds(pts: V[], pad: number) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return { x0: x0 - pad, y0: y0 - pad, x1: x1 + pad, y1: y1 + pad };
}

interface Traced { loops: V[][]; ink: string; fur: string }

/**
 * The body's field sampled on a grid, fast enough to redraw every animation frame (2026-12-13: the line-art cat is
 * the live cat now). Two exact shortcuts, both safe because every shape's distance changes by at most 1 cm per cm:
 * 1. Blocks of B×B grid points first evaluate every shape once at their centre. Shapes too far from the nearest one to
 *    change the result anywhere in the block are dropped from that block's list (a shape further than its chain's
 *    nearest member by the block's diameter; a part further than the parts before it by the diameter plus its blend
 *    width, which is exactly where a smooth union stops blending).
 * 2. A block whose centre is further from the outline than its radius plus a cell can't contain the outline, so its
 *    points are filled with the centre's value (right sign, never used for placing the line) without evaluating.
 * The result is the same outline as sampling everything, at about a tenth of the cost.
 */
class SampledField {
  readonly nx: number; readonly ny: number; readonly g: Float32Array;
  private readonly lists: (Int32Array | null)[] = [];
  private readonly part: Int32Array; private readonly partK: number[];
  private readonly nbx: number; private readonly nby: number;
  private readonly all: Int32Array;
  private readonly prims: Prim[]; private readonly x0: number; private readonly y0: number; private readonly cell: number; private readonly B: number;
  constructor(prims: Prim[], x0: number, y0: number, x1: number, y1: number, cell: number, B = 4) {
    this.prims = prims; this.x0 = x0; this.y0 = y0; this.cell = cell; this.B = B;
    this.nx = Math.ceil((x1 - x0) / cell) + 1; this.ny = Math.ceil((y1 - y0) / cell) + 1;
    this.g = new Float32Array(this.nx * this.ny);
    // parts: a shape with k ≥ 0 starts one, k < 0 continues the chain (see field())
    this.part = new Int32Array(prims.length); this.partK = [];
    prims.forEach((pr, i) => { if (pr.k >= 0 || i === 0) this.partK.push(Math.max(0, pr.k)); this.part[i] = this.partK.length - 1; });
    this.all = Int32Array.from(prims.keys());
    this.nbx = Math.ceil(this.nx / B); this.nby = Math.ceil(this.ny / B);
    const r = ((B - 1) / 2) * cell * Math.SQRT2;
    // big blocks (4×4 blocks) cull first, so each block only checks the shapes its big block kept
    const S = 4, nsx = Math.ceil(this.nbx / S), nsy = Math.ceil(this.nby / S), R = ((S * B - 1) / 2) * cell * Math.SQRT2;
    const big: Int32Array[] = [];
    for (let sj = 0; sj < nsy; sj++) for (let si = 0; si < nsx; si++)
      big.push(this.cull([x0 + (si * S * B + (S * B - 1) / 2) * cell, y0 + (sj * S * B + (S * B - 1) / 2) * cell], R, this.all));
    for (let bj = 0; bj < this.nby; bj++) for (let bi = 0; bi < this.nbx; bi++) {
      const c: V = [x0 + (bi * B + (B - 1) / 2) * cell, y0 + (bj * B + (B - 1) / 2) * cell];
      const list = this.cull(c, r, big[Math.floor(bj / S) * nsx + Math.floor(bi / S)]);
      this.lists.push(list);
      const fc = this.evalList(list, c);
      const far = Math.abs(fc) > r + 1.5 * cell;
      for (let j = bj * B; j < Math.min(this.ny, bj * B + B); j++) for (let i = bi * B; i < Math.min(this.nx, bi * B + B); i++)
        this.g[j * this.nx + i] = far ? fc : this.evalList(list, [x0 + i * cell, y0 + j * cell]);
    }
  }
  /** The candidates that can change the field anywhere within r of c (see the class comment). */
  private cull(c: V, r: number, cand: Int32Array): Int32Array {
    const d = new Float64Array(cand.length), pv = new Float64Array(this.partK.length).fill(Infinity);
    for (let n = 0; n < cand.length; n++) { const i = cand[n]; d[n] = this.prims[i].d(c); if (d[n] < pv[this.part[i]]) pv[this.part[i]] = d[n]; }
    const keep: number[] = [];
    let before = Infinity;
    for (let n = 0, j = -1; n < cand.length; n++) {
      const i = cand[n], pj = this.part[i];
      if (pj !== j) { if (j >= 0) before = Math.min(before, pv[j]); j = pj; }
      if ((pj === 0 || pv[pj] - 2 * r - this.partK[pj] < before) && d[n] - 2 * r <= pv[pj]) keep.push(i);
    }
    return Int32Array.from(keep);
  }
  private evalList(list: Int32Array, q: V): number {
    let acc = Infinity, cur = Infinity, curPart = -1, curK = 0;
    for (let n = 0; n < list.length; n++) {
      const i = list[n], pid = this.part[i];
      if (pid !== curPart) {
        if (cur !== Infinity) acc = acc === Infinity ? cur : smin(acc, cur, curK);
        cur = Infinity; curPart = pid; curK = this.partK[pid];
      }
      const dd = this.prims[i].d(q);
      if (dd < cur) cur = dd;
    }
    return acc === Infinity ? cur : cur === Infinity ? acc : smin(acc, cur, curK);
  }
  private listAt(q: V): Int32Array {
    const bi = Math.floor((q[0] - this.x0) / this.cell / this.B), bj = Math.floor((q[1] - this.y0) / this.cell / this.B);
    if (bi < 0 || bj < 0 || bi >= this.nbx || bj >= this.nby) return this.all;
    return this.lists[bj * this.nbx + bi] ?? this.all;
  }
  at(q: V): number { return this.evalList(this.listAt(q), q); }
  /** The shape whose surface is nearest q (for the line's width and the fur), among the shapes that matter there. */
  nearest(q: V): Prim {
    const list = this.listAt(q);
    let best = Infinity, pr = this.prims[list[0] ?? 0];
    for (let n = 0; n < list.length; n++) { const x = this.prims[list[n]]; const dd = Math.abs(x.d(q)); if (dd < best) { best = dd; pr = x; } }
    return pr;
  }
  contours(): V[][] { return gridContours(this.g, this.nx, this.ny, this.x0, this.y0, this.cell); }
}

function trace(prims: Prim[], box: ReturnType<typeof bounds>, cell: number, scale: number, fur: boolean): Traced {
  const sf = new SampledField(prims, box.x0, box.y0, box.x1, box.y1, cell);
  const raw = sf.contours();
  const loops = raw.map((l) => resample(smoothLoop(l, 5), 0.42, true)).filter((l) => l.length > 8);
  const furInk: string[] = [];
  const ink = loops.map((l) => {
    const near0 = l.map((q) => sf.nearest(q));
    let w = l.map((q, i) => near0[i].ink(q) * scale * (fur ? outlineScale(near0[i].part) : 1));
    // soften width changes where two shapes meet
    for (let pass = 0; pass < 14; pass++) w = w.map((x, i) => (w[(i - 1 + w.length) % w.length] + 2 * x + w[(i + 1) % w.length]) / 4);
    const out = loopRibbon(l, w);
    if (fur) {
      const near = (q: V) => {
        const p = sf.nearest(q), g = p.g ?? [q, q];
        const side = Math.sign((g[1][0] - g[0][0]) * (q[1] - g[0][1]) - (g[1][1] - g[0][1]) * (q[0] - g[0][0]));
        return { part: p.part, t: p.at?.(q) ?? 0, len: p.len ?? 1, bone: norm(sub(g[1], g[0])), seed: p.seed ?? 0, side };
      };
      const tufts = furTufts(l, near, (q) => sf.at(q) < 0, (q) => sf.nearest(q).ink(q));
      furInk.push(tufts.map((t) => strokeOf(t, scale)).join(" "));
    }
    return out;
  }).join(" ");
  return { loops, ink, fur: furInk.join(" ") };
}

// ---- interior strokes ----

interface Line { pts: V[]; w: number; taper?: [number, number]; min?: number }

function strokeOf(l: Line, scale: number): string {
  const pts = resample(spline(l.pts, 10), 0.25, false);
  const n = pts.length;
  const [ti, to] = l.taper ?? [0.35, 0.35];
  const w = pts.map((_, i) => {
    const t = i / Math.max(1, n - 1);
    const a = ti > 0 ? Math.min(1, t / ti) : 1, b = to > 0 ? Math.min(1, (1 - t) / to) : 1;
    const e = Math.sin((Math.min(a, b) * Math.PI) / 2);
    return Math.max(l.min ?? 0.06, l.w * e) * scale;
  });
  return strokeRibbon(pts, w);
}

function details(s: Skeleton): Line[] {
  const f = s.headF, H = (x: number, y: number) => toWorld(f, [x, y]);
  const p = s.pose, eye = clamp(p.eye ?? 1, 0, 1), jaw = p.jaw ?? 0, ears = p.ears ?? 0;
  const out: Line[] = [];
  // nose leather, the line down to the mouth, the lip
  out.push({ pts: [H(3.0, -0.38), H(3.36, -0.55), H(3.5, -0.88)], w: 0.24, taper: [0.4, 0.2] });
  const J = (x: number, y: number) => add(H(...HINGE), rot(sub(H(x, y), H(...HINGE)), -jaw * 26));
  out.push({ pts: [H(3.42, -0.98), H(3.22, -1.38), H(2.82, -1.6)], w: 0.2, taper: [0.2, 0.5] });
  if (jaw > 0.15) {
    out.push({ pts: [H(2.8, -1.55), H(1.9, -1.4), H(1.0, -1.3)], w: 0.2 });     // upper lip edge of the open mouth
    out.push({ pts: [J(2.4, -1.55), J(1.6, -1.45), J(1.0, -1.4)], w: 0.18 });  // lower lip
  } else out.push({ pts: [H(2.82, -1.6), H(2.3, -1.74), H(1.7, -1.7)], w: 0.16, taper: [0.2, 0.6] });
  // whisker pad and three fine whiskers
  out.push({ pts: [H(2.0, -0.55), H(2.4, -0.92), H(2.42, -1.35)], w: 0.13, taper: [0.5, 0.5] });
  for (const [dy, a] of [[0.05, 6], [-0.18, -3], [-0.4, -12]] as const) {
    const o = H(2.55, -0.95 + dy);
    const d1 = norm(sub(H(2.55 + Math.cos(a * Math.PI / 180), -0.95 + dy + Math.sin(a * Math.PI / 180)), o));
    const side = f.flipY ? -1 : 1;
    out.push({ pts: [o, add(add(o, mul(d1, 2.6)), mul(perp(d1), 0.25 * side)), add(add(o, mul(d1, 5.0)), mul(perp(d1), 0.1 * side))], w: 0.1, taper: [0.1, 0.9], min: 0.02 });
  }
  // inner ear line, parallel to the front edge
  const el = earLocal(ears);
  out.push({ pts: [H(...el.at(0.2, 0.12)), H(...el.at(0.3, 0.5)), H(...el.at(0.4, 0.82))], w: 0.18, taper: [0.4, 0.4] });
  // haunch: the front of the thigh sweeping up from the knee toward the rump
  const [hip, knee] = s.legs.hn;
  const tA = norm(sub(s.spine[1], s.spine[0]));
  const up = perp(tA);
  out.push({ pts: [add(lerp(knee, hip, 0.35), mul(tA, 1.2)), add(lerp(knee, hip, 0.62), mul(tA, 2.4)), add(add(hip, mul(tA, 2.6)), mul(up, 1.6))], w: 0.28, taper: [0.45, 0.55] });
  return out;
}

// ---- the eye (2026-12-13 review: a clear black outline, a coloured eyeball and a black pupil on every coat) ----

/** Fixed eye colours: they don't follow the line colour, so the eye reads on every coat and on light or dark pages. */
export const EYE = { line: "#111111", iris: "#b5c23a", pupil: "#0b0b0b", shine: "#ffffff" };

export interface Eye {
  /** The open eye's shape, filled with the iris colour ("" when shut). */
  ball: string;
  /** The pupil: a tall dark oval inside the ball. */
  pupil: string;
  /** A small catchlight. */
  shine: string;
  /** The black outline: the lids as tapered ink (just the upper lid's curve when shut). */
  lids: string;
}

/** A closed path at full precision (for the eye and the silhouettes, whose edges show when there is no outline). */
const fine = (pts: V[]) => `M${pts.map((q) => `${Math.round(q[0] * 100) / 100} ${Math.round(-q[1] * 100) / 100}`).join("L")}Z`;

function eyeOf(s: Skeleton, weight: number): Eye {
  const f = s.headF, H = (x: number, y: number) => toWorld(f, [x, y]);
  const eye = clamp(s.pose.eye ?? 1, 0, 1);
  // almond eye: upper lid arcs more than the lower; shut it becomes one gentle downward curve
  const ex = 1.0, ey = 0.5, eh = 0.6 * eye;
  const upper = [H(ex - 0.95, ey - 0.06), H(ex - 0.35, ey + 0.08 + eh * 0.9), H(ex + 0.42, ey + 0.06 + eh * 0.8), H(ex + 0.88, ey + 0.14)];
  const lids = [strokeOf({ pts: upper, w: 0.4, taper: [0.2, 0.25], min: 0.1 }, weight)];
  if (eye <= 0.25) return { ball: "", pupil: "", shine: "", lids: lids.join(" ") };
  const lower = [H(ex - 0.88, ey - 0.06), H(ex - 0.05, ey - 0.08 - eh * 0.42), H(ex + 0.84, ey + 0.12)];
  lids.push(strokeOf({ pts: lower, w: 0.28, taper: [0.25, 0.25], min: 0.1 }, weight));
  // the ball sits just inside the lids: the upper curve one way, the lower curve back
  const ball = fine([...spline(upper, 10), ...spline(lower, 10).reverse()]);
  // a vertical oval pupil, a little toward the front of the eye, kept inside the lids
  const pc: V = [ex + 0.14, ey + 0.02 + eh * 0.22], ph = eh * 0.62, pw = 0.2 + 0.08 * eye;
  const pupil = fine(Array.from({ length: 24 }, (_, i) => { const a = (i / 24) * Math.PI * 2; return H(pc[0] + Math.cos(a) * pw, pc[1] + Math.sin(a) * ph); }));
  const sc: V = [pc[0] + 0.1, pc[1] + ph * 0.45], sr = 0.11;
  const shine = fine(Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2; return H(sc[0] + Math.cos(a) * sr, sc[1] + Math.sin(a) * sr); }));
  return { ball, pupil, shine, lids: lids.join(" ") };
}

// ---- the drawing ----

const silhouette = (loops: V[][]) => loops.map(fine).join(" ");

export interface Layer {
  /** The traced outline as a variable-width band. Left out on a cat with a coat (2026-12-13 review: "the outline
   * shouldn't be present at all"): the coat's own edge is the silhouette. */
  outline: string;
  /** Interior strokes: haunch, nose, mouth, whiskers, inner ear ("" on layers without them). */
  ink: string;
  /** Fur tufts growing out of the outline, painted apart from the ink so they can take the coat's colour ("" with
   * `fur: false`). */
  fur: string;
  /** The layer's filled silhouette, along the outline's centre line at full precision (with no outline drawn over it,
   * its edge is what shows). It hides the ink of every layer behind it, so nothing needs a background colour. */
  fill: string;
}

export interface Drawing {
  /** Back to front: far legs and far ear, then the body, then (in some poses) the tail curled in front. */
  layers: Layer[];
  /** The near eye, drawn over the body layer in fixed colours (see EYE). */
  eye: Eye;
  /** Bounding box in SVG coordinates (y down). */
  box: { x: number; y: number; w: number; h: number };
}

/** Fur is on by default (see fur.ts); `fur: false` draws the smooth-coated cat. */
export function draw(p: Pose, opts: { cell?: number; weight?: number; fur?: boolean } = {}): Drawing {
  const s = solve(p);
  const cell = opts.cell ?? 0.32, weight = opts.weight ?? 1, fur = opts.fur ?? true;
  const { prims: head, farEar } = headPrims(s);
  const tail = tailPrims(s.tail, 1);
  const body = [...bodyPrims(s), ...head, ...(p.tailZ ? [] : tail)];
  const far = [...farPrims(s), ...farEar, ...(p.tailZ === "behind" ? tail : [])];
  const all = [...s.spine, ...Object.values(s.legs).flat(), ...s.tail, s.atlas, toWorld(s.headF, [5, 0]), toWorld(s.headF, [-1, 7.5]), toWorld(s.headF, [8.5, -1.5])];
  const box = bounds(all, 7.5);
  const b = trace(body, box, cell, weight, fur);
  const fa = trace(far, box, cell, weight * 0.85, fur);
  const layers: Layer[] = [
    { outline: fa.ink, ink: "", fur: fa.fur, fill: silhouette(fa.loops) },
    { outline: b.ink, ink: details(s).map((l) => strokeOf(l, weight)).join(" "), fur: b.fur, fill: silhouette(b.loops) },
  ];
  if (p.tailZ === "front") { const t = trace(tail, box, cell, weight, fur); layers.push({ outline: t.ink, ink: "", fur: t.fur, fill: silhouette(t.loops) }); }
  return { layers, eye: eyeOf(s, weight), box: { x: box.x0, y: -box.y1, w: box.x1 - box.x0, h: box.y1 - box.y0 } };
}

/** Test hook: compares the fast sampled field with evaluating every shape at every grid point, for one pose. Returns
 * the largest difference near the outline (within a cell: only these points place the line) and the number of points whose
 * inside/outside sign differs anywhere. Both should be zero. */
export function fieldCheck(p: Pose, cell = 0.32): { near: number; signs: number } {
  const s = solve(p);
  const { prims: head } = headPrims(s);
  const prims = [...bodyPrims(s), ...head, ...(p.tailZ ? [] : tailPrims(s.tail, 1))];
  const all = [...s.spine, ...Object.values(s.legs).flat(), ...s.tail, s.atlas, toWorld(s.headF, [5, 0])];
  const box = bounds(all, 7.5);
  const sf = new SampledField(prims, box.x0, box.y0, box.x1, box.y1, cell), f = field(prims);
  let near = 0, signs = 0;
  for (let j = 0; j < sf.ny; j++) for (let i = 0; i < sf.nx; i++) {
    const exact = f(box.x0 + i * cell, box.y0 + j * cell), fast = sf.g[j * sf.nx + i];
    if (Math.sign(exact) !== Math.sign(fast)) signs++;
    if (Math.abs(exact) < cell) near = Math.max(near, Math.abs(exact - fast)); // the line is placed only from these
  }
  return { near, signs };
}

/** Debug: the raw shapes (for the review page's "show the rig" toggle). */
export function rigShapes(p: Pose): { g: V[]; r?: number[] }[] {
  const s = solve(p);
  const { prims, farEar } = headPrims(s);
  return [...bodyPrims(s), ...prims, ...farPrims(s), ...farEar].map((x) => ({ g: x.g ?? [], r: x.r }));
}

export { angleOf };
