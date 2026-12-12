// Procedural gaits (req6 §5.2). A walk uses the cat's lateral footfall sequence: left hind → left fore → right hind →
// right fore, a quarter cycle apart. The cat faces +x, so the viewer sees its left side: the near legs are the left legs.
// In body space a planted paw slides backward at the walking speed, which in world space means it stays put while the
// body moves over it. The body follows the legs: shoulders and hips rise and fall, the spine flexes, the head stays level.
import { STAND } from "./poses-base.ts";
import type { LegPose, Pose } from "./rig.ts";

const TAU = Math.PI * 2;
const smooth = (t: number) => t * t * (3 - 2 * t);
const frac = (x: number) => x - Math.floor(x);

interface Foot { x0: number; stride: number; duty: number; lift: number; hind: boolean }

/** One foot's place in its cycle u ∈ [0,1): stance (planted, sliding back) then swing (lifted arc forward). */
function foot(f: Foot, u: number): LegPose {
  if (u < f.duty) {
    const s = u / f.duty;
    const x = f.x0 + f.stride * (0.5 - s);
    // the lowest bone tilts as the leg passes under and behind the body
    return { paw: [x, 0], low: f.hind ? 96 + 26 * s : 88 + 30 * s, toe: s > 0.85 ? (s - 0.85) * -120 : 0 };
  }
  const w = (u - f.duty) / (1 - f.duty);
  const x = f.x0 + f.stride * (-0.5 + smooth(w));
  const y = f.lift * Math.sin(Math.PI * w) ** 1.4;
  // in swing the paw folds: the hind hock flexes, the front wrist curls the paw back
  return f.hind
    ? { paw: [x, y], low: 125 - 30 * w, toe: -40 * Math.sin(Math.PI * w) }
    // the front paw hangs and folds back at the wrist early in the swing, then reaches forward to land flat
    : { paw: [x, y + 0.6 * Math.sin(Math.PI * w)], low: 76 + 22 * smooth(w), toe: -55 * Math.sin(Math.PI * w) * (1 - 0.45 * w) };
}

/** Walk at cycle phase t (0..1). Stride ≈ 22 cm per cycle, duty factor 0.62 (each paw is down 62% of the time). */
export function walk(t: number, base: Pose = STAND): Pose {
  const stride = 12.5, duty = 0.62;
  const H = (x0: number): Foot => ({ x0, stride, duty, lift: 3.2, hind: true });
  const F = (x0: number): Foot => ({ x0, stride, duty, lift: 3.6, hind: false });
  const hx = base.legs.hn.paw[0] + 1.6, fx = base.legs.fn.paw[0] + 1.2;
  const uLH = frac(t), uLF = frac(t - 0.25), uRH = frac(t - 0.5), uRF = frac(t - 0.75);
  // shoulders dip as a front leg takes weight mid-stance; hips likewise; twice per cycle
  const bobF = -0.55 * Math.cos(TAU * 2 * (t - 0.25 - 0.31));
  const bobH = -0.5 * Math.cos(TAU * 2 * (t - 0.31));
  return {
    ...base,
    rump: [base.rump[0], base.rump[1] + bobH],
    withers: [base.withers[0], base.withers[1] + bobF],
    arch: (base.arch ?? 0) + 0.5 * Math.sin(TAU * 2 * t),
    scapNear: 28 + 7 * Math.sin(TAU * (t - 0.25)),
    scapFar: 28 + 7 * Math.sin(TAU * (t - 0.75)),
    neck: base.neck - bobF * 3, // the neck counters the shoulder bob so the head stays level
    tail: { base: 214, bend: -4, curl: -18, wave: 4, phase: TAU * t },
    legs: { hn: foot(H(hx), uLH), fn: foot(F(fx), uLF), hf: foot(H(hx - 1.6), uRH), ff: foot(F(fx - 1.4), uRF) },
  };
}

// ---- the gallop ----

/** Rotary gallop footfalls (fractions of a stride): hind pair close together, then the fore pair, with a flight phase. */
const GALLOP = { hn: 0.0, hf: 0.07, ff: 0.42, fn: 0.5 } as const;
/** Fraction of each stride a paw is on the ground. */
export const GALLOP_STANCE = 0.3;
/** Stride length in rig centimetres. Constant on purpose: if the stride stretched with speed, a planted paw would
 * slip while the cat speeds up or brakes; with a fixed stride only the cadence follows the speed. */
export const gallopStride = (): number => 34;

/**
 * The gallop at stride phase `ph` (0..1, driven by distance travelled, so planted paws never slide) and stride length S
 * (rig cm). The spine bunches when the hind paws land under the body and stretches as the front paws reach; the body
 * rocks and rises in flight; the head stays steady; the tail streams back.
 */
export function gallopAt(ph: number, S: number, base: { neck?: number; head?: number } = {}): Pose {
  const b = GALLOP_STANCE;
  const leg = (off: number, xc: number, hind: boolean): LegPose => {
    const u = frac(ph - off);
    if (u < b) {
      const x = xc + S * b * (0.5 - u / b);
      return { paw: [x, 0], low: hind ? 98 + 40 * (u / b) : 85 + 40 * (u / b), toe: u / b > 0.8 ? -40 * (u / b - 0.8) / 0.2 : 0 };
    }
    const w = (u - b) / (1 - b);
    // follow-through behind first, then a long reach forward before landing
    const x = xc - S * b * 0.5 + S * b * smooth(w) - (hind ? 9 : 10) * Math.sin(2 * Math.PI * w);
    const y = (hind ? 3.6 : 4.2) * Math.sin(Math.PI * w) ** 1.3;
    return hind ? { paw: [x, y], low: 135 - 40 * w, toe: -45 * Math.sin(Math.PI * w) } : { paw: [x, y], low: 72 + 30 * smooth(w), toe: -60 * Math.sin(Math.PI * w) };
  };
  const g = Math.cos(2 * Math.PI * (ph - 0.12)); // +1 gathered, −1 stretched
  return {
    rump: [0, 19.6 + 1.5 * Math.sin(2 * Math.PI * (ph - 0.25))],
    withers: [24.5 - 2.6 * g, 20.6 + 1.5 * Math.sin(2 * Math.PI * (ph - 0.55))],
    arch: 2.2 + 3.2 * g, scapNear: 20 - 18 * g, scapFar: 20 - 18 * g,
    neck: base.neck ?? 36, head: base.head ?? -12, ears: 0.35,
    tail: { base: 178 + 6 * g, bend: -1, curl: 8, wave: 4, phase: ph * Math.PI * 2 },
    legs: { hn: leg(GALLOP.hn, 6, true), hf: leg(GALLOP.hf, 4.6, true), ff: leg(GALLOP.ff, 27.5, false), fn: leg(GALLOP.fn, 29, false) },
  };
}
