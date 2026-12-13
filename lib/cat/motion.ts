// Motion (req6 §5.2–5.4): pose blending, behaviours with exact timings, and the equal-chance scheduler. Pure functions
// of time, so the stage, tests and the review page all agree. Everything is in milliseconds and centimetres.
import { ease, lerpPose, tailAngles } from "./blend.ts";
import { walk } from "./gait.ts";
import { runPlan } from "./run.ts";
import { POSES, STAND } from "./poses.ts";
import type { Pose } from "./rig.ts";

const P = Object.fromEntries(POSES.map((p) => [p.id, p.pose])) as Record<string, Pose>;

export { ease, lerpPose, tailAngles };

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

export const BEHAVIOURS = ["walk", "sit", "loaf", "look", "groom", "sniff", "swish", "pounce", "scratch", "knead", "yawn", "sleep"] as const;
export type Behaviour = (typeof BEHAVIOURS)[number] | "stretch" | "run" | "stand" | "swat";

/** Exact durations (§5.3). Walk is 3–5 s, chosen per run; sleep is exactly 10 s and is always followed by the stretch,
 * which is a 4 s sequence (it was a single 2.5 s move; your review asked for a real waking stretch). The run's length
 * comes from its physics (see `runPlan`); 2.2 s is only its default. */
export const DURATION: Record<Behaviour, number | [number, number]> = {
  walk: [3000, 5000], sit: 4000, loaf: 5000, look: 3000, groom: 5000, sniff: 3000, swish: 4000,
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
  /** Distance travelled (cm) by time t, when the clip plans it exactly; the stage then moves by this, not by speed. */
  dist?: (t: number) => number;
  /** Height of the whole cat off the ground (cm) at time t: the pounce's flight. */
  lift?: (t: number) => number;
  /** The clip that always follows (sleep → stretch). */
  then?: Behaviour;
}

const WALK_T = 1000, DUTY = 0.62, STRIDE = 12.5;
/** Body speed that keeps planted paws still on the ground: a stance paw slides back one stride over the stance time. */
export const WALK_SPEED = STRIDE / ((DUTY * WALK_T) / 1000);

/** World length of one walk stride (cm): a stance paw slides back STRIDE over DUTY of the cycle. */
export const WALK_WORLD = STRIDE / DUTY;

/** Eased blend through a list of [time ms, pose] keys. */
function keys(t: number, k: [number, Pose][]): Pose {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return lerpPose(k[i - 1][1], k[i][1], ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0])));
  return k[k.length - 1][1];
}

/** How a behaviour faces the viewer: the whole cat's turn and the head's own turn on top (deg). */
export interface View { yaw: number; headYaw: number }
const VIEWS: Record<"front" | "three" | "look" | "side", View> = {
  front: { yaw: 90, headYaw: 0 },     // straight at you
  three: { yaw: 50, headYaw: 20 },    // three-quarters, eyes on you
  look: { yaw: 0, headYaw: 60 },      // side on, head turned to look at you
  side: { yaw: 0, headYaw: 0 },
};
/** Picks a view per run from weights [front, three-quarters, side with a look, plain side] (2026-12-13: "make the cat
 * face the user a lot of the time"). */
function pickView(rand: () => number, w: [number, number, number, number]): View {
  const total = w.reduce((a, b) => a + b, 0);
  let x = rand() * total;
  const names = ["front", "three", "look", "side"] as const;
  for (let i = 0; i < 4; i++) { if ((x -= w[i]) < 0) return VIEWS[names[i]]; }
  return VIEWS.side;
}
const facing = (v: View) => (p: Pose): Pose => ({ ...p, yaw: v.yaw, headYaw: v.headYaw });

/** Builds a behaviour clip. Walk lasts 3–5 s from `rand`; `room` is how far the cat can go before an edge (for the run
 * and the pounce); `face` makes a sit face the viewer (it sits purring while the cursor stays); `dur` overrides the
 * duration (a walk to a set spot). */
export function clip(name: Behaviour, rand: () => number = Math.random, ctx: { room?: number; face?: boolean; dur?: number } = {}): Clip {
  const d = DURATION[name];
  const dur = ctx.dur ?? (Array.isArray(d) ? Math.round(d[0] + rand() * (d[1] - d[0])) : d);
  const inner = plain(name, dur, ctx);
  const view = withView(name, rand, ctx);
  return view ? { ...inner, pose: (t, s) => view(inner.pose(t, s), t) } : inner;
}

