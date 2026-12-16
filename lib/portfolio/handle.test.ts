import { test } from "node:test";
import assert from "node:assert/strict";
import { handleProblem, normalizeHandle } from "./handle.ts";

test("typed names become handles: lowercased, spaces and underscores to hyphens, other characters dropped", () => {
  assert.equal(normalizeHandle("  Arun K "), "arun-k");
  assert.equal(normalizeHandle("arun_k.dev!"), "arun-kdev");
  assert.equal(normalizeHandle("a -- b"), "a-b");
});

test("handle rules match the database: 3–30 chars, letters/digits/single hyphens, no edge hyphens, not reserved", () => {
  for (const ok of ["abc", "arun-k", "a1b2c3", "x".repeat(30)]) assert.equal(handleProblem(ok), null, ok);
  assert.match(handleProblem("ab")!, /at least 3/);
  assert.match(handleProblem("x".repeat(31))!, /at most 30/);
  for (const bad of ["-abc", "abc-", "a--b", "Abc", "a_b"]) assert.ok(handleProblem(bad), bad);
  assert.match(handleProblem("admin")!, /reserved/);
  assert.match(handleProblem("login")!, /reserved/);
});

test("client and database reserved lists are the same", async () => {
  const { readFileSync } = await import("node:fs");
  const { RESERVED_HANDLES } = await import("./handle.ts");
  const sql = readFileSync(new URL("../../supabase/migrations/20261216000000_portfolio_handles.sql", import.meta.url), "utf8");
  const block = sql.slice(sql.indexOf("handle not in ("), sql.indexOf("));", sql.indexOf("handle not in (")));
  const db = new Set([...block.matchAll(/'([a-z0-9-]+)'/g)].map((m) => m[1]));
  assert.deepEqual([...db].sort(), [...RESERVED_HANDLES].sort());
});
