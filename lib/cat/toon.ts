// The cartoon cat (2026-12-12, your fourth review: "the main objective is smooth animation without motion issues or
// body cuts, and looking cute"). Same skeleton, poses and gaits as the line-art rig (rig.ts), drawn a different way:
// a few smooth closed shapes computed straight from the bones every frame (no tracing), flat fills, and one outline
// around the whole cat. That outline comes from painting every part's outline first and every fill on top, so where
// parts overlap (legs into the body, the neck into the head) the inner outlines are covered: no seams, no cuts at the
// joints, whatever the pose. A frame costs well under a millisecond, so it animates at the display's frame rate.
import { add, clamp, dist, lerp, mul, norm, perp, rot, sub, toWorld, type V } from "./geom.ts";
import { solve, type Pose, type Skeleton } from "./rig.ts";

// ---- path helpers (rig space is y-up; SVG is y-down) ----

const f = (n: number) => Math.round(n * 100) / 100;
const xy = (p: V) => `${f(p[0])} ${f(-p[1])}`;

/** A smooth closed curve through the points (Catmull-Rom as cubic Béziers). */
export function smoothClosed(k: V[]): string {
  const n = k.length;
  let d = `M${xy(k[0])}`;
  for (let i = 0; i < n; i++) {
    const p0 = k[(i - 1 + n) % n], p1 = k[i], p2 = k[(i + 1) % n], p3 = k[(i + 2) % n];
    const c1 = add(p1, mul(sub(p2, p0), 1 / 6)), c2 = sub(p2, mul(sub(p3, p1), 1 / 6));
    d += `C${xy(c1)} ${xy(c2)} ${xy(p2)}`;
  }
  return d + "Z";
}

/** A smooth open curve through the points. */
function smoothOpen(k: V[]): string {
  let d = `M${xy(k[0])}`;
  for (let i = 0; i < k.length - 1; i++) {
    const p0 = k[Math.max(0, i - 1)], p1 = k[i], p2 = k[i + 1], p3 = k[Math.min(k.length - 1, i + 2)];
    d += `C${xy(add(p1, mul(sub(p2, p0), 1 / 6)))} ${xy(sub(p2, mul(sub(p3, p1), 1 / 6)))} ${xy(p2)}`;
  }
  return d;
}

/** A tapered capsule from a to b: two tangent-ish sides and round ends. Always a simple convex outline. */
function capsule(a: V, b: V, ra: number, rb: number): string {
  const d = sub(b, a), L = Math.hypot(d[0], d[1]);
  const u: V = L > 1e-6 ? [d[0] / L, d[1] / L] : [1, 0], n = perp(u);
  const pts: V[] = [];
  for (let i = 0; i <= 8; i++) { const t = -Math.PI / 2 + (i / 8) * Math.PI; pts.push(add(b, add(mul(u, Math.cos(t) * rb), mul(n, Math.sin(t) * rb)))); }
  for (let i = 0; i <= 8; i++) { const t = Math.PI / 2 + (i / 8) * Math.PI; pts.push(add(a, add(mul(u, Math.cos(t) * ra), mul(n, Math.sin(t) * ra)))); }
  return `M${pts.map(xy).join("L")}Z`;
}

/** A soft tube along a chain of points with a radius at each: one capsule per segment. Overlapping capsules never
 * fold over themselves (a single offset outline did, leaving holes when a limb bent tightly), and the shared outline
 * hides where they meet. */
function tube(c: V[], r: number[]): string {
  let d = "";
  for (let i = 0; i < c.length - 1; i++) d += capsule(c[i], c[i + 1], r[i], r[i + 1]);
  return d;
}

// ---- colours ----

function hexMix(a: string, b: string, t: number): string {
  const p = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a;
  const [x, y] = [p(a), p(b)];
  return "#" + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, "0")).join("");
}
export const shade = hexMix;

// ---- the frame ----

