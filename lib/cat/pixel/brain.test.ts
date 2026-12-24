import { test } from "node:test";
import assert from "node:assert/strict";
import { Brain, JOIN, ZONE, type PixelMove, type Pointer } from "./brain.ts";
import { CM, REAL } from "./real.ts";
import { ATLAS, SHEET, SPRITES } from "./sheet.ts";

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const MS = 1000 / 60;
/** Runs the cat for `ms`, calling `each` after every frame. */
const run = (b: Brain, ms: number, ptr: (t: number) => Pointer | null = () => null, each?: (t: number) => void) => { for (let t = 0; t < ms; t += MS) { b.tick(MS, ptr(t)); each?.(t); } };

test("the sheet: every sequence points at real drawings inside the atlas, with a time for each frame", () => {
  for (const [name, a] of Object.entries(SHEET.anims)) {
    assert.equal(a.s.length, a.ms.length, name); assert.equal(a.tx.length, a.s.length, name); assert.equal(a.ty.length, a.s.length, name);
    if (a.adv) assert.equal(a.adv.length, a.s.length + (name in JOIN ? 1 : 0), `${name}: where it is at each frame, and at the end unless it loops`);
    if (a.hb) assert.equal(a.hb.length, a.s.length, name);
    for (const s of a.s) assert.ok(SPRITES[s], `${name} ${s}`);
    for (const m of a.ms) assert.ok(m > 0, name);
  }
  for (const [x, y, w, h, , oy] of SPRITES) { assert.ok(x >= 0 && y >= 0 && x + w <= ATLAS.w && y + h <= ATLAS.h); assert.ok(oy + h <= 5, "nothing hangs far below its ground"); }
  for (const [name, a] of Object.entries(SHEET.anims)) if (name !== "pitch") a.s.forEach((s, i) => assert.ok(SPRITES[s][5] + SPRITES[s][3] - (a.up?.[i] ?? 0) <= 4, `${name} ${i}: drawn into the ground`));
  for (const s of [...SHEET.lids, ...SHEET.ears.lie.flat(), ...SHEET.ears.sleep.flat(), ...Object.values(SHEET.heads.sit).flat(), ...Object.values(SHEET.heads.stand).flat(), ...SHEET.sit.body]) assert.ok(SPRITES[s]);
  for (const k of Object.keys(JOIN)) assert.ok(k in SHEET.anims, k);
});

test("on foot: the body moves exactly as far as the drawn stride, so planted paws stay put", () => {
  for (const [g, step, act] of [["walk", 1, "walk"], ["trot", 2, "run"], ["stalk", 1, "pounce"]] as const) {
    const cel = SHEET.anims[g].s, N = cel.length; let steps = 0;
    for (let seed = 1; seed < 9; seed++) {
      const b = new Brain(1400, { rand: rng(seed), auto: false, x: 200 }); let last = -1, lastX = 0;
      b.play(act);
      run(b, 9000, undefined, () => {
        const f = cel.indexOf(b.draw()[0].s);
        if (f >= 0 && last >= 0 && f !== last) { assert.equal(Math.round(Math.abs(b.x - lastX)), ((f - last + N) % N) * step, g); steps++; }
        last = f; lastX = b.x;
      });
    }
    assert.ok(steps > 40, `${g} ${steps}`);
  }
});

test("its speeds, breaths, blinks, licks and yawns are a real cat's", () => {
  const sum = (n: "walk" | "trot" | "lick") => SHEET.anims[n].ms.reduce((x, y) => x + y, 0);
  assert.ok(Math.abs(1000 / sum("lick") - 1.4) < 0.1, "1.4 licks a second");
  // walking speed, in metres a second, over the steady middle of several walks
  const v: number[] = [];
  for (let seed = 1; seed < 12; seed++) { const b = new Brain(2400, { rand: rng(seed), auto: false, x: 300 }); b.play("walk"); run(b, 2000); const x = b.x; run(b, 500); if (Math.abs(b.x - x) > 10) v.push((Math.abs(b.x - x) * 2 * CM) / 100); }
  assert.ok(v.length > 4); for (const q of v) assert.ok(q > 0.3 && q < 0.75, `${q} m/s`);
  // ten quiet minutes sitting
  const b = new Brain(900, { rand: rng(8), auto: false, x: 300 }); b.play("sit"); run(b, 3000);
  const shut = new Set(["f", "v", "u"].map((h) => SHEET.heads.sit[h as "f"][2])); let breaths = 0, blinks = 0, body = 0, eyes = false;
  run(b, 600_000, undefined, () => { const [t, h] = b.draw(); if (t.s === SHEET.sit.body[1] && body !== t.s) breaths++; body = t.s; const e = shut.has(h.s); if (e && !eyes) blinks++; eyes = e; });
  assert.ok(Math.abs(breaths / 10 - 27) < 1.5, `${breaths / 10} breaths a minute`);
  assert.ok(blinks / 10 > 1.4 && blinks / 10 < 6.8, `${blinks / 10} blinks a minute`);
  // asleep it breathes slower
  const z = new Brain(900, { rand: rng(4), auto: false, x: 300 }); z.play("sleep"); let n = 0, was = 0, ms = 0;
  run(z, 60_000, undefined, () => { if (z.posture !== "sleep") return; ms += MS; const s = z.draw()[0].s, f = SHEET.anims.sleep.s[1] === s || SHEET.ears.sleep[1].includes(s) ? 1 : 0; if (f && !was) n++; was = f; });
  assert.ok(ms > 15_000 && Math.abs((n * 60_000) / ms - 21) < 3, `${(n * 60_000) / ms} breaths a minute asleep`);
});

