// Imports that keep your own words. The document, its questions and its mistakes are made up.
import { test } from "node:test";
import assert from "node:assert/strict";
import { parseMarkdown } from "./doc.ts";
import { fenceCode } from "./fence.ts";
import { changesOf, redoOf, undoOf, type ImportLog } from "./apply.ts";
import { evidenceFromNotes, onLesson, slipsOf } from "../filed.ts";
import { DEFAULT_CONFIG, backgroundConfig, buildImportGraph, expand, initialState, rescue, type ImportConfig, type ImportEnv, type ImportState, type LlmCall } from "./pipeline.ts";
import type { PortalNote } from "../types.ts";
import type { Problem, Progress } from "../../types.ts";

const DOC = `# Walking grids

A grid is a graph: each cell has up to four neighbours.

## [901: Count The Ponds](https://leetcode.com/problems/count-the-ponds/)

### Approach 1

\`\`\`java
class Solution {
    int ponds(char[][] g) {
        // I wrote > here, it should be >=
        return walk(g, 0, 0);
    }
}
\`\`\`

### Mistakes

- Forgot to mark the cell as seen before pushing it

### Failed attempt

\`\`\`java
class Solution { int ponds(char[][] g) { return -1; } }
\`\`\`

## [902: Paint The Fence](https://leetcode.com/problems/paint-the-fence/)

\`\`\`python
def paint(n):
    return n
\`\`\`

# Odds and ends

Drink water before the interview.

# To be solved

## [903: Stack The Crates](https://leetcode.com/problems/stack-the-crates/)
`;
const words = (s: string) => s.replace(/\[\[b\d+\]\]/g, "").split("\n").map((l) => l.replace(/^[#>\-\s*]+|`+\w*|\]\(.*$/g, "").trim()).filter((l) => /\w{2}/.test(l));

function fake(o: { down?: boolean; wild?: boolean } = {}) {
  const calls: LlmCall[] = []; let committed: ImportState | null = null;
  const env: ImportEnv = {
    catalog: [], prior: [], commit: async (s) => { committed = s; return Object.keys(s.drafts); },
    models: () => ({ provider: "gemini", model: "test", tier: "small", webUsd: 0, concurrency: 2, batchChars: 7000, price: (i, x) => (i + x) / 1e6 }),
    find: ({ lc }) => (lc === 901 ? { id: "p-901", title: "Count The Ponds" } : undefined), pageOf: (id) => (id === "p-901" ? "bfs" : null),
    pages: [{ id: "bfs", area: "dsa", title: "BFS", chapter: "Graphs" }, { id: "dp-1", area: "dsa", title: "One row", chapter: "DP" }], mistakes: [{ id: "visited-set", area: "dsa", name: "Forgot to mark nodes as visited" }],
    llm: async (c) => {
      calls.push(c); if (o.down) throw new Error("503"); const ids = [...c.user.matchAll(/^\[(d\d+)\]/gm)].map((m) => m[1]); let out: unknown = {};
      if (c.step === "rules") out = { shapes: [], cues: ["i wrote"], rules: ["Each link is a question."] };
      if (c.step === "sort") out = { pieces: ids.map((id) => ({ id, pages: o.wild ? ["no-such-page"] : c.user.includes(`[${id}] NEEDS PAGE`) ? ["dp-1"] : c.user.split(`[${id}]`)[1].split("---")[0].includes("water") ? ["bfs"] : ["bfs", "dp-1"], confidence: c.user.split(`[${id}]`)[1].split("---")[0].includes("water") ? 0.2 : 0.9 })) };
      if (c.step === "mistakes") out = { mistakes: ids.filter((id) => /note to self/.test(c.user.split(`[${id}]`)[1].slice(0, 20))).map((id) => ({ from: id, id: "visited-set", text: "Pushed the cell before marking it." })).concat([{ from: "d999", id: "visited-set", text: "made up" }]) };
      return { text: JSON.stringify(out), inTok: 10, outTok: 5, usd: 0.001, ms: 1 };
    },
  };
  return { env, calls, done: () => committed! };
}
async function go(o: Parameters<typeof fake>[0], cfg: Partial<ImportConfig> = {}) {
  const f = fake(o), g = buildImportGraph(f.env), cp = await g.run(g.start(initialState("r", parseMarkdown(DOC, "made up"), { ...backgroundConfig(DEFAULT_CONFIG), ...cfg }))); assert.equal(cp.next, null); return { ...f, s: f.done() };
}
const kept = (s: ImportState) => Object.values(s.drafts).filter((d) => d.accepted && !d.dupOf);
const whole = (s: ImportState) => kept(s).map((d) => `${d.title}\n${s.questions?.[d.question ?? ""]?.title ?? ""}\n${expand(s, d.md)}`).join("\n");

test("unfenced code is fenced without losing a character", () => {
  const md = "Some words first.\n\nclass Solution \\{\n    public int f(int\\[\\] a) \\{\n        return a\\[0\\];\n    \\}\n\\}\n\nAnd words after.", out = fenceCode(md), bare = (x: string) => x.replace(/[^a-z0-9]/gi, "");
  assert.match(out, /```/); assert.match(out, /int\[\] a/); assert.ok(bare(out).includes(bare("public int f(int[] a) { return a[0]; }"))); assert.ok(out.startsWith("Some words first.")); assert.ok(out.trimEnd().endsWith("And words after."));
});

test("your own words: every piece is filed, kinds told apart, unsure ones go to General", async () => {
  const { s, calls } = await go({}), by = (t: RegExp) => kept(s).find((d) => t.test(expand(s, d.md)))!;
  assert.deepEqual(Object.values(s.questions!).map((q) => [q.key, q.solved]), [["p-901", true], ["p-902", true], ["p-903", false]]);
  assert.equal(by(/Forgot to mark/).piece, "mistake"); assert.equal(by(/return -1/).piece, "attempt"); assert.equal(by(/walk\(g/).piece, "solution");
  assert.equal(by(/Forgot to mark/).question, "p-901"); assert.equal(by(/four neighbours/).question, null); assert.deepEqual(by(/four neighbours/).pages, ["bfs", "dp-1"]);
  assert.equal(by(/def paint/).topic, "dp-1", "a question Ascent doesn't have gets a lesson page"); assert.equal(by(/Drink water/).topic, null);
  assert.deepEqual(by(/Forgot to mark/).mistakes, [{ text: "Pushed the cell before marking it.", sig: "visited-set" }]);
  assert.ok(calls.every((c) => ["rules", "sort", "mistakes"].includes(c.step)));
});

test("nothing is ever lost: any settings, the AI down, wild answers, pieces left out by hand", async () => {
  const lines = words(DOC), miss = (s: ImportState) => { const t = whole(s); return lines.filter((l) => !t.includes(l.replace(/^\[|^\d+: /g, "").replace(/^\d+: /, ""))); };
  const off = { skip: false, mistakes: false, dedup: false, aiDedup: false, verify: false, autoFix: false, enrich: false, deepCoverage: false };
  for (const [o, cfg] of [[{}, {}], [{ down: true }, {}], [{ wild: true }, {}], [{}, { steps: { ...DEFAULT_CONFIG.steps, ...off } }]] as const) { const { s } = await go(o, cfg); assert.deepEqual(miss(s), []); assert.deepEqual(rescue(s), []); }
  // left out at the final review
  const f = fake(), g = buildImportGraph(f.env); let cp = await g.run(g.start(initialState("r", parseMarkdown(DOC, "x"), DEFAULT_CONFIG)));
  assert.equal(cp.interrupt?.node, "approve"); cp = await g.run(cp, { resume: {} }); assert.equal(cp.interrupt?.node, "final");
  const drafts = Object.fromEntries(Object.entries(cp.state.drafts).map(([k, d]) => [k, { ...d, accepted: false }])); cp = await g.run(cp, { resume: { drafts } });
  assert.equal(cp.next, null); assert.deepEqual(miss(f.done()), []); assert.ok(kept(f.done()).every((d) => d.topic === null && d.piece === "other"));
});

test("tidied notes: what was skipped or dropped is kept under General too", async () => {
  const f = fake({ down: true }), g = buildImportGraph(f.env), doc = parseMarkdown(DOC, "x"), st = initialState("r", doc, { ...backgroundConfig(DEFAULT_CONFIG), words: "tidy" });
  const sec = doc.sections.find((x) => /Odds/.test(x.title))!; void g;
  const s = { ...st, plan: Object.fromEntries(doc.sections.map((x) => [x.id, { topic: null, conf: 1, skip: x === sec ? { kind: "user" as const, why: "x", by: "user" as const } : { kind: "imported" as const, why: "had it", by: "rule" as const } }])) } as ImportState;
  const r = rescue(s); assert.ok(r.some((x) => x.covers.some((b) => /drink water/i.test(doc.blocks[b].text)))); assert.ok(!r.some((x) => x.covers.some((b) => /four neighbours/.test(doc.blocks[b].text))), "text already in the portal isn't added twice");
  assert.ok(r.some((x) => /Stack The Crates/.test(x.md)), "a heading with nothing under it is kept as well");
});

const Q = (key: string, id: string | null, solved = true) => ({ key, id, title: key, url: "", lc: 1, solved }) as never;
const base = { docText: "forgot the last row\ncount from one", replace: true, lessons: [{ id: "bfs", chapter: "graphs", tier: 1 }] as never, chapters: [{ id: "graphs", prereq: [] }] as never, titles: () => ({}), pageOf: () => "bfs", now: 5000, today: "2030-01-01", days: 20, noted: new Set<string>(), slipped: new Set(["p-3"]) };

test("applying: solved counts as completed, not revised; your own work is left alone", () => {
  const mine: Progress = { status: "done", revisedOn: "2029-12-30", updated: 1 }, custom = [{ id: "p-9", custom: true, title: "Old copy" }] as unknown as Problem[];
  const c = changesOf({ ...base, questions: [Q("p-1", "p-1"), Q("p-2", "p-2"), Q("p-3", "p-3"), Q("p-4", "p-4", false), Q("p-7", null), Q("p-9", "p-9")], progress: { "p-2": mine }, custom, notes: { "p-1": { body: "Forgot the last row", updated: 1 }, "p-3": { body: "something I added since", updated: 1 } } });
  assert.equal(c.progress["p-1"].status, "done"); assert.equal(c.progress["p-1"].revisedOn, null); assert.equal(c.progress["p-1"].from, "notes");
  assert.ok(!("p-2" in c.progress)); assert.ok(!("p-4" in c.progress)); assert.ok(c.progress["p-3"].due! <= c.progress["p-1"].due!, "one with a mistake comes up first");
  assert.ok(Object.values(c.progress).every((p) => !p.due || p.due > "2030-01-01")); assert.deepEqual(c.custom.map((p) => p.id), ["p-7"]); assert.deepEqual(c.added.map((p) => p.id), ["p-7"]);
  const old = changesOf({ ...base, questions: [Q("p-1", "p-1"), Q("p-3", "p-3")], custom: [], progress: { "p-1": { status: "done", from: "notes", updated: 1 }, "p-3": { status: "done", from: "notes", updated: 1 } } as never, notes: { "p-1": { body: "Forgot the last row", updated: 1 }, "p-3": { body: "something I added since", updated: 1 } } });
  const twin = changesOf({ ...base, questions: [Q("p-1", "p-1")], custom: [{ id: "p-x-old", custom: true, title: "a" }, { id: "p-x-mine", custom: true, title: "b" }] as unknown as Problem[], progress: { "p-x-old": { status: "done", from: "notes", updated: 1 } } as never, notes: { "p-x-old": { body: "count from one", updated: 1 }, "p-x-mine": { body: "only here", updated: 1 } } });
  assert.deepEqual(twin.custom.map((p) => p.id), ["p-x-mine"]); assert.deepEqual(twin.dropNotes, ["p-x-old"]); assert.equal(twin.progress["p-x-old"].status, "todo"); assert.equal(twin.before.progress["p-x-old"]?.status, "done");
  assert.deepEqual(old.dropNotes, ["p-1"]); assert.deepEqual(old.keptNotes, ["p-3"]);
});

test("undo puts everything back except what you've worked on since; restore does it again", () => {
  const was: Progress = { status: "done", from: "notes", updated: 1 } as Progress, start = { progress: { "p-1": was }, notes: { "p-1": { body: "Forgot the last row", updated: 1 } }, custom: [{ id: "p-9", custom: true, title: "Old copy" }] as unknown as Problem[] };
  const c = changesOf({ ...base, questions: [Q("p-1", "p-1"), Q("p-5", "p-5"), Q("p-6", "p-6"), Q("p-7", null), Q("p-9", "p-9")], ...start });
  const log = { id: "r", name: "x", at: 5000, stamp: 5000, notes: [], before: c.before, after: { progress: c.progress, custom: c.added }, said: {} } as unknown as ImportLog;
  const now = { progress: { ...start.progress, ...c.progress, "p-6": { ...c.progress["p-6"], revisedOn: "2030-01-02", updated: 6000 } }, notes: { "p-1": { body: "", updated: 5000 } }, custom: c.custom };
  const u = undoOf(log, now, 7000); assert.equal(u.progress["p-1"]?.updated, 7000); assert.equal(u.progress["p-5"], null); assert.ok(!("p-6" in u.progress)); assert.equal(u.notes["p-1"].body, "Forgot the last row"); assert.deepEqual(u.custom.map((p) => p.id), ["p-9"]);
  const back = { progress: { ...now.progress, "p-1": u.progress["p-1"]!, "p-5": { status: "todo" as const, updated: 7000 } }, notes: u.notes, custom: u.custom }, r = redoOf({ ...log, undone: 7000 }, back, 8000);
  assert.equal(r.progress["p-5"].status, "done"); assert.equal(r.progress["p-1"].updated, 8000); assert.ok(!("p-6" in r.progress)); assert.equal(r.notes["p-1"].body, ""); assert.deepEqual(r.custom.map((p) => p.id), ["p-7"]);
});

test("mistakes count by question, most frequent first; lessons show what holds beyond a question", () => {
  const n = (id: string, o: Partial<PortalNote>) => ({ id, kind: "imported", page: "", topic: "bfs", blocks: [], created: 1, updated: 1, ...o }) as PortalNote;
  const notes = [n("a", { page: "/problem/p-1", piece: "mistake", mistakes: [{ text: "x", sig: "s" }, { text: "y", sig: "s" }] }), n("b", { page: "/problem/p-2", piece: "solution", mistakes: [{ text: "z", name: "Mixed up names" }] }), n("c", { page: "/problem/p-3", mistakes: [{ text: "w", name: "mixed up names" }] }), n("d", { deleted: 1, mistakes: [{ text: "gone", sig: "s" }] }), n("e", { piece: "concept", topic: "dp-1", pages: ["dp-1", "bfs"] })];
  const s = slipsOf(notes, () => "Known"); assert.deepEqual(s.map((x) => [x.name, x.questions, x.times]), [["Mixed up names", 2, 2], ["Known", 1, 2]]);
  assert.equal(evidenceFromNotes(notes, () => "mistake:dsa.g.s").length, 4);
  const l = onLesson(Object.fromEntries(notes.map((x) => [x.id, x])), "bfs"); assert.deepEqual(l.notes.map((x) => x.id), ["e", "a"]); assert.deepEqual(l.questions, ["p-1", "p-2", "p-3"]);
});
