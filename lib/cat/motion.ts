// Motion (req6 §5.2–5.4): pose blending, behaviours with exact timings, and the equal-chance scheduler. Pure functions
// of time, so the stage, tests and the review page all agree. Everything is in milliseconds and centimetres.
import { walk } from "./gait.ts";
import { POSES, STAND } from "./poses.ts";
import type { LegPose, Pose } from "./rig.ts";
import { DIM } from "./rig.ts";
import { TOON } from "./toon.ts";

const P = Object.fromEntries(POSES.map((p) => [p.id, p.pose])) as Record<string, Pose>;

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

/** Exact durations (§5.3). Walk is 3–5 s, chosen per run; sleep is exactly 10 s and is always followed by a 2.5 s stretch. */
export const DURATION: Record<Behaviour, number | [number, number]> = {
  walk: [3000, 5000], sit: 4000, loaf: 5000, look: 3000, groom: 5000, sniff: 3000, swish: 4000, "chase-tail": 4000,
  pounce: 3000, scratch: 3000, knead: 4000, yawn: 2000, sleep: 10000, stretch: 2500, run: 2200, stand: 1500, swat: 3200,
};

export interface Clip {
  name: Behaviour;
  dur: number;
  /** Blend-in time from whatever pose came before. */
  blend: number;
  /** The pose at time t (ms since the clip started). */
  pose: (t: number) => Pose;
  /** Forward speed (cm/s, in the facing direction) at time t. */
  speed?: (t: number) => number;
  /** The clip that always follows (sleep → stretch). */
  then?: Behaviour;
}

const WALK_T = 1000, DUTY = 0.62, STRIDE = 12.5;
/** Body speed that keeps planted paws still on the ground: a stance paw slides back one stride over the stance time. */
export const WALK_SPEED = (STRIDE * TOON.k) / ((DUTY * WALK_T) / 1000);

function gallop(t: number): Pose {
  const u = (t % 420) / 420, w = 0.5 - 0.5 * Math.cos(u * Math.PI * 2);
  const p = lerpPose(P["gallop-gather"], P["gallop-extend"], w);
  return { ...p, rump: [p.rump[0], p.rump[1] + 1.2 * Math.sin(u * Math.PI * 2)], withers: [p.withers[0], p.withers[1] + 1.2 * Math.sin(u * Math.PI * 2 + 1.4)] };
}

/** Builds a behaviour clip. `walkMs` fixes the walk length (otherwise 3–5 s from `rand`). */
export function clip(name: Behaviour, rand: () => number = Math.random): Clip {
  const d = DURATION[name];
  const dur = Array.isArray(d) ? Math.round(d[0] + rand() * (d[1] - d[0])) : d;
  const sit = P.sit;
  switch (name) {
    case "walk": return { name, dur, blend: 300, pose: (t) => alive(walk(t / WALK_T), t, { blink: true }), speed: () => WALK_SPEED };
    case "stand": return { name, dur, blend: 450, pose: (t) => alive(STAND, t, { swish: 3 }) };
    case "sit": return { name, dur, blend: 550, pose: (t) => alive(sit, t) };
    case "swish": return { name, dur, blend: 550, pose: (t) => alive({ ...sit, head: -2, tailZ: undefined, tail: { base: 214, bend: 2, curl: 14 } }, t, { swish: 9 }) };
    case "loaf": return { name, dur, blend: 650, pose: (t) => alive({ ...P.loaf, eye: 0.42 }, t, { breath: 0.28 }) };
    case "look": return { name, dur, blend: 450, pose: (t) => (t > 900 && t < 2100 ? alive(P.look, t, { blink: false }) : alive(sit, t)) };
    case "groom": return { name, dur, blend: 500, pose: (t) => { const lick = 0.5 + 0.5 * Math.sin(t / 180); const low = { ...P.groom, head: P.groom.head - 8, legs: { ...P.groom.legs, fn: { ...P.groom.legs.fn, paw: [P.groom.legs.fn.paw[0] - 0.6, P.groom.legs.fn.paw[1] - 1.2] as const } } }; return alive(lerpPose(P.groom, low, lick), t, { blink: false }); } };
    case "sniff": return { name, dur, blend: 500, pose: (t) => { const p = alive(P.sniff, t); return { ...p, head: p.head + 3 * Math.sin(t / 70) * (Math.sin(t / 600) > 0 ? 1 : 0) }; } };
    case "chase-tail": return { name, dur, blend: 450, pose: (t) => { const u = t / dur; const spin = Math.sin(u * Math.PI * 6); return alive({ ...P["chase-tail"], rump: [P["chase-tail"].rump[0] + spin * 2.5, P["chase-tail"].rump[1]], arch: 3.2 + spin }, t, { swish: 14 }); } };
    case "pounce": return {
      name, dur, blend: 400,
      pose: (t) => t < 1800 ? alive({ ...P["pounce-crouch"], rump: [P["pounce-crouch"].rump[0] + 0.7 * Math.sin(t / 45) * (t > 800 ? 1 : 0), P["pounce-crouch"].rump[1]] }, t, { blink: false })
        : t < 2350 ? lerpPose(P["pounce-crouch"], P["pounce-leap"], ease(Math.min(1, (t - 1800) / 250)))
        : lerpPose(P["pounce-leap"], STAND, ease(Math.min(1, (t - 2350) / 500))),
      speed: (t) => (t > 1800 && t < 2450 ? 55 : 0),
    };
    case "scratch": return { name, dur, blend: 500, pose: (t) => { const p = P.scratch; const a = Math.sin(t / 120); return { ...p, legs: { ...p.legs, fn: { ...p.legs.fn, paw: [p.legs.fn.paw[0], p.legs.fn.paw[1] - 2.5 * Math.max(0, a)] }, ff: { ...p.legs.ff, paw: [p.legs.ff.paw[0], p.legs.ff.paw[1] - 2.5 * Math.max(0, -a)] } } }; } };
    case "knead": return { name, dur, blend: 500, pose: (t) => { const a = Math.sin(t / 260); const k = P.knead; const up = (x: number) => ({ paw: [x > 0 ? 20.5 : 18.6, 0.2 + 3 * Math.max(0, x)] as const, low: x > 0 ? 115 : 94, toe: x > 0 ? -25 : 0 }); return alive({ ...k, legs: { ...k.legs, fn: up(a), ff: up(-a) } }, t, { blink: false }); } };
    case "yawn": return { name, dur, blend: 400, pose: (t) => lerpPose(sit, P.yawn, Math.sin(Math.PI * Math.min(1, t / dur))) };
    case "sleep": return { name, dur, blend: 900, pose: (t) => alive(P.sleep, t, { breath: 0.2, blink: false }), then: "stretch" };
    case "stretch": return { name, dur, blend: 700, pose: (t) => (t < 1700 ? alive(P.stretch, t, { blink: false }) : lerpPose(P.stretch, STAND, ease((t - 1700) / 800))) };
    case "run": return {
      name, dur, blend: 250,
      // startle (ears back) for 300 ms, then gallop, slowing at the end
      pose: (t) => (t < 300 ? P.startle : gallop(t - 300)),
      speed: (t) => (t < 300 ? 0 : 85 * Math.min(1, (t - 300) / 250) * Math.min(1, (dur - t) / 400)),
    };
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