test("in the air only gravity acts", () => {
  const b = new Brain(1400, { rand: rng(3), auto: false, x: 200 }), h: number[] = [];
  b.play("hop"); run(b, 2000, undefined, () => { if (b.lift > 0) h.push(b.lift); });
  assert.ok(h.length > 15);
  for (let i = 2; i < h.length - 1; i++) assert.ok(Math.abs((h[i] - 2 * h[i - 1] + h[i - 2]) / (MS / 1000) ** 2 + REAL.jump.g) < 1, "9.81 m/s2 down");
});

test("it hunts in silence, and doesn't call twice in half a minute unless clicked", () => {
  const at: number[] = []; let now = 0;
  const b: Brain = new Brain(1000, { rand: rng(21), events: { meow: () => { assert.notEqual((b as unknown as { kind: string }).kind, "hunt"); at.push(now); return 900; } } });
  const r = rng(5);
  run(b, 1200_000, (t) => { now = t; return (t / 1000) % 60 < 30 ? { x: b.x + Math.sin(t / 60) * 20, y: 30 } : r() < 2 && (t / 1000) % 60 < 45 ? { x: 500 + Math.sin(t / 200) * 200, y: 20 } : null; });
  assert.ok(at.length > 0); for (let i = 1; i < at.length; i++) assert.ok(at[i] - at[i - 1] >= REAL.voice.apart - MS, `${at[i] - at[i - 1]}`);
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
  const b = new Brain(1000, { rand: rng(9), x: 200, auto: false, events: { meow: () => { meows++; }, purr: (on) => purr.push(on) } });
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

test("petted from the menu, with no hand near: eyes shut, hearts, and a purr of six to nine seconds, whatever it was doing", () => {
  for (const before of ["walk", "sleep", "loaf", "groom", "run", "pounce"] as const) for (const reduced of before === "loaf" ? [false, true] : [false]) {
    const at: number[] = []; let t = 0, hearts = 0, moved = 0;
    const b = new Brain(1000, { rand: rng(before.length), x: 300, auto: false, reduced, events: { purr: () => at.push(t) } });
    if (!reduced) b.play(before); for (let i = 0; i < 900; i++) b.tick(1000 / 60, null);
    b.play("pet"); const x = b.x; for (let i = 0; i < 60 * 32; i++) { t += 1000 / 60; b.tick(1000 / 60, null); hearts = Math.max(hearts, b.particles.filter((p) => p.kind === "heart").length); moved = Math.max(moved, Math.abs(b.x - x)); }
    assert.equal(at.length, 2, `${before}: purrs once`); const long = at[1] - at[0]; assert.ok(long > 5900 && long < 8700, `${before} ${long}`);
    if (reduced) { assert.equal(hearts, 0); assert.equal(moved, 0); } else assert.ok(hearts > 0);
  }
});

test("clicked while asleep it reacts at once and is off the ground within a second", () => {
  const b = new Brain(1000, { rand: rng(4), x: 200, auto: false });
  b.play("sleep"); for (let i = 0; i < 20 && b.posture !== "sleep"; i++) run(b, 1000); assert.equal(b.posture, "sleep");
  b.poke(); run(b, 50); assert.ok(b.particles.some((p) => p.kind === "alert"));
  let up = 0; run(b, 1000, undefined, (t) => { if (!up && b.lift > 0) up = t; });
  assert.ok(up > 0 && up < 900, String(up));
});

test("reduced motion: it sits still, blinks, and a click only meows", () => {
  let meows = 0;
  const b = new Brain(800, { rand: rng(2), reduced: true, events: { meow: () => { meows++; } } });
  const x = b.x, bodies = new Set<number>(), heads = new Set<number>();
  run(b, 20000, (t) => ({ x: x + Math.sin(t / 100) * 40, y: 20 }), () => { bodies.add(b.draw()[0].s); heads.add(b.draw()[1].s); });
  b.poke(); run(b, 3000);
  assert.equal(meows, 1); assert.equal(b.x, x); assert.equal(b.posture, "sit"); assert.equal(bodies.size, 1); assert.ok(heads.size > 1);
});
