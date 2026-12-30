import test from "node:test";
import assert from "node:assert/strict";
import { share, weekPlan, type WeekOpts } from "./week.ts";
import { DEFAULT_RULES, DEFAULT_STATES } from "./statedefs.ts";
import type { Application } from "./types.ts";

const now = Date.parse("2026-12-30T06:00:00Z"); // a Wednesday
const o: WeekOpts = { target: 10, days: [1, 2, 3, 4, 5, 6], weekStart: "mon", states: DEFAULT_STATES, rules: DEFAULT_RULES, now };
const job = (id: string, x: Partial<Application> = {}) => ({ id, company: id, role: "SDE", created: now, updated: now, kw: {}, status: x.appliedOn ? "applied" : "saved", ...x }) as unknown as Application;
test("what doesn't divide goes to the earlier days", () => { assert.deepEqual(share(10, 6), [2, 2, 2, 2, 1, 1]); assert.deepEqual(share(0, 3), [0, 0, 0]); });
test("what is left is spread over the days left, and today's count goes down as you send", () => {
  const sent = [job("a", { appliedOn: "2026-12-28" }), job("b", { appliedOn: "2026-12-28" }), job("c", { appliedOn: "2026-12-30" })], w = weekPlan(sent, o);
  assert.deepEqual(w.map((d) => d.iso), ["2026-12-28", "2026-12-29", "2026-12-30", "2026-12-31", "2027-01-01", "2027-01-02", "2027-01-03"]);
  assert.deepEqual(w.map((d) => d.sent.length), [2, 0, 1, 0, 0, 0, 0]);
  assert.deepEqual(w.map((d) => d.plan), [2, 2, 1, 2, 2, 2, 0]); // 8 left over four days, one of today's two is sent
  assert.deepEqual(w.map((d) => d.when), ["past", "past", "today", "ahead", "ahead", "ahead", "ahead"]); assert.equal(w[6].rest, true);
});
test("a week that is met asks for nothing more", () => { const l = Array.from({ length: 11 }, (_, i) => job(`x${i}`, { appliedOn: "2026-12-29" })); assert.deepEqual(weekPlan(l, o).filter((d) => d.when !== "past").map((d) => d.plan), [0, 0, 0, 0, 0]); });
test("no target, no numbers; an interview is on its day", () => { const w = weekPlan([job("okta", { interviewAt: "2027-01-01", appliedOn: "2026-12-20" })], { ...o, target: 0 }); assert.ok(w.every((d) => d.plan === 0)); assert.deepEqual(w[4].things.map((t) => [t.kind, t.job.id]), [["interview", "okta"]]); });
