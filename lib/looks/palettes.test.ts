import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCENTS, PALETTES, blend, contrast, css, lookOf, tokens } from "./palettes.ts";

const THEMES = ["dark", "light"] as const, globals = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
test("app/palettes.css is up to date (node scripts/ts.mjs scripts/palettes.ts)", () => assert.equal(readFileSync(new URL("../../app/palettes.css", import.meta.url), "utf8"), css()));
test("everything reads: text, small text, links, marks and buttons, by day and by night", () => {
  const poor: string[] = [];
  for (const p of PALETTES) for (const theme of THEMES) {
    const t = tokens(p, theme), need = (what: string, a: string, b: string, min: number) => { const c = contrast(a, b); if (c < min) poor.push(`${p.id} ${theme} ${what} ${c.toFixed(2)} (needs ${min})`); };
    for (const b of ["bg", "panel", "panel2", "code"]) { need(`text on ${b}`, t["color-text"], t[`color-${b}`], 9); for (const k of ["mute", "faint", "accent", "dsa", "hld", "lld", "craft", "ai", "ok", "bad", "warn"]) need(`${k} on ${b}`, t[`color-${k}`], t[`color-${b}`], 4.5); }
    need("link on its own tint", t["color-accent"], blend(t["color-panel"], t["color-accent"], 0.1), 4.5); need("button", t["color-onfill"], t["color-fill"], 4.5);
    for (const k of ["accent", "ok", "ai", "hld", "lld"]) need(`ink on ${k}`, t["color-ink"], t[`color-${k}`], 4.5); need("card edge", t["color-line2"], t["color-panel"], 1.8);
  }
  assert.deepEqual(poor, []);
});
test("a palette sets every colour the pages use", () => {
  const base = [...globals.slice(globals.indexOf('html[data-theme="light"] {')).split("}")[0].matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]).filter((k) => !["hi", "lift", "color-lime"].includes(k)).sort();
  for (const p of PALETTES) for (const theme of THEMES) assert.deepEqual(Object.keys(tokens(p, theme)).sort(), base);
});
test("names are different, and an unknown one looks like the first", () => {
  const ids = [...ACCENTS.map((a) => a[0]), ...PALETTES.map((p) => p.id)]; assert.equal(new Set(ids).size, 21); assert.equal(lookOf("from-a-newer-version", "dark").id, "ember"); assert.equal(lookOf("oat", "light").name, "Oat");
});
