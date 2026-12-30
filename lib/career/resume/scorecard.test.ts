import { test } from "node:test";
import assert from "node:assert/strict";
import { anchors, fieldsOf, refKey, type Run } from "./anchor.ts";
import { buildFromFacts, studyLevel, type ResumeContent } from "./model.ts";
import { hasNumber, isBasicCert, ours, pageLimit, scorecard, startsWithVerb, unshownSkills, type Look } from "./scorecard.ts";
import { alike, best, bringIn, gone, headerLinks, leftOut, mend, pick, trim, withSkills } from "./select.ts";
import { fit } from "./fit.ts";
import type { Fact } from "../types.ts";

let n = 0;
const f = (section: string, data: unknown): Fact => ({ id: `f${n}`, section, key: "", data, source: "user", status: "active", created: n++, updated: 0 } as never);
const job = (org: string, start: string, end: string, bullets: string[], more = {}) => f("experience", { org, role: "Engineer", start, end, bullets, tech: [], type: "Full-time", ...more });
const good = ["Cut checkout time by 40% by moving fraud checks to a queue", "Built a ledger that settles 2M payments a day with Go and Kafka", "Led four engineers through a move to Kubernetes with no downtime"];
const base = () => [f("basics", { field: "name", value: "Asha Rao" }), f("basics", { field: "email", value: "asha@example.com" }), f("basics", { field: "phone", value: "+91 98765 43210" }), f("link", { label: "in", url: "linkedin.com/in/asha" }),
  job("Newco", "Jun 2022", "Present", good), job("Oldco", "Jan 2019", "May 2022", good.map((g) => g.replace("Cut", "Lowered").replace("Built", "Wrote").replace("Led", "Guided") + " at Oldco")), f("skill", { name: "Go", category: "Languages" }), f("skill", { name: "Kafka", category: "Data" }), f("education", { school: "NIT", degree: "B.Tech", start: "2015", end: "2019" })];
const look = (o: Partial<Look> = {}): Look => ({ pages: 1, filled: 0.9, anchors: [], ats: [], ...o });
const ids = (c: ResumeContent, l = look(), years = 5) => scorecard(c, l, { limit: 1, years }).findings.map((x) => x.id);

test("numbers that measure count; years, versions and names with digits don't", () => {
  for (const t of ["Cut latency by 40%", "Served 2M users", "Halved the bill", "Led four engineers", "Kept p99 under 200 ms"]) assert.ok(hasNumber(t), t);
  for (const t of ["Moved files to S3 in 2023", "Upgraded Java 17 and Python 3.11", "Built a B2B portal", "Improved the login page"]) assert.ok(!hasNumber(t), t);
});
test("what a point starts with", () => {
  for (const t of ["Built X", "Successfully migrated Y", "Re-architected Z", "Lead the team"]) assert.ok(startsWithVerb(t), t);
  for (const t of ["Responsible for X", "The team shipped Y", "Working on Z"]) assert.ok(!startsWithVerb(t), t);
  assert.ok(isBasicCert("Introduction to Python") && isBasicCert("Python for Everyone") && !isBasicCert("AWS Solutions Architect Professional"));
});
test("a sound resume has nothing of ours to fix, and the page limit follows experience", () => {
  const c = pick(base(), { years: 5, limit: 1 });
  assert.deepEqual(ours(scorecard(c, look(), { limit: 1, years: 5 })), []);
  assert.equal(pageLimit(1, 4), 1); assert.equal(pageLimit(1, 11), 2); assert.equal(pageLimit(2, 3), 2);
});
test("each rule speaks up about its own problem, once", () => {
  const l = base(); (l[4].data as { type?: string }).type = ""; (l[5].data as { end: string }).end = "";
  l.push(f("certification", { name: "Introduction to Python" }));
  const c = buildFromFacts(l); c.header.links = []; c.header.phone = "";
  c.sections.find((s) => s.kind === "experience")!.items.reverse();
  c.sections.reverse();
  const got = ids(c, look({ pages: 7 }));
  for (const id of ["length", "type", "dates", "basic-certs", "sections", "contact", "linkedin", "newest"]) assert.ok(got.includes(id as never), `${id} in ${got}`);
  assert.equal(new Set(got).size, got.length);
  assert.ok(ids(buildFromFacts([...base(), f("basics", { field: "summary", value: "Passionate engineer seeking a challenging role" })])).includes("opening") === false, "a hidden summary is not judged");
});
test("numbers are asked for only as often as it takes, newest first", () => {
  const l = base(); l[4] = job("Newco", "Jun 2022", "Present", ["Built the login page using React", "Improved search with a better index", "Cut costs by 30% by resizing"]); l[5] = job("Oldco", "2019", "2022", ["Wrote tests for the API with Jest", "Fixed bugs in the cart by tracing calls"]);
  const x = scorecard(buildFromFacts(l), look(), { limit: 1, years: 5 }).findings.find((y) => y.id === "numbers")!;
  assert.equal(x.refs.length, 2); assert.equal(x.ask?.kind, "number"); assert.deepEqual(x.refs.map((r) => (r as { i: number }).i), [0, 1]);
});

