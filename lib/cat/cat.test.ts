import { test } from "node:test";
import assert from "node:assert/strict";
import { dist, ik2, contours } from "./geom.ts";
import { draw, solve, DIM } from "./rig.ts";
import { POSES } from "./poses.ts";
import { walk } from "./gait.ts";
import { CAT_COATS, coatMarks } from "./coat.ts";

test("two-bone IK keeps bone lengths", () => {
  const a = [0, 0] as const, c = [3, -12] as const;
  const m = ik2(a, c, 9, 8, 1);
  assert.ok(Math.abs(dist(a, m) - 9) < 1e-6);
  assert.ok(Math.abs(dist(m, c) - 8) < 1e-6);
  assert.ok(m[0] > 0, "bend +1 puts the joint on the left of a→c (forward for a downward leg)");
});

test("marching squares traces one closed loop around a disc", () => {
  const loops = contours((x, y) => Math.hypot(x, y) - 5, -8, -8, 8, 8, 0.5);
  assert.equal(loops.length, 1);
  for (const p of loops[0]) assert.ok(Math.abs(Math.hypot(p[0], p[1]) - 5) < 0.1);
});

test("legs keep their bone lengths in every key pose", () => {
  for (const { id, pose } of POSES) {
    const s = solve(pose);
    for (const k of ["hn", "hf"] as const) {
      const [hip, knee, hock, pad] = s.legs[k];
      assert.ok(Math.abs(dist(hip, knee) - DIM.femur) < 1e-6, `${id} ${k} femur`);
      assert.ok(Math.abs(dist(hock, pad) - DIM.metatarsus) < 1e-6, `${id} ${k} metatarsus`);
    }
  }
});

test("every key pose draws a clean outline: a few loops, finite numbers, layers in order", () => {
  for (const { id, pose } of POSES) {
    const d = draw(pose, { cell: 0.45 });
    assert.ok(d.layers.length >= 2 && d.layers.length <= 3, id);
    for (const l of d.layers) assert.ok(!/NaN|Infinity/.test(l.outline + l.ink + l.fur + l.fill), `${id} has a bad number`);
    assert.ok(d.layers[1].outline.length > 1000 && d.layers[1].ink.length > 200, `${id} body outline and details`);
    assert.ok(d.box.w > 20 && d.box.h > 10, `${id} box`);
  }
});

test("walk: planted paws slide back in body space at a steady rate (so they stay put on the ground)", () => {
  const dt = 0.02;
  const a = walk(0.1).legs.hn.paw, b = walk(0.1 + dt).legs.hn.paw;
  assert.equal(a[1], 0); assert.equal(b[1], 0);
  assert.ok(b[0] < a[0], "the planted paw moves backward relative to the body");
  const lifted = walk(0.8).legs.hn.paw; // left hind is in swing late in the cycle
  assert.ok(lifted[1] > 0, "a swinging paw is off the ground");
});

test("fur is a separate, switchable layer of tufts on top of the same outline", () => {
  const pose = POSES[0].pose;
  const furry = draw(pose, { cell: 0.45 }), smooth = draw(pose, { cell: 0.45, fur: false });
  assert.equal(furry.layers[1].fill, smooth.layers[1].fill, "fur never changes the silhouette");
  assert.ok(furry.layers[1].fur.length > 1000 && smooth.layers[1].fur === "", "fur adds tuft strokes, kept apart from the ink");
});

test("every coat places finite markings on every pose, on the right layers", () => {
  for (const coat of CAT_COATS) for (const { id, pose } of POSES) {
    const m = coatMarks(solve(pose), coat);
    const all = [...m.far, ...m.body, ...m.front];
    if (coat === "none") { assert.equal(all.length, 0); continue; }
    assert.ok(m.body.length > 3, `${coat} ${id} body`);
    for (const x of all) assert.ok(x.d.startsWith("M") && !/NaN|Infinity/.test(x.d), `${coat} ${id} bad path`);
    if (pose.tailZ === "front") assert.ok(m.front.length > 0, `${coat} ${id}: a tail curled in front carries its own markings`);
  }
});

test("thick tail fur: the tail's own outline is thinned under it", async () => {
  const { outlineScale } = await import("./fur.ts");
  assert.ok(outlineScale("tail") < 0.5);
  assert.equal(outlineScale("torso"), 1);
});

test("the fast field matches evaluating every shape everywhere (same outline, same inside/outside)", async () => {
  const { fieldCheck } = await import("./rig.ts");
  const { POSES } = await import("./poses.ts");
  for (const p of POSES) {
    const r = fieldCheck(p.pose);
    assert.ok(r.near < 1e-4, `${p.id}: differs by ${r.near} near the outline`);
    assert.equal(r.signs, 0, `${p.id}: inside/outside differs`);
  }
});
