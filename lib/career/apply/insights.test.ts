import { test } from "node:test";
import assert from "node:assert/strict";
import type { Application } from "./types.ts";
import { DEFAULT_RULES, DEFAULT_STATES } from "./statedefs.ts";
import { atNoon, move } from "./states.ts";
import { eventsCsv, funnelIn, interviews, paceGrid, pipeline, rangeDays, responded, responsesBy, roleLevel, speed, weekReview, type Ctx } from "./insights.ts";

const S = DEFAULT_STATES;
const today = "2026-12-17"; // a Thursday
const ctx: Ctx = { states: S, rules: DEFAULT_RULES, weeklyTarget: 10, weekStart: "mon", today, now: atNoon(today) };
const day = (d: string, n: number) => new Date(Date.parse(`${d}T12:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);

/** 20 jobs over 6 weeks: two resumes, three sources, some referred; 6 got a response. */
function fixture(): Application[] {
  const out: Application[] = [];
  for (let i = 0; i < 20; i++) {
    const appliedOn = day("2026-11-05", i * 2);
    let a: Application = { id: `job-${i}`, company: i % 4 === 0 ? "Acme" : `Co ${i}`, role: i % 3 ? "Software Engineer II" : "Senior Software Engineer", stage: "", created: atNoon(day(appliedOn, -2)), updated: 0,
      docId: i % 2 ? "backend" : "base", versionN: 1, source: i % 3 === 0 ? "lead" : i % 3 === 1 ? "link" : "manual", postedAt: day(appliedOn, -(i % 5)), referral: i < 5 ? { contactId: "c", status: "referred" } : undefined };
    a = move(a, "applied", "you", S, { at: atNoon(appliedOn) });
    if (i < 4 || i === 9 || i === 15) a = move(a, "screen", "you", S, { at: atNoon(day(appliedOn, 6)) }); // 6 responses: 4 referred, all from "base"? no: mixed
    if (i === 1) a = move(a, "interviewing", "you", S, { at: atNoon(day(appliedOn, 12)) });
    if (i === 2) a = move(a, "rejected", "you", S, { at: atNoon(day(appliedOn, 9)) });
    if (i === 5) a = move(a, "rejected", "you", S, { at: atNoon(day(appliedOn, 3)) });
    out.push(a);
  }
  out.push({ id: "saved-1", company: "Later", role: "SDE 2", stage: "", created: atNoon("2026-12-15"), updated: 0 });
  return out;
}

test("ranges: this week from the week start, 4 weeks and 3 months back, with the range before", () => {
  assert.deepEqual(rangeDays("week", today, "mon"), { start: "2026-12-14", prevStart: "2026-12-10", prevEnd: "2026-12-13" });
  assert.equal(rangeDays("4w", today, "mon").start, "2026-11-20");
  assert.equal(rangeDays("all", today, "mon").start, null);
});

test("responses: within 30 days; rates need 5 jobs; by resume, source, referral, level, timing", () => {
  const apps = fixture();
  assert.ok(responded(apps[0], S));
  assert.ok(!responded(apps[5], S)); // a rejection isn't a response
  const ref = responsesBy(apps, ctx, "all", "referral");
  const r = ref.find((g) => g.label === "Referred")!, c = ref.find((g) => g.label === "Cold")!;
  assert.deepEqual([r.n, r.yes], [5, 4]);
  assert.equal(r.rate, 0.8);
  assert.deepEqual([c.n, c.yes], [15, 2]);
  const small = responsesBy(apps.slice(0, 3), ctx, "all", "resume");
  assert.ok(small.every((g) => g.rate === null), "fewer than 5 jobs: no rate");
  const lvl = responsesBy(apps, ctx, "all", "level").map((g) => g.label).sort();
  assert.deepEqual(lvl, ["Mid level", "Senior"]);
  assert.ok(responsesBy(apps, ctx, "all", "timing").length >= 2);
  assert.equal(roleLevel("SDE 2"), "Mid level");
  assert.equal(roleLevel("Staff Engineer"), "Staff and lead");
});

test("funnel for a range: later steps count for earlier ones; share moving on", () => {
  const f = funnelIn(fixture(), ctx, "all");
  const by = Object.fromEntries(f.map((x) => [x.id, x]));
  assert.equal(by.applied.n, 20);
  assert.equal(by.screen.n, 6);
  assert.equal(by.interviewing.n, 1);
  assert.equal(by.applied.next, 6 / 20);
  const week = funnelIn(fixture(), ctx, "4w");
  assert.ok(week[0].n < 20 && week[0].prevN !== null);
});

test("pace grid: 12 weeks of days, by weekday", () => {
  const g = paceGrid(fixture(), today, "mon");
  assert.equal(g.weeks.length, 12);
  assert.equal(g.weeks.reduce((n, w) => n + w.total, 0), 20);
  assert.equal(g.byWeekday.reduce((a, b) => a + b, 0), 20);
  assert.equal(g.weeks.at(-1)!.start, "2026-12-14");
});

test("speed, pipeline, review suggestions, CSV", () => {
  const apps = fixture();
  const sp = speed(apps, ctx);
  assert.equal(sp.perState.find((x) => x.id === "applied")!.n, 20);
  assert.equal(sp.firstResponse, 6); // screens came 6 days after applying (rejections at 3 and 9 too)
  assert.ok(sp.aging[0].days >= sp.aging.at(-1)!.days);
  const pipe = pipeline(apps, S);
  assert.deepEqual(pipe.find((p) => p.id === "saved")!.ids, ["saved-1"]);
  const rv = weekReview(apps, ctx, "2026-12-07");
  assert.ok(rv.suggestions.length <= 3);
  assert.ok(rv.suggestions.some((x) => /Referred applications got 4 of 5/.test(x)), rv.suggestions.join(" | "));
  assert.ok(rv.suggestions.some((x) => /follow-up/.test(x)));
  // small samples: no rate-based suggestions
  const tiny = weekReview(apps.slice(0, 3), ctx, "2026-12-07");
  assert.ok(!tiny.suggestions.some((x) => /Referred|no responses|gets responses/.test(x)));
  const csv = eventsCsv(apps.slice(0, 2), S, (id) => (id === "base" ? "Base resume" : id));
  assert.match(csv.split("\n")[0], /^company,role,from,to,date,by/);
  assert.match(csv, /Acme,Senior Software Engineer,Not applied yet|Acme,Senior Software Engineer,Saved/);
});

test("interviews: pass rate by round kind, weak topics", () => {
  const a: Application = { id: "x1234567", company: "Acme", role: "SWE", stage: "", created: 0, updated: 0, rounds: [
    { id: "r1", at: "2026-12-01", kind: "coding", questions: ["LRU cache"], topics: ["skill:dsa.hashing"], selfRating: 2, outcome: "rejected" },
    { id: "r2", at: "2026-12-02", kind: "coding", questions: [], topics: ["skill:dsa.graphs"], selfRating: 4, outcome: "passed" },
    { id: "r3", at: "2026-12-03", kind: "system_design", questions: [], topics: ["skill:hld.caching", "skill:dsa.hashing"], selfRating: 1, outcome: "pending" },
  ] };
  const iv = interviews([a]);
  assert.equal(iv.total, 3);
  assert.deepEqual(iv.byKind.map((k) => [k.kind, k.n]), [["coding", 2], ["system_design", 1]]);
  assert.equal(iv.weak[0].topic, "skill:dsa.hashing");
  assert.equal(iv.weak[0].low, 2);
});

import { earlierRounds, matchTopics, mockKind, roundEvidence, topicIdsOf } from "./rounds.ts";
import { normCompany } from "./posting.ts";
test("debrief: topics from questions, evidence per topic, earlier rounds at the company", () => {
  const topics = [
    { key: "skill:dsa.graphs", title: "Graphs", area: "dsa" }, { key: "skill:dsa.hashing", title: "Hashing and hash maps", area: "dsa" },
    { key: "skill:hld.caching", title: "Caching", area: "hld" }, { key: "skill:dsa.dp", title: "Dynamic programming", area: "dsa" },
    { key: "skill:hld.rate-limiter", title: "Design a rate limiter", area: "hld" }, { key: "skill:craft.star", title: "Behavioural stories (STAR)", area: "craft" },
  ];
  assert.equal(matchTopics(["Implement an LRU cache"], topics)[0], "skill:hld.caching");
  assert.deepEqual(matchTopics(["Number of islands with BFS"], topics), ["skill:dsa.graphs"]);
  assert.ok(matchTopics(["Design a rate limiter for an API"], topics).includes("skill:hld.rate-limiter"));
  assert.ok(matchTopics(["Tell me about a time you disagreed with your manager"], topics).includes("skill:craft.star"));
  assert.deepEqual(matchTopics(["   "], topics), []);
  const job = { id: "job-1", company: "Acme", role: "SWE" };
  const ev = roundEvidence(job, { id: "r1", at: "2026-12-10", kind: "coding", questions: ["LRU cache"], topics: ["skill:dsa.hashing", "skill:hld.caching"], selfRating: 2, outcome: "pending" });
  assert.equal(ev.length, 2);
  assert.ok(ev.every((e) => e.outcome === 0 && e.weight === 2 && e.source === "interview" && /^[a-z]{2,20}$/.test(e.source) && e.ref === "job-1:r1"));
  assert.equal(roundEvidence(job, { id: "r2", at: "2026-12-10", kind: "coding", questions: [], topics: ["skill:dsa.graphs"], selfRating: 4, outcome: "pending" })[0].outcome, 1);
  assert.deepEqual(roundEvidence(job, { id: "r3", at: "2026-12-10", kind: "coding", questions: [], topics: ["x:y"], outcome: "pending" }), []);
  assert.equal(mockKind("system_design"), "hld");
  assert.deepEqual(topicIdsOf(["skill:dsa.graphs", "skill:hld.caching"]), ["graphs", "caching"]);
  const a: Application = { id: "a", company: "Google LLC", role: "SWE", stage: "", created: 0, updated: 0, rounds: [{ id: "r", at: "2026-11-01", kind: "coding", questions: ["q"], topics: [], outcome: "passed" }] };
  const b: Application = { id: "b", company: "google india", role: "SWE III", stage: "", created: 0, updated: 0 };
  assert.equal(earlierRounds([a, b], b, normCompany).length, 1);
});
