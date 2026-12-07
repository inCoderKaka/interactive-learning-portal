// Run with: npm test
import { test } from "node:test";
import assert from "node:assert/strict";
import { mergePrefs, stampChanged, toRow, type PrefRow, type PrefSpec } from "./sync.ts";

interface S { name: string; weeks: number; companies?: string[]; areas: Record<string, boolean>; ai?: { dev?: boolean } }
const defaults: S = { name: "", weeks: 8, areas: { dsa: true, hld: true }, companies: undefined, ai: undefined };
const specs: Record<keyof S, PrefSpec> = { name: { v: 1 }, weeks: { v: 1 }, companies: { v: 1 }, areas: { v: 1 }, ai: { v: 1 } };
const row = (key: string, value: unknown, at: number, version = 1): PrefRow => ({ key, value, version, updated_at: new Date(at).toISOString() });
const saved = [row("weeks", 12, 1000), row("companies", ["google"], 1000), row("ai", { dev: true }, 1000), row("name", "Arun", 1000)];

test("after sign-out the saved account wins over defaults, even once the name is set locally", () => {
  // signed out: defaults and no stamps; sign-in sets only the name before the pull arrives
  const m = mergePrefs({ ...defaults, name: "Arun" }, { name: 5000 }, saved, specs, defaults);
  assert.equal(m.settings.weeks, 12);
  assert.deepEqual(m.settings.companies, ["google"]);
  assert.deepEqual(m.settings.ai, { dev: true });
  assert.deepEqual(m.push, ["name"]); // only the key actually touched goes up, never the defaults
});

test("a fresh browser takes every saved key and pushes nothing", () => {
  const m = mergePrefs(defaults, {}, saved, specs, defaults);
  assert.equal(m.settings.name, "Arun");
  assert.deepEqual(m.push, []);
  assert.equal(m.stamps.weeks, 1000);
});

test("newest wins per key: a local change survives while other keys come from the cloud", () => {
  const m = mergePrefs({ ...defaults, weeks: 6 }, { weeks: 2000 }, saved, specs, defaults);
  assert.equal(m.settings.weeks, 6);
  assert.deepEqual(m.settings.companies, ["google"]);
  assert.deepEqual(m.push, ["weeks"]);
});

test("an older local change loses to a newer saved one", () => {
  const m = mergePrefs({ ...defaults, weeks: 6 }, { weeks: 500 }, saved, specs, defaults);
  assert.equal(m.settings.weeks, 12);
  assert.deepEqual(m.push, []);
});

test("a key changed here and missing in the cloud is pushed; untouched defaults are not", () => {
  const m = mergePrefs({ ...defaults, companies: ["meta"] }, { companies: 10 }, [], specs, defaults);
  assert.deepEqual(m.push, ["companies"]);
});

test("a cleared optional setting is stored as null and read back as its default", () => {
  const cleared = mergePrefs({ ...defaults }, { companies: 3000 }, saved, specs, defaults);
  assert.deepEqual(cleared.push, ["companies"]);
  assert.equal(toRow("u", "companies", undefined, specs.companies, 3000).value, null);
  const m = mergePrefs({ ...defaults, companies: ["google"] }, {}, [row("companies", null, 4000)], specs, defaults);
  assert.equal(m.settings.companies, undefined);
  assert.deepEqual(m.push, []);
});

test("object defaults fill fields a saved value lacks; wrong types are rejected", () => {
  const m = mergePrefs(defaults, {}, [row("areas", { dsa: false }, 1), row("weeks", "lots", 1)], specs, defaults);
  assert.deepEqual(m.settings.areas, { dsa: false, hld: true });
  assert.equal(m.settings.weeks, 8);
});

test("older stored shapes are migrated; newer ones are left alone by this client", () => {
  const v2: Record<keyof S, PrefSpec> = { ...specs, weeks: { v: 2, migrate: (v, from) => (from < 2 ? (v as number) * 2 : v) } };
  assert.equal(mergePrefs(defaults, {}, [row("weeks", 5, 1, 1)], v2, defaults).settings.weeks, 10);
  const future = mergePrefs(defaults, {}, [row("weeks", { n: 9 }, 1, 3)], v2, defaults);
  assert.equal(future.settings.weeks, 8);
  assert.deepEqual(future.push, []);
});

test("normalize repairs a saved value", () => {
  const up: Record<keyof S, PrefSpec> = { ...specs, name: { v: 1, normalize: (v) => String(v).trim() } };
  assert.equal(mergePrefs(defaults, {}, [row("name", "  Arun ", 1)], up, defaults).settings.name, "Arun");
});

test("rows for keys this client does not know are ignored", () => {
  const m = mergePrefs(defaults, {}, [row("fromTheFuture", true, 1)], specs, defaults);
  assert.equal((m.settings as unknown as Record<string, unknown>).fromTheFuture, undefined);
});

test("upgrading from the single-timestamp format stamps only non-default values", () => {
  assert.deepEqual(stampChanged({ ...defaults, weeks: 10 }, defaults, 777), { weeks: 777 });
  assert.deepEqual(stampChanged({ ...defaults, weeks: 10 }, defaults, 0), {});
});
