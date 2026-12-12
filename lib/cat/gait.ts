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
