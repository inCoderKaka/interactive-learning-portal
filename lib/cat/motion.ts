// Motion (req6 §5.2–5.4): pose blending, behaviours with exact timings, and the equal-chance scheduler. Pure functions
// of time, so the stage, tests and the review page all agree. Everything is in milliseconds and centimetres.
import { gallopAt, gallopStride, walk } from "./gait.ts";
import { POSES, STAND } from "./poses.ts";
import type { LegPose, Pose } from "./rig.ts";
import { DIM } from "./rig.ts";
import { TOON } from "./toon.ts";

const P = Object.fromEntries(POSES.map((p) => [p.id, p.pose])) as Record<string, Pose>;
const lookBack = POSES.find((p) => p.id === "look-back")!.pose;

// ---- blending ----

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
    lookBack: t < 0.5 ? a.lookBack : b.lookBack,
    tailZ: t < 0.5 ? a.tailZ : b.tailZ,
    tail: { base: 0, bends: abs.map((x, i) => (i ? x - abs[i - 1] : x)) },
    legs: { fn: legMix(a.legs.fn, b.legs.fn, t), ff: legMix(a.legs.ff, b.legs.ff, t), hn: legMix(a.legs.hn, b.legs.hn, t), hf: legMix(a.legs.hf, b.legs.hf, t) },
  };
}

// ---- living details: breathing, blinking, tail ----

const blink = (ms: number, every = 3400) => { const u = (ms % every) / 160; return u < 1 ? 1 - Math.sin(u * Math.PI) : 1; };
function alive(p: Pose, ms: number, o: { breath?: number; blink?: boolean; swish?: number } = {}): Pose {
  const br = Math.sin((ms / 1000) * Math.PI * 2 * (o.breath ?? 0.35));
  const angles = tailAngles(p);
  const sw = o.swish ?? 0;
  const tail = sw ? { base: 0, bends: angles.map((x, i) => (i ? x - angles[i - 1] : x) + (i > 3 ? sw * Math.sin(ms / 420 - i * 0.6) * (i / 9) : 0)) } : p.tail;
  return { ...p, chest: (p.chest ?? 1) * (1 + 0.022 * br), withers: [p.withers[0], p.withers[1] + 0.12 * br], eye: o.blink === false ? p.eye : (p.eye ?? 1) * blink(ms), tail };
}

// ---- behaviours ----

export const BEHAVIOURS = ["walk", "sit", "loaf", "look", "groom", "sniff", "swish", "chase-tail", "pounce", "scratch", "knead", "yawn", "sleep"] as const;
export type Behaviour = (typeof BEHAVIOURS)[number] | "stretch" | "run" | "stand" | "swat";

/** Exact durations (§5.3). Walk is 3–5 s, chosen per run; sleep is exactly 10 s and is always followed by the stretch,
 * which is a 4 s sequence (it was a single 2.5 s move; your review asked for a real waking stretch). The run's length
 * comes from its physics (see `runPlan`); 2.2 s is only its default. */
export const DURATION: Record<Behaviour, number | [number, number]> = {
  walk: [3000, 5000], sit: 4000, loaf: 5000, look: 3000, groom: 5000, sniff: 3000, swish: 4000, "chase-tail": 4000,
  pounce: 3000, scratch: 3000, knead: 4000, yawn: 2000, sleep: 10000, stretch: 4000, run: 2200, stand: 1500, swat: 3200,
};

export interface Clip {
  name: Behaviour;
  dur: number;
  /** Blend-in time from whatever pose came before. */
  blend: number;
  /** The pose at time t (ms since the clip started), given the distance s (cm) travelled so far in this clip. Gaits
   * advance with distance, not time, so a paw on the ground never slides whatever the speed. */
  pose: (t: number, s: number) => Pose;
  /** Forward speed (cm/s, in the facing direction) at time t. */
  speed?: (t: number) => number;
  /** Height of the whole cat off the ground (cm) at time t: the pounce's flight. */
  lift?: (t: number) => number;
  /** The clip that always follows (sleep → stretch). */
  then?: Behaviour;
}

