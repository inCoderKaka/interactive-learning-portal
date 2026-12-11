import { test } from "node:test";
import assert from "node:assert/strict";
import { deflateRawSync } from "node:zlib";
import { listZip, mapLinkedIn, parseCsv, readLinkedInZip } from "./linkedin.ts";
import { parseAiExtract, rulesExtract } from "./extract.ts";

/** Build a minimal ZIP (one deflated + one stored entry) the way LinkedIn's export is laid out. */
function zip(files: Record<string, string>, storeNames: string[] = []): ArrayBuffer {
  const locals: Buffer[] = [], centrals: Buffer[] = [];
  let off = 0;
  for (const [name, text] of Object.entries(files)) {
    const raw = Buffer.from(text), stored = storeNames.includes(name), data = stored ? raw : deflateRawSync(raw), nb = Buffer.from(name);
    const lh = Buffer.alloc(30); lh.writeUInt32LE(0x04034b50, 0); lh.writeUInt16LE(stored ? 0 : 8, 8); lh.writeUInt32LE(data.length, 18); lh.writeUInt32LE(raw.length, 22); lh.writeUInt16LE(nb.length, 26);
    const ch = Buffer.alloc(46); ch.writeUInt32LE(0x02014b50, 0); ch.writeUInt16LE(stored ? 0 : 8, 10); ch.writeUInt32LE(data.length, 20); ch.writeUInt32LE(raw.length, 24); ch.writeUInt16LE(nb.length, 28); ch.writeUInt32LE(off, 42);
    locals.push(lh, nb, data); centrals.push(ch, nb); off += 30 + nb.length + data.length;
  }
  const cd = Buffer.concat(centrals), eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0); eocd.writeUInt16LE(Object.keys(files).length, 8); eocd.writeUInt16LE(Object.keys(files).length, 10); eocd.writeUInt32LE(cd.length, 12); eocd.writeUInt32LE(off, 16);
  const b = Buffer.concat([...locals, cd, eocd]);
  return b.buffer.slice(b.byteOffset, b.byteOffset + b.length);
}

test("CSV: quotes, doubled quotes, newlines in cells, and LinkedIn's notes preamble", () => {
  const rows = parseCsv('Notes:\n"When exporting your connection data, you may notice..."\n\nCompany Name,Title,Description\n"Razorpay, Inc.",SDE 2,"Built payouts\n• Cut p99 by 40%"\nAcme,"Intern ""ML""",\n');
  assert.equal(rows.length, 2);
  assert.equal(rows[0]["company name"], "Razorpay, Inc.");
  assert.equal(rows[0].description, "Built payouts\n• Cut p99 by 40%");
  assert.equal(rows[1].title, 'Intern "ML"');
});

test("ZIP: reads deflated and stored entries, in nested folders", async () => {
  const z = zip({ "Basic_LinkedInDataExport/Positions.csv": "Company Name,Title\nAcme,SDE", "Skills.csv": "Name\nGo\nKafka" }, ["Skills.csv"]);
  const e = listZip(z);
  assert.deepEqual(e.map((x) => x.name), ["Basic_LinkedInDataExport/Positions.csv", "Skills.csv"]);
  assert.equal(new TextDecoder().decode(await e[0].read()), "Company Name,Title\nAcme,SDE");
  const r = await readLinkedInZip(z);
  assert.equal(r.candidates.filter((c) => c.section === "skill").length, 2);
  await assert.rejects(readLinkedInZip(zip({ "Messages.csv": "a,b\n1,2" })), /No LinkedIn profile files/);
  assert.throws(() => listZip(new ArrayBuffer(10)), /ZIP/);
});

