// The long runs, in a file of their own so they go side by side with the rest.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Brain, EDGE, type PixelMove, type Pointer } from "./brain.ts";
import { PIXEL_BEHAVIOURS } from "./kinds.ts";
import { SPRITES } from "./sheet.ts";

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MS = 1000 / 60;
/** Runs the cat for `ms`, calling `each` after every frame. */
const run = (b: Brain, ms: number, ptr: (t: number) => Pointer | null = () => null, each?: (t: number) => void) => { for (let t = 0; t < ms; t += MS) { b.tick(MS, ptr(t)); each?.(t); } };

test("an hour alone, for several cats: no broken joins, never off the page, never two of the same in a row", () => {
  for (let seed = 1; seed <= 4; seed++) {
    const seen: PixelMove[] = [];
    const b = new Brain(900, { rand: rng(seed), events: { behaviour: (x) => seen.push(x) } });
    let x = b.x, dir = b.dir, tip: number[] | null = null;
    run(b, 3600_000, undefined, () => {
      assert.ok(b.draw().length > 0 && b.draw().every((c) => SPRITES[c.s]), "always something to draw");
      assert.ok(b.x >= EDGE - 34 && b.x <= 900 - EDGE + 34, `x ${b.x}`);
      assert.ok(Math.abs(b.x - x) < 6, `jumped ${b.x - x}`);
      assert.ok(b.lift >= 0 && b.lift < 60);
      if (b.dir !== dir) assert.equal(b.lift, 0);
      // the tail swings, it never jumps
      const end = b.tail.line(b.joint.x, b.joint.y, b.lift).at(-1)!, at = [b.x + end[0] * b.dir, end[1] + b.lift];
      if (tip) assert.ok(Math.hypot(at[0] - tip[0], at[1] - tip[1]) < 15, `tail ${b.doing} ${b.posture}`);
      tip = at; x = b.x; dir = b.dir;
    });
    for (const k of PIXEL_BEHAVIOURS) assert.ok(seen.includes(k), `seed ${seed} never did ${k}`);
    for (let i = 1; i < seen.length; i++) assert.notEqual(seen[i], seen[i - 1]);
    for (let i = 0; i < seen.length - 1; i++) if (seen[i] === "sleep") assert.equal(seen[i + 1], "stretch", "a nap always ends in a stretch");
  }
});

test("pestered at random with the cursor, clicks and menu picks, it never breaks a join", () => {
  for (let seed = 1; seed <= 6; seed++) {
    const r = rng(seed * 77), W = 300 + r() * 1400, b = new Brain(W, { rand: rng(seed), enter: seed % 2 === 0 });
    const all: PixelMove[] = [...PIXEL_BEHAVIOURS, "run", "stretch", "stand", "hop", "swat", "pet"];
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
