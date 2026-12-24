// The cat on the things of a page: a made-up page with one of everything, which scrolls, drifts and loses pieces while the
// cat lives on it.
import { test } from "node:test";
import assert from "node:assert/strict";
import { Brain, type PixelMove } from "./brain.ts";
import { SPRITES } from "./sheet.ts";
import { room, spring, way, type Place, type Touch, type World } from "./world.ts";

const rng = (a: number) => () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DT = 1000 / 60, H = 560;
const PAGE: Place[] = [
  { id: "tile1", kind: "tile", x0: 90, x1: 230, y: 90, foot: -200 }, { id: "tile2", kind: "tile", x0: 240, x1: 380, y: 90, foot: -200 },
  { id: "tall", kind: "window", x0: 560, x1: 760, y: 330, foot: 60 }, { id: "folder", kind: "folder", x0: 420, x1: 540, y: 60, clip: 92 },
  { id: "word", kind: "letters", x0: 120, x1: 176, y: 210 }, { id: "door", kind: "door", x0: 800, x1: 940, y: 12 }, { id: "shelf", kind: "shelf", x0: 250, x1: 420, y: 205 },
];
function page(places: Place[], g = 1) {
  const now = new Map(places.map((p) => [p.id, { ...p }])), log: [string, Touch][] = [];
  const w: World & { move(dx: number, dy: number, id?: string): void; drop(id: string): void; log: typeof log } = {
    places: () => [...now.values()], at: (id) => now.get(id) ?? null, floor: () => 0, height: () => H, g, log, touch: (id, how) => { log.push([id, how]); },
    move(dx, dy, id) { for (const [k, p] of now) if (!id || k === id) now.set(k, { ...p, x0: p.x0 + dx, x1: p.x1 + dx, y: p.y + dy, ...(p.clip === undefined ? {} : { clip: p.clip + dy }), ...(p.foot === undefined ? {} : { foot: p.foot + dy }) }); },
    drop(id) { now.delete(id); },
  };
  return w;
}
const AIR = ["sprung", "push", "up", "air", "dive", "nose", "hook"];
/** Middle of what's drawn, on the page. */
function middle(b: Brain) { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const c of b.draw()) { const s = SPRITES[c.s]; x0 = Math.min(x0, s[4]); x1 = Math.max(x1, s[4] + s[2]); y0 = Math.min(y0, -s[5] - c.dy - s[3]); y1 = Math.max(y1, -s[5] - c.dy); } return [b.x + (b.dir * (x0 + x1)) / 2, b.base + b.lift + (y0 + y1) / 2]; }

test("what's in reach: a jump, a jump with a pull-up, a climb, a hop across, a drop", () => {
  const p = (y: number, x0 = 0, foot?: number): Place => ({ id: "p", kind: "ledge", x0, x1: x0 + 100, y, foot });
  assert.equal(way(0, 100, 0, p(100)), "up"); assert.equal(way(0, 100, 0, p(180)), "grab"); assert.equal(way(0, 100, 0, p(300)), null); assert.equal(way(0, 100, 0, p(250)), null); assert.equal(way(0, 100, 0, p(250), 1, spring(900)), "grab", "on a tall screen"); assert.equal(way(0, 100, 0, p(700, 0, 170)), "climb"); assert.equal(way(0, 100, 0, p(300, 0, 20)), "climb");
  assert.equal(way(0, 100, 0, p(10, 180)), "across"); assert.equal(way(0, 100, 0, p(10, 400)), null); assert.equal(way(0, 100, 200, p(60, 120)), "down"); assert.equal(way(0, 100, 0, p(300), 0.3), "up");
  assert.deepEqual(room({ ...p(0), x1: 30 }), [15, 15], "a small thing is a single spot");
});

