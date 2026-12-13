import { test } from "node:test";
import assert from "node:assert/strict";
import { DICT } from "./dict.ts";
import { buildBank, findTerms, mentions, mergeKeywords } from "./extract.ts";

test("the dictionary parses: every entry has a term, aliases and a category", () => {
  assert.ok(DICT.length > 150, `only ${DICT.length} terms`);
  for (const e of DICT) { assert.ok(e.term && e.aliases.length && e.category, JSON.stringify(e)); assert.ok(!e.term.includes(":"), e.term); }
  const k8s = DICT.find((e) => e.term === "Kubernetes")!;
  assert.ok(k8s.aliases.includes("k8s"));
  assert.equal(DICT.find((e) => e.term === "C++")?.category, "language");
});

test("synonyms count as one keyword; common words need tech capitalisation", () => {
  const t = findTerms("We run k8s on EKS. Kubernetes experience is a plus. Strong in Go and golang. Let's go fast. Node.js and C++ and C#.");
  assert.equal(t.get("Kubernetes"), 3);
  assert.equal(t.get("Go"), 2);
  assert.ok(t.has("Node.js") && t.has("C++") && t.has("C#"));
  assert.ok(!findTerms("we go to the market").has("Go"));
  assert.ok(!findTerms("Java").has("JavaScript"));
  assert.ok(mentions("Built services in Golang", { term: "Go", aliases: ["Go", "Golang"] }));
});

test("bank: share of JDs decides must-have; domain words are team signals", () => {
  const jds = [
    "Backend engineer: Java, Spring Boot, Kafka, PostgreSQL. Payments experience a plus. Microservices.",
    "SDE 2 payments team. Java, Kafka, AWS, Kubernetes. Distributed systems.",
    "Build payment gateway services in Java with Redis and Kafka.",
  ];
  const bank = buildBank(jds, { mustHavePct: 50, max: 40 });
  const by = Object.fromEntries(bank.map((k) => [k.term, k]));
  assert.equal(by.Java.importance, "must");
  assert.equal(by.Kafka.share, 1);
  assert.equal(by.Payments.importance, "team");
  assert.equal(by.Redis.importance, "nice");
  assert.equal(bank[0].share, 1);
  const merged = mergeKeywords(bank, [{ term: "k8s", category: "other", importance: "must", share: 0, count: 0, aliases: [], source: "ai" }, { term: "Temporal", category: "other", importance: "nice", share: 0, count: 0, aliases: ["Temporal"], source: "ai" }]);
  assert.equal(merged.find((k) => k.term === "Kubernetes")?.importance, "must");
  assert.ok(merged.some((k) => k.term === "Temporal"));
});

import { buildJobBank, isTargetRole, jobKeywords, rolesKeywords } from "./job.ts";

test("one job: requirements are must-haves, 'nice to have' words are nice, domain words are team signals", () => {
  const jd = `About the team
We build the payments platform.

What you'll do:
- Design services in Java and Kafka.

## Requirements
- 3+ years with Java, Spring Boot and PostgreSQL
- Kubernetes in production

## Nice to have
- Terraform, Go

Experience with Redis is a plus.`;
  const by = Object.fromEntries(buildJobBank(jd).map((k) => [k.term, k.importance]));
  assert.equal(by.Java, "must");
  assert.equal(by.PostgreSQL, "must");
  assert.equal(by.Kubernetes, "must");
  assert.equal(by.Kafka, "nice"); // said once, outside the requirements
  assert.equal(by.Terraform, "nice");
  assert.equal(by.Go, "nice");
  assert.equal(by.Redis, "nice");
  assert.equal(by.Payments, "team");
});

test("one job with no headings: every word it names is a must-have", () => {
  const by = Object.fromEntries(buildJobBank("We need a backend engineer who knows Python, Django and AWS well to build our APIs.").map((k) => [k.term, k.importance]));
  assert.deepEqual([by.Python, by.Django, by.AWS], ["must", "must", "must"]);
});

test("your edits win; no description means no keywords; target roles combine", () => {
  const jd = "Requirements:\n- Java and Kafka\n- Redis\n\nNice to have:\n- Docker";
  const j = { jd, kw: { added: [{ term: "Temporal", category: "other" as const, importance: "must" as const, share: 0, count: 0, aliases: ["Temporal"], source: "you" as const }], removed: ["Redis"], importance: { Docker: "must" as const } } };
  const ks = jobKeywords(j);
  assert.ok(ks.some((k) => k.term === "Temporal"));
  assert.ok(!ks.some((k) => k.term === "Redis"));
  assert.equal(ks.find((k) => k.term === "Docker")?.importance, "must");
  assert.deepEqual(jobKeywords({ jd: "short" }), []);
  const both = rolesKeywords([{ jd: "We want Java, Kafka and Redis for our backend platform team." }, { jd: "Java and Spring Boot engineers wanted for the core platform team." }], { mustHavePct: 100 });
  assert.equal(both.find((k) => k.term === "Java")?.importance, "must");
  assert.equal(both.find((k) => k.term === "Kafka")?.importance, "nice");
});

test("a job is a target role while an interview is lined up", () => {
  assert.ok(isTargetRole({ interviewAt: "2026-12-20" }, "2026-12-13"));
  assert.ok(isTargetRole({ stage: "interview" }, "2026-12-13"));
  assert.ok(!isTargetRole({ interviewAt: "2026-12-01", stage: "applied" }, "2026-12-13"));
  assert.ok(!isTargetRole({ interviewAt: "2026-12-20", stage: "closed" }, "2026-12-13"));
  assert.ok(!isTargetRole({ interviewAt: "2026-12-20", deleted: 1 }, "2026-12-13"));
});
