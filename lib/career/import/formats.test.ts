// The same document imported again in another format must merge, not duplicate (found with a real model on a real PDF).
import { test } from "node:test";
import assert from "node:assert/strict";
import { novelPart } from "../identity.ts";
import { applyPlan, foldCandidates, planImport } from "../merge.ts";
import type { Candidate } from "../types.ts";
import { contextAt } from "./chunk.ts";
import { contentUnits, uncovered } from "./coverage.ts";
import { parseAiExtract, recoverMessage } from "./extract.ts";
import { restoreStructure } from "./structure.ts";

const opts = { duplicateMatch: "normal", conflict: "ask", importReview: "all" } as never;
const meta = { source: "resume" as const, sourceRef: "r1", sourceLabel: "a.md", now: 1 };
const saved = (cs: Candidate[]) => applyPlan(planImport([], cs, opts), meta);
const job = (bullets: string[]): Candidate => ({ section: "experience", data: { org: "Acme", role: "Engineer", start: "Jan 2022", end: "Present", bullets, tech: [] } });
const B = ["Ledger rewrite: Replaced a nightly batch with a streaming ledger.", "It posts 4 million entries a day.", "Wrote the migration plan and ran it with no downtime."];

test("bullets run into one paragraph add nothing when you have them all", () => {
  assert.equal(novelPart(B, B.join(" ")), "");
  const plan = planImport(saved([job(B)]), [job([B.join(" ")])], opts);
  assert.equal(plan[0].kind, "same");
});

test("only the new sentence of a run-together paragraph is added", () => {
  const plan = planImport(saved([job(B)]), [job([`${B.join(" ")} Trained two new engineers on it.`])], opts);
  assert.deepEqual(plan[0].added[0].items.map((l) => [l.text, l.replaces]), [["Trained two new engineers on it.", undefined]]);
});

test("one bullet with more detail still replaces its shorter version", () => {
  const plan = planImport(saved([job(B)]), [job([`${B[1]} Peak load is 900 a second.`])], opts);
  assert.equal(plan[0].added[0].items[0].replaces, B[1]);
});

test("links are compared by address: labels and slashes do not matter", () => {
  const p = (d: object): Candidate => ({ section: "project", data: { name: "Orbit", description: "", tech: [], bullets: [], ...d } });
  const [f] = foldCandidates([p({ url: "https://orbit.example.com", links: ["Live: https://orbit.example.com/", "Code: https://example.org/orbit"] }), p({ url: "https://example.org/orbit", links: ["GitHub: https://example.org/orbit"] })]);
  assert.deepEqual((f.data as { links: string[] }).links, ["Code: https://example.org/orbit"]);
  const plan = planImport(saved([f]), [p({ url: "https://example.org/orbit/", links: ["Demo: orbit.example.com"], start: "2023", end: "2023" })], opts);
  assert.deepEqual(plan[0].diffs, []);
  assert.deepEqual(plan[0].added.map((a) => a.field), ["start"]); // no repeated links, and no end that only repeats the start
});

test("a grade with or without its label is one grade; a place the school name has is not added again", () => {
  const e = (d: object): Candidate => ({ section: "education", data: { school: "Hill School, Pune", degree: "B.Tech", start: "2016", end: "2020", ...d } });
  assert.equal(planImport(saved([e({ grade: "8.1 / 10" })]), [e({ grade: "CGPA 8.1 / 10", location: "Pune" })], opts)[0].kind, "same");
  assert.equal(planImport(saved([e({ grade: "8.1 / 10" })]), [e({ grade: "CGPA 8.4 / 10" })], opts)[0].kind, "conflict");
});

test("answers are cleaned: no markdown marks, no link words passed off as addresses, no lone dashes", () => {
  const c = parseAiExtract(JSON.stringify({
    experience: [{ org: "Acme", role: "Engineer", bullets: ["**Ledger:** uses `ON CONFLICT` and snake_case_names, 2 * 3 * 4"] }],
    links: [{ label: "LinkedIn", url: "LinkedIn" }, { label: "Code", url: "example.org/asha" }],
    projects: [{ name: "Orbit", url: "Live", links: ["GitHub", "Code: https://example.org/a_b_c"] }],
    certifications: [{ name: "SQL", date: "—", url: "Link" }],
  }));
  assert.equal((c[0].data as { bullets: string[] }).bullets[0], "Ledger: uses ON CONFLICT and snake_case_names, 2 * 3 * 4");
  assert.deepEqual(c.filter((x) => x.section === "link").map((x) => x.data), [{ label: "Code", url: "example.org/asha" }]);
  const p = c.find((x) => x.section === "project")!.data as { url?: string; links?: string[] };
  assert.equal(p.url, undefined);
  assert.deepEqual(p.links, ["Code: https://example.org/a_b_c"]);
  const k = c.find((x) => x.section === "certification")!.data as { date?: string; url?: string };
  assert.deepEqual([k.date, k.url], [undefined, undefined]);
});

test("coverage raises no false alarm for split fields, bracketed lists and grade labels", () => {
  const md = "## Work\nDesign Research Intern, Acme (Pune, remote) · Jan 2018\n\n## Skills\n| | |\n|---|---|\n| **Cloud** | AWS (S3, Lambda, Batch, Step Functions, API Gateway, CDK, IAM), Docker, Helm |\n\n## Study\nHill School · CGPA 8.1 / 10 · [Link](https://example.com/x)\n\nSpoke at Pycon about ledgers";
  const c: Candidate[] = [
    { section: "experience", data: { org: "Acme", role: "Design Research Intern", start: "Jan 2018", end: "Jan 2018", location: "Pune, remote", bullets: [], tech: [] } },
    ...["AWS (S3, Lambda, Batch, Step Functions, API Gateway, CDK, IAM)", "Docker", "Helm"].map((name): Candidate => ({ section: "skill", data: { name, category: "Cloud" } })),
    { section: "education", data: { school: "Hill School", degree: "", start: "", end: "", grade: "8.1 / 10" } },
    { section: "link", data: { label: "Profile", url: "https://example.com/x" } },
  ];
  assert.deepEqual(uncovered(contentUnits(md), c).map((u) => u.text), ["Spoke at Pycon about ledgers"]);
});

