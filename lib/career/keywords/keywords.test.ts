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
