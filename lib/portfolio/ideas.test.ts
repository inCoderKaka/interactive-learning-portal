import { test } from "node:test";
import assert from "node:assert/strict";
import type { Fact } from "../career/types.ts";
import { seedFromFacts, tidied } from "./curate.ts";
import { leftOut, record } from "./curator.ts";
import { applyIdea, ideasFor, printOf } from "./ideas.ts";
import { awardFrom, type PortfolioContent } from "./model.ts";
import { numbered, readIdeas, suggestIdeas } from "./suggest.ts";

let n = 0; const f = (section: Fact["section"], data: unknown, extra: Partial<Fact> = {}): Fact => ({ id: `g${++n}`, section, key: "k", data: data as never, source: "resume", status: "active", created: n, updated: n, ...extra });
const FACTS: Fact[] = [
  f("basics", { field: "name", value: "Mira Sen" }), f("basics", { field: "headline", value: "SDE 2 @ Acme" }), f("basics", { field: "summary", value: "I build the pipelines that carry 40 million parcels a day. I like systems that are quiet at night." }),
  f("experience", { org: "Acme India Pvt Ltd", role: "Software Engineer 2", start: "Apr 2021", end: "Present", bullets: ["Reduced API response times by 98% (45s to 0.5s) with Redis caching."], tech: ["Go"] }),
  f("experience", { org: "Acme", role: "Software Engineer 2", start: "Apr 2021", end: "Present", bullets: ["Reduced API response times by 98% from 45s to 0.5s by fixing an N+1 query.", "Streams 40 million parcels daily from 900 depots to one dashboard with Kafka.", "Cut failed imports from 5% to 0% with retries and a dead-letter queue."], tech: ["Go", "Kafka"] }),
  f("experience", { org: "Globex", role: "Engineer", start: "Jan 2019", end: "Mar 2021", bullets: ["Cut page load by 80% from 5 s to 1 s by caching at the edge."], tech: [] }),
  f("project", { name: "Orbit", description: "Finds jobs and explains the match.", url: "https://orbit.example.com", tech: ["Go"], bullets: ["Handles 12k searches a week."] }),
  ...["Go", "Kafka", "Redis"].map((name) => f("skill", { name, category: "Backend" })),
  f("achievement", { text: "5th of 95 teams, Acme Cup 2020" }), f("publication", { title: "Quiet Systems", venue: "Journal of Ops" }),
];
const drop = (c: PortfolioContent, kind: string): PortfolioContent => ({ ...c, sections: c.sections.filter((s) => s.kind !== kind) });

