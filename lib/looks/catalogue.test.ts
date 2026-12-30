import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { CATALOGUE, FIRST, KINDS, MANY, choicesFor, defaultOf, type Kind, type Option } from "./catalogue.ts";
import { ACCENTS } from "../portfolio/model.ts";
import { DRAWINGS, LOOKS } from "../portfolio/shows/drawings.ts";
import { SHOW_KINDS, SHOW_NAME } from "../portfolio/shows/model.ts";

const dir = new URL("../../supabase/migrations/", import.meta.url), seed = JSON.parse(readFileSync(new URL("./seed.json", import.meta.url), "utf8")) as Option[];
const sql = readdirSync(dir).map((f) => readFileSync(new URL(f, dir), "utf8")).filter((s) => s.includes("look_options")).join("\n");
const rows = [...sql.matchAll(/\('(home-page|career-day|site-look|site-finish|site-palette|portfolio-design|portfolio-palette|project-preview|drawing-[a-z]+)', '([a-z0-9-]+)', (true|false), (true|false)\)/g)].map(([, kind, id, on, def]) => ({ kind: kind as Kind, id, enabled: on === "true", is_default: def === "true", plan: null }));
const key = (o: { kind: string; id: string }) => `${o.kind}/${o.id}`;

test("everything in the catalogue has a row in the database, and the other way round", () => {
  assert.deepEqual(rows.map(key).sort(), KINDS.flatMap((k) => CATALOGUE[k].map((c) => key({ kind: k, id: c.id }))).sort());
});
test("the list that ships with the app is the one the database starts with", () => assert.deepEqual(seed.map((o) => ({ ...o })).sort((a, b) => key(a).localeCompare(key(b))), [...rows].sort((a, b) => key(a).localeCompare(key(b)))));
test("one default for each kind", () => { for (const k of KINDS) { assert.deepEqual(rows.filter((r) => r.kind === k && r.is_default).map((r) => r.id), MANY.has(k) ? [] : [FIRST[k]]); assert.equal(defaultOf(null, k), FIRST[k]); } });
test("portfolio colours match the ones portfolios are saved with", () => assert.deepEqual(CATALOGUE["portfolio-palette"].map((c) => c.swatch![0]), ACCENTS));
test("switched off: gone for others, kept by whoever uses it, always there for an admin", () => {
  const off = seed.map((o) => (o.id === "gallery" ? { ...o, enabled: false } : o)), ids = (admin: boolean, using?: string) => choicesFor(off, "portfolio-design", admin, using).map((c) => c.id);
  assert.deepEqual(ids(false), ["split", "column", "editorial"]); assert.ok(ids(false, "gallery").includes("gallery")); assert.ok(ids(true).includes("gallery"));
});
test("the default comes first, and an unknown one is ignored", () => {
  const moved = seed.map((o) => (o.kind === "portfolio-design" ? { ...o, is_default: o.id === "gallery" } : o)); assert.equal(choicesFor(moved, "portfolio-design", false)[0].id, "gallery");
  assert.equal(defaultOf([{ kind: "site-look", id: "from-a-newer-version", enabled: true, is_default: true, plan: null }], "site-look"), "mountain");
});
test("project previews: the kinds are the ones a portfolio can hold, all off at first, several at once", () => {
  assert.deepEqual(CATALOGUE["project-preview"].map((c) => [c.id, c.name]), SHOW_KINDS.map((k) => [k, SHOW_NAME[k]])); assert.deepEqual(choicesFor(seed, "project-preview", false), []); assert.deepEqual(choicesFor(null, "project-preview", false), []);
  const two = seed.map((o) => (o.id === "design" || o.id === "results" ? { ...o, enabled: true } : o)); assert.deepEqual(choicesFor(two, "project-preview", false).map((c) => c.id), ["results", "design"]); assert.equal(choicesFor(seed, "project-preview", true).length, 9);
});
test("drawings: the looks on offer are the ones that can be drawn, and only the plain ones are on at first", () => {
  for (const k of DRAWINGS) { const kind = `drawing-${k}` as Kind; assert.deepEqual(CATALOGUE[kind].map((c) => c.id), [...LOOKS[k]]); assert.deepEqual(choicesFor(seed, kind, false).map((c) => c.id), ["plain"]); assert.equal(choicesFor(seed, kind, true).length, 4); }
});
