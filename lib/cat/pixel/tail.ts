// The pixel cat's tail: a chain of short links, each pulled toward the posture the cat's mood asks for and dragged along
// by the one before it, so it lags, overshoots a little and settles like a real one, whatever the body does. It's drawn
// pixel by pixel in the style of the painted cat. Pure logic, no DOM.
//
// Local coordinates: x forward from the cat's middle, y up from the floor, in art pixels. A link's angle is 0 pointing
// straight back, 90 straight up, 180 forward. `yaw` swings the whole tail round the upright axis (0 behind the cat,
// PI in front of it, hidden by the body), which is also what happens to it when the cat turns.

/** Angles in degrees at the root, a third, two thirds, and the tip. */
const SHAPE = {
  level: [24, 40, 36, 12],        // walking about
  up: [56, 86, 96, 126],          // held high with a hook at the tip: a friendly approach
  sit: [14, 60, 94, 104],         // sitting, alert and content
  floor: [-62, -26, 2, 30],        // on the floor behind it
  tuck: [-50, -14, 0, 8],         // wrapped round itself
  stream: [22, 14, 10, 18],       // out behind it at a gallop
  low: [-14, -10, 0, 16],         // stalking
  air: [34, 48, 46, 28],          // the counterweight of a leap
  arch: [66, 92, 98, 84],         // up in a stretch
  drape: [-34, -74, -92, -64],    // hanging over the edge of what it sits on
  puff: [48, 74, 88, 92],         // startled
} as const;
export type TailPose = keyof typeof SHAPE;
export interface TailMood { pose: TailPose; /** swings a second */ hz?: number; /** degrees at the tip */ amp?: number; /** only the end of it moves */ tip?: boolean; yaw?: number }

export const LINKS = 9;
const LEN = 4;                     // a link, px
const R = [3.3, 3.7, 3.9, 4, 4, 4, 4.1, 4.1, 3.9, 3.3]; // half the thickness inside the outline
const RAD = Math.PI / 180, MARGIN = 6;
const mix = (p: readonly number[], t: number) => { const k = Math.min(2.999, t * 3), i = Math.floor(k), u = k - i, e = u * u * (3 - 2 * u); return p[i] + (p[i + 1] - p[i]) * e; };

export class Tail {
  private a: number[] = []; private w: number[] = [];
  private yaw = 0; private yawV = 0;
  private mood: TailMood = { pose: "level" };
  private phase = 0; private amp = 0; private hz = 1; private tipOnly = 0;
  constructor(pose: TailPose = "level") { this.set({ pose }); this.settle(); }

  set(m: TailMood) { this.mood = m; }
  get pose(): TailPose { return this.mood.pose; }
  /** Straight to the resting shape (for a still picture). */
  settle() { this.amp = 0; for (let i = 0; i < LINKS; i++) { this.a[i] = mix(SHAPE[this.mood.pose], i / (LINKS - 1)) * RAD; this.w[i] = 0; } this.yaw = this.mood.yaw ?? 0; this.yawV = 0; }

  /** `ax`, `ay`: how hard the body is speeding up (px/s², forward and up). `turn`: how far through a turn it is, 0 to 1. */
  step(ms: number, ax = 0, ay = 0, turn: number | null = null) {
    let left = Math.min(ms, 120) / 1000;
    const m = this.mood, cl = (v: number, k: number) => Math.max(-k, Math.min(k, v));
    ax = cl(ax, 900); ay = cl(ay, 900);
    while (left > 1e-6) {
      const dt = Math.min(left, 0.008); left -= dt;
      // the swing's size, speed and place change smoothly too
      const ease = 1 - Math.exp(-dt * 3.2);
      this.amp += ((m.amp ?? 0) - this.amp) * ease; if (m.hz) this.hz += (m.hz - this.hz) * ease; this.tipOnly += ((m.tip ? 1 : 0) - this.tipOnly) * ease;
      this.phase += dt * this.hz * 2 * Math.PI;
      if (turn === null) { const f = 9; this.yawV += (((m.yaw ?? 0) - this.yaw) * f * f - 2 * f * this.yawV) * dt; this.yaw += this.yawV * dt; }
      else { this.yaw = turn * Math.PI; this.yawV = 0; }
      const p = SHAPE[m.pose]; let drag = 0;
      for (let i = 0; i < LINKS; i++) {
        const t = i / (LINKS - 1), f = 17 - 7 * t, reach = t ** (1 + 2.2 * this.tipOnly);
        const goal = mix(p, t) * RAD + this.amp * RAD * reach * Math.sin(this.phase - t * 2.6);
        // half of what the link before is off by is passed on
        const acc = (goal + drag * 0.5 - this.a[i]) * f * f - 1.35 * f * this.w[i] - (ax * Math.sin(this.a[i]) + ay * Math.cos(this.a[i])) * 0.05 * t;
        this.w[i] = cl(this.w[i] + acc * dt, 22); this.a[i] += this.w[i] * dt;
        drag = this.a[i] - goal;
      }
    }
  }
  /** The cat now faces the other way: what was in front of it is behind it. */
  turned() { this.yaw = Math.PI - this.yaw; this.yawV = -this.yawV; }

