import { test } from "node:test";
import assert from "node:assert/strict";
import { BEHAVIOURS, clip, lerpPose, pickNext, runPlan, WALK_SPEED, WALK_WORLD, type Behaviour } from "./motion.ts";
import { POSES, STAND } from "./poses.ts";
import { walk } from "./gait.ts";
import { cadence, RUN } from "./run.ts";
import { DIM, draw, solve } from "./rig.ts";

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
      const d = draw(p, { cell: 0.7, fur: false });
      const all = d.layers.map((l) => l.outline + l.ink + l.fill).join(" ") + d.eyes.map((e) => e.lids).join(" ");
      assert.ok(!/NaN|Infinity/.test(all), `${b} at ${t} ms`);
    }
  }
});

test("walking: a planted paw stays put on the ground while the body moves over it", () => {
  // near hind paw is planted early in the cycle; body moves at WALK_SPEED; world x = body x + paw x
  const at = (ms: number) => solve(walk(((WALK_SPEED * ms) / 1000) / WALK_WORLD)).legs.hn[3][0] + (WALK_SPEED * ms) / 1000;
  const a = at(100), b = at(400);
  assert.ok(Math.abs(a - b) < 0.05, `slid ${Math.abs(a - b).toFixed(3)} cm`);
});

test("the run obeys its plan: starts and ends at rest, never exceeds its top speed, stops within the room", () => {
  for (const room of [40, 90, 200]) {
    const p = runPlan(room);
    assert.equal(p.speedAt(0), 0);
    assert.equal(p.speedAt(p.dur - 1), 0);
    let prev = 0, maxAcc = 0;
    for (let t = 0; t < p.dur; t += 2) { const v = p.speedAt(t); maxAcc = Math.max(maxAcc, Math.abs(v - prev) / 0.002); prev = v; assert.ok(v <= RUN.V_MAX + 1e-6); }
    assert.ok(p.distAt(p.dur) <= Math.max(20, room) + 0.05, `ran ${p.distAt(p.dur).toFixed(1)} cm in ${room}`);
    assert.ok(maxAcc < 470, `acceleration ${maxAcc.toFixed(0)} cm/s²`);
  }
});

test("running: a paw on the ground never slides, from push-off through braking to the stop", () => {
  for (const room of [30, 90, 200]) {
    const p = runPlan(room);
    for (const L of ["hn", "hf", "fn", "ff"] as const) {
      let planted: number | null = null;
      for (let t = p.STARTLE + 170; t < p.dur; t += 2) {
        const paw = solve(p.pose(t)).legs[L][3], x = paw[0] + p.distAt(t);
        if (paw[1] < 1e-6) { if (planted === null) planted = x; assert.ok(Math.abs(x - planted) < 0.01, `${L} slid ${(x - planted).toFixed(3)} cm at ${t} ms (room ${room})`); }
        else planted = null;
      }
    }
  }
});

test("running: the legs keep their rhythm while the body moves, and the spine never stretches or shrinks", () => {
  const p = runPlan(200);
  for (let t = p.STARTLE; t < p.stop; t += 10) assert.ok(cadence(p.speedAt(t)) >= 2.6);
  // no paw hangs in the air for long while the body is moving
  for (const L of ["hn", "hf", "fn", "ff"] as const) {
    const st = p.stances[L];
    for (let i = 1; i < st.length; i++) if (st[i].td < p.stop) assert.ok(st[i].td - st[i - 1].lo < 360, `${L} airborne ${(st[i].td - st[i - 1].lo).toFixed(0)} ms`);
  }
  const len = (t: number) => { const q = p.pose(t); return q.withers[0] - q.rump[0]; };
  for (let t = p.STARTLE + 160; t < p.tb; t += 5) assert.ok(Math.abs(len(t) - 24.5) < 1e-9, `spine ${len(t)} at ${t}`);
});

test("running: every leg reaches its paw without stretching a bone", () => {
  for (const room of [30, 200]) {
    const p = runPlan(room);
    for (let t = 0; t < p.dur; t += 4) {
      const s = solve(p.pose(t));
      for (const L of ["hn", "hf", "fn", "ff"] as const) {
        const [, mid, low] = s.legs[L], l2 = L[0] === "h" ? DIM.tibia : DIM.radius;
        const d = Math.hypot(low[0] - mid[0], low[1] - mid[1]);
        assert.ok(Math.abs(d - l2) < 0.05, `${L} at ${t} ms: lower bone ${d.toFixed(2)} vs ${l2}`);
      }
    }
  }
});