const runs = (lines: string[]): Run[] => lines.map((text, i) => ({ page: 0, x: 40, y: 50 + i * 14, w: text.length * 5, size: 10, text }));
test("every printed line is traced to its field, over line breaks, joined letters and repeats", () => {
  const c = buildFromFacts([f("basics", { field: "name", value: "Asha Rao" }), job("Newco", "Jun 2022", "Present", ["Cut the office bill by 40% by moving work to a queue", "Built Newco"]), job("Newco", "Jan 2019", "May 2022", ["Built Newco"])]);
  const a = anchors(runs(["ASHA RAO", "Experience", "Engineer", "Jun 2022 – Present", "Newco", "Full-time", "• Cut the oﬃce bill by 40% by mov-", "ing work to a queue", "• Built Newco", "Engineer", "Jan 2019 – May 2022", "Newco", "Full-time", "• Built Newco"]), fieldsOf(c));
  assert.equal(a.length, fieldsOf(c).length);
  const [one, two] = c.sections[0].items, get = (iid: string, k: string) => a.find((x) => x.key === `i.${iid}.${k}`)!;
  assert.equal(get(one.id, "bullet0").boxes.length, 2); assert.equal(get(one.id, "bullet0").boxes[1].text, "ing work to a queue");
  assert.equal(get(one.id, "bullet1").boxes[0].y, 50 + 8 * 14); assert.equal(get(two.id, "bullet0").boxes[0].y, 50 + 13 * 14);
  assert.equal(get(two.id, "org").boxes[0].y, 50 + 11 * 14);
  assert.equal(refKey(a[0].ref), "h.name");
});
test("a last line of one or two words is found where it is printed", () => {
  const c = buildFromFacts([job("Newco", "Jun 2022", "Present", ["Cut the bill by 40% by moving work to a queue"])]);
  const a = anchors(runs(["Experience", "Engineer", "Newco", "Cut the bill by 40% by moving work to a", "queue"]), fieldsOf(c));
  const x = scorecard(c, look({ anchors: a }), { limit: 1, years: 5 }).findings.find((y) => y.id === "short-line");
  assert.equal(x?.refs.length, 1);
});

test("the strongest points stay, no story twice", () => {
  assert.ok(alike("Cut checkout latency by 40% with a queue", "Cut checkout latency by 40% using a Kafka queue"));
  assert.deepEqual(best(["Helped the team", "Cut cost by 30% by resizing", "Built search for 2M users with Elastic"], 2), ["Cut cost by 30% by resizing", "Built search for 2M users with Elastic"]);
  assert.deepEqual(headerLinks([{ url: "blog.dev" }, { url: "github.com/a/repo" }, { url: "github.com/a" }, { url: "https://www.linkedin.com/in/a" }, { url: "linkedin.com/in/a/" }]).map((l) => l.url), ["https://www.linkedin.com/in/a", "github.com/a", "blog.dev"]);
});
const many = () => [...base(), ...Array.from({ length: 14 }, (_, i) => f("project", { name: `Project ${i}`, description: `Tool number ${i}`, url: `x.dev/${i}`, bullets: [`Built part ${i} for ${i}00 users with tool${i}`, `Wrote thing${i} handling ${i}k rows by batch${i}`], tech: ["Go"], stars: i })), ...Array.from({ length: 60 }, (_, i) => f("skill", { name: `Skill${i}`, category: `G${i % 7}` })), f("certification", { name: "Introduction to Data Science" })];
/** pretends 30 lines fit on a page */
const print = async (c: ResumeContent) => { const lines = c.sections.filter((s) => !s.hidden).reduce((t, s) => t + 2 + (s.kind === "skill" ? Math.ceil(s.items.length / 8) : s.items.reduce((m, i) => m + 2 + ((i.data as { bullets?: string[] }).bullets?.length ?? 0), 0)), 4); return { pages: Math.ceil(lines / 30), filled: (lines % 30 || 30) / 30 }; };
test("a long history is cut to its page, and what was left out can come back", async () => {
  const facts = many(), r = await fit(pick(facts, { years: 5, limit: 1 }), print, { limit: 1, years: 5, facts });
  assert.equal(r.printed.pages, 1); assert.ok(r.printed.filled > 0.7, String(r.printed.filled));
  const orgs = r.content.sections.find((s) => s.kind === "experience")!.items.map((i) => (i.data as { org: string }).org); assert.deepEqual(orgs, ["Newco", "Oldco"]);
  assert.ok(!JSON.stringify(r.content).includes("Introduction to Data Science"));
  const out = leftOut(facts, r.content), p = out.find((x) => x.kind === "project")!; assert.ok(p);
  const back = bringIn(r.content, facts, p, 5); assert.ok(JSON.stringify(back).includes(p.text)); assert.ok(!leftOut(facts, back).some((x) => x.id === p.id));
});
test("things that must be on it survive the cutting, and cutting ends", async () => {
  const facts = many(), must = facts.filter((x) => x.section === "project").slice(0, 1).map((x) => x.id), r = await fit(pick(facts, { years: 5, limit: 1, must }), print, { limit: 1, years: 5, facts, must });
  assert.ok(JSON.stringify(r.content).includes("Project 0")); assert.equal(r.printed.pages, 1);
  let c: ResumeContent | null = pick(facts, { years: 5, limit: 1 }), k = 0; while (c && k < 200) { c = trim(c); k++; } assert.ok(k < 200);
});
test("picked by hand means only what was picked", () => { const facts = many(), only = [facts[4].id, facts.find((x) => x.section === "project")!.id], c = pick(facts, { years: 5, limit: 1, only }); assert.equal(c.sections.find((s) => s.kind === "experience")!.items.length, 1); assert.equal(c.sections.find((s) => s.kind === "project")!.items.length, 1); });

