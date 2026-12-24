import { test } from "node:test";
import assert from "node:assert/strict";
import type { Fact } from "../career/types.ts";
import { applyTidy, planTidy, undoTidy } from "../career/consolidate.ts";
import { newestFirst } from "../career/order.ts";
import { readTidy, tidyInput } from "../career/tidy.ts";
import { clip, LIMITS, seedFromFacts } from "./curate.ts";
import { asText, curate, oneEach, shortLabel } from "./curator.ts";
import { profileUpdates } from "./model.ts";

let n = 0; const f = (section: Fact["section"], data: unknown, extra: Partial<Fact> = {}): Fact => ({ id: `f${++n}`, section, key: "k", data: data as never, source: "resume", status: "active", created: n, updated: n, ...extra });
const job = (org: string, role: string, start: string, end: string, bullets: string[], tech: string[] = []) => f("experience", { org, role, start, end, bullets, tech });
// one made-up person, read from a resume, a profile page and a long document
const MANY = Array.from({ length: 60 }, (_, i) => `Built internal tool number ${i + 1} for the ${["billing", "search", "maps", "ads"][i % 4]} team over several weeks.`);
const FACTS: Fact[] = [
  f("basics", { field: "name", value: "Mira Sen" }), f("basics", { field: "headline", value: "SDE 2 @ Acme, ex Globex (Full stack, DSA)" }),
  f("basics", { field: "summary", value: "I am Mira Sen, currently working as SDE 2 at Acme. I build the pipelines that carry 40 million parcels a day. I like systems that are quiet at night." }),
  job("Globex", "Engineer", "Jan 2019", "Mar 2021", ["Cut page load by 80% from 5 s to 1 s by caching at the edge."]),
  job("Acme India Pvt Ltd", "Software Engineer 2 (Full Stack)", "April 2021", "Present", ["Reduced API response times by 98% (45s to 0.5s) with Redis caching."], ["Go"]),
  job("Acme", "Software Engineer 2", "Apr 2021", "Present", ["Reduced API response times by 98% from 45s to 0.5s by fixing an N+1 query and adding Redis.", "Streams 40 million parcels daily from 900 depots to one dashboard with Kafka.", ...MANY], ["Go", "Kafka", "Redis"]),
  job("Drama Club", "Volunteer", "2017", "2018", ["Sold tickets."]),
  ...["Go", "Kafka", "Apache Kafka", "Redis", "JIRA", "Agile Development", "PostgreSQL"].map((name) => f("skill", { name, category: "Backend" })), ...Array.from({ length: 80 }, (_, i) => f("skill", { name: `Obscure${i}`, category: "Tools" })),
  f("project", { name: "Orbit: Job Search Helper", description: "Finds jobs and explains the match.", url: "https://orbit.example.com/app", tech: ["Go", "Redis"], bullets: ["Handles 12k searches a week.", "Built the ranking in Go."] }),
  f("link", { label: "Internship certificate", url: "https://drive.google.com/file/d/abc/view" }), f("link", { label: "GitHub", url: "github.com/mira" }),
];
const active = (fs: Fact[]) => fs.filter((x) => x.status === "active"), after = (all: Fact[], rows: Fact[]) => { const m = new Map(all.map((x) => [x.id, x])); rows.forEach((r) => m.set(r.id, r)); return [...m.values()]; };

