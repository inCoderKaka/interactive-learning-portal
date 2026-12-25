import { test } from "node:test";
import assert from "node:assert/strict";
import { ALGOS } from "../components/viz/algos.ts";
import { ALGO_TITLES } from "../components/viz/algo-titles.ts";
import { SYSTEM_ALGOS } from "../components/viz/algos-by-topic/systems.ts";
import { codeLines } from "../components/viz/types.ts";

// Branches of the code that the example does not walk through.
const NOT_RUN: Record<string, string[]> = { "rotated-search": ["LL", "RR", "RL"] };

for (const [id, a] of Object.entries(ALGOS)) test(`step player ${id}`, () => {
  const steps = a.steps(), names = new Set(codeLines(a.code ?? "").flatMap((l) => l.at ?? [])), used = new Set<string>();
  assert.ok(a.key?.length, "has a colour key");
  if (!(id in SYSTEM_ALGOS)) assert.ok(a.code, "has code");
  assert.ok(steps.length >= 4 && steps.length <= 26, `${steps.length} steps`);
  steps.forEach((s, i) => {
    const at = `step ${i}`;
    for (const x of [s.at ?? []].flat()) { used.add(x); assert.ok(names.has(x), `${at}: no code line "${x}"`); }
    assert.doesNotMatch(JSON.stringify(s), /undefined|NaN|\[object|-?Infinity/, at);
    assert.ok(s.rows || s.graph || s.grid || s.bars || s.spans || s.hops || s.hold, `${at}: no picture`);
    if (s.ask) {
      assert.ok(i < steps.length - 1, `${at}: a question needs a next step`);
      assert.ok(s.ask.options[s.ask.answer] !== undefined && new Set(s.ask.options).size === s.ask.options.length, `${at}: options`);
    }
    if (s.graph) {
      const ns = s.graph.nodes, ids = new Set(ns.map((n) => n.id));
      assert.equal(ids.size, ns.length, `${at}: node ids`);
      for (const e of s.graph.edges) assert.ok(ids.has(e.a) && ids.has(e.b), `${at}: link ${e.a}–${e.b}`);
      for (let p = 0; p < ns.length; p++) for (let q = p + 1; q < ns.length; q++) assert.ok(Math.hypot(ns[p].x - ns[q].x, ns[p].y - ns[q].y) >= 42, `${at}: ${ns[p].id} and ${ns[q].id} touch`);
    }
  });
  assert.deepEqual([...names].filter((n) => !used.has(n)), NOT_RUN[id] ?? [], "code lines that never light up");
});

test("the light list of titles, which pages load instead of the players, is up to date", () => {
  assert.deepEqual(ALGO_TITLES, Object.fromEntries(Object.entries(ALGOS).map(([id, a]) => [id, a.title])));
});