/** Every path of one frame, in fixed slots, so an animation can update the same SVG elements in place. */
export interface ToonFrame {
  far: string[];        // far hind leg, far front leg, far ear (drawn darker, behind)
  tailBack: string;     // the tail when it's behind the body ("" otherwise)
  near: string[];       // tail (when blended), body, neck, haunch, near hind leg, near front leg, head, near ear
  tailFront: string;    // the tail when it's curled in front ("" otherwise)
  /** The near forearm and paw again, drawn on top with its own outline when the paw is raised (grooming, swatting),
   * so it reads in front of the face; `pawLift` 0..1 fades it in as the paw rises past the elbow. */
  forearm: string; pawLift: number;
  /** Where the tail meets the body: the body, haunch and tail fills painted again without outlines, clipped to
   * `rootClip`, so no line shows at the root whether the tail is behind, blended, or curled in front. */
  rootPatch: string; rootClip: string;
  innerEar: string; eyes: string; eyeShine: string; nose: string; mouth: string; tongue: string;
  lines: string;        // closed-eye lids, mouth line, whiskers: stroked, not filled
}

const HINGE: V = [-0.6, -0.9];

/** Head outline in head space (x toward the nose, the frame scales to cm): a round, slightly wide cartoon head. */
function headShape(jaw: number): V[] {
  const pts: V[] = [
    [-3.15, 1.1], [-2.35, 2.55], [-0.6, 3.2], [1.2, 2.95], [2.55, 2.0], [3.2, 0.75], [3.5, -0.3],
    [3.3, -1.0], [2.7, -1.5], [1.6, -2.0], [0.2, -2.55], [-1.4, -2.7], [-2.6, -2.15], [-3.3, -0.6],
  ];
  // an open mouth drops the chin and jaw around the hinge
  return pts.map((p) => (jaw > 0 && p[1] < -0.95 && p[0] > -0.4 ? add(HINGE, rot(sub(p, HINGE), -jaw * 24)) : p));
}

function earShape(ears: number, dx: number, k: number): V[] {
  const front: V = [0.95 + dx, 2.85], back: V = [-2.15 + dx, 2.7];
  const mid = lerp(front, back, 0.5);
  const lean = -4 - 62 * ears, h = 3.1 * k * (1 - 0.45 * ears);
  const up: V = [Math.cos(((90 + lean) * Math.PI) / 180), Math.sin(((90 + lean) * Math.PI) / 180)];
  const tip = add(mid, mul(up, h));
  // rounded tip: two points either side of it
  return [front, lerp(front, tip, 0.88), add(tip, mul(up, -0.05)), lerp(back, tip, 0.9), back, add(mid, [0, -0.6])];
}

/** Cartoon proportions: the skeleton is scaled down (shorter legs, a more compact body) while the head, body depth and
 * limb thickness keep their size, so the cat reads chunkier and cuter. The head is drawn larger again on top of that. */
export const TOON = { k: 0.84, head: 1.28, depth: 0.93 };

/** The skeleton the cartoon is drawn on (also used to place coat markings so they line up). */
export function toonSkeleton(p: Pose): Skeleton {
  const s = solve(p), k = TOON.k;
  const S = (q: V): V => [q[0] * k, q[1] * k];
  const atlas = S(s.atlas);
  return {
    ...s,
    spine: s.spine.map(S), hip: S(s.hip), shoulderN: S(s.shoulderN), shoulderF: S(s.shoulderF), withersN: S(s.withersN),
    neckBase: S(s.neckBase), atlas,
    headF: { ...s.headF, o: add(atlas, mul(sub(s.headF.o, s.atlas), TOON.head)), s: (s.headF.s ?? 1) * TOON.head },
    legs: { fn: s.legs.fn.map(S), ff: s.legs.ff.map(S), hn: s.legs.hn.map(S), hf: s.legs.hf.map(S) },
    tail: s.tail.map(S),
  };
}