test("LinkedIn mapping covers profile, positions, education, skills, certifications", () => {
  const c = mapLinkedIn({
    "profile.csv": [{ "first name": "Jane", "last name": "Doe", headline: "Backend engineer", summary: "I build payments.", "geo location": "Bengaluru", websites: "[PORTFOLIO:https://jane.dev]" }],
    "email addresses.csv": [{ "email address": "old@x.com", primary: "No" }, { "email address": "jane@x.com", primary: "Yes" }],
    "positions.csv": [{ "company name": "Razorpay", title: "SDE 2", description: "Built payouts\n• Cut p99 by 40%", "started on": "Jun 2019", "finished on": "" }],
    "education.csv": [{ "school name": "IIT Delhi", "degree name": "B.Tech", "start date": "2015", "end date": "2019" }],
    "skills.csv": [{ name: "Go" }],
    "certifications.csv": [{ name: "AWS SA", authority: "Amazon", url: "https://aws.amazon.com/v/1" }],
  });
  const by = (s: string) => c.filter((x) => x.section === s).map((x) => x.data);
  assert.deepEqual(by("basics").map((d) => (d as { field: string }).field), ["name", "headline", "summary", "location", "email"]);
  assert.equal((by("basics")[4] as { value: string }).value, "jane@x.com");
  assert.deepEqual(by("experience")[0], { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "Present", location: undefined, bullets: ["Built payouts", "Cut p99 by 40%"], tech: [] });
  assert.equal(by("link").length, 1);
  assert.equal(by("certification").length, 1);
});

const RESUME = `# Jane Doe
Backend Engineer | Payments
jane@example.com | +91 98765 43210 | github.com/janedoe | linkedin.com/in/janedoe

## Experience
Razorpay — SDE 2 Jun 2019 – Present
- Built the payouts service handling 2M transactions a day
- Cut p99 latency by 40% with Kafka batching
Acme Corp | Software Engineering Intern May 2018 – Jul 2018
- Wrote an internal dashboard

## Education
Indian Institute of Technology Delhi
B.Tech in Computer Science, CGPA 8.9/10 2015 – 2019

## Projects
Order pipeline | Go, Kafka, Postgres
- Event-sourced order service

## Technical Skills
Languages: Go, Java, Python
Tools: Kafka, PostgreSQL, Docker

## Achievements
- ICPC regionalist 2018`;

test("rules extraction (no AI key) reads a typical resume", () => {
  const r = rulesExtract(RESUME);
  const by = (s: string) => r.candidates.filter((x) => x.section === s).map((x) => x.data as unknown as Record<string, unknown>);
  const basics = Object.fromEntries(by("basics").map((d) => [d.field, d.value]));
  assert.equal(basics.name, "Jane Doe");
  assert.equal(basics.email, "jane@example.com");
  assert.match(String(basics.phone), /98765/);
  assert.equal(by("link").length, 2);
  const ex = by("experience");
  assert.equal(ex.length, 2);
  assert.deepEqual([ex[0].org, ex[0].role, ex[0].start, ex[0].end], ["Razorpay", "SDE 2", "Jun 2019", "Present"]);
  assert.equal((ex[0].bullets as string[]).length, 2);
  assert.deepEqual([ex[1].org, ex[1].role], ["Acme Corp", "Software Engineering Intern"]);
  const ed = by("education");
  assert.equal(ed.length, 1);
  assert.equal(ed[0].school, "Indian Institute of Technology Delhi");
  assert.equal(ed[0].degree, "B.Tech in Computer Science");
  assert.equal(ed[0].grade, "CGPA 8.9/10");
  assert.deepEqual(by("project")[0].tech, ["Go", "Kafka", "Postgres"]);
  assert.deepEqual(by("skill").map((d) => d.name), ["Go", "Java", "Python", "Kafka", "PostgreSQL", "Docker"]);
  assert.equal(by("skill")[0].category, "Languages");
  assert.equal(by("achievement").length, 1);
  assert.equal(r.method, "rules");
});

test("AI extraction output is parsed defensively", () => {
  const c = parseAiExtract('Here you go:\n```json\n{"basics":{"name":"Jane","bogus":"x"},"experience":[{"org":"Acme","role":"SDE","start":"2020","end":"Present","bullets":["a",""]}],"skills":["Go",{"name":"Kafka","category":"Tools"}],"achievements":["Won X"]}\n```');
  assert.deepEqual(c.map((x) => x.section), ["basics", "experience", "skill", "skill", "achievement"]);
  assert.deepEqual((c[1].data as { bullets: string[] }).bullets, ["a"]);
  assert.throws(() => parseAiExtract("no json here"), /did not return JSON/);
});