test("an AI line may only use the person's own numbers and tools, and must not read worse", async () => {
  const { honest, takeWords, linesOf, readWords } = await import("./words.ts");
  const old = "Worked on the payments service to make it faster using Go", proof = "Cut payment time by 38% | Tech: Go, Kafka";
  assert.ok(honest(old, "Cut payment time by 38% by rewriting the service in Go", proof));
  assert.ok(!honest(old, "Cut payment time by 45% by rewriting the service in Go", proof)); assert.ok(!honest(old, "Cut payment time by moving to Kubernetes", proof)); assert.ok(!honest(old, "Doubled payment speed with Go", proof));
  const c = buildFromFacts([job("Newco", "Jun 2022", "Present", [old, "Cut cost by 30% by resizing"])]), ls = linesOf(c); assert.equal(ls.length, 2);
  const r = takeWords(c, [{ ...ls[0], text: "Cut payment time by 38% by rewriting the service in Go" }, { ...ls[1], text: "Reduced the cost by resizing the machines we ran" }, { id: "nope#0", at: "", text: "Built a thing that nobody asked for with Go" }], proof);
  assert.equal(r.changed, 1); assert.deepEqual(linesOf(r.content).map((l) => l.text), ["Cut payment time by 38% by rewriting the service in Go", "Cut cost by 30% by resizing"]);
  assert.equal(readWords('```json\n{"lines":[{"id":"a#0","text":"• Built it — fast"},{"id":3}]}\n```')[0].text, "Built it, fast"); assert.throws(() => readWords("sorry"));
});
test("fixes that need no new words", () => {
  const l = base(); l.push(f("certification", { name: "Introduction to Python" }), f("basics", { field: "summary", value: "x" })); const c = buildFromFacts(l); c.sections.reverse(); c.sections.find((s) => s.kind === "experience")!.items.reverse(); c.style.size = 9;
  let x = c; for (const id of ["small", "basic-certs", "newest", "sections"]) { const g = scorecard(x, look(), { limit: 1, years: 5 }).findings.find((y) => y.id === id)!; assert.ok(g, id); x = mend(x, g, 5)!; assert.ok(!ids(x).includes(id as never), id); }
  assert.equal(mend(x, { id: "numbers", refs: [] }, 5), null);
});
test("what is added by hand stays when room is made for it", async () => {
  const facts = many(), r = await fit(pick(facts, { years: 5, limit: 1 }), print, { limit: 1, years: 5, facts }), x = leftOut(facts, r.content).filter((y) => y.kind === "bullet").at(-1); if (!x) return;
  const added = bringIn(r.content, facts, x, 5), back = await fit(added, print, { limit: 1, years: 5, facts, held: [x.text], fill: false }); assert.ok(JSON.stringify(back.content).includes(x.text)); assert.equal(back.printed.pages, 1); assert.ok(gone(added, back.content).length > 0);
});
test("editing a printed field changes that field and nothing else", async () => {
  const { getField, setField, addPoint } = await import("./edit.ts"), c = buildFromFacts(base()), fields = fieldsOf(c);
  for (const x of fields) { const now = getField(c, x.ref); assert.ok(now, refKey(x.ref)); assert.deepEqual(setField(c, x.ref, now), c, refKey(x.ref)); }
  const e = c.sections.find((s) => s.kind === "experience")!, r = { k: "item", sid: e.id, iid: e.items[0].id, kind: "experience", f: "bullet", i: 1 } as const;
  assert.equal((setField(c, r, "").sections[0].items[0].data as { bullets: string[] }).bullets.length, 2); assert.equal((addPoint(c, r, "New one").sections[0].items[0].data as { bullets: string[] }).bullets.length, 4);
  assert.equal((setField(c, { ...r, f: "dates" }, "Jan 2020 – Present").sections[0].items[0].data as { start: string; end: string }).end, "Present");
  const sk = c.sections.find((s) => s.kind === "skill")!; assert.equal(setField(c, { k: "item", sid: sk.id, iid: sk.items[0].id, kind: "skill", f: "name" }, "").sections.find((s) => s.kind === "skill")!.items.length, 1);
});
test("the degree is on the page however the details were typed in, and school marks give way to it", () => {
  const l = [...base().filter((x) => x.section !== "education"), f("education", { school: "Hill Public School", degree: "Pure Science with Computer", field: "Physics, Chemistry", start: "2015", end: "2017" }), f("education", { school: "Lake Model School", degree: "Class X (ICSE)", start: "", end: "2015" }), f("education", { school: "National Institute of Technology", degree: "Bachelor of Technology", start: "Aug 2017", end: "Jul 2021" })];
  const schools = (years: number) => pick(l, { years, limit: 1 }).sections.find((s) => s.kind === "education")!.items.map((i) => (i.data as { school: string }).school);
  assert.deepEqual(schools(5), ["National Institute of Technology"]); assert.deepEqual(schools(0), ["National Institute of Technology", "Hill Public School"]);
  let c: ResumeContent | null = pick(l, { years: 0, limit: 1 }); for (let k = 0; k < 60 && c; k++) { const e = c.sections.find((s) => s.kind === "education")!; assert.match(JSON.stringify(e), /Bachelor/); c = trim(c); }
  const lev = (degree: string, school = "X University") => studyLevel({ degree, school, start: "", end: "" });
  assert.deepEqual(["PhD", "M.Tech", "MBA", "B.E.", "B.Tech", "BSc", "Diploma in CS", "Class XII", "12th"].map((d) => lev(d)), [4, 3, 3, 2, 2, 2, 1, 0, 0]); assert.equal(lev("Computing", "School of Computing, Leeds University"), 1);
});
test("skills: what the job asks for and what the work shows stay to the end; Apache Kafka is shown by Kafka", async () => {
  const names = ["HTML", "Arduino", "Merkle-tree ledgers", "LLM evaluation", "Docker", "Dash", "Fuzzing", "LLM API integration and rate limiting", "Jenkins", "Java", "Postman", "Figma", "LLM applications", "Jira", "Trello", "Redis", "Notion", "PostgreSQL", "Apache Kafka", "Kubernetes", "Go", "AWS"];
  const l = [...base().filter((x) => x.section !== "skill"), ...names.map((name) => f("skill", { name, category: "Tools" }))], kws = ["Java", "Redis", "PostgreSQL", "Kafka", "Docker", "Kubernetes", "AWS", "LLM"].map((term) => ({ term, aliases: [], importance: "must" }) as never);
  const on = (c: ResumeContent) => c.sections.filter((s) => s.kind === "skill").flatMap((s) => s.items.map((i) => (i.data as { name: string }).name));
  assert.ok(!unshownSkills(pick(l, { years: 5, limit: 1, kws })).some((u) => (u.item.data as { name: string }).name === "Apache Kafka"));
  let c = pick(l, { years: 5, limit: 1, kws }); for (let k = 0; k < 40; k++) { const t = trim(c, kws); if (!t) break; c = t; }
  for (const s of ["Java", "Redis", "PostgreSQL", "Apache Kafka", "Docker", "Kubernetes", "AWS", "LLM evaluation"]) assert.ok(on(c).includes(s), `${s} in ${on(c)}`);
  for (const s of ["LLM applications", "Arduino", "Trello"]) assert.ok(!on(c).includes(s), s); // one skill answers LLM; nothing pads the list
  c.sections.find((s) => s.kind === "skill")!.items.splice(2); assert.ok(on(withSkills(c, l, kws)).includes("Kubernetes"));
});
test("a number can't move from one job to another", async () => {
  const { takeWords, linesOf } = await import("./words.ts"); const l = base(), c = pick(l, { years: 5, limit: 1 }), at = linesOf(c).find((x) => /queue/.test(x.text) && /Oldco/.test(x.at))!;
  const say = (id?: string) => JSON.stringify(l.find((x) => x.id === id)?.data ?? "");
  assert.equal(takeWords(c, [{ ...at, text: "Lowered checkout time by 40% for 9M people by moving fraud checks to a queue" }], (id) => say(id)).changed, 0);
  assert.equal(takeWords(c, [{ ...at, text: "Lowered checkout time by 40% at Oldco by moving all fraud checks to a queue" }], (id) => say(id)).changed, 1);
});