test("a missed table cell goes back with its row, so the AI knows whose it is", () => {
  assert.match(recoverMessage([{ context: ["## Projects"], lines: [{ text: "Tide tables for harbours", from: "| Tide | Tide tables for harbours |" }] }]), /- Tide tables for harbours\n {2}\(FROM: \| Tide \|/);
});

const TYPED = `**Asha Rao**

**Backend Engineer · Payments**

**Experience**

**Acme Payments · Pune**

**Senior Engineer** · Jan 2022 – Present

**Ledger and settlement**

• **Ledger rewrite:** Replaced a nightly batch.

◦ Chose an append-only table.

**• Refunds:** Built an idempotent service.

**Skills**

**Languages**

Java, Python`;

test("bold lines and typed bullets become headings and lists when a document has no headings", () => {
  const md = restoreStructure(TYPED);
  assert.deepEqual(md.split("\n").filter((l) => /^#/.test(l)), ["## Experience", "### Acme Payments · Pune", "#### Ledger and settlement", "## Skills", "#### Languages"]);
  assert.match(md, /- \*\*Ledger rewrite:\*\* Replaced a nightly batch\.\n\n {2}- Chose an append-only table\.\n\n- \*\*Refunds:\*\* Built/);
  const lines = md.split("\n");
  assert.deepEqual(contextAt(lines, lines.findIndex((l) => l.includes("Refunds"))), ["## Experience", "### Acme Payments · Pune", "**Senior Engineer** · Jan 2022 – Present", "#### Ledger and settlement"]);
  const real = "# A\n\n## Work\n\n**Not a heading**";
  assert.equal(restoreStructure(real), real);
});

test("an entry read without its heading finds the job its bullets are in", () => {
  const orphan: Candidate = { section: "experience", data: { org: "Ledger and settlement", role: "", start: "", end: "", bullets: [B[0], B[2]], tech: [] } };
  const plan = planImport(saved([job(B)]), [orphan], opts);
  assert.deepEqual([plan.length, plan[0].kind], [1, "same"]);
  // the job itself and its orphaned part both bring something new: still one job
  const both = applyPlan(planImport(saved([job(B)]), [job([B[1], "Led a team of three."]), { ...orphan, data: { ...orphan.data, bullets: [...(orphan.data as { bullets: string[] }).bullets, "Cut costs by a third."] } as never }], opts), { ...meta, sourceRef: "r2" }).filter((f) => f.status === "active");
  assert.equal(both.length, 1);
  assert.deepEqual((both[0].data as { bullets: string[] }).bullets, [...B, "Led a team of three.", "Cut costs by a third."]);
  const other: Candidate = { section: "experience", data: { org: "Zeta", role: "Intern", start: "", end: "", bullets: ["Wrote docs for the API."], tech: [] } };
  assert.equal(planImport(saved([job(B)]), [other], opts)[0].kind, "new");
});

test("a skill split differently is not new, a different skill is", () => {
  const k = (name: string): Candidate => ({ section: "skill", data: { name, category: "Tools" } });
  const kinds = (have: string[], got: string[]) => planImport(saved(have.map(k)), got.map(k), opts).map((i) => i.kind);
  assert.deepEqual(kinds(["REST, gRPC and SOAP APIs"], ["REST", "gRPC and SOAP APIs"]), ["same", "same"]);
  assert.deepEqual(kinds(["REST", "gRPC and SOAP APIs"], ["REST, gRPC and SOAP APIs"]), ["same"]);
  assert.deepEqual(kinds(["Spring Boot", "JavaScript"], ["Spring", "Java"]), ["new", "new"]);
});

test("a loose line your details already say is not added as an other detail", () => {
  const open: Candidate = { section: "basics", data: { field: "openTo", value: "Backend and platform roles · Pune, anywhere in India, or remote" } };
  const o = (text: string): Candidate => ({ section: "other", data: { heading: "Open to", text } });
  const kinds = planImport(saved([open, job(B)]), [o("Backend and platform roles · Pune, anywhere in India, or remote"), o("certificate"), o("India platform"), o("Holds a driving licence")], opts).map((i) => i.kind);
  assert.deepEqual(kinds, ["same", "same", "new", "new"]);
});

test("a shorter form of a value you have is not a disagreement, a different value is", () => {
  const j = (location: string): Candidate => ({ section: "experience", data: { org: "Acme", role: "Engineer", start: "Jan 2022", end: "Present", location, bullets: [], tech: [] } });
  assert.equal(planImport(saved([j("Pune, India")]), [j("Pune")], opts)[0].kind, "same");
  assert.equal(planImport(saved([j("Pune, India")]), [j("Mumbai")], opts)[0].kind, "conflict");
});

test("a link saved under another label is the same link", () => {
  const l = (label: string): Candidate => ({ section: "link", data: { label, url: "https://example.com/cert" } });
  assert.equal(planImport(saved([l("Acme certificate")]), [l("certificate")], opts)[0].kind, "same");
});