/** The view a resting behaviour takes this time, as a function applied to its pose (undefined: side on). */
function withView(name: Behaviour, rand: () => number, ctx: { face?: boolean }): ((p: Pose, t: number) => Pose) | undefined {
  const fixed = (w: [number, number, number, number]) => { const f = facing(pickView(rand, w)); return (p: Pose) => f(p); };
  switch (name) {
    case "sit": return ctx.face ? (p) => ({ ...p, yaw: 70, headYaw: 20 }) : fixed([0.4, 0.3, 0.2, 0.1]);
    case "stand": return fixed([0, 0.3, 0.4, 0.3]);
    case "swish": return fixed([0.3, 0.3, 0.3, 0.1]);
    case "loaf": return fixed([0.45, 0.3, 0.15, 0.1]);
    case "groom": return fixed([0, 0.4, 0, 0.6]);
    case "yawn": return fixed([0.5, 0.3, 0.2, 0]);
    case "knead": return fixed([0.3, 0.4, 0, 0.3]);
    case "sleep": { const v = rand() < 0.4 ? { yaw: 35, headYaw: 0 } : VIEWS.side; return (p) => ({ ...p, ...v }); }
    case "look": {
      // looks at you, then away, then back to where it was
      const base = rand() < 0.5 ? VIEWS.three : VIEWS.side;
      return (p, t) => ({ ...p, yaw: base.yaw, headYaw: keyNum(t, [[0, base.headYaw], [500, base.headYaw], [1000, 75 - base.yaw], [1700, 75 - base.yaw], [2200, -30], [2600, -30], [3000, base.headYaw]]) });
    }
    case "swat": return (p, t) => ({ ...p, headYaw: t > 2400 ? 40 * Math.min(1, (t - 2400) / 300) : 0 }); // meows at you
    default: return undefined;
  }
}

/** Eased interpolation through [time ms, value] keys. */
function keyNum(t: number, k: [number, number][]): number {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) if (t <= k[i][0]) return k[i - 1][1] + (k[i][1] - k[i - 1][1]) * ease((t - k[i - 1][0]) / (k[i][0] - k[i - 1][0]));
  return k[k.length - 1][1];
}

function plain(name: Behaviour, dur: number, ctx: { room?: number }): Clip {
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
    case "pounce": {
      // crouch, wiggle, then a long ballistic leap forward (2026-12-13: "it should go more forward in the direction it's
      // facing"): lift off at 1.8 s, 0.55 s in the air covering up to 75 cm (never past the edge), forward at a constant
      // speed while airborne (no ground contact, so nothing slides), the body pitched up as it rises and down as it
      // comes in, front paws reaching for the landing; land in a crouch and stand
      const up = 1800, air = 550, H = 12;
      const D = Math.max(0, Math.min(75, (ctx.room ?? 75) - 6));
      const flight = D / (air / 1000);
      const leap = P["pounce-leap"];
      const pitched = (u: number): Pose => { const k = 5 * (1 - 2 * u); return { ...leap, withers: [leap.withers[0], leap.withers[1] + k], neck: leap.neck + 3 * k }; };
      return {
        name, dur, blend: 400,
        pose: (t) => t < up ? alive({ ...P["pounce-crouch"], rump: [P["pounce-crouch"].rump[0] + 0.7 * Math.sin(t / 45) * (t > 800 ? 1 : 0), P["pounce-crouch"].rump[1]] }, t, { blink: false })
          : t < up + air ? lerpPose(P["pounce-crouch"], pitched((t - up) / air), ease(Math.min(1, (t - up) / 160)))
          : t < up + air + 250 ? lerpPose(pitched(1), P["pounce-crouch"], ease((t - up - air) / 250))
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
      // footfall-built sprint: see run.ts. The stage moves the cat by the plan's own distance, so paws match the ground
      const plan = runPlan(ctx.room ?? 120);
      return { name, dur: plan.dur, blend: 200, pose: (t) => plan.pose(t), speed: plan.speedAt, dist: plan.distAt };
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
 * never picked (run only follows a click; stretch only follows sleep). Scratching needs an edge to scratch, so away
 * from one (`nearEdge: false`) it's left out. */
export function pickNext(enabled: readonly Behaviour[], last: Behaviour | null, rand: () => number = Math.random, ctx: { nearEdge?: boolean } = {}): Behaviour {
  const pool = enabled.filter((b) => b !== last && b !== "run" && b !== "stretch" && b !== "swat" && b !== "stand" && !(b === "scratch" && ctx.nearEdge === false));
  if (!pool.length) return enabled[0] ?? "sit";
  return pool[Math.floor(rand() * pool.length) % pool.length];
}

export { runPlan };
