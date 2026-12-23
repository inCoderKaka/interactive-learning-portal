import assert from "node:assert/strict";
import test from "node:test";
import { FIGURES, H, W, outline, proj } from "./figures.ts";

test("every drawing stays in its frame and keeps the same parts wherever the pointer goes", () => {
  for (const [name, f] of Object.entries(FIGURES)) {
    const parts = f.draw(f.rest, f.bright).map((s) => s.k).join();
    const poses = [{ to: f.rest, pick: f.bright }]; for (let x = 0; x <= W; x += 20) for (let y = 0; y <= H; y += 20) poses.push(f.aim(x, y));
    for (const { to, pick } of poses) {
      const all = f.draw(to, pick); assert.equal(all.map((s) => s.k).join(), parts, name); assert.equal(to.length, f.rest.length, name); assert.ok(all.some((s) => s.hi), `${name}: something is bright`);
      for (const s of all) { const pts = s.k === "solid" ? [...outline(s)[0].matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((m) => [+m[1], +m[2]]) : (s.k === "line" ? s.p : [s.p]).map(proj); for (const [x, y] of pts) assert.ok(x >= 2 && x <= W - 2 && y >= 2 && y <= H - 2, `${name} leaves the frame at ${x.toFixed(0)},${y.toFixed(0)}`); }
    }
  }
});
