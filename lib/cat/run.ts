// The run (req6 §5.3), planned over the room ahead like a real sprint and built from footfalls.
//
// Speed follows a plan: a startle, a hard push-off, a cruise, then braking to a stop before the edge. The legs keep a
// near-steady rhythm (about 3–4 strides a second, as a galloping cat does) and the stride length is what grows with
// speed, so the legs never drift in slow motion while the body moves. Each paw is placed on the ground at a fixed spot
// when it lands and stays exactly there until it lifts, whatever the body's speed does meanwhile: a planted paw cannot
// slide. In flight it travels from where it lifted to where it will land. Braking ends with the front paws planted
// ahead of the body and the body slowing over them; the paws land where a standing cat's paws go, so it settles
// without a shuffle. The spine never changes length.
import { POSES } from "./poses.ts";
import { STAND } from "./poses-base.ts";
import { ease, lerpPose } from "./blend.ts";
import type { LegPose, Pose } from "./rig.ts";
import { TOON } from "./toon.ts";

type Leg = "hn" | "hf" | "fn" | "ff";
const LEGS: Leg[] = ["hn", "hf", "fn", "ff"];
const HIND: Record<Leg, boolean> = { hn: true, hf: true, fn: false, ff: false };
/** Rotary gallop footfalls, as fractions of a stride: the hind pair close together, then the fore pair. */
const OFF: Record<Leg, number> = { hn: 0, hf: 0.08, ff: 0.42, fn: 0.5 };
/** Where, under the body, each paw's time on the ground is centred (rig cm from the rump). */
const CENTRE: Record<Leg, number> = { hn: 5, hf: 3.6, ff: 28, fn: 29.5 };

export const RUN = {
  /** ms crouched before bolting, and ms looking back after stopping. */
  STARTLE: 300, LOOK: 1000,
  /** Push-off acceleration and braking deceleration (cm/s²; braking needs paw friction of about 0.4 g). */
  A_UP: 460, A_DN: 380,
  /** Top speed (cm/s). */
  V_MAX: 115,
  /** Fraction of a stride each paw is on the ground. */
  STANCE: 0.42,
  /** World cm still to go when the braking step starts: the next paw to land is planted for good. */
  BRAKE_STEP: 7,
};

/** Strides per second at speed v: almost steady, a little quicker when flat out. */
export const cadence = (v: number) => 2.6 + 0.8 * Math.min(1, v / RUN.V_MAX);

