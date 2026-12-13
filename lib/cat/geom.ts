// 2D geometry for the cat (req6 §5.1): vectors, signed-distance primitives, a marching-squares contour tracer, and
// the variable-width ribbon that turns a line into one filled SVG path. Units are centimetres, y points up.

export type V = readonly [number, number];

export const v = (x: number, y: number): V => [x, y];
export const add = (a: V, b: V): V => [a[0] + b[0], a[1] + b[1]];
export const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1]];
export const mul = (a: V, s: number): V => [a[0] * s, a[1] * s];
export const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
export const len = (a: V) => Math.hypot(a[0], a[1]);
export const dist = (a: V, b: V) => Math.hypot(a[0] - b[0], a[1] - b[1]);
export const norm = (a: V): V => { const l = len(a) || 1; return [a[0] / l, a[1] / l]; };
export const perp = (a: V): V => [-a[1], a[0]]; // 90° counter-clockwise
export const lerp = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
export const rad = (deg: number) => (deg * Math.PI) / 180;
/** Unit vector at an angle in degrees, 0 = +x (forward), 90 = up. */
export const dir = (deg: number): V => [Math.cos(rad(deg)), Math.sin(rad(deg))];
export const rot = (a: V, deg: number): V => { const c = Math.cos(rad(deg)), s = Math.sin(rad(deg)); return [a[0] * c - a[1] * s, a[0] * s + a[1] * c]; };
export const angleOf = (a: V) => (Math.atan2(a[1], a[0]) * 180) / Math.PI;

/** A 2D frame: origin, angle (deg) and optional scale; maps local points to world points. */
export interface Frame { o: V; a: number; s?: number; flipY?: boolean }
export const toWorld = (f: Frame, p: V): V => add(f.o, rot(mul([p[0], f.flipY ? -p[1] : p[1]], f.s ?? 1), f.a));

export function cubic(p0: V, p1: V, p2: V, p3: V, t: number): V {
  const u = 1 - t;
  return [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
}

/** Two-bone inverse kinematics: the middle joint for a chain a→?→c with bone lengths l1, l2. `bend` +1 puts the joint
 * on the left of a→c (counter-clockwise side), −1 on the right. Out-of-reach targets straighten the chain. */
export function ik2(a: V, c: V, l1: number, l2: number, bend: 1 | -1): V {
  const d = clamp(dist(a, c), Math.abs(l1 - l2) + 1e-3, l1 + l2 - 1e-3);
  const u = norm(sub(c, a));
  const x = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const h = Math.sqrt(Math.max(0, l1 * l1 - x * x));
  return add(add(a, mul(u, x)), mul(perp(u), h * bend));
}

// ---- signed distance primitives ----

/** Round cone: a capsule whose radius goes from ra at a to rb at b (Inigo Quilez's sdRoundCone, 2D). */
export function sdRoundCone(p: V, a: V, b: V, ra: number, rb: number): number {
  const bax = b[0] - a[0], bay = b[1] - a[1];
  const l2 = bax * bax + bay * bay;
  const rr = ra - rb;
  // one end's circle contains the other: the shape is just the bigger circle (the formula below breaks down here and
  // returns distances that jump, which the fast field in rig.ts can't allow)
  if (l2 <= rr * rr) return rr >= 0 ? Math.hypot(p[0] - a[0], p[1] - a[1]) - ra : Math.hypot(p[0] - b[0], p[1] - b[1]) - rb;
  const a2 = l2 - rr * rr;
  const il2 = 1 / l2;
  const pax = p[0] - a[0], pay = p[1] - a[1];
  const y = pax * bax + pay * bay;
  const z = y - l2;
  const xx = pax * l2 - bax * y, xy = pay * l2 - bay * y;
  const x2 = xx * xx + xy * xy;
  const y2 = y * y * l2;
  const z2 = z * z * l2;
  const k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - rb;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - ra;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - ra;
}

/** Signed distance to a triangle, minus a rounding radius (soft corners, so ears are pointed but not spiky). */
export function sdTriangle(p: V, a: V, b: V, c: V, r = 0): number {
  const e0 = sub(b, a), e1 = sub(c, b), e2 = sub(a, c);
  const v0 = sub(p, a), v1 = sub(p, b), v2 = sub(p, c);
  const pq = (vv: V, e: V) => sub(vv, mul(e, clamp(dot(vv, e) / dot(e, e), 0, 1)));
  const q0 = pq(v0, e0), q1 = pq(v1, e1), q2 = pq(v2, e2);
  const s = Math.sign(e0[0] * e2[1] - e0[1] * e2[0]);
  const d0: V = [dot(q0, q0), s * (v0[0] * e0[1] - v0[1] * e0[0])];
  const d1: V = [dot(q1, q1), s * (v1[0] * e1[1] - v1[1] * e1[0])];
  const d2: V = [dot(q2, q2), s * (v2[0] * e2[1] - v2[1] * e2[0])];
  const dd = Math.min(d0[0], d1[0], d2[0]);
  const sg = Math.min(d0[1], d1[1], d2[1]);
  return -Math.sqrt(dd) * Math.sign(sg) - r;
}

/** Polynomial smooth minimum: blends two distance fields over a band of width k. */
export function smin(a: number, b: number, k: number): number {
  if (k <= 0) return Math.min(a, b);
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - h * h * k * 0.25;
}

// ---- marching squares ----

/** Traces the zero contour of a field sampled on a grid. Returns closed loops in world units. */
export function contours(f: (x: number, y: number) => number, x0: number, y0: number, x1: number, y1: number, cell: number): V[][] {
  const nx = Math.ceil((x1 - x0) / cell) + 1, ny = Math.ceil((y1 - y0) / cell) + 1;
  const g = new Float32Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) g[j * nx + i] = f(x0 + i * cell, y0 + j * cell);
  return gridContours(g, nx, ny, x0, y0, cell);
}

