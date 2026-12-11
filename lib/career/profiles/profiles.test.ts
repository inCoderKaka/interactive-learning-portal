import { test } from "node:test";
import assert from "node:assert/strict";
import { checkLinkedIn, checkPortfolioHtml, headlineOptions, linkedinFromFacts, score } from "./checks.ts";
import { rankResumes, yearsOfExperience } from "../apply/rank.ts";
import { buildBank } from "../keywords/extract.ts";
import type { Fact } from "../types.ts";

let t = 0;
const f = (section: string, data: unknown, source = "user"): Fact => ({ id: `f${t}`, section, key: "", data, source, status: "active", created: t++, updated: 0 } as never);
const facts = [
  f("basics", { field: "headline", value: "Software Engineer" }, "linkedin-zip"),
  f("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "Present", bullets: ["Built payouts on Kafka for 2M txns/day", "Cut p99 by 40%"], tech: ["Go", "Kafka"] }, "linkedin-zip"),
  f("experience", { org: "Acme", role: "Intern", start: "May 2018", end: "Jul 2018", bullets: [], tech: [] }, "linkedin-zip"),
  f("skill", { name: "Go" }, "linkedin-zip"), f("skill", { name: "Kafka" }, "linkedin-zip"),
  f("link", { label: "", url: "https://www.linkedin.com/in/jane-doe-8a1b2c3d4" }),
];
const kws = buildBank(["Java Kafka Go PostgreSQL payments", "Kafka Go Kubernetes payments"], { mustHavePct: 50, max: 40 });

test("LinkedIn snapshot comes from the imported export; checks flag weak sections with paste-ready fixes", () => {
  const p = linkedinFromFacts(facts);
  assert.equal(p.headline, "Software Engineer");
  assert.equal(p.positions[0].title, "SDE 2");
  assert.equal(p.positions[0].current, true);
  const backed = (k: { term: string }) => ["Kafka", "Go", "Payments"].includes(k.term);
  const cs = checkLinkedIn(p, kws, backed as never, facts);
  const by = Object.fromEntries(cs.map((c) => [c.id, c]));
  assert.equal(by.headline.ok, false);
  assert.ok(by.headline.fix!.length >= 1);
  assert.ok(by.headline.fix!.every((x) => x.text.length <= 220));
  assert.match(by.headline.fix![0].text, /SDE 2 at Razorpay/);
  assert.equal(by.url.ok, false);
  assert.ok(score(cs) < 60);
  assert.ok(headlineOptions(facts, []).length >= 1);
});

test("portfolio HTML checks read title, description, links, keywords", () => {
  const html = `<html><head><title>Jane Doe · Backend engineer</title><meta name="description" content="I build payment systems in Go and Kafka at scale for millions of users"><meta name="viewport" content="width=device-width"></head><body>${"Go Kafka payments ".repeat(40)}<a href="https://github.com/jane">GH</a><a href="https://linkedin.com/in/jane">LI</a><a href="mailto:jane@x.com">mail</a></body></html>`;
  const cs = checkPortfolioHtml(html, kws, "Jane Doe");
  assert.ok(cs.every((c) => c.ok || c.id === "pkw"), JSON.stringify(cs.filter((c) => !c.ok).map((c) => c.id)));
});

test("best resume for a job and years of experience", () => {
  const r = rankResumes([{ id: "a", title: "Base", text: "Go developer" }, { id: "b", title: "Payments", text: "Go Kafka payments PostgreSQL" }], kws);
  assert.equal(r[0].id, "b");
  assert.ok(r[0].pct > r[1].pct);
  const y = yearsOfExperience(facts, new Date(2026, 11, 12));
  assert.ok(y > 7.4 && y < 7.9, String(y));
});
