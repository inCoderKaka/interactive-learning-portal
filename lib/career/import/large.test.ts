// Large portfolio documents (read in parts, nothing dropped, right sections, no duplicates on re-import).
// The fixture is made up: the user's own portfolio stays out of the repo.
import { test } from "node:test";
import assert from "node:assert/strict";
import { chunkDoc } from "./chunk.ts";
import { contentUnits, keepUnplaced, uncovered } from "./coverage.ts";
import { readDocument } from "./pipeline.ts";
import { extractSystem, parseAiExtract } from "./extract.ts";
import { mapLinkedIn } from "./linkedin.ts";
import { applyPlan, foldCandidates, planImport, toggleLine } from "../merge.ts";
import { coreName, matchLine, orgCore, sameEntity, skillKey } from "../identity.ts";
import { defaultsFor } from "../config.ts";
import type { Candidate, Fact } from "../types.ts";

const cfg = defaultsFor("india");
const opts = { duplicateMatch: "normal" as const, conflict: "ask" as const, importReview: "every" as const };

const bullet = (n: number) => `- **Thing ${n} (2024):** Built the number ${n} service that moved ${n * 1000} records a day from merchants into the warehouse with retries and a dashboard.`;
const DOC = [
  "# Asha Rao",
  "**Software Engineer · Backend · AI systems**",
  "",
  "asha@example.com · +91 98765 43210 · Pune, India",
  "[LinkedIn](https://www.linkedin.com/in/asharao) · [Codeforces](https://codeforces.com/profile/asha) (1600 rating)",
  "",
  "## Summary",
  "",
  "Engineer with 5 years on data platforms. I like hard problems.",
  "",
  "## At a glance",
  "",
  "| | |",
  "|---|---|",
  "| **Scale** | 2 billion records a day · 10,000 merchants |",
  "",
  "## Experience",
  "",
  "### Acme Corp Pvt Ltd · Pune",
  "**Engineer → Senior Engineer** (promoted) · Jan 2020 – Present",
  "",
  "I work on a payments platform for merchants.",
  "",
  "#### Data pipelines",
  ...Array.from({ length: 20 }, (_, i) => bullet(i + 1)),
  "  - A sub-point under the last bullet with its own number 77.",
  "#### Reliability",
  ...Array.from({ length: 20 }, (_, i) => bullet(i + 21)),
  "",
  "## Projects",
  "",
  "| Project | What it is | Links |",
  "|---|---|---|",
  "| **Orbit: Job Tracker** | A tracker for job hunts | [Live](https://orbit.example.app) |",
  "",
  "### Orbit: Agentic Job-Search Platform",
  "*Python, FastAPI* · Jul 2026 – Present · [Code](https://github.com/asha/orbit)",
  "",
  "- Built 4 workflows with 25 steps.",
  "",
  "## Publications",
  "",
  "- **Edge Caching for Sensors.** Workshop paper, ACM, Nov 2021.",
  "",
  "## Languages & Interests",
  "",
  "**Languages:** English (native), Marathi (native)",
  "**Interests:** chess, cycling",
].join("\n");

test("a long role is read in parts, and every part knows which job its bullets belong to", () => {
  const parts = chunkDoc(DOC, 2500);
  assert.ok(parts.length >= 4, `expected several parts, got ${parts.length}`);
  for (const p of parts) assert.ok(!/^\s+-/.test(p.text), "a part never starts with a sub-bullet cut from its parent");
  const later = parts.filter((p) => p.text.includes("Thing 30"));
  assert.equal(later.length, 1);
  assert.ok(later[0].context.includes("### Acme Corp Pvt Ltd · Pune"));
  assert.ok(later[0].context.some((l) => l.includes("Engineer → Senior Engineer") && l.includes("Jan 2020")));
  assert.ok(!later[0].context.includes("#### Data pipelines") || later[0].text.includes("#### Reliability") === false, "a finished sibling heading is not in the trail");
  // every source line is in exactly one part
  assert.equal(parts.map((p) => p.text).join("\n").split("\n").filter(Boolean).length, DOC.split("\n").filter(Boolean).length);
});

test("a table is never cut, even when it is bigger than a part", () => {
  const rows = Array.from({ length: 80 }, (_, i) => `| Row ${i} | some value for row number ${i} |`);
  const md = ["## Data", "", "| A | B |", "|---|---|", ...rows, "", "After the table."].join("\n");
  const parts = chunkDoc(md, 1000);
  assert.equal(parts.filter((p) => p.text.includes("| Row 0 |")).length, 1);
  assert.ok(parts.find((p) => p.text.includes("| Row 0 |"))!.text.includes("| Row 79 |"));
});