/** Traces the zero contour of a field already sampled on a grid (row-major, nx × ny, point (i, j) at x0 + i·cell,
 * y0 + j·cell). The grid's border is forced outside so every contour closes. */
export function gridContours(g: Float32Array, nx: number, ny: number, x0: number, y0: number, cell: number): V[][] {
  // force the border outside so every contour closes
  for (let i = 0; i < nx; i++) { g[i] = Math.max(g[i], 1); g[(ny - 1) * nx + i] = Math.max(g[(ny - 1) * nx + i], 1); }
  for (let j = 0; j < ny; j++) { g[j * nx] = Math.max(g[j * nx], 1); g[j * nx + nx - 1] = Math.max(g[j * nx + nx - 1], 1); }
  // edge ids: horizontal edge (i,j)-(i+1,j) = 2*(j*nx+i), vertical (i,j)-(i,j+1) = 2*(j*nx+i)+1
  const pt = (e: number): V => {
    const k = e >> 1, i = k % nx, j = (k / nx) | 0;
    const a = g[k], b = (e & 1) ? g[k + nx] : g[k + 1];
    const t = a / (a - b);
    return (e & 1) ? [x0 + i * cell, y0 + (j + t) * cell] : [x0 + (i + t) * cell, y0 + j * cell];
  };
  const next = new Map<number, number>();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const k = j * nx + i;
    const a = g[k], b = g[k + 1], c = g[k + nx + 1], d = g[k + nx]; // corners: a (i,j) b (i+1,j) c (i+1,j+1) d (i,j+1)
    const code = (a < 0 ? 1 : 0) | (b < 0 ? 2 : 0) | (c < 0 ? 4 : 0) | (d < 0 ? 8 : 0);
    if (code === 0 || code === 15) continue;
    const eB = 2 * k, eR = 2 * (k + 1) + 1, eT = 2 * (k + nx), eL = 2 * k + 1; // bottom, right, top, left
    // segments oriented so the inside (negative) is on the left
    const seg = (from: number, to: number) => next.set(from, to);
    const centre = (a + b + c + d) / 4;
    switch (code) {
      case 1: seg(eL, eB); break;
      case 2: seg(eB, eR); break;
      case 3: seg(eL, eR); break;
      case 4: seg(eR, eT); break;
      case 5: if (centre < 0) { seg(eL, eT); seg(eR, eB); } else { seg(eL, eB); seg(eR, eT); } break;
      case 6: seg(eB, eT); break;
      case 7: seg(eL, eT); break;
      case 8: seg(eT, eL); break;
      case 9: seg(eT, eB); break;
      case 10: if (centre < 0) { seg(eB, eL); seg(eT, eR); } else { seg(eB, eR); seg(eT, eL); } break;
      case 11: seg(eT, eR); break;
      case 12: seg(eR, eL); break;
      case 13: seg(eR, eB); break;
      case 14: seg(eB, eL); break;
    }
  }
  const loops: V[][] = [];
  const seen = new Set<number>();
  for (const start of next.keys()) {
    if (seen.has(start)) continue;
    const loop: V[] = [];
    let e: number | undefined = start;
    while (e !== undefined && !seen.has(e)) { seen.add(e); loop.push(pt(e)); e = next.get(e); }
    if (loop.length > 6) loops.push(loop);
  }
  return loops;
}

