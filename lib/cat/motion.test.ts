import { test } from "node:test";
import assert from "node:assert/strict";
import { BEHAVIOURS, clip, lerpPose, pickNext, runPlan, WALK_SPEED, WALK_WORLD, type Behaviour } from "./motion.ts";
import { POSES, STAND } from "./poses.ts";
import { toonFrame, toonSkeleton } from "./toon.ts";
import { gallopAt, gallopStride, walk } from "./gait.ts";

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };

test("timings: sleep exactly 10 s, then always the 4 s waking stretch; walk 3–5 s", () => {
  const s = clip("sleep");
  assert.equal(s.dur, 10000);
  assert.equal(s.then, "stretch");
  assert.equal(clip("stretch").dur, 4000);
  for (const r of [0, 0.5, 0.999]) { const w = clip("walk", () => r).dur; assert.ok(w >= 3000 && w <= 5000, String(w)); }
});

test("the scheduler: equal chances, never the same twice, never run or stretch", () => {
  const counts: Record<string, number> = {};
  let last: Behaviour | null = null;
  let a = 0x9e3779b9; // mulberry32
  const rand = () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < 26000; i++) {
    const b = pickNext(BEHAVIOURS, last, rand);
    assert.notEqual(b, last);
    assert.ok(b !== "run" && b !== "stretch");
    counts[b] = (counts[b] ?? 0) + 1; last = b;
  }
  const n = Object.values(counts);
  assert.equal(n.length, BEHAVIOURS.length);
  for (const c of n) assert.ok(Math.abs(c - 2000) < 260, JSON.stringify(counts));
  assert.equal(pickNext(["walk", "sit"], "walk", seq([0.9])), "sit");
});

test("blending starts at the first pose and ends at the second", () => {
  const sit = POSES.find((p) => p.id === "sit")!.pose;
  assert.deepEqual(lerpPose(STAND, sit, 0), STAND);
  assert.deepEqual(lerpPose(STAND, sit, 1), sit);
  const mid = lerpPose(STAND, sit, 0.5);
  assert.ok(mid.rump[1] < STAND.rump[1] && mid.rump[1] > sit.rump[1]);
});

test("every behaviour, blended in from standing, draws finite frames all the way through", () => {
  for (const b of [...BEHAVIOURS, "run", "swat", "stretch", "stand"] as Behaviour[]) {
    const c = clip(b, () => 0.5);
    for (let t = 0; t <= c.dur; t += 97) {
      const p = t < c.blend ? lerpPose(STAND, c.pose(t, 0), t / c.blend) : c.pose(t, (t / 1000) * 20);
      const f = toonFrame(p);
      const all = [...f.far, ...f.near, f.tailBack, f.tailFront, f.forearm, f.eyes, f.lines].join(" ");
      assert.ok(!/NaN|Infinity/.test(all), `${b} at ${t} ms`);
    }
  }
});

test("walking: a planted paw stays put on the ground while the body moves over it", () => {
  // near hind paw is planted early in the cycle; body moves at WALK_SPEED; world x = body x + paw x
  const at = (ms: number) => toonSkeleton(walk(((WALK_SPEED * ms) / 1000) / WALK_WORLD)).legs.hn[3][0] + (WALK_SPEED * ms) / 1000;
  const a = at(100), b = at(400);
  assert.ok(Math.abs(a - b) < 0.05, `slid ${Math.abs(a - b).toFixed(3)} cm`);
});

test("the run obeys its plan: starts and ends at rest, never exceeds its top speed, stops within the room", () => {
  for (const room of [40, 90, 200]) {
    const p = runPlan(room);
    assert.equal(p.speedAt(0), 0);
    assert.equal(p.speedAt(p.dur - 1), 0);
    let s = 0, prev = 0, maxAcc = 0;
    for (let t = 0; t < p.dur; t += 2) { const v = p.speedAt(t); s += (v * 2) / 1000; maxAcc = Math.max(maxAcc, Math.abs(v - prev) / 0.002); prev = v; assert.ok(v <= 115.0001); }
    assert.ok(s <= Math.max(20, room) + 0.5, `ran ${s.toFixed(1)} cm in ${room}`);
    assert.ok(maxAcc < 470, `acceleration ${maxAcc.toFixed(0)} cm/s²`);
  }
});

test("galloping: a paw on the ground stays put while the body runs over it", () => {
  const p = runPlan(200);
  // find a moment mid-cruise where the near hind paw is planted, and follow it
  const t0 = 300 + p.t1 + 50;
  let s = 0; const sAt: number[] = [];
  for (let t = 0; t <= p.dur; t += 1) { sAt.push(s); s += p.speedAt(t) / 1000; }
  const world = (t: number) => { const leg = toonSkeleton(gallopAt(p.phaseAt(t), gallopStride())).legs.hn[3]; return { x: leg[0] + sAt[t], y: leg[1] }; };
  let t = t0; while (world(t).y > 0.001 || world(t + 1).y > 0.001) t++;
  const a = world(t), b = world(t + 25);
  if (b.y === 0) assert.ok(Math.abs(a.x - b.x) < 0.6, `slid ${Math.abs(a.x - b.x).toFixed(2)} cm`);
});
