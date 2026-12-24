import { test } from "node:test";
import assert from "node:assert/strict";
import { applyBaseChanges, baseChanges, countItems, dateRange, diffContent, normalize, profileUpdates, applyProfileUpdates, CAT_CAN, catDoes, defaultTheme } from "./model.ts";
import { seedFromFacts } from "./curate.ts";
import { around, dig, flag, H, MINES, newField, W } from "./mines.ts";
import { hello, lineFor } from "./hello.ts";
import { stopsOf } from "./climb.ts";
import { passer, personOf, readParts, DEFAULT_PERSON, HAIR } from "./person.ts";
import { addItem, addSection, deleteItem, dropItem, dropSection, moveItem, moveItemTo, moveSection, updateItem } from "./edit.ts";
import type { Fact } from "../career/types.ts";

const f = (section: Fact["section"], data: unknown, extra: Partial<Fact> = {}): Fact => ({ id: Math.random().toString(36).slice(2, 12), section, key: "k", data: data as never, source: "user", status: "active", created: 1, updated: 1, ...extra });
const FACTS = [
  f("basics", { field: "name", value: "Asha Rao" }), f("basics", { field: "summary", value: "I build payment systems. I like fast things." }),
  f("experience", { org: "Flipkart", role: "SDE 1", start: "2018-07", end: "2020-06", bullets: ["Built checkout."], tech: ["Java"] }),
  f("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2021", end: "Present", bullets: ["Led UPI routing."], tech: ["Go"] }),
  f("skill", { name: "Go", category: "Languages", level: "Advanced" }), f("skill", { name: "Kafka", category: "Systems" }),
  f("project", { name: "tollbooth", description: "A rate limiter.", tech: ["Go"], bullets: [], stars: 940 }),
];

test("seed builds sections from facts, newest job first, skills grouped, stats", () => {
  const c = seedFromFacts(FACTS, { now: new Date(2026, 11, 1) });
  assert.equal(c.name, "Asha Rao");
  assert.deepEqual(c.sections.map((s) => s.kind), ["about", "experience", "projects", "skills"]);
  assert.equal(c.sections[1].items[0].subtitle, "Razorpay");
  assert.equal(c.sections[3].subsections.length, 2);
  assert.equal(c.sections[3].subsections[0].items[0].level, "advanced");
  assert.ok(c.stats.some((s) => s.value === "7+"));
  assert.ok(c.sections[1].items.every((i) => i.factId));
  assert.equal(c.theme.layout, null);
  assert.equal(c.theme.cat.on, true);
  assert.equal(c.theme.verified, true);
});

test("profile updates: changed and removed facts; new facts listed", () => {
  const c = seedFromFacts(FACTS);
  const exp = FACTS[3];
  const changed: Fact = { ...exp, id: "new1", data: { ...(exp.data as object), role: "Senior SDE" } as never };
  const facts = [...FACTS.filter((x) => x !== exp), { ...exp, status: "superseded" as const, supersededBy: "new1" }, changed, f("certification", { name: "CKAD" })];
  const { updates, added } = profileUpdates(c, facts);
  assert.equal(updates.length, 1);
  assert.equal(updates[0].next?.title, "Senior SDE");
  assert.equal(added.length, 1);
  const next = applyProfileUpdates(c, updates);
  assert.ok(JSON.stringify(next).includes("Senior SDE"));
});

test("normalize makes duplicate ids unique and fills defaults", () => {
  const c = seedFromFacts(FACTS);
  c.sections[2].id = c.sections[1].id;
  const n = normalize(c);
  assert.equal(new Set(n.sections.map((s) => s.id)).size, n.sections.length);
});

test("edit ops: add, update, move, delete, move to another group", () => {
  let c = seedFromFacts(FACTS);
  const exp = c.sections[1];
  const r = addItem(c, exp.id); c = r.content;
  assert.equal(c.sections[1].items.length, 3);
  c = updateItem(c, r.id, { title: "Staff Engineer" });
  c = moveItem(c, r.id, -1);
  assert.equal(c.sections[1].items[1].title, "Staff Engineer");
  c = deleteItem(c, r.id);
  assert.equal(c.sections[1].items.length, 2);
  c = moveSection(c, exp.id, -1);
  assert.equal(c.sections[0].kind, "experience");
  const groups = c.sections.find((s) => s.kind === "skills")!.subsections;
  const kafka = groups[1].items[0];
  c = moveItemTo(c, kafka.id, groups[0].id);
  assert.equal(c.sections.find((s) => s.kind === "skills")!.subsections[0].items.length, 2);
  const s = addSection(c, "custom", "Talks"); c = s.content;
  assert.equal(c.sections.at(-1)!.title, "Talks");
  assert.equal(countItems(c) > 0, true);
});

