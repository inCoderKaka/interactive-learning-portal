import { test } from "node:test";
import assert from "node:assert/strict";
import { Brain, EDGE, JOIN, ZONE, type PixelMove, type Pointer } from "./brain.ts";
import { PIXEL_BEHAVIOURS } from "./kinds.ts";
import { ATLAS, SHEET, SPRITES } from "./sheet.ts";

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MS = 1000 / 60;
/** Runs the cat for `ms`, calling `each` after every frame. */
const run = (b: Brain, ms: number, ptr: (t: number) => Pointer | null = () => null, each?: (t: number) => void) => { for (let t = 0; t < ms; t += MS) { b.tick(MS, ptr(t)); each?.(t); } };

test("the sheet: every sequence points at real drawings inside the atlas, with a time for each frame", () => {
  for (const [name, [cel, ms]] of Object.entries(SHEET.anims)) {
    assert.equal(cel.length, ms.length, name);
    for (const s of cel) assert.ok(SPRITES[s], `${name} ${s}`);
    for (const m of ms) assert.ok(m > 0, name);
  }
  for (const [x, y, w, h, , oy] of SPRITES) { assert.ok(x >= 0 && y >= 0 && x + w <= ATLAS.w && y + h <= ATLAS.h); assert.ok(oy + h <= 3, "nothing hangs below the floor"); }
  for (const s of [...SHEET.blink.stand, ...SHEET.blink.lie, ...Object.values(SHEET.sit.heads).flat(), ...SHEET.sit.body]) assert.ok(SPRITES[s]);
  for (const k of Object.keys(JOIN)) assert.ok(k in SHEET.anims, k);
});

test("an hour alone, for several cats: no broken joins, never off the page, never two of the same in a row", () => {
  for (let seed = 1; seed <= 4; seed++) {
    const seen: PixelMove[] = [];
    const b = new Brain(900, { rand: rng(seed), events: { behaviour: (x) => seen.push(x) } });
    let x = b.x, dir = b.dir;
    run(b, 3600_000, undefined, () => {
      assert.ok(b.draw().length > 0 && b.draw().every((c) => SPRITES[c.s]), "always something to draw");
      assert.ok(b.x >= EDGE - 34 && b.x <= 900 - EDGE + 34, `x ${b.x}`);
      assert.ok(Math.abs(b.x - x) < 6, `jumped ${b.x - x}`);
      assert.ok(b.lift >= 0 && b.lift < 60);
      if (b.dir !== dir) assert.equal(b.lift, 0);
      x = b.x; dir = b.dir;
    });
    for (const k of PIXEL_BEHAVIOURS) assert.ok(seen.includes(k), `seed ${seed} never did ${k}`);
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    for (let i = 0; i < seen.length - 1; i++) if (seen[i] === "sleep") assert.equal(seen[i + 1], "stretch", "a nap always ends in a stretch");
  }
});

test("pestered at random with the cursor, clicks and menu picks, it never breaks a join", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const r = rng(seed * 77), W = 300 + r() * 1400, b = new Brain(W, { rand: rng(seed), enter: seed % 2 === 0 });
    const all: PixelMove[] = [...PIXEL_BEHAVIOURS, "run", "stretch", "stand", "hop", "swat"];
    let p: Pointer | null = null, to = { x: 0, y: 0 }, width = W;
    for (let t = 0; t < 900_000; t += MS) {
      if (r() < 0.01) to = { x: r() * width, y: r() * (r() < 0.7 ? 110 : 500) };
      if (r() < 0.002) p = null; else if (p) p = { x: p.x + (to.x - p.x) * 0.08, y: p.y + (to.y - p.y) * 0.08 }; else if (r() < 0.02) p = { ...to };
      if (r() < 0.002) b.poke();
      if (r() < 0.002) b.play(all[Math.floor(r() * all.length)]);
      if (r() < 0.0003) { width = 300 + r() * 1400; b.resize(width); }
      b.tick(r() < 0.01 ? 100 : MS, p);
      assert.ok(Number.isFinite(b.x) && b.lift >= 0);
      assert.ok(b.particles.length < 30);
    }
  }
});

test("walking: one pixel of ground per frame of the stride, so planted paws stay put", () => {
  const b = new Brain(1200, { rand: rng(3), auto: false, x: 200 });
  const walk = SHEET.anims.walk[0]; let last = -1, lastX = 0, steps = 0;
  b.play("walk");
  run(b, 5000, undefined, () => {
    const f = walk.indexOf(b.draw()[0].s);
    if (f >= 0 && last >= 0 && f !== last) { assert.equal(Math.abs(b.x - lastX), (f - last + 32) % 32); steps++; }
    last = f; lastX = b.x;
  });
  assert.ok(steps > 40, String(steps));
});

test("a cursor moving near the floor is hunted; one held still or far above isn't", () => {
  const near = (y: number, still = false) => {
    const got: PixelMove[] = [], b = new Brain(1000, { rand: rng(5), x: 200, auto: false, events: { behaviour: (x) => got.push(x) } });
    let closest = 1e9;
    run(b, 14000, (t) => ({ x: still ? 800 : 800 + Math.sin(t / 300) * 30, y }), () => { closest = Math.min(closest, Math.abs(b.x - 800)); });
    return { got, closest };
  };
  const hunt = near(20);
  assert.ok(hunt.got.includes("pounce")); assert.ok(hunt.closest < 130, String(hunt.closest));
  assert.deepEqual(near(ZONE + 200).got, []);
  assert.deepEqual(near(20, true).got, []);
});

test("a click: it meows, hops and runs off; stroking makes it purr until the hand leaves", () => {
  let meows = 0; const purr: boolean[] = [];
  const b = new Brain(1000, { rand: rng(9), x: 200, auto: false, events: { meow: () => meows++, purr: (on) => purr.push(on) } });
  b.poke();
  let top = 0;
  run(b, 5000, undefined, () => { top = Math.max(top, b.lift); });
  assert.equal(meows, 1); assert.ok(top > 15); assert.ok(b.x > 500, String(b.x));
  run(b, 4000);
  const x = b.x;
  run(b, 4000, (t) => ({ x: x + Math.sin(t / 60) * 20, y: 30 }));
  assert.deepEqual(purr, [true]);
  run(b, 2500, () => ({ x: 20, y: 600 }));
  assert.deepEqual(purr, [true, false]);
});

test("clicked while asleep it reacts at once and is off the ground within a second", () => {
  const b = new Brain(1000, { rand: rng(4), x: 200, auto: false });
  b.play("sleep"); run(b, 9000); assert.equal(b.posture, "sleep");
  b.poke(); run(b, 50); assert.ok(b.particles.some((p) => p.kind === "alert"));
  let up = 0; run(b, 1000, undefined, (t) => { if (!up && b.lift > 0) up = t; });
  assert.ok(up > 0 && up < 900, String(up));
});

test("reduced motion: it sits still, blinks, and a click only meows", () => {
  let meows = 0;
  const b = new Brain(800, { rand: rng(2), reduced: true, events: { meow: () => meows++ } });
  const x = b.x, bodies = new Set<number>(), heads = new Set<number>();
  run(b, 20000, (t) => ({ x: x + Math.sin(t / 100) * 40, y: 20 }), () => { bodies.add(b.draw()[0].s); heads.add(b.draw()[1].s); });
  b.poke(); run(b, 3000);
  assert.equal(meows, 1); assert.equal(b.x, x); assert.equal(b.posture, "sit"); assert.equal(bodies.size, 1); assert.ok(heads.size > 1);
});
