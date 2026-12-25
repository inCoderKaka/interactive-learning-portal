import test from "node:test";
import assert from "node:assert/strict";
import { parse, type Flow, type Sequence } from "./mermaid.ts";
import { DRAWINGS, kindOf, LOOKS, mainPath, readLooks, relationsOf, roleOf, statesOf, traceOf, unfit } from "./drawings.ts";
import { placeKeys, placeLayers, placeOrbit, placeTiles, placeTransit } from "./plans.ts";
import { spot, type Rect } from "./grid.ts";
import { readShow } from "./model.ts";
import { DRAWING_SAMPLE } from "./sample.ts";

const flow = (s: string) => parse(s) as Flow;
const touch = (a: Rect, b: Rect) => Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x) > 1 && Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y) > 1;

test("every sample is the kind it stands for, and every look can draw it", () => {
  for (const k of DRAWINGS) { const d = parse(DRAWING_SAMPLE[k])!; assert.equal(kindOf(d), k); for (const l of LOOKS[k]) assert.equal(unfit(d, l), undefined, `${k} ${l}`); }
});
test("looks: only real ones for that kind are kept", () => {
  assert.deepEqual(readLooks({ system: "tiles", calls: "tiles", states: "orbit", data: 3, other: "x" }), { system: "tiles", states: "orbit" });
  assert.equal(readLooks({ calls: "nope" }), undefined); assert.equal(readLooks(null), undefined); assert.equal(readLooks("tiles"), undefined);
  const s = readShow({ id: "a", kind: "design", pages: [{ id: "p", title: "T", level: "hld", md: "x" }], looks: { system: "layers", data: "stage" } }) as { looks?: object }; assert.deepEqual(s.looks, { system: "layers" });
});
test("the usual way through leaves out what goes wrong", () => {
  const s = statesOf(flow(DRAWING_SAMPLE.states)); assert.deepEqual(mainPath(s.states, s.moves, s.start, s.final).map((id) => s.states.find((x) => x.id === id)!.label), ["Draft", "Placed", "Paid", "Shipped", "Delivered"]);
});
test("a machine that only goes round still has a way through", () => {
  const d = flow("stateDiagram-v2\n  A --> B\n  B --> A"), s = statesOf(d); assert.equal(s.states.length, 2); assert.equal(s.start, "A"); assert.ok(!JSON.stringify([placeTransit(d, false), placeTransit(d, true), placeOrbit(d, 500)]).includes("null"));
});
test("a trace puts calls inside the call that made them, and answers on the call they answer", () => {
  const t = traceOf(parse(DRAWING_SAMPLE.calls) as Sequence), at = (l: string) => t.find((x) => x.label === l)!;
  assert.deepEqual(["POST /orders", "Place the order", "Reserve the stock", "Check for fraud"].map((l) => at(l).depth), [0, 1, 2, 3]); assert.equal(at("Reserve the stock").answer, "2 items held"); assert.equal(at("POST /orders").answer, "201 Created"); for (const x of t) assert.ok(x.end >= x.start);
});
test("tables: the key is found on the side that holds it", () => {
  const d = flow(DRAWING_SAMPLE.data), r = relationsOf(d).find((x) => x.label === "places")!; assert.equal(r.from, "ORDER"); assert.equal(r.to, "CUSTOMER"); assert.equal(d.nodes.find((n) => n.id === "ORDER")!.fields![r.field!][0], "customer_id");
});
test("what a box is comes from its words", () => {
  for (const [l, r] of [["Shopper", "person"], ["Web app", "screen"], ["Redis cache", "cache"], ["Order queue", "queue"], ["Orders database", "store"], ["Orders service", "service"], ["Clean and split", "step"]] as const) assert.equal(roleOf({ label: l }), r, l);
});
test("plans hold numbers only, and no two blocks or names of a system share a place", () => {
  const plans = [placeTiles(flow(DRAWING_SAMPLE.system)), placeLayers(flow(DRAWING_SAMPLE.system), 760), placeLayers(flow(DRAWING_SAMPLE.system), 320), placeTransit(flow(DRAWING_SAMPLE.states), true), placeOrbit(flow(DRAWING_SAMPLE.states), 320), placeKeys(flow(DRAWING_SAMPLE.data))]; for (const p of plans) { assert.ok(p.w > 0 && p.h > 0); assert.ok(!/NaN|Infinity|undefined/.test(Object.values(p).map((v) => JSON.stringify(v)).join())); assert.ok(!JSON.stringify(p).includes("null"), p.type); }
  const t = plans[0] as ReturnType<typeof placeTiles>; t.tiles.forEach((a, i) => t.tiles.slice(i + 1).forEach((b) => assert.ok(!touch(a.pill, b.pill), `${a.label} and ${b.label}`)));
});
test("a label moves off what is already there", () => {
  const box = { x: 80, y: -20, w: 40, h: 40 }, r = spot([[0, 0], [200, 0]], 50, 16, [box]); assert.ok(!touch(r, box));
});
test("hostile or odd drawings don't hang or break a look", () => {
  const big = `flowchart LR\n${Array.from({ length: 24 }, (_, i) => Array.from({ length: 4 }, (_, j) => `  N${i} --> N${(i * 7 + j * 5 + 1) % 24}`).join("\n")).join("\n")}`, one = "flowchart LR\n  A[Alone]", self = "stateDiagram-v2\n  A --> A: again"; const t = performance.now();
  for (const s of [big, one, self]) { const d = flow(s); if (!d) continue; for (const l of LOOKS[kindOf(d)]) if (!unfit(d, l)) assert.ok((l === "tiles" ? placeTiles(d) : l === "layers" ? placeLayers(d, 700) : l === "transit" ? placeTransit(d, false) : l === "orbit" ? placeOrbit(d, 500) : { w: 1 }).w > 0); }
  assert.ok(performance.now() - t < 3000);
});
