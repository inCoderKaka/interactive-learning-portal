import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { ACCENTS, GROUNDS, PALETTES, blend, contrast, css, lookOf, skin, tokens, type Palette } from "./palettes.ts";

const all: [string, Palette, "dark" | "light"][] = (["dark", "light"] as const).flatMap((t) => [...PALETTES.map((p): [string, Palette, typeof t] => [p.id, p, t]), ...Object.keys(GROUNDS).flatMap((l) => ACCENTS.map((a): [string, Palette, typeof t] => [`${l}/${a[0]}`, skin(l, a[0], t)!, t]))]);
const THEMES = ["dark", "light"] as const, globals = readFileSync(new URL("../../app/globals.css", import.meta.url), "utf8");
test("app/palettes.css is up to date (node scripts/ts.mjs scripts/palettes.ts)", () => assert.equal(readFileSync(new URL("../../app/palettes.css", import.meta.url), "utf8"), css()));
test("everything reads: text, small text, links, marks and buttons, by day and by night", () => {
  const poor: string[] = [];
  for (const [id, p, theme] of all) {
    const t = tokens(p, theme), need = (what: string, a: string, b: string, min: number) => { const c = contrast(a, b); if (c < min) poor.push(`${id} ${theme} ${what} ${c.toFixed(2)} (needs ${min})`); };
    for (const b of ["bg", "panel", "panel2", "code"]) { need(`text on ${b}`, t["color-text"], t[`color-${b}`], 9); for (const k of ["mute", "faint", "accent", "dsa", "hld", "lld", "craft", "ai", "ok", "bad", "warn"]) need(`${k} on ${b}`, t[`color-${k}`], t[`color-${b}`], 4.5); }
    need("link on its own tint", t["color-accent"], blend(t["color-panel"], t["color-accent"], 0.1), 4.5); need("button", t["color-onfill"], t["color-fill"], 4.5);
    for (const k of ["accent", "ok", "ai", "hld", "lld"]) need(`ink on ${k}`, t["color-ink"], t[`color-${k}`], 4.5); need("card edge", t["color-line2"], t["color-panel"], 1.8);
  }
  assert.deepEqual(poor, []);
});
test("a palette sets every colour the pages use", () => {
  const base = [...globals.slice(globals.indexOf('html[data-theme="light"] {')).split("}")[0].matchAll(/--([a-z0-9-]+):/g)].map((m) => m[1]).filter((k) => !["hi", "lift", "color-lime"].includes(k)).sort();
  for (const [, p, theme] of all) assert.deepEqual(Object.keys(tokens(p, theme)).sort(), base);
});
test("names are different, and an unknown one looks like the first", () => {
  const ids = [...ACCENTS.map((a) => a[0]), ...PALETTES.map((p) => p.id)]; assert.equal(new Set(ids).size, 21); assert.equal(lookOf("from-a-newer-version", "dark").id, "ember"); assert.equal(lookOf("oat", "light").name, "Oat");
});
test("a look brings its own ground, unless a whole palette is chosen", () => {
  for (const theme of THEMES) { assert.equal(lookOf("ember", theme).paper, undefined); for (const l of Object.keys(GROUNDS)) { assert.equal(lookOf("moss", theme, l).paper!.gnd, GROUNDS[l][theme].bg); assert.equal(lookOf("oat", theme, l).paper!.gnd, lookOf("oat", theme).paper!.gnd); } }
});