test("diff and base updates: clean changes come in, conflicts need a choice", () => {
  const base1 = seedFromFacts(FACTS);
  const variant = structuredClone(base1);
  const base2 = updateItem(base1, base1.sections[2].items[0].id, { description: "A faster rate limiter." });
  const base3 = updateItem(base2, base1.sections[1].items[0].id, { description: "Base edit" });
  const mine = updateItem(variant, base1.sections[1].items[0].id, { description: "My edit" });
  const ch = baseChanges(base1, base3, mine);
  assert.equal(ch.length, 2);
  const proj = ch.find((x) => x.id === base1.sections[2].id)!, exp = ch.find((x) => x.id === base1.sections[1].id)!;
  assert.equal(proj.conflict, false);
  assert.equal(exp.conflict, true);
  const merged = applyBaseChanges(mine, ch, {}, base3);
  assert.ok(JSON.stringify(merged).includes("A faster rate limiter."));
  assert.ok(JSON.stringify(merged).includes("My edit"));
  assert.equal(diffContent(base1, merged).length, 2);
});

test("intro changes in the base come into a variant", () => {
  const base1 = seedFromFacts(FACTS), variant = structuredClone(base1);
  const base2 = { ...base1, headline: "Staff engineer" };
  const ch = baseChanges(base1, base2, variant);
  assert.deepEqual(ch.map((c) => [c.id, c.conflict]), [["intro", false]]);
  assert.equal(applyBaseChanges(variant, ch, {}, base2).headline, "Staff engineer");
});

test("date ranges", () => {
  assert.equal(dateRange({ start: "2021-06", end: "present" }), "2021 — Now");
  assert.equal(dateRange({ start: "2018-07", end: "2020-06" }), "2018 — 2020");
  assert.equal(dateRange({ end: "2023" }), "2023");
});

test("drag and drop: reorder in a section, move across groups, reorder sections", () => {
  let c = seedFromFacts(FACTS);
  const exp = c.sections[1];
  const [a, b] = exp.items.map((i) => i.id);
  c = dropItem(c, a, { item: b });
  assert.deepEqual(c.sections[1].items.map((i) => i.id), [b, a]);
  const groups = c.sections[3].subsections;
  c = dropItem(c, groups[1].items[0].id, { item: groups[0].items[0].id });
  assert.equal(c.sections[3].subsections[0].items.length, 2);
  assert.equal(c.sections[3].subsections[1].items.length, 0);
  const ids = c.sections.map((s) => s.id);
  c = dropSection(c, ids[0], ids[2]);
  assert.deepEqual(c.sections.map((s) => s.id), [ids[1], ids[2], ids[0], ids[3]]);
});


test("the drawn person: unknown parts fall back, and the crowd is always the same people", () => {
  assert.deepEqual(personOf(null), DEFAULT_PERSON);
  assert.deepEqual(personOf({ hair: "mohawk", skin: "red;}", glasses: true } as never), { ...DEFAULT_PERSON, glasses: true });
  const crowd = Array.from({ length: 34 }, (_, i) => passer(i + 1));
  assert.deepEqual(crowd, Array.from({ length: 34 }, (_, i) => passer(i + 1)));
  assert.deepEqual(crowd.map(personOf), crowd);
  assert.ok(new Set(crowd.map((p) => p.hair)).size > HAIR.length / 2);
});

test("a photo gives parts of the drawing, or a clear message", () => {
  assert.equal(readParts('Here: {"hair":"bob","glasses":true,"top":"suit"}').hair, "bob");
  assert.equal(readParts('{"hair":"bob","top":"suit"}').top, DEFAULT_PERSON.top);
  assert.throws(() => readParts('{"person": false}'), /No clear face/);
  assert.throws(() => readParts("Sorry, I can't."), /No clear face/);
});

test("mines: the first click is always free, flags hold, and the game ends", () => {
  let n = 7; const random = () => (n = (n * 16807) % 2147483647) / 2147483647;
  for (let first = 0; first < W * H; first++) {
    const f = dig(newField(), first, random);
    assert.equal(f.cells.filter((c) => c.mine).length, MINES);
    assert.ok([first, ...around(first)].every((i) => !f.cells[i].mine) && f.over !== "lost");
    const mine = f.cells.findIndex((c) => c.mine), marked = flag(f, mine);
    assert.equal(dig(marked, mine), marked);
    assert.equal(dig(f, mine).over, "lost");
    let g = f; f.cells.forEach((c, i) => { if (!c.mine) g = dig(g, i); }); assert.equal(g.over, "won");
  }
});

