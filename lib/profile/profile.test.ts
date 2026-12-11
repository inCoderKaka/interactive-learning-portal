import { test } from "node:test";
import assert from "node:assert/strict";
import { estimate, labelOf, decay, under } from "./estimate.ts";
import { careerSummary, skillRows, goalsOf, guessLevel } from "./career.ts";
import type { Evidence } from "./types.ts";
import type { Fact } from "../career/types.ts";

const NOW = Date.UTC(2026, 11, 12);
const ev = (outcome: number, daysAgo = 0, weight = 1): Evidence => ({ id: Math.random().toString(36), at: NOW - daysAgo * 86_400_000, source: "drill", facet: "skill:dsa.x", outcome, weight, origin: "observed", label: "" });

test("one lucky answer is not 'strong'; few answers are 'untested'", () => {
  assert.equal(estimate([ev(1)], NOW).label, "untested");
  assert.equal(estimate([ev(1), ev(1)], NOW).label, "untested");
  assert.equal(estimate([ev(1), ev(1), ev(1)], NOW).label, "building");
});

test("many right answers become strong; many wrong become needs work", () => {
  assert.equal(estimate(Array.from({ length: 30 }, () => ev(1)), NOW).label, "strong");
  assert.equal(estimate(Array.from({ length: 12 }, () => ev(0)), NOW).label, "needs-work");
  assert.equal(estimate(Array.from({ length: 12 }, (_, i) => ev(i % 2)), NOW).label, "building");
});

test("weights halve every 30 days", () => {
  assert.ok(Math.abs(decay(NOW - 30 * 86_400_000, NOW) - 0.5) < 1e-9);
  const fresh = estimate([...Array.from({ length: 10 }, () => ev(0, 120)), ...Array.from({ length: 10 }, () => ev(1, 0))], NOW);
  assert.ok(fresh.estimate > 0.75, "recent right answers outweigh old wrong ones");
});

test("labels follow the range rules", () => {
  assert.equal(labelOf(0.76, 0.9, 10), "strong");
  assert.equal(labelOf(0.3, 0.55, 5), "needs-work");
  assert.equal(labelOf(0.3, 0.55, 4), "building");
});

test("prefix rollup matches whole path segments only", () => {
  assert.ok(under("skill:dsa", "skill:dsa.graphs"));
  assert.ok(under("skill:dsa.graphs", "skill:dsa.graphs"));
  assert.ok(!under("skill:dsa.graph", "skill:dsa.graphs"));
});

const f = (section: Fact["section"], data: unknown, id = Math.random().toString(36).slice(2, 12)): Fact => ({ id, section, key: id, data: data as never, source: "user", status: "active", created: 1, updated: 1 });
const FACTS: Fact[] = [
  f("basics", { field: "headline", value: "Senior Backend Engineer" }),
  f("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2021", end: "Present", bullets: ["Led a team of 4 engineers building UPI payments", "Cut p99 latency 40% with Kafka"], tech: ["Go", "Kafka"] }),
  f("experience", { org: "Flipkart", role: "SDE 1", start: "2018-07", end: "2020-06", bullets: ["Built checkout APIs in Java"], tech: ["Java"] }),
  f("skill", { name: "Go", level: "Advanced" }),
  f("skill", { name: "Rust" }),
  f("project", { name: "kv", description: "A key-value store in Java", tech: ["Java"], bullets: [], end: "2019" }),
  f("apply", { field: "expectedCtc", value: "40" }),
];
const now = new Date(Date.UTC(2026, 11, 12));

test("career summary: years, seniority, people led, domains, gaps", () => {
  const c = careerSummary(FACTS, now);
  assert.equal(c.roles[0].org, "Razorpay");
  assert.ok(c.roles[0].current);
  assert.ok(c.years > 7 && c.years < 8, `years ${c.years}`);
  assert.deepEqual(c.seniority, { level: "Senior", origin: "stated", why: "From your headline “Senior Backend Engineer”." });
  assert.equal(c.peopleLed?.n, 4);
  assert.ok(c.domains.some((d) => d.name === "Payments & fintech"));
  assert.equal(c.gaps.length, 1); // Jul 2020 – May 2021
  assert.equal(c.tenure.length, 2);
  assert.equal(guessLevel(3), "Mid-level");
});

test("skills four ways: claimed, proven, freshness", () => {
  const rows = skillRows(FACTS, now);
  const go = rows.find((r) => r.name === "Go")!;
  assert.ok(go.claimed && go.proven.length === 1 && go.fresh === "current");
  const rust = rows.find((r) => r.name === "Rust")!;
  assert.ok(rust.claimed && rust.proven.length === 0 && rust.fresh === null);
  const java = rows.find((r) => r.name === "Java")!;
  assert.ok(!java.claimed && java.proven.length === 2 && java.lastUsed === "2020" && java.fresh === "old");
});

test("goals read private fields and the plan end", () => {
  const g = goalsOf(FACTS, { targets: ["Backend SDE 2"], startDate: "2026-12-01", weeks: 8, hoursPerDay: 2, daysPerWeek: 6 });
  assert.equal(g.expectedCtc, "40");
  assert.equal(g.planEnd, "2027-01-26");
  assert.equal(g.hoursPerWeek, 12);
});
