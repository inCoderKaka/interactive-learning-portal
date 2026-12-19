// PDF text → markdown: headings, nested drawn bullets, tables over page breaks and links come back from positions alone.
// fixtures/profile.pdf is fixtures/profile.md printed by Chrome (made-up person).
import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { layoutToMarkdown, pdfPages, type PdfItem, type PdfPage } from "./pdfLayout.ts";

const open = async (path: string) => {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  return pdfjs.getDocument({ data: new Uint8Array(readFileSync(new URL(path, import.meta.url))), verbosity: 0 }).promise;
};
const clean = (l: string) => l.replace(/\*\*/g, "").replace(/\s+/g, " ").trim();

test("a printed markdown document comes back line for line", async () => {
  const md = layoutToMarkdown(await pdfPages(await open("./fixtures/profile.pdf")));
  const got = new Set(md.split("\n").map(clean));
  const src = readFileSync(new URL("./fixtures/profile.md", import.meta.url), "utf8").split("\n").map(clean).filter((l) => l && !/^[-| :]+$/.test(l));
  assert.deepEqual(src.filter((l) => !got.has(l)), []);
  assert.match(md, /\n {2}- Error budgets:\n {4}- One budget for each service\.\n {4}- Reviewed every month\.\n- On-call/);
});

test("a two-column resume keeps each column together", async () => {
  const md = layoutToMarkdown(await pdfPages(await open("../../career/resume/fixtures/two-col.pdf")));
  assert.match(md, /Java, Spring Boot, Kafka, PostgreSQL, Docker, AWS/);
  assert.ok(md.indexOf("NIT Trichy") < md.indexOf("# Asha Rao"));
  assert.match(md, /\n- Built payment services [^\n]*uptime\.\n- Moved order events/);
  assert.ok(!md.includes("| --- |"));
});

const line = (str: string, x: number, y: number, o: Partial<PdfItem> = {}): PdfItem => ({ str, x, y, w: str.length * 5, size: 10, font: "f1", ...o });
const page = (items: PdfItem[], links: PdfPage["links"] = []): PdfPage => ({ height: 800, items, links });

test("printed bullet characters start items; their wrapped lines do not", () => {
  const md = layoutToMarkdown([page([
    line("Work", 40, 700, { size: 15 }),
    line("•", 50, 680, { w: 4 }), line("Built the billing service that every team", 68, 680),
    line("uses", 68, 668),
    line("•", 50, 656, { w: 4 }), line("Second item", 68, 656),
  ])]);
  assert.equal(md, "# Work\n\n- Built the billing service that every team uses\n- Second item");
});

test("words cut at a line end are joined; compound words keep their hyphen", () => {
  const full = (s: string, y: number) => line(s, 40, y, { w: 300 });
  const md = layoutToMarkdown([page([full("The real time view gives quick commu-", 700), full("nication between the teams and real-", 688), full("time numbers for all of them in one dash-", 676), full("board here", 664)])]);
  assert.equal(md, "The real time view gives quick communication between the teams and real-time numbers for all of them in one dashboard here");
});

test("running headers and footers are dropped, page text is not", () => {
  const pages = [1, 2, 3, 4].map((n) => page([line("Asha Rao, portfolio", 40, 780), line(`Body text of page ${"abcd"[n - 1]}.`, 40, 400), line(`Page ${n} of 4`, 40, 20)]));
  const md = layoutToMarkdown(pages);
  assert.ok(!/portfolio|of 4/.test(md));
  assert.equal(md.match(/Body text/g)?.length, 4);
});

test("a link keeps its address, on the words it covers", () => {
  const md = layoutToMarkdown([page([line("See Profile and example.org/me now", 40, 700, { w: 170 })], [
    { x0: 59, y0: 698, x1: 92, y1: 710, url: "https://example.com/asha" },
    { x0: 112, y0: 698, x1: 188, y1: 710, url: "https://example.org/me" },
  ])]);
  assert.equal(md, "See [Profile](https://example.com/asha) and example.org/me now");
});

test("a sub-heading printed at body size is a heading; a bold tagline and a bold lead-in are not", () => {
  const b = { font: "bold" };
  const md = layoutToMarkdown([page([
    line("Asha Rao", 40, 760, { size: 20, ...b }), line("Backend Engineer", 40, 735, b),
    line("Work", 40, 700, { size: 15, ...b }),
    line("Ledger and settlement", 40, 670, b),
    line("Refunds:", 60, 650, b), line("Built a service used by thirty merchants.", 102, 650),
    line("Wrote the plan for moving every account to the new ledger in one night.", 60, 638),
  ])]);
  assert.equal(md, "# Asha Rao\n\nBackend Engineer\n\n## Work\n\n### Ledger and settlement\n\n- Refunds: Built a service used by thirty merchants.\n- Wrote the plan for moving every account to the new ledger in one night.");
});

test("a table over a page break stays one table, its repeated centred titles are dropped", () => {
  const h = (y: number) => [line("Name", 70, y, { font: "bold" }), line("Use", 230, y, { font: "bold" })];
  const row = (a: string, b: string, y: number) => [line(a, 50, y), line(b, 200, y)];
  const md = layoutToMarkdown([
    page([...h(100), ...row("Orbit", "Tracks jobs", 80), ...row("Tide", "Shows tides", 60)]),
    page([...h(760), ...row("Loom", "Draws patterns", 740), line("The end of the list.", 50, 650)]),
  ]);
  assert.equal(md, "| Name | Use |\n| --- | --- |\n| Orbit | Tracks jobs |\n| Tide | Shows tides |\n| Loom | Draws patterns |\n\nThe end of the list.");
});

test("a number cut off from its unit at a line end is joined", () => {
  const md = layoutToMarkdown([page([line("Zero errors over the whole 48-", 40, 700, { w: 300 }), line("hour window that we agreed on", 40, 688, { w: 290 })])]);
  assert.equal(md, "Zero errors over the whole 48-hour window that we agreed on");
});
