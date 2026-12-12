import { test } from "node:test";
import assert from "node:assert/strict";
import { buildFromFacts, templateData, type ResumeContent } from "./model.ts";
import { applyBaseChanges, baseChanges } from "./merge.ts";
import type { Fact } from "../types.ts";

let t = 0;
const f = (section: string, data: unknown): Fact => ({ id: `f${t}`, section, key: "", data, source: "user", status: "active", created: t++, updated: 0 } as never);
const facts = [
  f("basics", { field: "name", value: "Jane Doe" }), f("basics", { field: "email", value: "jane@x.com" }), f("link", { label: "GH", url: "github.com/jane" }),
  f("experience", { org: "Acme", role: "Intern", start: "May 2018", end: "Jul 2018", bullets: ["a"], tech: [] }),
  f("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "Present", bullets: ["b", "c"], tech: ["Go"] }),
  f("skill", { name: "Go", category: "Languages" }), f("skill", { name: "Kafka" }),
  f("experience", { org: "Old", role: "Gone", start: "2015", end: "2016", bullets: [], tech: [] }),
];
facts[facts.length - 1].status = "removed";

test("a base resume is built from active facts, newest job first", () => {
  const c = buildFromFacts(facts);
  const exp = c.sections.find((s) => s.kind === "experience")!;
  assert.deepEqual(exp.items.map((i) => (i.data as { org: string }).org), ["Razorpay", "Acme"]);
  assert.equal(c.header.name, "Jane Doe");
  assert.equal(exp.items[0].factId, facts[4].id);
});

test("template data formats dates, groups skills and drops hidden items", () => {
  const c = buildFromFacts(facts);
  c.sections.find((s) => s.kind === "experience")!.items[1].hidden = true;
  const d = templateData(c);
  const exp = d.sections.find((s) => s.kind === "experience") as unknown as { items: { dates: string; title: string }[] };
  assert.equal(exp.items.length, 1);
  assert.equal(exp.items[0].dates, "Jun 2019 – Present");
  const sk = d.sections.find((s) => s.kind === "skill") as unknown as { groups: { name: string; skills: string[] }[] };
  assert.deepEqual(sk.groups, [{ name: "Languages", skills: ["Go"] }, { name: "", skills: ["Kafka"] }]);
  assert.deepEqual(d.contacts.map((x) => x.text), ["jane@x.com", "github.com/jane"]);
});

const clone = (c: ResumeContent) => structuredClone(c);
const expOf = (c: ResumeContent) => c.sections.find((s) => s.kind === "experience")!;

test("base updates: untouched items update automatically, edited ones conflict, removals and additions flow", () => {
  const then = buildFromFacts(facts);
  const mine = clone(then), now = clone(then);
  // base: edit Razorpay bullets, edit Acme, add a job, change email
  (expOf(now).items[0].data as { bullets: string[] }).bullets.push("d");
  (expOf(now).items[1].data as { role: string }).role = "SWE Intern";
  expOf(now).items.push({ id: "new1", data: { org: "Stripe", role: "SDE 3", start: "2025", end: "Present", bullets: [], tech: [] } } as never);
  now.header.email = "jane@new.com";
  // variant: also edited Acme differently
  (expOf(mine).items[1].data as { role: string }).role = "Software Intern";
  const ch = baseChanges(then, now, mine);
  assert.deepEqual(ch.map((c) => [c.kind, c.conflict]), [["changed", false], ["changed", false], ["changed", true], ["added", false]]);
  const merged = applyBaseChanges(mine, ch);
  assert.equal(merged.header.email, "jane@new.com");
  assert.deepEqual((expOf(merged).items[0].data as { bullets: string[] }).bullets, ["b", "c", "d"]);
  assert.equal((expOf(merged).items[1].data as { role: string }).role, "Software Intern"); // conflict kept mine
  assert.equal(expOf(merged).items.length, 3);
  const taken = applyBaseChanges(mine, ch, { [ch[2].key]: true });
  assert.equal((expOf(taken).items[1].data as { role: string }).role, "SWE Intern");
  // removal in base, variant untouched → removed
  const now2 = clone(then); expOf(now2).items.splice(1, 1);
  const ch2 = baseChanges(then, now2, clone(then));
  assert.equal(ch2[0].kind, "removed");
  assert.equal(expOf(applyBaseChanges(clone(then), ch2)).items.length, 1);
  // nothing changed → no changes
  assert.equal(baseChanges(then, clone(then), mine).length, 0);
});

import { applyTailor, valid, type TailorChange } from "./tailor.ts";
test("tailoring applies only accepted, valid changes", () => {
  const c = buildFromFacts(facts);
  const exp = c.sections.find((s) => s.kind === "experience")!;
  const ch = (x: object, accept = true) => ({ id: "x", reason: "", keywords: [], unproven: [], accept, ...x }) as unknown as TailorChange;
  const out = applyTailor(c, [
    ch({ op: "rewrite_bullet", itemId: exp.items[0].id, index: 0, text: "Built payouts on Kafka" }),
    ch({ op: "hide_item", itemId: exp.items[1].id }),
    ch({ op: "add_skill", name: "Redis", group: "Tools" }),
    ch({ op: "set_headline", text: "Backend engineer" }, false),
    ch({ op: "rewrite_bullet", itemId: "nope", index: 0, text: "x" }),
    ch({ op: "move_section", sectionId: c.sections.find((s) => s.kind === "skill")!.id, to: 0 }),
  ]);
  const e2 = out.sections.find((s) => s.kind === "experience")!;
  assert.equal((e2.items[0].data as { bullets: string[] }).bullets[0], "Built payouts on Kafka");
  assert.equal(e2.items[1].hidden, true);
  assert.equal(out.sections[0].kind, "skill");
  assert.ok(out.sections[0].items.some((i) => (i.data as { name: string }).name === "Redis"));
  assert.equal(out.header.headline, c.header.headline);
  assert.equal(valid(c, { op: "rewrite_bullet", itemId: exp.items[0].id, index: 9, text: "x" }), false);
  assert.equal((exp.items[0].data as { bullets: string[] }).bullets[0], "b"); // original untouched
});