const everywhere = new Set<string>();
for (let seed = 1; seed <= 24; seed++) test(`twenty minutes on a page that scrolls and drifts (${seed})`, () => {
  const r = rng(seed * 77), w = page(PAGE), b = new Brain(1000, { rand: rng(seed), world: w, x: 300 }); const been = new Set<string>(); let scroll = 0, left = 0, was = middle(b), wasOn = b.on, wasDir = b.dir, onIt = 0, worst = 0;
  for (let t = 0; t < 20 * 60_000; t += DT) {
    if (r() < 0.0002) { left = (r() - 0.5) * 500; if (Math.abs(scroll + left) > 260) left = -scroll; }
    const dy = Math.abs(left) < 0.5 ? 0 : Math.sign(left) * Math.min(Math.abs(left), 14); left -= dy; scroll += dy; if (dy) w.move(0, dy);
    w.move(Math.sin(t / 4000) * 0.12, 0, "word");
    const at0 = b.on ? w.at(b.on.id)! : null; b.tick(DT, null);
    if (b.on) { been.add(b.on.kind); onIt += DT; }
    const m = middle(b), gone = b.x < -40 || b.x > 1040;
    if (b.on && b.on === at0 && !AIR.includes(b.posture)) {
      const [lo, hi] = room(b.on); assert.ok(b.x >= lo - 6 && b.x <= hi + 6, `off the edge of ${b.on.id}: ${b.x} not in ${lo}..${hi} (${b.posture})`);
      assert.equal(b.base, b.on.y, `stands on ${b.on.id} (${b.posture}, ${b.doing}, scrolling ${dy}, at ${b.on.y})`);
    }
    // nothing jumps: what's drawn moves no faster than a falling cat, apart from what the page itself does
    if (b.on === wasOn || !gone) { const d = Math.hypot(m[0] - was[0], m[1] - was[1]); if (!gone && !dy && b.dir === wasDir && was[0] > -40 && was[0] < 1040) worst = Math.max(worst, d); }
    assert.ok(b.base >= 0 || (b.on?.clip !== undefined && (b.base > -90 || AIR.includes(b.posture)))   // a folder the page carries out of view in mid-jump
      , `below the floor: ${b.base} (${b.posture}, ${b.doing}, on ${b.on?.id} at ${b.on?.y})`); assert.ok(b.clip === null || b.on?.kind === "folder" || AIR.includes(b.posture));
    was = m; wasOn = b.on; wasDir = b.dir;
  }
  assert.ok(worst < 26, `drawing jumped ${worst.toFixed(1)} px`);
  assert.ok(been.size >= 4, `only got on ${[...been]}`); for (const k of been) everywhere.add(k); assert.ok(onIt > 4 * 60_000, `only ${(onIt / 60_000).toFixed(1)} of 20 minutes on things`); assert.ok(onIt < 17 * 60_000, "and it does come down");
  assert.ok(w.log.some(([, h]) => h === "bat") && w.log.some(([, h]) => h === "land") && w.log.some(([, h]) => h === "off"));
});

test("between them they got on every kind of thing", () => { assert.deepEqual([...everywhere].sort(), [...new Set(PAGE.map((p) => p.kind))].sort()); });

test("what it sits on disappears: it lands on its feet, whatever it was doing", () => {
  for (let s = 1; s < 40; s++) {
    const w = page([PAGE[0]]), b = new Brain(1000, { rand: rng(s), world: w, x: 100 }); b.play("climb");
    for (let t = 0; t < 60_000 && !b.on; t += DT) b.tick(DT, null); if (!b.on) continue;
    if (s % 3 === 0) b.play("sleep" as PixelMove); for (let t = 0; t < s * 900; t += DT) b.tick(DT, null); if (!b.on) continue;
    w.drop("tile1"); let y = b.base + b.lift; for (let t = 0; t < 4000; t += DT) { b.tick(DT, null); assert.ok(b.base + b.lift <= y + 30); y = b.base + b.lift; }
    assert.equal(b.on, null); assert.equal(b.base, 0);
  }
});

