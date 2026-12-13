// Pose blending, shared by the behaviours (motion.ts) and the run (run.ts).
import type { LegPose, Pose } from "./rig.ts";
import { DIM } from "./rig.ts";

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mixAngle = (a: number, b: number, t: number) => { let d = ((b - a) % 360 + 540) % 360 - 180; if (!Number.isFinite(d)) d = 0; return a + d * t; };
export const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

/** Absolute angle of each tail segment, as solve() computes them. */
export function tailAngles(p: Pose): number[] {
  const out: number[] = [];
  let ang = p.tail.base;
  for (let i = 0; i < DIM.tailN; i++) {
    const t = i / (DIM.tailN - 1);
    if ("bends" in p.tail) ang += p.tail.bends[i] ?? 0;
    else ang += (i ? p.tail.bend : 0) + (p.tail.curl ?? 0) * t * t * t + (p.tail.wave ?? 0) * Math.sin((p.tail.phase ?? 0) - t * 3) * t;
    out.push(ang);
  }
  return out;
}

const legMix = (a: LegPose, b: LegPose, t: number): LegPose => ({
  paw: [mix(a.paw[0], b.paw[0], t), mix(a.paw[1], b.paw[1], t)], low: mixAngle(a.low, b.low, t), toe: mixAngle(a.toe ?? 0, b.toe ?? 0, t),
});

/** Blend two poses. Discrete choices (head looking back, tail in front) switch halfway. */
export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  if (t <= 0) return a;
  if (t >= 1) return b;
  const ta = tailAngles(a), tb = tailAngles(b);
  const abs = ta.map((x, i) => mixAngle(x, tb[i], t));
  return {
    rump: [mix(a.rump[0], b.rump[0], t), mix(a.rump[1], b.rump[1], t)],
    withers: [mix(a.withers[0], b.withers[0], t), mix(a.withers[1], b.withers[1], t)],
    arch: mix(a.arch ?? 0, b.arch ?? 0, t), chest: mix(a.chest ?? 1, b.chest ?? 1, t),
    scapNear: mix(a.scapNear ?? 28, b.scapNear ?? 28, t), scapFar: mix(a.scapFar ?? 28, b.scapFar ?? 28, t),
    neck: mixAngle(a.neck, b.neck, t), head: mixAngle(a.head, b.head, t),
    eye: mix(a.eye ?? 1, b.eye ?? 1, t), jaw: mix(a.jaw ?? 0, b.jaw ?? 0, t), ears: mix(a.ears ?? 0, b.ears ?? 0, t),
    yaw: mix(a.yaw ?? 0, b.yaw ?? 0, t), headYaw: mix(a.headYaw ?? 0, b.headYaw ?? 0, t),
    lookBack: t < 0.5 ? a.lookBack : b.lookBack,
    tailZ: t < 0.5 ? a.tailZ : b.tailZ,
    tail: { base: 0, bends: abs.map((x, i) => (i ? x - abs[i - 1] : x)) },
    legs: { fn: legMix(a.legs.fn, b.legs.fn, t), ff: legMix(a.legs.ff, b.legs.ff, t), hn: legMix(a.legs.hn, b.legs.hn, t), hf: legMix(a.legs.hf, b.legs.hf, t) },
  };
}