test("scratching is only picked near an edge of the window", () => {
  const all = ["walk", "sit", "scratch", "groom"] as const;
  let r = 0; const rand = () => (r = (r + 0.137) % 1);
  for (let i = 0; i < 400; i++) assert.notEqual(pickNext(all, null, rand, { nearEdge: false }), "scratch");
  const seen = new Set(Array.from({ length: 400 }, () => pickNext(all, null, rand, { nearEdge: true })));
  assert.ok(seen.has("scratch"));
  // if scratching is all that's enabled, it still does something
  assert.ok(["scratch", "sit"].includes(pickNext(["scratch"], null, rand, { nearEdge: false })));
});

test("chasing its tail is gone (2026-12-13)", () => {
  assert.ok(!(BEHAVIOURS as readonly string[]).includes("chase-tail"));
  assert.ok(!POSES.some((p) => p.id === "chase-tail"));
});

test("the pounce leaps well forward, but never past the edge", () => {
  const far = clip("pounce", () => 0.5, { room: 300 }), near = clip("pounce", () => 0.5, { room: 40 });
  const travelled = (c: ReturnType<typeof clip>) => { let x = 0; for (let t = 0; t < c.dur; t += 5) x += ((c.speed?.(t) ?? 0) * 5) / 1000; return x; };
  assert.ok(travelled(far) >= 70, `leaps ${travelled(far)} cm`);
  assert.ok(travelled(near) <= 34 + 1, `stays within the room: ${travelled(near)} cm`);
});

test("resting, the cat often faces the viewer", () => {
  let r = 0.0137; const rand = () => (r = (r * 9301 + 0.49297) % 1);
  let facing = 0;
  for (let i = 0; i < 200; i++) { const p = clip("sit", rand).pose(2000, 0); if ((p.yaw ?? 0) >= 45 || (p.headYaw ?? 0) >= 45) facing++; }
  assert.ok(facing >= 120, `${facing} of 200 sits face the viewer`);
  // purring while the cursor stays, it sits facing you
  assert.ok((clip("sit", rand, { face: true }).pose(2000, 0).yaw ?? 0) >= 60);
  // moving behaviours stay side on
  for (const b of ["walk", "run", "pounce", "sniff", "scratch"] as const) assert.equal(clip(b, rand).pose(500, 5).yaw ?? 0, 0, b);
});

test("fur is anchored to the body: from one frame to the next, sleeping, no hair jumps", () => {
  const centres = (d: string) => d.split("M").filter(Boolean).map((sp) => { const n = sp.match(/-?[\d.]+/g)!.map(Number); let x = 0, y = 0; for (let i = 0; i < n.length; i += 2) { x += n[i]; y += n[i + 1]; } return [(2 * x) / n.length, (2 * y) / n.length]; });
  const c = clip("sleep", () => 0.9);
  const A = centres(draw(c.pose(2500, 0), { cell: 0.4 }).layers[1].fur), B = centres(draw(c.pose(2516, 0), { cell: 0.4 }).layers[1].fur);
  let worst = 0;
  for (const a of A) { let m = Infinity; for (const q of B) m = Math.min(m, Math.hypot(a[0] - q[0], a[1] - q[1])); worst = Math.max(worst, m); }
  assert.ok(worst < 0.1, `a hair moved ${worst} cm in 16 ms`);
});

test("turned toward the viewer, every key pose draws, with both eyes when it faces you", () => {
  for (const id of ["stand", "sit", "loaf", "sleep", "yawn", "groom"]) for (const yaw of [30, 60, 90]) {
    const p = { ...POSES.find((x) => x.id === id)!.pose, yaw };
    const d = draw(p, { cell: 0.6 });
    assert.ok(!/NaN|Infinity/.test(d.layers.map((l) => l.outline + l.fill + l.fur + l.ink).join("") + JSON.stringify(d.eyes)), `${id} at ${yaw}°`);
    if (yaw === 90 && (p.eye ?? 1) > 0.3) assert.equal(d.eyes.length, 2, `${id} facing you shows both eyes`);
  }
  assert.equal(draw(POSES[0].pose, { cell: 0.6 }).eyes.length, 1, "side on, one eye");
});