test("coverage pieces: labels and table headers are structure; · parts, cells and sentences are content", () => {
  const units = contentUnits(DOC).map((u) => u.text);
  assert.ok(units.includes("Asha Rao"));
  assert.ok(units.includes("asha@example.com") && units.includes("Pune, India"));
  assert.ok(units.includes("Codeforces https://codeforces.com/profile/asha (1600 rating)"));
  assert.ok(units.includes("2 billion records a day") && units.includes("Scale"));
  assert.ok(units.includes("Engineer with 5 years on data platforms.") && units.includes("I like hard problems."));
  assert.ok(!units.includes("Experience") && !units.includes("Data pipelines"), "short section labels are structure");
  assert.ok(!units.includes("Project") && !units.includes("What it is"), "table header rows are structure");
  assert.ok(units.includes("Acme Corp Pvt Ltd") && units.includes("Jan 2020 – Present"));
});

/** A fake AI that copies every content line of a part into "other", except lines it is told to drop. */
function oracle(drop: RegExp, dropOnRecover: RegExp, calls: string[]) {
  return async (_system: string, user: string) => {
    calls.push(user);
    const recovering = user.startsWith("These lines");
    const body = recovering ? user.split("\n").filter((l) => l.startsWith("- ")).map((l) => l.slice(2)) : user.split("DOCUMENT:\n")[1].split("\n");
    const other = body.filter((l) => l.trim() && !(recovering ? dropOnRecover : drop).test(l)).map((text) => ({ heading: "", text }));
    return JSON.stringify({ other });
  };
}

test("the whole flow: parts, then the coverage check re-reads missed lines and keeps what is still missing", async () => {
  const calls: string[] = [];
  const progress: string[] = [];
  const r = await readDocument(DOC, { ...cfg, importPartChars: 2500 }, oracle(/Thing 7 |Edge Caching|chess/, /Thing 7 /, calls), { onProgress: (p) => progress.push(p.stage) });
  assert.equal(r.method, "ai");
  assert.ok(calls.filter((c) => c.startsWith("PART ")).length >= 4, "read in parts");
  assert.ok(calls.some((c) => c.startsWith("These lines")), "missed lines were sent back");
  assert.ok(progress.includes("reading") && progress.includes("checking") && progress.includes("recovering"));
  const kept = r.candidates.filter((c) => c.note === "unplaced");
  assert.equal(kept.length, 1);
  assert.match((kept[0].data as { text: string }).text, /Thing 7 \(2024\)/);
  assert.equal((kept[0].data as { heading: string }).heading, "Data pipelines");
  assert.ok(r.coverage && r.coverage.recovered >= 2 && r.coverage.kept >= 1);
  assert.equal(uncovered(contentUnits(DOC), r.candidates).length, 0, "nothing in the document is left out");
});

test("an answer that was cut off is read again in halves", async () => {
  const calls: string[] = [];
  const ask = async (s: string, user: string) => {
    calls.push(user);
    if (user.length > 2200) return '{"other":[{"heading":"","text":"cut off mid-answ'; // a reply that ran out of tokens
    return oracle(/$^/, /$^/, [])(s, user);
  };
  const r = await readDocument(DOC, { ...cfg, importPartChars: 4000, importCheck: "keep" }, ask);
  assert.ok(calls.length > chunkDoc(DOC, 4000).length, "big parts were split and read again");
  assert.equal(r.candidates.filter((c) => c.note === "unplaced").length, 0, "the halves covered everything");
});

test("without an AI the heading rules run and the check keeps whatever they missed", async () => {
  const r = await readDocument(DOC, cfg, null);
  assert.equal(r.method, "rules");
  assert.equal(uncovered(contentUnits(DOC), r.candidates).length, 0);
  assert.ok(r.candidates.some((c) => c.section === "publication"));
  assert.ok(r.candidates.some((c) => c.section === "language" && (c.data as { name: string }).name === "Marathi"));
  assert.ok(r.candidates.some((c) => c.section === "basics" && (c.data as { field: string }).field === "interests"));
});

