// Where the camera stands. A viewpoint is worked out from the ground itself and is the same every time, so a page always
// looks the same when you come back to it.
import { HS, W, type Ground, type TrailId, type V3, type View } from "./scene";

const cache = new Map<string, View>();
const horiz = (a: V3, b: V3): V3 => { const x = a[0] - b[0], z = a[2] - b[2], l = Math.hypot(x, z) || 1; return [x / l, 0, z / l]; };
const lerp = (a: V3, b: V3, t: number) => a.map((x, i) => x + (b[i] - x) * t) as V3;

/** stand below a point on a trail and look up the route; tries a fan of positions and keeps the one that sees most */
export function trailView(L: Ground, id: TrailId, t: number, span = 0.1): View {
  const key = `${id}:${t.toFixed(4)}:${span}`, hit = cache.get(key); if (hit) return hit;
  const tr = L.trails[id], P = tr.point(t), up = tr.point(Math.min(1, t + span)), down = tr.point(Math.max(0, t - span)), S = tr.point(1), near = Math.hypot(P[0] - S[0], P[2] - S[2]) < 0.7;
  const out = near ? horiz(down, S) : horiz(P, S), side: V3 = [-out[2], 0, out[0]], lift = (p: V3, y = 0.06): V3 => [p[0], p[1] + y, p[2]];
  let best: View | null = null, bs = -1e9;
  for (const d of [1.7, 2.3, 3.0, 3.8]) for (const k of [-0.75, -0.35, 0, 0.35, 0.75]) for (const y of [0.25, 0.6, 1.05]) {
    const e = L.clear([P[0] + out[0] * d + side[0] * d * k, P[1] + y, P[2] + out[2] * d + side[2] * d * k], 0.3); if (Math.abs(e[0]) > W / 2 - 0.4 || Math.abs(e[2]) > W / 2 - 0.4) continue;
    const s = (L.sees(e, lift(P)) ? 60 : -80) + (L.sees(e, lift(up)) ? 24 : 0) + (L.sees(e, lift(down)) ? 18 : 0) + (L.sees(e, lift(S, 0.1)) ? 26 : 0) - Math.abs(d - 2.5) * 5 - Math.abs(e[1] - P[1] - 0.5) * 9 + Math.abs(k) * 6;
    if (s > bs) { bs = s; const tar = lerp(lerp(P, up, 0.5), S, near ? 0 : 0.16); best = { eye: e, tar: [tar[0], Math.min(tar[1], P[1] + 0.8), tar[2]], fov: 42, rise: 0.46, off: 0.36, calm: 0 }; }
  }
  best ??= faceView(L, id); cache.set(key, best); return best;
}
/** the whole mountain from one compass direction (degrees, 90 = from the south) */
export function wholeView(L: Ground, from = 112, dist = L.id === "career" ? 12.6 : 10.4, height = L.id === "career" ? 5.5 : 4.7): View {
  const c = L.at(...L.summit), a = (from * Math.PI) / 180; return { eye: [c[0] + Math.cos(a) * dist, height, c[2] + Math.sin(a) * dist], tar: [c[0], HS * 0.34, c[2]], fov: 44, rise: 0.45, off: L.id === "career" ? 0.3 : 0.34, calm: 0 };
}
/** one face of the mountain: all of an area's trail at once */
export function faceView(L: Ground, id: TrailId): View {
  const key = "face:" + id, hit = cache.get(key); if (hit) return hit; const tr = L.trails[id], a = tr.point(0.02), m = tr.point(0.45), s = tr.point(1), out = horiz(a, s), side: V3 = [-out[2], 0, out[0]], len = Math.hypot(a[0] - s[0], a[2] - s[2]); let best: View | null = null, bs = -1e9;
  for (const d of [0.55, 0.75, 1]) for (const k of [-0.9, -0.5, 0.5, 0.9]) for (const y of [1.2, 2, 2.9]) { const c = lerp(a, s, 0.45), R = Math.max(3.2, len * d + 1.4), e = L.clear([c[0] + out[0] * R + side[0] * R * k, y, c[2] + out[2] * R + side[2] * R * k], 0.5); if (Math.abs(e[0]) > W / 2 - 0.3 || Math.abs(e[2]) > W / 2 - 0.3) continue; let seen = 0; for (let i = 0; i <= 14; i++) { const p = tr.point(i / 14); if (L.sees(e, [p[0], p[1] + 0.08, p[2]])) seen++; } const sc = seen * 10 - R * 2.4 - y * 2; if (sc > bs) { bs = sc; best = { eye: e, tar: [(m[0] + c[0]) / 2, (m[1] + s[1]) * 0.42, (m[2] + c[2]) / 2], fov: 46, rise: 0.47, off: 0.24, calm: 0 }; } }
  cache.set(key, best!); return best!;
}
/** the same direction, from further back: room to see all of it and to move around in */
export function stepBack(L: Ground, v: View, k: number): View { return { ...v, eye: L.clear(v.tar.map((t, i) => t + (v.eye[i] - t) * k) as V3, 0.4) }; }
/** a place beside the water or on the lookout hill: stand across from it, with the mountain above it and as many of its neighbours in sight as possible */
export function campView(L: Ground, at: [number, number], others: [number, number][], o: Partial<View> = {}): View {
  const key = `camp:${L.id}:${at.map((x) => x.toFixed(4)).join()}`, hit = cache.get(key); if (hit) return hit;
  const p = L.at(at[0], at[1], 0.05), s = L.at(...L.summit), away = (Math.atan2(p[2] - s[2], p[0] - s[0]) * 180) / Math.PI; let best: View | null = null, bs = -1e9;
  // open ground in front of the camera, so no boulder fills the foreground
  const open = (e: V3) => { let m = 1; for (const t of [-0.45, 0, 0.45]) for (const k of [0.12, 0.25, 0.4]) { const dx = p[0] - e[0], dz = p[2] - e[2], x = e[0] + (dx * Math.cos(t) - dz * Math.sin(t)) * k, z = e[2] + (dx * Math.sin(t) + dz * Math.cos(t)) * k; m = Math.min(m, e[1] + (p[1] - e[1]) * k - L.gy(x, z)); } return m; };
  for (let a = -75; a <= 75; a += 10) for (const r of [0.16, 0.2, 0.26, 0.32]) for (const y of [0.45, 0.7, 1.0, 1.4]) {
    const q = ((away + a) * Math.PI) / 180, u = at[0] + Math.cos(q) * r, v = at[1] + Math.sin(q) * r; if (u < 0.03 || u > 0.97 || v < 0.03 || v > 0.97) continue;
    const e = L.clear(L.at(u, v, y), 0.35), seen = others.filter((c) => L.sees(e, L.at(c[0], c[1], 0.09))).length;
    const sc = (L.sees(e, p) ? 60 : 0) + seen * 8 + (L.sees(e, [s[0], s[1] + 0.05, s[2]]) ? 30 : 0) - Math.abs(a) * 0.12 - Math.abs(r - 0.24) * 40 - Math.abs(y - 0.7) * 10 + Math.min(0.5, open(e)) * 90; if (sc > bs) { bs = sc; best = { eye: e, tar: [p[0] + (s[0] - p[0]) * 0.2, Math.max(0.42, p[1] + 0.1), p[2] + (s[2] - p[2]) * 0.2], fov: 50, rise: 0.48, off: 0.34, calm: 0, ...o }; }
  }
  cache.set(key, best!); return best!;
}
/** where a point lands on the screen from a viewpoint at rest, as fractions of its width and height */
function seenAt(v: View, p: V3, w: number, h: number): [number, number] {
  const f = v.tar.map((x, i) => x - v.eye[i]), fl = Math.hypot(...f), F = f.map((x) => x / fl), rl = Math.hypot(F[0], F[2]) || 1, R = [-F[2] / rl, 0, F[0] / rl], U = [R[1] * F[2] - R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1] - R[1] * F[0]], d = p.map((x, i) => x - v.eye[i]), dot = (a: number[]) => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
  const ty = Math.tan((v.fov * Math.PI) / 360) * (w < h ? 1.35 : 1), z = Math.max(0.05, dot(F)); return [0.5 + (dot(R) / z / ((ty * w) / h) + (w < 900 ? 0 : v.off)) / 2, 0.5 - dot(U) / z / ty / 2 + (v.rise - 0.5)];
}
/** shift the picture, without moving the camera, until the point you are at is in the open part of the page: above its first panel and clear of its title */
export function keepInSight(v: View, p: V3, w: number, h: number, floor: number, whole = false): View {
  const [x, y] = seenAt(v, p, w, h), low = Math.min(0.86, (floor - 46) / h), high = 0.26, left = whole ? 0.1 : w < 900 ? 0.3 : 0.56, right = whole ? 0.94 : w < 900 ? 0.7 : 0.9, to = (q: number, a: number, b: number) => Math.min(Math.max(q, a), Math.max(a, b)) - q;
  return { ...v, rise: v.rise + to(y, Math.min(high, low), low), ...(w < 900 ? { offN: to(x, left, right) * 2 } : { off: v.off + to(x, left, right) * 2 }) };
}