const WALK_T = 1000, DUTY = 0.62, STRIDE = 12.5;
/** Body speed that keeps planted paws still on the ground: a stance paw slides back one stride over the stance time. */
export const WALK_SPEED = (STRIDE * TOON.k) / ((DUTY * WALK_T) / 1000);

/** World length of one walk stride (cm, cartoon scale): a stance paw slides back STRIDE·k over DUTY of the cycle. */
export const WALK_WORLD = (STRIDE * TOON.k) / DUTY;

/**
 * The run, planned like a real sprint over the room available ahead (cm): a startle, a push-off with a hard
 * acceleration, a cruise, then braking at a slightly gentler deceleration (paws grip, the body pitches back) to a stop
 * before the edge, then a look back over the shoulder. Speed, distance and stride phase are integrated together so the
 * gallop's planted paws stay put on the ground throughout.
 */
export function runPlan(room: number) {
  const STARTLE = 300, LOOK = 1000, A_UP = 460, A_DN = 380, V_MAX = 115;
  const D = Math.max(20, room);
  let v = V_MAX;
  if ((v * v) / (2 * A_UP) + (v * v) / (2 * A_DN) > D) v = Math.sqrt((2 * D * A_UP * A_DN) / (A_UP + A_DN));
  const t1 = (v / A_UP) * 1000, d1 = (v * v) / (2 * A_UP), d3 = (v * v) / (2 * A_DN), t3 = (v / A_DN) * 1000;
  const t2 = (Math.max(0, D - d1 - d3) / v) * 1000;
  const run = t1 + t2 + t3, dur = STARTLE + run + LOOK;
  const speedAt = (t: number) => {
    const u = t - STARTLE;
    if (u <= 0 || u >= run) return 0;
    if (u < t1) return A_UP * (u / 1000);
    if (u < t1 + t2) return v;
    return Math.max(0, v - A_DN * ((u - t1 - t2) / 1000));
  };
  // integrate stride phase over distance with a speed-dependent stride length
  const STEP = 4, n = Math.ceil(dur / STEP) + 1, phase = new Float32Array(n);
  for (let i = 1; i < n; i++) { const sp = speedAt(i * STEP); phase[i] = phase[i - 1] + ((sp * STEP) / 1000) / (gallopStride() * TOON.k); }
  const phaseAt = (t: number) => { const i = Math.min(n - 2, Math.max(0, Math.floor(t / STEP))); const f = t / STEP - i; return phase[i] + (phase[i + 1] - phase[i]) * f; };
  return { dur, speedAt, phaseAt, t1, t2, t3, STARTLE, LOOK, vMax: v, run };
}

const BRAKE: Pose = {
  rump: [0, 17.2], withers: [23.5, 19.4], arch: 0.6, scapNear: 40, scapFar: 40, neck: 48, head: -6, ears: 0.3,
  tail: { base: 190, bend: 3, curl: 18 },
  legs: { hn: { paw: [9.5, 0], low: 112 }, hf: { paw: [8, 0], low: 112 }, fn: { paw: [31.5, 0], low: 70, toe: 10 }, ff: { paw: [30, 0], low: 70, toe: 10 } },
};