const clamp = (x: number, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const TAU = Math.PI * 2;

const P = Object.fromEntries(POSES.map((p) => [p.id, p.pose])) as Record<string, Pose>;

/** Braced body for braking: rump dropped, chest up, head back. Legs come from the footfalls. */
const BRAKE: Pose = {
  rump: [0, 17.2], withers: [24.5, 19.6], arch: 0.6, scapNear: 40, scapFar: 40, neck: 48, head: -6, ears: 0.3,
  tail: { base: 190, bend: 3, curl: 18 }, legs: STAND.legs,
};

/** One spell of a paw on the ground: lands at td, lifts at lo (ms), at world x (rig cm). */
export interface Stance { td: number; lo: number; x: number; final?: boolean }

export function runPlan(room: number) {
  const { STARTLE, LOOK, A_UP, A_DN, V_MAX, STANCE: b } = RUN;
  const k = TOON.k;
  const D = Math.max(20, room);
  let v = V_MAX;
  if ((v * v) / (2 * A_UP) + (v * v) / (2 * A_DN) > D) v = Math.sqrt((2 * D * A_UP * A_DN) / (A_UP + A_DN));
  const t1 = (v / A_UP) * 1000, d1 = (v * v) / (2 * A_UP), d3 = (v * v) / (2 * A_DN), t3 = (v / A_DN) * 1000;
  const t2 = (Math.max(0, D - d1 - d3) / v) * 1000;
  const run = t1 + t2 + t3, stop = STARTLE + run, tb = STARTLE + t1 + t2;
  const speedAt = (t: number) => {
    const u = t - STARTLE;
    if (u <= 0 || u >= run) return 0;
    if (u < t1) return A_UP * (u / 1000);
    if (u < t1 + t2) return v;
    return Math.max(0, v - A_DN * ((u - t1 - t2) / 1000));
  };

  // distance (world cm) and stride phase, integrated together in 2 ms steps (trapezoid rule)
  const STEP = 2, tEnd = stop + 1500, n = Math.ceil(tEnd / STEP) + 1;
  const S = new Float64Array(n), PH = new Float64Array(n);
  for (let i = 1; i < n; i++) {
    const va = speedAt((i - 1) * STEP), vb = speedAt(i * STEP), t = i * STEP;
    S[i] = S[i - 1] + ((va + vb) / 2) * (STEP / 1000);
    PH[i] = t <= STARTLE ? 0 : PH[i - 1] + ((cadence(va) + cadence(vb)) / 2) * (STEP / 1000);
  }
  const sample = (arr: Float64Array, t: number) => {
    const x = clamp(t / STEP, 0, n - 1), i = Math.min(n - 2, Math.floor(x));
    return arr[i] + (arr[i + 1] - arr[i]) * (x - i);
  };
  const distAt = (t: number) => sample(S, t);
  const phaseAt = (t: number) => sample(PH, t);
  /** The time the stride phase reaches ph (ph ≥ 0). */
  const timeOf = (ph: number) => {
    let lo = Math.floor(STARTLE / STEP), hi = n - 1;
    if (PH[hi] < ph) return Infinity;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (PH[m] < ph) lo = m; else hi = m; }
    const f = (ph - PH[lo]) / (PH[hi] - PH[lo] || 1);
    return (lo + f) * STEP;
  };
  const sEnd = S[n - 1];
  // when the braking step begins: this much world distance left, but never before the first bound
  let tCut = STARTLE + 150;
  for (let i = 0; i < n; i++) if (sEnd - S[i] <= RUN.BRAKE_STEP) { tCut = Math.max(tCut, i * STEP); break; }

  // the footfalls: stances in world rig-cm; the hind paws push off from where the startle crouch had them
  const startle = P.startle;
  const stances = {} as Record<Leg, Stance[]>;
  for (const L of LEGS) {
    const list: Stance[] = [];
    for (let m = 0; m < 50; m++) {
      const td = m === 0 && HIND[L] ? STARTLE : timeOf(m + OFF[L]);
      if (!Number.isFinite(td)) break;
      if (td >= tCut) { list.push({ td, lo: Infinity, x: sEnd / k + STAND.legs[L].paw[0], final: true }); break; }
      const lo = timeOf(m + OFF[L] + b);
      const x = m === 0 && HIND[L] ? startle.legs[L].paw[0] : (distAt(td) + distAt(lo)) / 2 / k + CENTRE[L];
      list.push({ td, lo, x });
    }
    stances[L] = list;
  }
  const settled = Math.max(stop, ...LEGS.map((L) => stances[L][stances[L].length - 1].td)) + 120;
  const dur = settled + LOOK;

  const legAt = (L: Leg, t: number): LegPose => {
    const list = stances[L], s = distAt(t) / k, hind = HIND[L];
    let i = list.findIndex((st) => t < st.lo);
    if (i < 0) i = list.length - 1;
    const st = list[i];
    if (t >= st.td) {
      // on the ground: exactly where it landed
      if (st.final) {
        const brace = hind ? 112 : 70, settle = ease(clamp((t - Math.max(st.td, stop)) / 400));
        return { paw: [st.x - s, 0], low: mix(brace, STAND.legs[L].low, settle), toe: hind ? 0 : mix(10, 0, settle) };
      }
      const q = (t - st.td) / (st.lo - st.td);
      return { paw: [st.x - s, 0], low: (hind ? 98 : 85) + 40 * q, toe: q > 0.8 ? (-40 * (q - 0.8)) / 0.2 : 0 };
    }
    // in the air: from where it lifted to where it will land
    const prev = i > 0 ? list[i - 1] : { lo: STARTLE, x: startle.legs[L].paw[0] };
    const w = clamp((t - prev.lo) / (st.td - prev.lo));
    const e = w * w * w * (10 - 15 * w + 6 * w * w); // slow away, fast through, slow onto the ground
    const x = mix(prev.x, st.x, e) - s;
    const lift = (hind ? 3.6 : 4.2) * clamp(0.35 + Math.abs(st.x - prev.x) / 36, 0.35, 1);
    const y = lift * Math.sin(Math.PI * w) ** 1.3;
    return hind
      ? { paw: [x, y], low: 135 - 40 * w, toe: -45 * Math.sin(Math.PI * w) }
      : { paw: [x, y], low: 72 + 30 * e, toe: -60 * Math.sin(Math.PI * w) };
  };

  /** The body (no legs) while galloping: it rises and dips with each pair of paws, the head stays steady. */
  const gallopBody = (t: number): Pose => {
    const sp = speedAt(t), vn = sp / V_MAX, ph = phaseAt(t);
    const a = 0.3 + 1.5 * vn;
    const bobR = -a * Math.cos(TAU * (ph - 0.18)); // lowest mid-way through the hind paws' push
    const bobW = -a * Math.cos(TAU * (ph - 0.61)); // lowest mid-way through the front paws' landing
    const g = Math.cos(TAU * (ph - 0.12)) * vn; // spine gathered (+) or open (−); bends, never lengthens
    const lean = t < STARTLE + t1 ? 1 - sp / v : 0; // head down and forward while pushing off
    return {
      rump: [0, 19.6 + bobR], withers: [24.5, 20.6 + bobW - 1.4 * lean],
      arch: 1.8 + 2 * g, scapNear: 22 - 16 * g, scapFar: 22 - 16 * g,
      neck: 36 - 3 * bobW + 6 * lean, head: -12, ears: 0.6, eye: 1,
      tail: { base: 178 + 6 * g, bend: -1, curl: 8, wave: 3 + 2 * vn, phase: ph * TAU },
      legs: STAND.legs,
    };
  };

  const pose = (t: number): Pose => {
    if (t < STARTLE) return startle;
    const legs = { hn: legAt("hn", t), hf: legAt("hf", t), fn: legAt("fn", t), ff: legAt("ff", t) };
    let body = gallopBody(t);
    if (t < STARTLE + 160) body = lerpPose(startle, body, ease((t - STARTLE) / 160));
    if (t > tb) body = lerpPose(body, BRAKE, ease(clamp((t - tb) / Math.max(1, t3))));
    if (t > settled - 120) body = lerpPose(body, P["look-back"], ease(clamp((t - settled + 120) / 450)));
    const out: Pose = { ...body, legs };
    // the first few frames ease the legs out of the crouch (the paws are where the crouch had them)
    return t < STARTLE + 160 ? { ...out, legs: lerpPose(startle, out, ease((t - STARTLE) / 160)).legs } : out;
  };

  return { dur, speedAt, distAt, phaseAt, pose, stances, t1, t2, t3, tb, tCut, stop, settled, STARTLE, LOOK, vMax: v, run };
}
