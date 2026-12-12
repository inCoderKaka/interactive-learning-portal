import { test } from "node:test";
import assert from "node:assert/strict";
import { BEHAVIOURS, clip, lerpPose, pickNext, WALK_SPEED, type Behaviour } from "./motion.ts";
import { POSES, STAND } from "./poses.ts";
import { toonFrame, toonSkeleton } from "./toon.ts";
import { walk } from "./gait.ts";

const seq = (vals: number[]) => { let i = 0; return () => vals[i++ % vals.length]; };

test("timings: sleep exactly 10 s, then always a 2.5 s stretch; walk 3–5 s", () => {
  const s = clip("sleep");
  assert.equal(s.dur, 10000);
  assert.equal(s.then, "stretch");
  assert.equal(clip("stretch").dur, 2500);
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
      const p = t < c.blend ? lerpPose(STAND, c.pose(t), t / c.blend) : c.pose(t);
      const f = toonFrame(p);
      const all = [...f.far, ...f.near, f.tailBack, f.tailFront, f.forearm, f.eyes, f.lines].join(" ");
      assert.ok(!/NaN|Infinity/.test(all), `${b} at ${t} ms`);
    }
  }
});

test("walking: a planted paw stays put on the ground while the body moves over it", () => {
  // near hind paw is planted early in the cycle; body moves at WALK_SPEED; world x = body x + paw x
  const T = 1000;
  const at = (ms: number) => toonSkeleton(walk(ms / T)).legs.hn[3][0] + (WALK_SPEED * ms) / 1000;
  const a = at(100), b = at(400);
  assert.ok(Math.abs(a - b) < 0.05, `slid ${Math.abs(a - b).toFixed(3)} cm`);
});