test("the AI answer: every section of the new shape is read", () => {
  const c = parseAiExtract(JSON.stringify({
    basics: { name: "Asha Rao", openTo: "Backend roles · Pune or remote", interests: "chess, cycling", bogus: "x" },
    apply: { locations: "Pune, Remote" },
    experience: [{ org: "Acme Corp", role: "Engineer", start: "Jan 2020", end: "Present", location: "Pune", description: "Payments platform. (promoted)", bullets: ["Built it"], tech: ["Go"] }],
    projects: [{ name: "Orbit", url: "https://orbit.example.app", links: [{ label: "Code", url: "https://github.com/asha/orbit" }, "Report: https://r.example"], bullets: ["4 workflows"] }],
    education: [{ school: "NIT Pune", degree: "B.Tech", end: "2021", grade: "CGPA 8.1 / 10", location: "Pune" }],
    certifications: [{ name: "Deep Learning", issuer: "Coursera", grade: "98%" }],
    publications: [{ title: "Edge Caching for Sensors", venue: "ACM", date: "Nov 2021", authors: "With 2 co-authors" }],
    languages: [{ name: "English", level: "native" }, "Marathi"],
    achievements: ["Scale: 2 billion records a day", { text: "Rank 2 of 30" }],
    other: [{ heading: "Misc", text: "Something" }, "Loose line"],
  }));
  const by = (s: string) => c.filter((x) => x.section === s);
  assert.deepEqual(by("basics").map((x) => (x.data as { field: string }).field), ["name", "openTo", "interests"]);
  assert.equal(by("apply").length, 1);
  assert.equal((by("experience")[0].data as { description?: string }).description, "Payments platform. (promoted)");
  assert.deepEqual((by("project")[0].data as { links?: string[] }).links, ["Code: https://github.com/asha/orbit", "Report: https://r.example"]);
  assert.equal((by("education")[0].data as { location?: string }).location, "Pune");
  assert.equal((by("certification")[0].data as { grade?: string }).grade, "98%");
  assert.equal(by("publication").length, 1);
  assert.deepEqual(by("language").map((x) => (x.data as { name: string }).name), ["English", "Marathi"]);
  assert.equal(by("achievement").length, 2);
  assert.equal(by("other").length, 2);
  assert.throws(() => parseAiExtract('{"experience":[{"org":"Acme","bullets":["cut'), "a cut-off answer is an error, so the part is read again");
});