test("tidy: one job read from two documents becomes one, empty skills go, and undo brings back every row", () => {
  const done = after(FACTS, applyTidy(planTidy(FACTS), "tidy:1")), jobs = active(done).filter((x) => x.section === "experience").sort((a, b) => newestFirst(a.data as object, b.data as object)).map((x) => (x.data as { org: string }).org);
  assert.equal(jobs.length, 3); assert.match(jobs[0], /Acme/); assert.deepEqual(jobs.slice(1), ["Globex", "Drama Club"]);
  const skills = active(done).filter((x) => x.section === "skill").map((x) => (x.data as { name: string }).name);
  assert.equal(skills.filter((s) => /kafka/i.test(s)).length, 1); assert.ok(!skills.includes("JIRA") && !skills.includes("Agile Development"));
  const back = new Map(after(done, undoTidy(done, "tidy:1")).map((x) => [x.id, x])); assert.ok(FACTS.every((x) => back.get(x.id)!.status === "active"));
  assert.equal(planTidy(done).groups.length, 0, "tidying twice changes nothing");
});
test("a long record becomes a short page, newest job first, and what was left out is not offered back as new", () => {
  const c = seedFromFacts(FACTS), at = (k: string) => c.sections.find((s) => s.kind === k)!;
  assert.deepEqual(at("experience").items.map((i) => i.subtitle), ["Acme", "Globex"]); assert.ok(at("experience").items[0].bullets.length <= LIMITS.bulletsNow);
  const skills = [...at("skills").items, ...at("skills").subsections.flatMap((g) => g.items)]; assert.ok(skills.length <= LIMITS.skills); assert.ok(["Go", "Redis", "PostgreSQL"].every((n) => skills.some((s) => s.title === n)), "what the work proves comes first"); assert.ok(skills.filter((s) => /obscure/i.test(s.title)).length <= 5, "a long list of unproven names is cut");
  assert.equal(c.headline, "Software Engineer 2 at Acme"); assert.deepEqual(c.socials.map((s) => s.label), ["GitHub"]); assert.equal(at("projects").items[0].title, "Orbit"); assert.ok(asText(c).length < 3000);
  assert.deepEqual(profileUpdates(c, FACTS), { updates: [], added: [] });
  const more = [...FACTS, f("project", { name: "New thing", description: "Made later.", tech: [], bullets: [] })]; assert.equal(profileUpdates(c, more).added.length, 1);
});
test("clip ends on a whole thought, with no bracket left open", () => { const t = clip("Built a portal where users check results (React and CSS for the front, Java behind it) and more words follow here", 70); assert.ok(!t.includes("(") || t.includes(")")); assert.ok(t.length <= 71); });
test("AI tidy: only known ids count, sections never mix, and a job is never dropped or gutted", () => {
  const { ids } = tidyInput(FACTS), big = FACTS[5], t = readTidy(JSON.stringify({ merge: [["e2", "e3"], ["e1", "s1"], ["s2", "s99"]], lines: [{ id: "e3", same: [[1, ...Array.from({ length: 59 }, (_, i) => i + 2)]] }], drop: [{ id: "e1" }, { id: "s8", why: "unknown tool" }, { id: "zz" }] }), ids);
  assert.equal(t.groups.length, 1); assert.equal(t.groups[0].from.length, 2); assert.ok((t.groups[0].into as { bullets: string[] }).bullets.length >= (big.data as { bullets: string[] }).bullets.length); assert.equal(t.drops.length, 0, "a tool the model does not know is still a skill");
});
test("AI writer: invented numbers are refused, the judge asks for a second go, and the better version wins", async () => {
  const seen: string[] = []; let judged = 0;
  const draft = (pitch: string, point: string, user: string) => JSON.stringify({ role: "Software Engineer", pitch, about: "I like systems that are quiet at night.", jobs: [{ id: user.match(/(e\d+) \[experience\] Globex/)![1], line: "Edge caching for shops.", points: [] }, { id: user.match(/(e\d+) \[experience\] Acme/)![1], line: "Parcel tracking for 900 depots.", points: [point] }], projects: [{ id: "p1", name: "Orbit", line: "Finds jobs and explains the match.", points: [] }], skills: [{ group: "Backend", names: ["Go", "Kafka", "Rust"] }], wins: [], certs: [] });
  const r = await curate(FACTS, async (task, _s, user) => { seen.push(task); if (task === "portfolio.judge") return JSON.stringify({ score: judged++ ? 92 : 60, fixes: ["Say what you build."] }); if (user.includes("WHAT TO FIX")) assert.match(user, /777/); return user.includes("WHAT TO FIX") ? draft("I build pipelines that carry 40 million parcels a day.", "Cut API response times by 98%.", user) : draft("I serve 777 million people.", "Won 555 awards.", user); });
  assert.deepEqual(seen, ["portfolio.curate", "portfolio.judge", "portfolio.curate", "portfolio.judge"]); assert.equal(r.score, 92);
  const t = asText(r.content); assert.ok(!/777|555|Rust/.test(t)); assert.match(t, /40 million/); assert.deepEqual(r.content.sections.find((s) => s.kind === "experience")!.items.map((i) => i.subtitle), ["Acme", "Globex"]);
});

test("tags come once and a number's label keeps whole words", () => {
  assert.deepEqual(oneEach(["JavaScript", "Next.js", "Javascript", "Next.js 16", "OpenAPI", "OpenAPI 3.1", "C", "C++"]), ["JavaScript", "Next.js", "OpenAPI", "C", "C++"]);
  assert.deepEqual(oneEach(["React", "ReactJs", "IoT", "Internet of Things", "Tailwind CSS", "Tailwind 4", "Next.js", "Node.js", "CSS", "JavaScript"]), ["React", "IoT", "Tailwind CSS", "Next.js", "Node.js", "CSS", "JavaScript"]);
  assert.equal(shortLabel("Microservices architected and owned"), "microservices architected");
  assert.equal(shortLabel("API response time reduction"), "API response time reduction");
});

test("AI tidy never loses a number, a real skill or a link that is kept nowhere else", () => {
  const facts = [
    f("experience", { org: "Umbrella", role: "Engineer", start: "2021", end: "2023", tech: [], bullets: ["Cut the dashboard page load from 30 s to 1 s.", "Made the dashboard page load fast.", "Cut the dashboard page load from 30 s to 1 s for 400 people."] }),
    f("achievement", { text: "Dashboard page load from 30 s to 1 s" }), f("achievement", { text: "Inactive devices 25% to 10%, 1,000 systems onboarded" }),
    f("skill", { name: "Git" }), f("skill", { name: "JIRA" }), f("skill", { name: "OAuth 2.0" }), f("skill", { name: "OAuth2 (Keycloak)" }), f("link", { label: "Proof", url: "https://files.example.com/a" }),
  ];
  const { ids } = tidyInput(facts), t = readTidy(JSON.stringify({ merge: [["s3", "s4"]], lines: [{ id: "e1", same: [[0, 1, 2]] }], drop: ["a1", "a2", "s1", "s2", "l1"].map((id) => ({ id })) }), ids);
  assert.deepEqual(t.drops.map((d) => (d.fact.data as { text?: string; name?: string }).text ?? (d.fact.data as { name: string }).name), ["Dashboard page load from 30 s to 1 s", "JIRA"]);
  assert.equal(t.groups.length, 1); assert.deepEqual((t.groups[0].into as { bullets: string[] }).bullets.map((b) => /400/.test(b)), [false, true]);
});