// ---- smoothing and resampling ----

/** Laplacian smoothing of a closed loop (removes marching-squares stair noise without shrinking much). */
export function smoothLoop(p: V[], passes = 2): V[] {
  let q = p;
  for (let s = 0; s < passes; s++) {
    const n = q.length;
    q = q.map((c, i) => { const a = q[(i - 1 + n) % n], b = q[(i + 1) % n]; return [c[0] * 0.5 + (a[0] + b[0]) * 0.25, c[1] * 0.5 + (a[1] + b[1]) * 0.25] as V; });
  }
  return q;
}

/** Evenly spaced points along a polyline (closed or open). */
export function resample(p: V[], step: number, closed: boolean): V[] {
  if (p.length < 2) return p;
  const pts = closed ? [...p, p[0]] : p;
  const out: V[] = [pts[0]];
  let carry = 0;
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i];
    const L = dist(a, b);
    let t = step - carry;
    while (t <= L) { out.push(lerp(a, b, t / L)); t += step; }
    carry = L - (t - step);
  }
  if (!closed && dist(out[out.length - 1], pts[pts.length - 1]) > step * 0.3) out.push(pts[pts.length - 1]);
  if (closed && out.length > 2 && dist(out[out.length - 1], out[0]) < step * 0.5) out.pop();
  return out;
}

/** Catmull-Rom through key points (open), sampled `per` times per span. */
export function spline(k: V[], per = 8): V[] {
  if (k.length < 3) return k.length === 2 ? Array.from({ length: per + 1 }, (_, i) => lerp(k[0], k[1], i / per)) : k;
  const out: V[] = [];
  const P = (i: number) => k[clamp(i, 0, k.length - 1)];
  for (let i = 0; i < k.length - 1; i++) {
    const p0 = P(i - 1), p1 = P(i), p2 = P(i + 1), p3 = P(i + 2);
    for (let s = 0; s < per; s++) {
      const t = s / per, t2 = t * t, t3 = t2 * t;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
      ]);
    }
  }
  out.push(k[k.length - 1]);
  return out;
}

// ---- ribbons (variable-width ink) ----

const f2 = (n: number) => (Math.round(n * 100) / 100).toString();
/** SVG coordinates: y flips (the rig is y-up, SVG is y-down). */
const pt = (p: V) => `${f2(p[0])} ${f2(-p[1])}`;

function normals(p: V[], closed: boolean): V[] {
  const n = p.length;
  return p.map((_, i) => {
    const a = closed ? p[(i - 1 + n) % n] : p[Math.max(0, i - 1)];
    const b = closed ? p[(i + 1) % n] : p[Math.min(n - 1, i + 1)];
    return perp(norm(sub(b, a)));
  });
}

/** A closed loop drawn as a band of ink with per-point width: two concentric subpaths (fill-rule evenodd). */
export function loopRibbon(p: V[], w: number[]): string {
  const ns = normals(p, true);
  const L = p.map((c, i) => add(c, mul(ns[i], w[i] / 2)));
  const R = p.map((c, i) => sub(c, mul(ns[i], w[i] / 2)));
  return `M${L.map(pt).join("L")}Z M${R.reverse().map(pt).join("L")}Z`;
}

/** An open stroke with per-point width and round ends, as one closed outline. */
export function strokeRibbon(p: V[], w: number[]): string {
  if (p.length < 2) return "";
  const ns = normals(p, false);
  const L = p.map((c, i) => add(c, mul(ns[i], w[i] / 2)));
  const R = p.map((c, i) => sub(c, mul(ns[i], w[i] / 2)));
  const cap = (c: V, n: V, r: number, from: 1 | -1) => {
    const out: V[] = [];
    for (let s = 1; s < 6; s++) { const a = (s / 6) * Math.PI * from; out.push(add(c, add(mul(n, Math.cos(a) * r), mul(perp(n), -Math.sin(a) * r)))); }
    return out;
  };
  const last = p.length - 1;
  const endCap = cap(p[last], ns[last], w[last] / 2, 1);
  const startCap = cap(p[0], mul(ns[0], -1), w[0] / 2, 1);
  return `M${[...L, ...endCap, ...R.reverse(), ...startCap].map(pt).join("L")}Z`;
}

/** A closed polygon path (for masks and hit areas); coarser than the ink, which hides its edge. */
const pt1 = (p: V) => `${Math.round(p[0] * 10) / 10} ${Math.round(-p[1] * 10) / 10}`;
export const polyPath = (loops: V[][]) => loops.map((l) => `M${resample(l, 0.7, true).map(pt1).join("L")}Z`).join(" ");
