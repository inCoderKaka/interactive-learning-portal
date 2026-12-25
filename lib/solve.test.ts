import test from "node:test";
import assert from "node:assert/strict";
import { codeOf, isSolved, packCode, ratingFor, solvedButOpen, verdictOf } from "./solve.ts";
import { nextQuestion } from "./next-question.ts";
import type { Attempt, Feedback, Item, Progress } from "./types";

const fb = (p: Partial<Feedback>): Feedback => ({ verdict: "correct", score: 80, summary: "", bugs: [], edgeCases: [], strengths: [], improvements: [], ...p });
const at = (item: string, f: Feedback | null, when: number, kind = "code"): Attempt => ({ id: `${item}${when}`, item, kind, input: "", feedback: f, score: f?.score ?? null, at: when });

test("a correct brute force is called correct, with the next step", () => {
  const v = verdictOf(fb({ level: "brute", nextStep: "Try prefix products." }));
  assert.match(v.label, /brute force correct/); assert.equal(v.next, "Try prefix products.");
  assert.ok(verdictOf(fb({ level: "brute" })).next);
  assert.equal(verdictOf(fb({ level: "optimal" })).next, undefined);
  // reviews from before levels
  assert.match(verdictOf(fb({ complexity: { time: "O(n)", space: "O(n)", optimal: false, note: "O(1) space is possible" } })).label, /even better/);
  assert.equal(ratingFor(fb({ level: "brute" })), 1); assert.equal(ratingFor(fb({ level: "optimal", score: 95 })), 3); assert.equal(ratingFor(fb({ verdict: "partial", score: 30 })), 0);
});

test("solved means done, or any review that found the code correct", () => {
  const done: Progress = { status: "done", updated: 1 };
  assert.ok(isSolved("a", done, []));
  assert.ok(isSolved("a", undefined, [at("a", fb({ verdict: "partial" }), 2), at("a", fb({}), 1)]));
  assert.ok(!isSolved("a", undefined, [at("b", fb({}), 1), at("a", null, 2, "mock-code")]));
});

test("problems left in progress after a correct review are finished on the day of that review", () => {
  const when = new Date("2026-12-16T18:27:00").getTime(), doing: Progress = { status: "doing", updated: 1, time: 300 };
  const out = solvedButOpen({ a: doing, b: doing, c: { status: "done", updated: 1 } }, [at("a", fb({ score: 88 }), when), at("b", fb({}), when - 5), at("b", fb({ verdict: "incorrect" }), when), at("c", fb({}), when), at("gone", fb({}), when)]);
  assert.deepEqual(Object.keys(out), ["a"], "not one whose latest try failed, not one already done, not one that was reset");
  assert.equal(out.a.status, "done"); assert.equal(out.a.doneOn, "2026-12-16"); assert.equal(out.a.due, "2026-12-18");
});

test("code and explanation survive being stored together", () => {
  assert.deepEqual(codeOf(packCode("int x;", "O(n)")), { code: "int x;", explanation: "O(n)" });
  assert.deepEqual(codeOf("int x;"), { code: "int x;", explanation: "" });
});

test("the next question comes from the same lesson, then the chapter", () => {
  const q = (id: string, topic = "arrays", o: Partial<Item> = {}): Item => ({ id, kind: "problem", area: "dsa", topic, title: id, tier: 1, est: 20, href: "/", ...o });
  const items = [q("a"), q("b"), q("c"), q("t", "arrays", { kind: "topic" }), q("d"), q("x", "graphs"), q("e", "arrays", { optional: true })];
  const page = (i: Item) => (i.id === "d" ? "hash" : "dyn"), done: Progress = { status: "done", updated: 1 };
  assert.equal(nextQuestion(items, {}, "a", page)!.item!.id, "b");
  assert.equal(nextQuestion(items, { c: done }, "b", page)!.item!.id, "a", "wraps round to an earlier one that is open");
  const far = nextQuestion(items, { a: done, b: done, c: done }, "b", page)!;
  assert.equal(far.item!.id, "d"); assert.equal(far.where, "chapter");
  assert.equal(nextQuestion(items, { a: done, b: done, c: done, d: done }, "b", page)!.item, undefined);
  assert.equal(nextQuestion(items, {}, "nope", page), null);
});
