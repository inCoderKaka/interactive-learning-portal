import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { contentFields, designFrom, pinFrom, pinnedRuns } from "./design.ts";
import { fontFamilyName, parsePsName, resolveFont } from "./fonts.ts";
import { stripText, stripTextOps } from "./strip.ts";
import { applyBaseChanges, baseChanges } from "./merge.ts";
import type { Measured } from "./measure.ts";
import type { ResumeContent } from "./model.ts";

const fx = (f: string) => new URL(`./fixtures/${f}`, import.meta.url);
const load = (n: string) => ({ m: JSON.parse(readFileSync(fx(`${n}.measured.json`), "utf8")) as Measured, c: JSON.parse(readFileSync(fx(`${n}.content.json`), "utf8")) as ResumeContent });

test("font names from PDFs: subset prefix, glued styles, PS suffixes", () => {
  assert.deepEqual(parsePsName("ABCDEF+Lato-Bold"), { family: "Lato", key: "lato", weight: 700, italic: false });
  assert.deepEqual(parsePsName("Calibri,BoldItalic"), { family: "Calibri", key: "calibri", weight: 700, italic: true });
  assert.equal(parsePsName("TimesNewRomanPS-BoldMT").family, "Times New Roman");
  assert.equal(parsePsName("ArialMT").key, "arial");
  assert.deepEqual(parsePsName("OpenSans-SemiBoldItalic"), { family: "Open Sans", key: "opensans", weight: 600, italic: true });
});

test("font ladder: exact on Fontsource, else a metric clone, else a look-alike, LaTeX fonts built in", async () => {
  const known: Record<string, unknown> = {
    lato: { id: "lato", family: "Lato", weights: [400, 700], styles: ["normal", "italic"], subsets: ["latin"] },
    carlito: { id: "carlito", family: "Carlito", weights: [400, 700], styles: ["normal", "italic"], subsets: ["latin"] },
    jost: { id: "jost", family: "Jost", weights: [400, 700], styles: ["normal"], subsets: ["latin"] },
  };
  const fetchJson = async (u: string) => known[u.split("/").pop()!] ?? null;
  const lato = await resolveFont("Lato", [{ key: "lato", weight: 700, italic: true }], "sans-serif", fetchJson);
  assert.equal(lato.source, "exact");
  assert.ok(lato.files.some((f) => f.url!.endsWith("latin-700-italic.ttf")));
  assert.equal((await resolveFont("Calibri", [], "sans-serif", fetchJson)).family, "Carlito");
  assert.equal((await resolveFont("Futura", [], "sans-serif", fetchJson)).source, "lookalike");
  assert.equal((await resolveFont("CMR10", [], "serif", fetchJson)).family, "New Computer Modern");
  assert.equal((await resolveFont("Nope Sans", [], "sans-serif", fetchJson)).source, "builtin");
  assert.equal(fontFamilyName(new Uint8Array(readFileSync(new URL("../../../public/fonts/resume/Inter-Regular.ttf", import.meta.url)))), "Inter");
});

test("text removal: BT…ET cut, strings and inline images can't fool it", async () => {
  const src = Uint8Array.from("q 1 0 0 1 0 0 cm BT /F1 12 Tf (ET is not an operator \\) BT) Tj ET 0 0 m 10 10 l S BI /W 1 /H 1 ID \x00BT\xffET EI Q BT <4554> Tj ET", (ch) => ch.charCodeAt(0));
  const { out, removed } = stripTextOps(src);
  const s = new TextDecoder("latin1").decode(out);
  assert.equal(removed, 2);
  assert.ok(!/Tj/.test(s));
  assert.ok(s.includes("0 0 m 10 10 l S") && s.includes("ID \x00BT\xffET EI"));
  const r = await stripText(new Uint8Array(readFileSync(fx("two-col.pdf"))));
  assert.equal(r.pages, 1);
  assert.ok(r.removed > 10);
  const text = new TextDecoder("latin1").decode(r.pdf);
  assert.ok(!text.includes("/Font"), "fonts dropped from resources");
});