test("the drawn owner only says what the portfolio says", () => {
  const item = (o: object) => ({ id: "i", kind: "experience", title: "", tags: [], bullets: [], ...o }) as never, sec = (kind: string, items: never[], title = "T") => ({ id: "s", kind, title, items, subsections: [] }) as never;
  assert.equal(lineFor(sec("experience", [item({ subtitle: "Acme", end: "present" }), item({ subtitle: "Beta" })])), "Right now I’m at Acme. Before that: Beta.");
  assert.equal(lineFor(sec("experience", [item({ subtitle: "Acme" })])), "I’ve worked at Acme.");
  assert.equal(lineFor(sec("experience", [])), "This is the work I’ve done.");
  assert.equal(lineFor(sec("skills", [item({ title: "Go", level: "expert" }), item({ title: "SQL", level: "beginner" })])), "I’m strongest in Go.");
  assert.equal(lineFor(sec("projects", [item({ title: "Seen" }), item({ title: "Secret", hidden: true })])), "This is something I made: Seen.");
  const c = { ...seedFromFacts([], { name: "Asha Rao" }), pitch: "I build things." };
  assert.equal(hello(c), "Hello! I’m Asha. I build things. Scroll down and I’ll show you around.");
  assert.equal(hello({ ...c, pitch: "", headline: "Engineering manager" }), "Hello! I’m Asha. I’m an engineering manager. Scroll down and I’ll show you around.");
  assert.equal(hello({ ...c, theme: { ...c.theme, hello: " Hi there. " } }), "Hi there.");
});

test("journey: jobs are climbed from the first one to today, and every other section is one stop", () => {
  const job = (id: string, start?: string) => ({ id, kind: "experience" as const, title: id, start, tags: [], bullets: [] }), sec = (id: string, kind: "about" | "experience", items: ReturnType<typeof job>[]) => ({ id, kind, title: id, items, subsections: [] });
  const stops = stopsOf([sec("about", "about", []), sec("work", "experience", [job("now", "2021-06"), job("mid", "2018"), job("undated"), job("old", "2017-05")])]);
  assert.deepEqual(stops.map((s) => s.id), ["about", "old", "mid", "now", "undated"]); assert.deepEqual(stops.map((s) => s.sign), ["about", "2017", "2018", "2021", "undated"]); assert.equal(stops.filter((s) => s.first).length, 1);
  assert.equal(stopsOf([sec("work", "experience", [job("only", "2020")])])[0].job, undefined);
});

test("a cat saved before the pixel cat: it becomes the pixel cat, keeps its choices, and nothing chosen is lost", () => {
  const old = ["walk", "sit", "loaf", "look", "groom", "sniff", "swish", "pounce", "scratch", "knead", "yawn", "sleep"];
  const cat = (saved: object) => normalize({ ...seedFromFacts(FACTS), theme: { ...defaultTheme(), cat: saved as never } }).theme.cat;
  const all = cat({ on: true, behaviours: old, color: null, size: "l", sound: false, coat: "white-black" });
  assert.equal(all.style, "pixel"); assert.equal(all.fur, "white-black"); assert.equal(all.size, "l"); assert.equal(all.sound, false);
  assert.deepEqual(catDoes("pixel", all.behaviours), [...CAT_CAN.pixel], "it did everything, so it still does");
  const few = cat({ on: false, behaviours: ["sit", "sniff"], coat: "leopard" });
  assert.equal(few.on, false); assert.equal(few.fur, "brown-tabby"); assert.deepEqual(few.behaviours, ["sit", "sniff"]);
  assert.deepEqual(catDoes("pixel", few.behaviours), ["sit"]);
  assert.deepEqual(cat({ on: true, style: "pixel", behaviours: ["sit", "roll", "play"] }).behaviours, ["sit"], "rolling over and playing are gone");
  assert.deepEqual(catDoes("pixel", ["sniff"]), [...CAT_CAN.pixel], "nothing it can do: it does everything");
  assert.equal(cat({ ...few, style: "line" }).style, "line");
  assert.equal(cat({ fur: "plaid" }).fur, "ginger-tabby");
});