  /** The middle line from the joint to the tip. The floor holds it up. */
  line(x: number, y: number, lift = 0): [number, number][] {
    const c = Math.cos(this.yaw), o: [number, number][] = [[x, y]], floor = 4.6 - lift;
    for (let i = 0; i < LINKS; i++) { x -= Math.cos(this.a[i]) * LEN * c; y = Math.max(y + Math.sin(this.a[i]) * LEN, Math.min(y, floor)); o.push([x, y]); }
    return o;
  }

  /** Every pixel of it, as runs: column, row (up from the floor), length, colour (an index into TAIL_INK).
   *  `root` runs belong to the first bit, painted over the rump so tail and back join without a line between them. */
  pixels(x: number, y: number, out: (x: number, y: number, n: number, ink: number, root: boolean) => void, lift = 0) {
    // (not when it's wrapped round the far side: then the rump's own outline is what you'd see)
    const L = this.line(x, y, lift), out_ = Math.abs(Math.cos(this.yaw)) > 0.25 && (L[2][0] - L[0][0]) * Math.sign(x || -1) > -1;
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [px, py] of L) { x0 = Math.min(x0, px); x1 = Math.max(x1, px); y0 = Math.min(y0, py); y1 = Math.max(y1, py); }
    x0 = Math.floor(x0 - MARGIN); x1 = Math.ceil(x1 + MARGIN); y0 = Math.floor(y0 - MARGIN); y1 = Math.ceil(y1 + MARGIN);
    const w = x1 - x0 + 1, h = y1 - y0 + 1, ink = new Int8Array(w * h).fill(-1), at = new Float32Array(w * h);
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const X = x0 + i + 0.5, Y = y0 + j + 0.5; let best = 1, bt = 0, up = 0;
      for (let k = 0; k < LINKS; k++) {
        const ax = L[k][0], ay = L[k][1], bx = L[k + 1][0] - ax, by = L[k + 1][1] - ay, q = bx * bx + by * by;
        const u = q ? Math.max(0, Math.min(1, ((X - ax) * bx + (Y - ay) * by) / q)) : 0, r = R[k] + (R[k + 1] - R[k]) * u, dx = X - ax - bx * u, dy = Y - ay - by * u, d = Math.sqrt(dx * dx + dy * dy) / r;
        if (d < best) { best = d; bt = (k + u) / LINKS; up = (dy + dx * 0.25) / r; }
      }
      if (best >= 1) continue;
      const tip = bt > 0.7 + 0.03 * Math.sin((X + Y) * 2.1), band = Math.abs(((bt + 0.06) % 0.2) - 0.1) < 0.032 && up < 0.62;
      ink[j * w + i] = tip ? (up < -0.6 ? 7 : up < -0.25 ? 8 : 9) : up < -0.62 ? 2 : band ? 2 : up < -0.25 ? 3 : 4;
      at[j * w + i] = bt;
    }
    for (let j = 0; j < h; j++) for (let i = 0, n = 0; i < w; i += n) {
      const cell = (i2: number): [number, boolean] => {
        const v = ink[j * w + i2];
        if (v >= 0) return [v, out_ && at[j * w + i2] < 0.13];
        const near = (i2 > 0 && ink[j * w + i2 - 1] >= 0) || (i2 < w - 1 && ink[j * w + i2 + 1] >= 0) || (j > 0 && ink[(j - 1) * w + i2] >= 0) || (j < h - 1 && ink[(j + 1) * w + i2] >= 0);
        return [near ? 0 : -1, false];
      };
      const [v, r] = cell(i); n = 1;
      while (i + n < w) { const [v2, r2] = cell(i + n); if (v2 !== v || r2 !== r) break; n++; }
      if (v >= 0) out(x0 + i, y0 + j, n, v, r);
    }
  }
}