/** Eased blend through a list of [time ms, pose] keys. */
function keys(t: number, k: [number, Pose][]): Pose {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerpPose(k[i - 1][1], k[i][1], ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
}

/** Builds a behaviour clip. Walk lasts 3–5 s from `rand`; `room` is how far the cat can go before an edge (for the run). */
export function clip(name: Behaviour, rand: () => number = Math.random, ctx: { room?: number } = {}): Clip {
  const d = DURATION[name];
  const dur = Array.isArray(d) ? Math.round(d[0] + rand() * (d[1] - d[0])) : d;
  const sit = P.sit;
  switch (name) {
    // walking speeds up and slows down gently; legs advance with distance, so they slow with the body
    case "walk": return { name, dur, blend: 300, pose: (t, s) => alive(walk(s / WALK_WORLD), t, { blink: true }), speed: (t) => WALK_SPEED * Math.min(1, t / 350) * Math.min(1, Math.max(0, dur - t) / 400) };
    case "stand": return { name, dur, blend: 450, pose: (t) => alive(STAND, t, { swish: 3 }) };
    case "sit": return { name, dur, blend: 550, pose: (t) => alive(sit, t) };
    case "swish": return { name, dur, blend: 550, pose: (t) => alive({ ...sit, head: -2, tailZ: undefined, tail: { base: 214, bend: 2, curl: 14 } }, t, { swish: 9 }) };
    case "loaf": return { name, dur, blend: 650, pose: (t) => alive({ ...P.loaf, eye: 0.42 }, t, { breath: 0.28 }) };
    case "look": return { name, dur, blend: 450, pose: (t) => (t > 900 && t < 2100 ? alive(P.look, t, { blink: false }) : alive(sit, t)) };
    case "groom": return { name, dur, blend: 500, pose: (t) => { const lick = 0.5 + 0.5 * Math.sin(t / 180); const low = { ...P.groom, head: P.groom.head - 8, legs: { ...P.groom.legs, fn: { ...P.groom.legs.fn, paw: [P.groom.legs.fn.paw[0] - 0.6, P.groom.legs.fn.paw[1] - 1.2] as const } } }; return alive(lerpPose(P.groom, low, lick), t, { blink: false }); } };
    case "sniff": return { name, dur, blend: 500, pose: (t) => { const p = alive(P.sniff, t); return { ...p, head: p.head + 3 * Math.sin(t / 70) * (Math.sin(t / 600) > 0 ? 1 : 0) }; } };
    case "chase-tail": return { name, dur, blend: 450, pose: (t) => { const u = t / dur; const spin = Math.sin(u * Math.PI * 6); return alive({ ...P["chase-tail"], rump: [P["chase-tail"].rump[0] + spin * 2.5, P["chase-tail"].rump[1]], arch: 3.2 + spin }, t, { swish: 14 }); } };
    case "pounce": {
      // crouch, wiggle, then a ballistic hop: lift off at 1.8 s, 0.45 s in the air, forward at a constant 60 cm/s while
      // airborne (no ground contact, so nothing slides), land in a crouch and stand
      const up = 1800, air = 450, H = 7;
      const flight = Math.max(0, Math.min(60, ((ctx.room ?? 60) - 4) / (air / 1000))); // never leap past the edge
      return {
        name, dur, blend: 400,
        pose: (t) => t < up ? alive({ ...P["pounce-crouch"], rump: [P["pounce-crouch"].rump[0] + 0.7 * Math.sin(t / 45) * (t > 800 ? 1 : 0), P["pounce-crouch"].rump[1]] }, t, { blink: false })
          : t < up + air ? lerpPose(P["pounce-crouch"], P["pounce-leap"], ease(Math.min(1, (t - up) / 180)))
          : t < up + air + 250 ? lerpPose(P["pounce-leap"], P["pounce-crouch"], ease((t - up - air) / 250))
          : lerpPose(P["pounce-crouch"], STAND, ease(Math.min(1, (t - up - air - 250) / 450))),
        speed: (t) => (t >= up && t < up + air ? flight : 0),
        lift: (t) => { const u = (t - up) / air; return u > 0 && u < 1 ? 4 * H * u * (1 - u) : 0; },
      };
    }
    case "scratch": return { name, dur, blend: 500, pose: (t) => { const p = P.scratch; const a = Math.sin(t / 120); return { ...p, legs: { ...p.legs, fn: { ...p.legs.fn, paw: [p.legs.fn.paw[0], p.legs.fn.paw[1] - 2.5 * Math.max(0, a)] }, ff: { ...p.legs.ff, paw: [p.legs.ff.paw[0], p.legs.ff.paw[1] - 2.5 * Math.max(0, -a)] } } }; } };
    case "knead": return { name, dur, blend: 500, pose: (t) => { const a = Math.sin(t / 260); const k = P.knead; const up = (x: number) => ({ paw: [x > 0 ? 20.5 : 18.6, 0.2 + 3 * Math.max(0, x)] as const, low: x > 0 ? 115 : 94, toe: x > 0 ? -25 : 0 }); return alive({ ...k, legs: { ...k.legs, fn: up(a), ff: up(-a) } }, t, { blink: false }); } };
    case "yawn": return { name, dur, blend: 400, pose: (t) => lerpPose(sit, P.yawn, Math.sin(Math.PI * Math.min(1, t / dur))) };
    case "sleep": return { name, dur, blend: 900, pose: (t) => alive(P.sleep, t, { breath: 0.2, blink: false }), then: "stretch" };
    case "stretch": {
      // a real waking stretch: rise, walk the front paws forward into a deep bow (chest down, rump up) with a yawn, hold
      // with a tremble, shift forward and stretch a hind leg out behind, then stand
      const st = P.stretch, sit2 = P.sit;
      const bowStart: Pose = { ...st, withers: [17, 15.5], legs: { ...st.legs, fn: { paw: [27, 0], low: 120 }, ff: { paw: [26, 0], low: 120 } } };
      const halfway: Pose = { ...st, legs: { ...st.legs, fn: { paw: [38, 0], low: 168 }, ff: { paw: [30, 0], low: 140 } } };
      const bow: Pose = { ...st, jaw: 0.9, eye: 0, ears: 0.25, head: 16 };
      const forward: Pose = { ...STAND, rump: [0, 22], withers: [25, 23.5], neck: 52, head: 2, eye: 0.6,
        legs: { ...STAND.legs, fn: { paw: [24, 0], low: 92 }, ff: { paw: [23, 0], low: 92 }, hn: { paw: [-12, 2.8], low: 32, toe: -30 }, hf: { paw: [2, 0], low: 100 } } };
      return {
        name, dur, blend: 700,
        pose: (t) => {
          const p = keys(t, [[0, { ...sit2, eye: 0.4 }], [600, bowStart], [1150, halfway], [1750, bow], [2350, { ...bow, jaw: 0.2 }], [2950, forward], [3450, { ...forward, legs: { ...forward.legs, hn: STAND.legs.hn } }], [4000, STAND]]);
          const tremble = t > 1750 && t < 2350 ? 0.25 * Math.sin(t / 22) : 0;
          return { ...p, rump: [p.rump[0], p.rump[1] + tremble] };
        },
      };
    }
    case "run": {
      const plan = runPlan(ctx.room ?? 120);
      const { STARTLE, run } = plan;
      return {
        name, dur: plan.dur, blend: 200,
        pose: (t) => {
          if (t < STARTLE) return P.startle;
          const v = plan.speedAt(t);
          const g = gallopAt(plan.phaseAt(t), gallopStride());
          if (t < STARTLE + 160) return lerpPose(P.startle, g, ease((t - STARTLE) / 160)); // push off
          const u = t - STARTLE;
          // braking: below ~30 cm/s the stride gives way to braced legs, front paws ahead, body pitched back
          if (u >= run - 1) return lerpPose(BRAKE, lookBack, ease(Math.min(1, (u - run) / 350)));
          const brake = u > plan.t1 + plan.t2 ? Math.max(0, 1 - v / 30) : 0;
          return brake > 0 ? lerpPose(g, BRAKE, ease(brake)) : g;
        },
        speed: plan.speedAt,
      };
    }
    case "swat": return {
      name, dur, blend: 300,
      // 4–5 swats with alternating paws at different heights, then a meow
      pose: (t) => {
        const seq = [P["swat-high"], sit, P["swat-hook"], sit, P["swat-high"], sit, P["swat-hook"], sit];
        if (t >= 2400) return alive(lerpPose(sit, P.meow, Math.sin(Math.PI * Math.min(1, (t - 2400) / 800))), t);
        const k = Math.floor(t / 300), u = (t % 300) / 300;
        return lerpPose(seq[k % seq.length], seq[(k + 1) % seq.length], ease(u));
      },
    };
  }
}

/** Picks the next behaviour: equal chances among the enabled ones, never the same twice in a row. Run and stretch are
 * never picked (run only follows a click; stretch only follows sleep). */
export function pickNext(enabled: readonly Behaviour[], last: Behaviour | null, rand: () => number = Math.random): Behaviour {
  const pool = enabled.filter((b) => b !== last && b !== "run" && b !== "stretch" && b !== "swat" && b !== "stand");
  if (!pool.length) return enabled[0] ?? "sit";
  return pool[Math.floor(rand() * pool.length) % pool.length];
}