test("a long way down it reaches for the ground, whatever it was in the middle of", () => {
  let far = 0, reached = 0;
  for (let s = 1; s < 60; s++) {
    const w = page([{ ...PAGE[2], foot: 60 }]), b = new Brain(1000, { rand: rng(s), world: w, x: 600 }); b.play("climb");
    for (let t = 0; t < 60_000 && !b.on; t += DT) b.tick(DT, null); for (let t = 0; t < 3000 + s * 137; t += DT) b.tick(DT, null); if (!b.on || AIR.includes(b.posture)) continue;
    w.drop("tall"); far++; let air = false; for (let t = 0; t < 1500; t += DT) { b.tick(DT, null); if (b.posture === "air" && b.base > 0) air = true; } if (air) reached++;
  }
  assert.ok(far > 20, `${far}`); assert.ok(reached >= far - 1, `${reached} of ${far}`);
});

test("up on something, a cursor teasing it on the floor brings it down to hunt; one far above doesn't", () => {
  let came = 0, all = 0;
  for (let s = 1; s <= 30; s++) for (const y of [20, 400]) {
    const w = page([PAGE[0]]), b = new Brain(1000, { rand: rng(s), world: w, x: 300 }); b.play("climb"); for (let t = 0; t < 60_000 && !b.on; t += DT) b.tick(DT, null); for (let t = 0; t < 4000; t += DT) b.tick(DT, null); if (!b.on) continue;
    let hunted = false; for (let t = 0; t < 14_000; t += DT) { b.tick(DT, { x: 440 + Math.sin(t / 110) * 40, y }); if ((b as unknown as { kind: string }).kind === "hunt" && !b.on) hunted = true; }
    if (y === 400) assert.ok(!hunted, "high up it's no mouse"); else { all++; if (hunted) came++; }
  }
  assert.ok(all > 20 && came >= all * 0.8, `${came} of ${all}`);
});

test("scrolled out of sight it comes back on foot, and a click up there sends it down", () => {
  const w = page([PAGE[0]]), b = new Brain(1000, { rand: rng(5), world: w, x: 100 }); b.play("climb"); for (let t = 0; t < 60_000 && !b.on; t += DT) b.tick(DT, null); assert.ok(b.on);
  b.poke(); for (let t = 0; t < 6000; t += DT) b.tick(DT, null); assert.equal(b.on, null, "down after a fright"); assert.equal(b.base, 0);
  b.play("climb"); for (let t = 0; t < 90_000 && !b.on; t += DT) b.tick(DT, null); assert.ok(b.on);
  for (let i = 0; i < 40; i++) { w.move(0, 30); b.tick(DT, null); } assert.equal(b.on, null); assert.ok(b.x < 0 || b.x > 1000, "out of the window"); for (let t = 0; t < 12_000; t += DT) b.tick(DT, null); assert.ok(b.x > 40 && b.x < 960 && b.base === 0, "strolled back in");
});

test("among planets a leap is long and slow, and reduced motion never leaves the floor", () => {
  const P: Place[] = [{ id: "a", kind: "planet", x0: 300, x1: 330, y: 250 }, { id: "b", kind: "planet", x0: 480, x1: 510, y: 330 }], w = page(P, 0.3), b = new Brain(1000, { rand: rng(2), world: w, x: 200 }); let air = 0, got = 0;
  for (let t = 0; t < 4 * 60_000; t += DT) { const s = Math.sin(t / 9000) * 0.3; w.move(s, s / 2); b.tick(DT, null); if (b.posture === "sprung") air += DT; else if (air) { assert.ok(air > 1200, `${air} ms`); air = 0; got++; } }
  assert.ok(got >= 1, "it got up there");
  const c = new Brain(1000, { rand: rng(2), world: page(PAGE), reduced: true, x: 200 }); for (let t = 0; t < 60_000; t += DT) { c.tick(DT, null); assert.equal(c.base, 0); assert.equal(c.on, null); }
});