test("an award sentence becomes a row with its place and year", () => { const a = awardFrom("5th of 95 teams, Acme Cup 2020"); assert.match(a.title, /5th/); assert.match(JSON.stringify(a), /2020/); });
test("tidying in memory keeps saved ids, and gives the same ones each time", () => {
  const a = tidied(FACTS), b = tidied(FACTS), saved = new Set(FACTS.map((x) => x.id));
  assert.ok(a.facts.every((x) => saved.has(x.id))); assert.deepEqual(a.facts.map((x) => x.id).sort(), b.facts.map((x) => x.id).sort()); assert.equal(a.facts.filter((x) => x.section === "experience").length, 2);
});
test("a page made from the details has nothing to change or remove, and what is taken off is offered back", () => {
  const c = seedFromFacts(FACTS), none = ideasFor(c, FACTS); assert.ok(none.every((i) => i.act === "add"), JSON.stringify(none.filter((i) => i.act !== "add")));
  const bare = { ...drop(drop(c, "publications"), "achievements"), sections: drop(drop(c, "publications"), "achievements").sections.map((s) => (s.kind === "experience" ? { ...s, items: s.items.slice(0, 1).map((i) => ({ ...i, bullets: i.bullets.filter((b) => !/dead-letter/.test(b)) })) } : s)) };
  const ideas = ideasFor(bare, FACTS); assert.ok(ideas.some((i) => i.area === "publications" && /Quiet/.test(i.label))); assert.ok(ideas.some((i) => i.area === "achievements")); assert.ok(ideas.some((i) => /Engineer/.test(i.label) && /Globex/.test(i.sub ?? ""))); assert.ok(ideas.some((i) => /dead-letter/.test(i.label) && i.lines));
  const all = ideas.reduce(applyIdea, bare), text = JSON.stringify(all.sections); assert.ok(["Quiet Systems", "5th", "Globex", "dead-letter"].every((w) => text.includes(w)));
  assert.ok(!ideasFor(all, FACTS).some((i) => ideas.some((x) => x.key === i.key)), "a suggestion taken is not made again");
});
test("a dismissed suggestion stays away, and the print changes when the details do", () => {
  const bare = drop(seedFromFacts(FACTS), "publications"), one = ideasFor(bare, FACTS).find((i) => i.area === "publications")!, kept = { print: printOf(FACTS), at: 1, list: [], dropped: [one.key] };
  assert.ok(!ideasFor(bare, FACTS, kept).some((i) => i.key === one.key)); assert.notEqual(printOf(FACTS), printOf([...FACTS, f("skill", { name: "Rust" })]));
});
test("changed and removed details, and the same entry twice, are pointed out", () => {
  const c = seedFromFacts(FACTS), g = FACTS.find((x) => (x.data as { org?: string }).org === "Globex")!, p = FACTS.find((x) => x.section === "publication")!;
  const later = [...FACTS.filter((x) => x !== g && x !== p), { ...g, status: "superseded" as const, supersededBy: "new" }, { ...g, id: "new", data: { ...(g.data as object), role: "Senior Engineer" } as never }, { ...p, status: "removed" as const }], ideas = ideasFor(c, later);
  const ch = ideas.find((i) => i.act === "change" && i.area === "experience")!; assert.ok(ch); assert.match(JSON.stringify(applyIdea(c, ch)), /Senior Engineer/); assert.ok(ideas.some((i) => i.act === "remove" && i.area === "publications"));
  const twice = { ...c, sections: c.sections.map((s) => (s.kind === "projects" ? { ...s, items: [...s.items, { ...s.items[0], id: "copy", bullets: [] }] } : s)) }, d = ideasFor(twice, FACTS).find((i) => i.act === "remove" && i.area === "projects")!; assert.equal(applyIdea(twice, d).sections.find((s) => s.kind === "projects")!.items.length, 1);
});
test("AI suggestions: only real ids, no invented numbers, nothing the page already says", async () => {
  const c = drop(seedFromFacts(FACTS), "publications"), { text, at } = numbered(c), job = [...at].find(([, x]) => x.area === "experience" && !x.line)![0], line = [...at].find(([k, x]) => k.startsWith(`${job}.`) && x.line)![0]; assert.match(text, /Acme/);
  const { ids } = record(tidied(FACTS).facts), paper = [...ids].find(([, x]) => x.section === "publication")![0]; assert.ok(leftOut(c, ids).some((x) => /Quiet/.test(x)));
  const r = await suggestIdeas(c, FACTS, async () => JSON.stringify({ add: [{ to: job, text: "Won 777 awards for a thing nobody ever recorded anywhere.", why: "x" }, { to: "i99", text: "Points at an entry that is not there at all.", why: "x" }], entries: [{ id: paper, why: "Shows you write" }, { id: "b9" }], remove: [{ id: "i99.1" }], change: [{ id: line, text: "Cut slow API calls by 98%, from 45s to 0.5s, by fixing one query.", why: "Result first" }, { id: "pitch", text: "I serve 555 million people.", why: "x" }] }), ["old"]);
  assert.deepEqual(r.list.map((i) => i.act), ["add", "change"]); assert.deepEqual(r.dropped, ["old"]); assert.equal(r.print, printOf(FACTS));
  const next = r.list.reduce(applyIdea, c); assert.match(JSON.stringify(next), /fixing one query/); assert.match(JSON.stringify(next), /Quiet Systems/);
});

test("the AI may drop a weak point, but a whole project only as a repeat of another", () => {
  const c = seedFromFacts(FACTS), { at } = numbered(c), id = [...at].find(([, x]) => !x.line && x.area === "projects")![0];
  const read = (why: string) => readIdeas(JSON.stringify({ remove: [{ id, why }] }), c, FACTS, new Map(), "");
  assert.equal(read("Small hobby project").length, 0);
  assert.equal(read("Repeats another project").length, 1);
});