test("the user's own import instructions go after Ascent's rules", () => {
  assert.equal(extractSystem(""), extractSystem());
  assert.match(extractSystem("Treat Leadership as achievements"), /THE USER'S OWN INSTRUCTIONS[^]*Treat Leadership as achievements$/);
});

test("same real-world thing, named differently in another document", () => {
  const exp = (org: string, role: string, start: string) => ({ org, role, start, end: "Present", bullets: [], tech: [] });
  assert.equal(orgCore("Acme Corp India Pvt Ltd · Pune"), "acme");
  assert.ok(sameEntity("experience", exp("Acme Corp Pvt Ltd", "Engineer → Senior Engineer", "Jan 2020"), exp("Acme Corp", "Senior Engineer", "01/2020")));
  assert.ok(!sameEntity("experience", exp("Acme Corp", "Engineer", "Jan 2020"), exp("Acme Corp", "Senior Engineer", "Apr 2023")), "a later stint at the same company stays separate");
  assert.ok(!sameEntity("experience", exp("Acme Corp", "Engineer", "Jan 2020"), exp("Zenith Labs", "Engineer", "Jan 2020")));

  const proj = (name: string, url?: string) => ({ name, description: "", url, tech: [], bullets: [] });
  assert.equal(coreName("Tiny LM from Scratch: A Small Language Model, End to End"), "tiny lm from scratch");
  assert.ok(sameEntity("project", proj("Orbit: Job Tracker"), proj("Orbit: Agentic Job-Search Platform")));
  assert.ok(sameEntity("project", proj("edge-proxy"), proj("edge-proxy: Private, Metered Gateway")));
  assert.ok(!sameEntity("project", proj("Course project: Compiler"), proj("Course project: Raytracer")), "a generic shared prefix is not enough");

  const edu = (school: string, degree: string, end: string) => ({ school, degree, start: "", end });
  assert.ok(sameEntity("education", edu("National Institute of Technology (NIT) Nagpur", "B.Tech (Honours), ECE", "2021"), edu("NIT Nagpur", "Bachelor of Technology", "2021")));
  assert.ok(!sameEntity("education", edu("National Institute of Technology Nagpur", "B.Tech", "2021"), edu("City Public School, Civil Lines, Nagpur", "Class XII", "2017")));
  assert.ok(!sameEntity("education", edu("Model School, Nagpur", "Class X (ICSE)", "2015"), edu("City Public School, Nagpur", "Class XII (CBSE)", "2015")), "different levels never merge");

  assert.equal(skillKey("PostgreSQL (partitioning, replication)"), "postgresql");
  assert.ok(sameEntity("certification", { name: "Deep Learning (Specialization)", issuer: "DeepLearning.AI · Coursera" }, { name: "Deep Learning", issuer: "Coursera" }));
  assert.ok(sameEntity("language", { name: "English (native)" }, { name: "English", level: "native" }));
  assert.ok(sameEntity("link", { label: "GitHub", url: "https://github.com/Asha/" }, { label: "", url: "github.com/asha" }));
});

test("list lines: repeats skipped, a fuller line replaces the shorter one, rewording is flagged", () => {
  const have = ["Cut checkout errors from 4% to 0% through 15+ fixes.", "Led a team of 3."];
  assert.equal(matchLine(have, "**Cut checkout errors** from 4% to 0% through 15+ fixes").kind, "dup");
  assert.equal(matchLine(have, "Cut checkout errors from 4% to 0%").kind, "dup", "a shorter piece of a line you have");
  assert.deepEqual(matchLine(have, "Cut checkout errors from 4% to 0% through 15+ fixes, and cleared the retry queue."), { kind: "wider", of: have[0] });
  assert.equal(matchLine(have, "Reduced checkout errors from 4% to 0% via 15+ fixes.").kind, "near");
  assert.equal(matchLine(have, "Wrote the service's runbook.").kind, "new");
  assert.equal(matchLine(["PostgreSQL"], "postgres", true).kind, "dup");
});

test("one import mentioning a project twice (table row and own section) gives one project", () => {
  const f = foldCandidates([
    { section: "project", data: { name: "Orbit: Job Tracker", description: "A tracker for job hunts", url: "https://orbit.example.app", tech: [], bullets: ["900+ commits"] } },
    { section: "project", data: { name: "Orbit: Agentic Job-Search Platform", description: "Orbit brings a whole job search into one place.", url: "https://github.com/asha/orbit", tech: ["Python"], bullets: ["Built 4 workflows."] } },
  ] as Candidate[]);
  assert.equal(f.length, 1);
  const p = f[0].data as { name: string; description: string; url: string; links: string[]; bullets: string[]; tech: string[] };
  assert.equal(p.name, "Orbit: Agentic Job-Search Platform");
  assert.match(p.description, /A tracker for job hunts[^]*Orbit brings/);
  assert.equal(p.url, "https://orbit.example.app");
  assert.deepEqual(p.links, ["Link: https://github.com/asha/orbit"]);
  assert.deepEqual(p.bullets, ["900+ commits", "Built 4 workflows."]);
});

const MD_READ: Candidate[] = [
  { section: "basics", data: { field: "name", value: "Asha Rao" } },
  { section: "experience", data: { org: "Acme Corp Pvt Ltd", role: "Engineer → Senior Engineer", start: "Jan 2020", end: "Present", location: "Pune", description: "I work on a payments platform for merchants.", bullets: ["Thing 1 (2024): Built the number 1 service that moved 1000 records a day.", "Cut checkout errors from 4% to 0% through 15+ fixes.", "Led a team of 3 on search ranking."], tech: ["Java", "Kafka"] } },
  { section: "project", data: { name: "Orbit: Agentic Job-Search Platform", description: "Orbit brings a whole job search into one place.", url: "https://orbit.example.app", tech: ["Python"], bullets: ["Built 4 workflows with 25 steps."] } },
  { section: "education", data: { school: "National Institute of Technology (NIT) Pune", degree: "B.Tech (Honours)", field: "ECE", start: "2017", end: "2021", grade: "CGPA 8.1 / 10" } },
  { section: "skill", data: { name: "PostgreSQL (partitioning, replication)", category: "Data" } },
  { section: "achievement", data: { text: "Club lead: the club's drone project placed 2nd of 30 teams." } },
];
// The same person read from a PDF export of the same document: no markdown, shorter names, a few lines reworded.
const PDF_READ: Candidate[] = [
  { section: "basics", data: { field: "name", value: "Asha Rao" } },
  { section: "experience", data: { org: "Acme Corp", role: "Senior Engineer", start: "01/2020", end: "Present", bullets: ["Thing 1 (2024): Built the number 1 service that moved 1000 records a day", "Cut checkout errors from 4% to 0% through 15+ fixes, and cleared the retry queue.", "Led a team of three on search ranking work.", "Wrote the service's runbook."], tech: ["Java", "kafka", "Redis"] } },
  { section: "project", data: { name: "Orbit", description: "Orbit brings a whole job search into one place.", tech: ["Python"], bullets: ["Built 4 workflows with 25 steps"] } },
  { section: "education", data: { school: "NIT Pune", degree: "Bachelor of Technology", start: "2017", end: "2021" } },
  { section: "skill", data: { name: "PostgreSQL" } },
  { section: "achievement", data: { text: "Club lead: the club's drone project placed 2nd of 30 teams" } },
];

test("re-importing the same details from another format merges instead of duplicating", () => {
  const first = applyPlan(planImport([], MD_READ, opts), { source: "resume", sourceRef: "r1", sourceLabel: "portfolio.md", now: 1 });
  assert.equal(first.length, MD_READ.length);

  const plan = planImport(first, PDF_READ, opts);
  assert.equal(plan.filter((i) => i.kind === "new").length, 0, "nothing is added twice");
  const kinds = Object.fromEntries(plan.map((i) => [i.section, i.kind]));
  assert.deepEqual(kinds, { basics: "same", experience: "enrich", project: "same", education: "same", skill: "same", achievement: "same" });

  const exp = plan.find((i) => i.section === "experience")!;
  const lines = exp.added.find((g) => g.field === "bullets")!.items;
  assert.deepEqual(lines.map((l) => [l.accept, !!l.replaces, !!l.similar]), [[true, true, false], [false, false, true], [true, false, false]],
    "fuller line replaces, reworded line starts unticked, new line is added");
  assert.deepEqual(exp.added.find((g) => g.field === "tech")!.items.map((l) => l.text), ["Redis"], "tech compared by name");

  const saved = applyPlan(plan, { source: "resume", sourceRef: "r2", sourceLabel: "portfolio.pdf", now: 2 });
  const merged = saved.find((f) => f.status === "active" && f.section === "experience")!.data as { bullets: string[]; org: string };
  assert.equal(merged.org, "Acme Corp Pvt Ltd", "your names are kept");
  assert.deepEqual(merged.bullets, [
    "Thing 1 (2024): Built the number 1 service that moved 1000 records a day.",
    "Cut checkout errors from 4% to 0% through 15+ fixes, and cleared the retry queue.",
    "Led a team of 3 on search ranking.",
    "Wrote the service's runbook.",
  ]);

  // ticking the reworded line adds it too
  const ticked = toggleLine(exp, "bullets", 1, true);
  assert.equal((ticked.merged as { bullets: string[] }).bullets.length, 5);

  // importing the first document again changes nothing
  const all: Fact[] = [...first.filter((f) => !saved.some((x) => x.id === f.id)), ...saved];
  const again = planImport(all, MD_READ, opts);
  assert.equal(again.filter((i) => i.kind === "new").length, 0);
  assert.equal(applyPlan(again, { source: "resume", sourceRef: "r3", sourceLabel: "portfolio.md", now: 3 }).length, 0, "nothing to save");
});

test("a fuller version of an achievement replaces yours; a reworded new one starts unticked", () => {
  const have = applyPlan(planImport([], [{ section: "achievement", data: { text: "Placed 3rd of 40 at the Campus Robotics Cup 2018." } }], opts), { source: "paste", sourceRef: "a", sourceLabel: "x" });
  const wider = planImport(have, [{ section: "achievement", data: { text: "Placed 3rd of 40 at the Campus Robotics Cup 2018, building the robot's sensor board." } }], opts)[0];
  assert.equal(wider.kind, "conflict");
  assert.equal(wider.resolution, "replace");
  const reworded = planImport(have, [{ section: "achievement", data: { text: "Our team came 3rd out of 40 at the Campus Robotics Cup in 2018." } }], opts)[0];
  assert.equal(reworded.kind, "new");
  assert.equal(reworded.accept, false);
  assert.ok(reworded.similar);
});

test("lines still missing become Other details under their heading", () => {
  const kept = keepUnplaced([{ line: 9, text: "a", path: "Experience › Acme" }, { line: 9, text: "b", path: "Experience › Acme" }, { line: 12, text: "c", path: "" }]);
  assert.deepEqual(kept.map((k) => k.data), [{ heading: "Acme", text: "a · b" }, { heading: "Imported", text: "c" }]);
  assert.ok(kept.every((k) => k.note === "unplaced"));
});

test("LinkedIn export: spoken languages and publications land in their own sections", () => {
  const c = mapLinkedIn({
    "languages.csv": [{ name: "Marathi", proficiency: "Full professional proficiency" }],
    "publications.csv": [{ name: "Edge Caching for Sensors", publisher: "ACM", "published on": "Nov 2021", url: "https://dl.acm.org/x", description: "Workshop paper" }],
  });
  assert.deepEqual(c.map((x) => x.section), ["language", "publication"]);
  assert.equal((c[0].data as { level?: string }).level, "Full professional proficiency");
  assert.equal((c[1].data as { venue?: string }).venue, "ACM");
});