test("pinned: every piece of content is linked to its spot, unchanged text comes back exactly", () => {
  const { m, c } = load("two-col");
  const p = pinFrom(m, c);
  assert.deepEqual(p.unplaced, []);
  const keyed = p.runs.flatMap((r) => r.parts.filter((x) => "key" in x).map((x) => (x as { key: string }).key));
  assert.ok(keyed.includes("h:name") && keyed.includes("i2:b0") && keyed.includes("i2:dates") && keyed.includes("h:email"));
  const bullet = p.runs.find((r) => r.parts.some((x) => "key" in x && x.key === "i2:b0"))!;
  assert.equal(bullet.lines, 2);
  assert.equal(bullet.align, "left");
  assert.equal(p.runs.find((r) => r.parts.some((x) => "key" in x && x.key === "i2:dates"))!.align, "right");
  // org and location share one line in the PDF: they stay one run with two fields
  const orgRun = p.runs.find((r) => r.parts.some((x) => "key" in x && x.key === "i2:org"))!;
  assert.ok(orgRun.parts.some((x) => "key" in x && x.key === "i2:location"));
  const pc = { ...c, render: "pinned" as const, pinned: { ...p, bg: { fileId: "f" } }, fonts: [] };
  const before = pinnedRuns(pc).runs.map((r) => r.text);
  assert.ok(before.includes("Jan 2022 – Present"));
  assert.ok(before.includes("Built payment services in Java and Spring Boot, handling 2M requests a day with 99.95% uptime."));
  // edit a bullet, hide an item, add a bullet
  const exp = pc.sections.find((s) => s.kind === "experience")!;
  (exp.items[0].data as { bullets: string[] }).bullets[1] = "Moved order events to Kafka.";
  (exp.items[0].data as { bullets: string[] }).bullets.push("A brand new bullet with nowhere to go.");
  exp.items[1].hidden = true;
  const after = pinnedRuns(pc);
  assert.ok(after.runs.some((r) => r.text === "Moved order events to Kafka."));
  assert.ok(!after.runs.some((r) => r.text.includes("refunds API")));
  assert.deepEqual(after.extra, ["A brand new bullet with nowhere to go."]);
});

test("flow: the design is measured: sidebar, colours, fonts, heading rule, gaps", () => {
  const { m, c } = load("two-col");
  const d = designFrom(m, c, pinFrom(m, c));
  assert.equal(d.side?.at, "left");
  assert.equal(d.colors.sideBg, "#1f3a5f");
  assert.equal(d.colors.rule, "#c8a24a");
  assert.deepEqual(d.side?.sections.sort(), ["s4", "s5"]);
  assert.equal(d.contacts.where, "side");
  assert.equal(d.header.where, "main");
  assert.ok(d.heading.upper && d.heading.rule && d.datesRight && d.orgItalic);
  assert.equal(d.sizes.name, 24);
  assert.equal(d.gaps.pitch, 12);
  const one = load("one-col");
  const d1 = designFrom(one.m, one.c, pinFrom(one.m, one.c));
  assert.equal(d1.side, null);
  assert.equal(d1.header.align, "center");
  assert.equal(d1.contacts.sep, " | ");
  assert.ok(d1.orgInline);
});

test("variants get design changes from the base as one change", () => {
  const { c } = load("one-col");
  const then = { ...c, render: "flow" as const }, now = { ...then, style: { ...then.style, size: 11 } };
  const mine = structuredClone(then);
  const ch = baseChanges(then, now, mine);
  assert.equal(ch.length, 1);
  assert.equal(ch[0].scope, "design");
  assert.equal(applyBaseChanges(mine, ch).style.size, 11);
  assert.equal(contentFields(c).find((f) => f.key === "h:name")?.text, "Ravi Kumar");
});