export function toonFrame(p: Pose): ToonFrame {
  const s: Skeleton = toonSkeleton(p);
  const sp = s.spine, chest = p.chest ?? 1;
  const T = (i: number) => norm(sub(sp[Math.min(8, i + 1)], sp[Math.max(0, i - 1)]));
  const up = (i: number) => perp(T(i));
  const tA = T(0), tB = T(8), downB = mul(up(8), -1);
  const depth = [10.6, 11.6, 12.0, 11.8, 11.6, 11.8, 12.3, 12.9 * chest, 12.8 * chest].map((x) => x * TOON.depth);
  const neckDir = norm(sub(s.atlas, s.neckBase));
  const H = (q: V) => toWorld(s.headF, q);

  // body: top line, chest, belly and rump as one smooth closed shape (the neck is its own shape: folded into the body
  // outline it crossed itself when the head turned far round, leaving a hole)
  const body: V[] = [
    add(add(sp[0], mul(up(0), 0.3)), mul(tA, -1.0)),
    add(sp[2], mul(up(2), 0.85)), add(sp[4], mul(up(4), 0.95)), add(sp[6], mul(up(6), 0.9)),
    add(sp[8], mul(up(8), 0.7)),
    add(add(sp[8], mul(tB, 2.6)), mul(downB, 1.2)),
    add(add(s.shoulderN, mul(tB, 3.4)), mul(downB, 1.2)),
    add(add(s.shoulderN, mul(tB, 1.6)), mul(downB, 5.6)),
    ...[7, 5, 3, 2].map((i) => add(sp[i], mul(up(i), -depth[i]))),
    add(sp[1], mul(up(1), -depth[1] * 0.9)),
    add(add(sp[0], mul(up(0), -depth[0] * 0.62)), mul(tA, -0.2)),
    add(add(sp[0], mul(up(0), -depth[0] * 0.3)), mul(tA, -1.6)),
  ];

  const neck = capsule(add(s.neckBase, mul(neckDir, -1.5)), s.atlas, 4.6, 3.1);
  const [hip, knee] = s.legs.hn;
  // the thigh is the round back end of the cat: the hind leg comes down from the rear, not from mid-belly
  const haunch = tube([add(add(hip, mul(up(0), 0.1)), mul(tA, -0.6)), lerp(hip, knee, 0.5), knee], [5.0, 4.3, 2.8]);
  const hindLeg = (l: V[], w = 1) => tube([l[1], l[2], l[3]], [2.55 * w, 1.85 * w, 1.75 * w]) + tube([add(l[3], mul(norm(sub(l[4], l[3])), -0.6)), l[4]], [1.95 * w, 1.75 * w]);
  // the leg's top starts a little behind and inside the shoulder so it never bulges out of the chest
  const frontLeg = (l: V[], w = 1) => tube([add(l[0], mul(tB, -1.2)), l[1], l[2], l[3]], [2.9 * w, 2.35 * w, 1.9 * w, 1.8 * w]) + tube([add(l[3], mul(norm(sub(l[4], l[3])), -0.5)), l[4]], [1.95 * w, 1.75 * w]);
  const farHind = tube([s.legs.hf[0], s.legs.hf[1]], [4.4, 2.6]) + hindLeg(s.legs.hf, 0.97);

  // the tail starts inside the rump (so its root never pokes above the back) and keeps a soft, slightly fluffy tip
  const tailPts = [add(s.tail[0], mul(up(0), -1.8)), ...s.tail.slice(1)];
  const tailR = tailPts.map((_, i) => 1.95 - 0.25 * (i / (tailPts.length - 1)));
  tailR[tailR.length - 1] = 1.85;
  const tail = tube(tailPts, tailR);

  const ears = p.ears ?? 0, jaw = p.jaw ?? 0, eye = clamp(p.eye ?? 1, 0, 1);
  const head = smoothClosed(headShape(jaw).map(H));
  const earN = smoothClosed(earShape(ears, 0, 1).map(H)), earF = smoothClosed(earShape(ears, 0.85, 0.94).map(H));
  const inner = earShape(ears, 0, 1);
  const innerEar = smoothClosed([lerp(inner[0], inner[2], 0.18), lerp(inner[1], inner[5], 0.25), lerp(inner[2], inner[5], 0.18), lerp(inner[3], inner[5], 0.3), lerp(inner[4], inner[2], 0.2)].map(H));

  // face: big eyes with a shine (a closed eye becomes a soft curve), a small nose, a mouth, whiskers
  const ec: V = [1.4, 0.5], ew = 0.82, eh = 0.95 * eye;
  const eyePts: V[] = Array.from({ length: 10 }, (_, i) => { const a = (i / 10) * Math.PI * 2; return add(ec, [Math.cos(a) * ew * (1 - 0.12 * Math.sin(a)), Math.sin(a) * Math.max(0.05, eh) * (a < Math.PI ? 1 : 0.88)]); });
  const eyes = eye > 0.22 ? smoothClosed(eyePts.map(H)) : "";
  const eyeShine = eye > 0.45 ? smoothClosed(([[-0.25, 0.3], [0.05, 0.5], [0.3, 0.32], [0.05, 0.08]] as V[]).map((q) => H(add(ec, [q[0] - 0.1, q[1] * (eh / 0.95)])))) : "";
  const lines: string[] = [];
  if (eye <= 0.22) lines.push(smoothOpen(([[ec[0] - ew, ec[1] + 0.1], [ec[0], ec[1] - 0.28], [ec[0] + ew, ec[1] + 0.12]] as V[]).map(H)));
  const nose = smoothClosed(([[3.0, -0.05], [3.5, -0.12], [3.3, -0.55]] as V[]).map(H));
  let mouth = "", tongue = "";
  if (jaw > 0.12) {
    const J = (q: V) => H(add(HINGE, rot(sub(q, HINGE), -jaw * 24)));
    mouth = smoothClosed([H([3.25, -0.75]), H([2.3, -1.0]), J([2.3, -1.25]), J([3.0, -1.2])]);
    tongue = smoothClosed([J([2.4, -1.22]), J([2.95, -1.15]), J([2.75, -1.0]), H([2.5, -1.05])]);
  } else {
    lines.push(smoothOpen(([[3.3, -0.55], [3.22, -0.85], [2.95, -1.05], [2.65, -0.95]] as V[]).map(H)));
  }
  for (const [dy, a] of [[0.1, 8], [-0.15, -2], [-0.4, -13]] as const) {
    const o: V = [2.75, -0.7 + dy], dd: V = [Math.cos((a * Math.PI) / 180), Math.sin((a * Math.PI) / 180)];
    lines.push(smoothOpen([o, add(o, mul(dd, 1.6)), add(add(o, mul(dd, 3.0)), [0, -0.15])].map(H)));
  }

  const tz = p.tailZ;
  // every shape is wound the same way (capsules are counter-clockwise), so overlapping fills never cancel into holes
  const bodyD = smoothClosed(body.slice().reverse());
  const pawLift = clamp((s.legs.fn[3][1] - s.legs.fn[1][1] - 1.5) / 1.5, 0, 1);
  return {
    far: [farHind, frontLeg(s.legs.ff, 0.96), earF],
    tailBack: tz === "behind" ? tail : "",
    near: [tz ? "" : tail, bodyD, neck, haunch, hindLeg(s.legs.hn), frontLeg(s.legs.fn), head, earN],
    tailFront: tz === "front" ? tail : "",
    rootPatch: [bodyD, haunch, tail].join(" "),
    rootClip: capsule(add(tailPts[0], mul(up(0), 0.8)), tailPts[2], 4.4, 3.6),
    forearm: pawLift > 0 ? tube([s.legs.fn[1], s.legs.fn[2], s.legs.fn[3]], [2.3, 1.9, 1.8]) + tube([add(s.legs.fn[3], mul(norm(sub(s.legs.fn[4], s.legs.fn[3])), -0.5)), s.legs.fn[4]], [1.95, 1.75]) : "",
    pawLift,
    innerEar, eyes, eyeShine, nose, mouth, tongue,
    lines: lines.join(" "),
  };
}

/** Bounding box (SVG coordinates) that fits every pose in a list, for a stable stage. */
export function poseBox(poses: Pose[], pad = 5): { x: number; y: number; w: number; h: number } {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const p of poses) {
    const s = toonSkeleton(p);
    for (const q of [...s.spine, ...Object.values(s.legs).flat(), ...s.tail, toWorld(s.headF, [3.6, 0]), toWorld(s.headF, [-0.5, 6.3]), toWorld(s.headF, [-3.4, -2.8])]) {
      x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]);
    }
  }
  return { x: x0 - pad, y: -(y1 + pad), w: x1 - x0 + 2 * pad, h: y1 - y0 + 2 * pad };
}

export { dist };
