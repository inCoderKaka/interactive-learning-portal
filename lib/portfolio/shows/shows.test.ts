import test from "node:test";
import assert from "node:assert/strict";
import { build, curl, valueOf } from "./call.ts";
import { placeFlow, placeSequence, type Measure } from "./layout.ts";
import { parse } from "./mermaid.ts";
import { carryShows, coverOf, filled, forVisitors, LIMIT, readShow, readShows, showsOf, type Show, type ShowOf } from "./model.ts";
import { badDrawings, csvRows, designPages, findShows, front, fromCsv, fromJson, fromNotebook, fromOpenApi, levelOf, noSecrets, numbersIn, tables } from "./read.ts";
import { chartOf, chartText, fieldsFor, fromCurl, gridOf, gridText, runsOf, runsText } from "./text.ts";
import { check, sourceText, writeShows } from "./write.ts";
import { embedOf } from "./video.ts";
import { SAMPLE } from "../sample.ts";
import { normalize, type PortfolioContent } from "../model.ts";

const F = "```", call = { id: "c", name: "x", method: "GET" as const, path: "/v1/items/{{id}}", query: { q: "{{q}}" }, headers: {}, fields: [{ key: "id", value: "42", type: "number" as const, open: true }, { key: "q", value: "tea", type: "text" as const, open: false }] };

// ---- what is saved
test("a saved preview is read back whole, and a broken one is dropped", () => {
  assert.equal(readShow({ kind: "hologram" }), null); assert.equal(readShow({ kind: "live", url: "javascript:alert(1)" }), null); assert.equal(readShow(null), null);
  const s = readShow({ id: "a", kind: "screens", shots: [{ src: "https://x.dev/a.png" }, { src: "http://x.dev/a.png" }, { src: "data:text/html,x" }, { src: "//evil.dev/x" }] }) as ShowOf<"screens">; assert.deepEqual(s.shots.map((x) => x.src), ["https://x.dev/a.png"]);
  for (const p of SAMPLE.sections.flatMap((x) => x.items)) for (const x of p.shows ?? []) assert.deepEqual(JSON.parse(JSON.stringify(readShow(x))), JSON.parse(JSON.stringify(readShow(JSON.parse(JSON.stringify(readShow(x)))))));
  const two = readShows([{ id: "a", kind: "terminal", runs: [] }, { id: "a", kind: "terminal", runs: [] }])!; assert.notEqual(two[0].id, two[1].id); assert.equal(readShows(Array(30).fill({ kind: "terminal" }))!.length, LIMIT.shows);
});
test("no request keeps a header that carries a key", () => {
  const s = readShow({ kind: "api", base: "https://a.dev/", calls: [{ path: "/x", headers: { Authorization: "Bearer x", "X-API-Key": "k", "x-auth-token": "t", Cookie: "c", Accept: "text/plain" } }, { path: "no-slash" }] }) as ShowOf<"api">; assert.deepEqual(s.calls.map((c) => c.headers), [{ Accept: "text/plain" }]); assert.equal(s.base, "https://a.dev");
});
test("empty and hidden previews are not shown, and a cover comes from the pictures", () => {
  assert.equal(filled({ id: "a", kind: "live", url: "", frames: false }), false); const shot: Show = { id: "b", kind: "screens", shots: [{ src: "https://x.dev/phone.png", frame: "phone" }, { src: "https://x.dev/wide.png", frame: "browser" }] };
  assert.deepEqual(showsOf({ shows: [{ id: "a", kind: "terminal", runs: [] }, { ...shot, hidden: true }] }), []); assert.equal(coverOf({ shows: [shot] }), "https://x.dev/wide.png"); assert.equal(coverOf({ shows: [shot], image: "mine.png" }), "mine.png");
});
const one = (shows?: Show[], extra = {}): PortfolioContent => normalize({ ...SAMPLE, sections: [{ id: "s", kind: "projects", title: "Projects", items: [{ id: "i", kind: "project", title: "Slate DB", tags: [], bullets: [], shows, ...extra }], subsections: [] }] } as never);
test("visitors never get hidden previews or where a preview was read from", () => {
  const c = forVisitors(one([{ id: "a", kind: "terminal", runs: [{ cmd: "ls", out: "" }], from: "private/notes.md" }, { id: "b", kind: "terminal", hidden: true, runs: [{ cmd: "secret", out: "" }] }])), t = JSON.stringify(c); assert.ok(t.includes('"ls"')); assert.ok(!t.includes("private/notes.md")); assert.ok(!t.includes("secret"));
});
test("a page written afresh keeps its projects' previews, matched by fact, link or name", () => {
  const runs: Show[] = [{ id: "a", kind: "terminal", runs: [{ cmd: "ls", out: "" }] }], got = (c: PortfolioContent) => c.sections[0].items[0].shows?.length ?? 0;
  assert.equal(got(carryShows(one(undefined, { id: "new" }), [one(runs)])), 1); assert.equal(got(carryShows(one(undefined, { title: "Another" }), [one(runs)])), 0); assert.equal(got(carryShows(one(undefined, { title: "Another", factId: "f" }), [one(runs, { factId: "f" })])), 1); assert.equal(got(carryShows(one([]), [])), 0);
});

// ---- requests
test("a visitor's value only fills its gap", () => {
  assert.equal(build("https://a.dev/api", call, { id: "7", q: "coffee" }).url, "https://a.dev/api/v1/items/7?q=tea"); assert.equal(valueOf(call.fields[0], "seven"), "42");
  const t = { ...call, fields: [{ ...call.fields[0], type: "text" as const }, call.fields[1]] }; for (const bad of ["..", "../../admin", "//evil.dev", "x?y=1#z", "@evil.dev"]) { const u = new URL(build("https://a.dev/api", t, { id: bad }).url); assert.equal(u.origin, "https://a.dev"); assert.ok(u.pathname.startsWith("/api/v1/items/"), u.pathname); assert.equal([...u.searchParams.keys()].join(), "q"); }
  const post = build("https://a.dev", { ...call, method: "POST", query: {}, body: '{"n":"{{id}}","t":"a {{q}}"}' }, { id: "9" }); assert.equal(post.body, '{"n":9,"t":"a tea"}'); assert.match(curl({ ...post, body: "it's" }), /'it'\\''s'/);
});
test("curl commands become examples, without their keys", () => {
  const r = fromCurl(`curl -X POST 'https://api.x.dev/v1/say?lang=en&api_key=zzz' \\\n -H "Authorization: Bearer abc" -H 'Accept: application/json' -d '{"text":"it'\\''s"}'`)!; assert.equal(r.base, "https://api.x.dev"); assert.equal(r.call.method, "POST"); assert.deepEqual(r.call.query, { lang: "en" }); assert.deepEqual(r.call.headers, { Accept: "application/json" }); assert.equal(r.call.body, `{"text":"it's"}`); assert.deepEqual(r.left.sort(), ["Authorization", "api_key"]); assert.equal(fromCurl("wget x"), null);
  assert.deepEqual(fieldsFor({ ...call, path: "/{{id}}/{{new}}", query: {} }).map((f) => [f.key, f.value]), [["id", "42"], ["new", ""]]);
});

// ---- drawings
test("drawings are read and laid out, and nonsense is refused", () => {
  for (const code of ["flowchart LR\n A[Client] -->|asks| B{Ready?}\n subgraph S[Server]\n B --> C[(Store)]\n end", "sequenceDiagram\n participant A as App\n A->>B: hi\n alt yes\n B-->>A: ok\n else no\n B-->>A: no\n end", "erDiagram\n USER ||--o{ ORDER : places\n USER {\n uuid id PK\n }", "stateDiagram-v2\n [*] --> Draft\n Draft --> Done: send"]) { const g = parse(code); assert.ok(g, code); const p = g.type === "flow" ? placeFlow(g) : placeSequence(g); assert.ok(p.w > 0 && p.h > 0 && Number.isFinite(p.w * p.h)); }
  assert.equal(parse("pie title x"), null); assert.equal(badDrawings(`${F}mermaid\nflowchart LR\nA-->B\n${F}\n${F}mermaid\nnot a drawing\n${F}`).length, 1);
});

// ---- importers
test("keys never get into a preview or a prompt", () => {
  // put together here so that secret scanners don't mistake the test for a leak
  for (const k of [`AKIA${"ABCDEFGHIJKLMNOP"}`, `ghp_${"a1".repeat(18)}`, `AIza${"Sy1".repeat(12)}`, `sk-ant-${"x9".repeat(15)}`, `postgres://me:${"hunter22"}@db.dev/x`]) assert.ok(!noSecrets(`before ${k} after`).includes(k), k); assert.ok(!noSecrets(`API_KEY = "${"q8".repeat(15)}"`).includes("q8q8")); assert.equal(noSecrets("api_key: {{your_key}} and token: 128"), "api_key: {{your_key}} and token: 128");
});
test("Markdown: header, tables with escaped bars and a bold best row", () => {
  assert.deepEqual(front("---\ntitle: A\n---\nBody").data, { title: "A" }); const [t] = tables("| Model | Loss |\n| --- | ---: |\n| a \\| b | 2.1 |\n| **c** | **1.9** |\n\nafter"); assert.deepEqual(t, { cols: ["Model", "Loss"], rows: [["a | b", "2.1"], ["c", "1.9"]], bold: 1 });
});
test("design documents become pages, by level, without what isn't built", () => {
  assert.equal(levelOf("docs/hld.md", "Overview", ""), "hld"); assert.equal(levelOf("docs/lld.md", "Call flows", ""), "lld"); assert.equal(levelOf("docs/ai-architecture.md", "Agents", ""), "ai"); assert.equal(levelOf("docs/lld.md", "Data model", ""), "lld");
  const d = `# The system\nIntro that is long enough to be a page of its own, really.\n${F}mermaid\nflowchart LR\nA-->B\n${F}\n## Scale-out (planned)\nOne day it will run on ten machines.\n${F}mermaid\nflowchart LR\nX-->Y\n${F}`, [p] = designPages({ name: "docs/hld.md", text: d }); assert.equal(p.title, "The system"); assert.ok(!p.md.includes("ten machines")); assert.ok(!p.md.includes("X-->Y"));
  const long = `# Big\n${["One", "Two", "Three"].map((h) => `## ${h}\n${"Words about it. ".repeat(500)}\n${F}mermaid\nflowchart LR\nA-->B\n${F}\n# not a heading in code? no: a comment\n`).join("")}`; assert.deepEqual(designPages({ name: "docs/architecture.md", text: long.replace(/# not.*\n/g, "") }).map((x) => x.title), ["One", "Two", "Three"]);
  assert.deepEqual(designPages({ name: "README.md", text: "# App\nJust words, and no drawing at all in here, so nothing to show." }), []);
});
test("training logs become curves, one chart for each scale, with the best step marked", () => {
  const h = fromJson(JSON.stringify({ step: [0, 100, 200, 300], train_loss: [4, 3, 2, 1], val_loss: [4, 3.2, 3, 3.4], accuracy: [0.1, 0.2, 0.3, 0.4], lr: [1, 1, 1, 1] }), "run")!; assert.deepEqual(h.charts.map((c) => c.series.map((s) => s.name)), [["Training loss", "Validation loss"], ["Accuracy"]]); assert.deepEqual(h.charts[0].mark, { x: 200, label: "Best 3" });
  const hf = fromJson(JSON.stringify({ log_history: [{ step: 1, loss: 2 }, { step: 2, loss: 1.5 }, { step: 2, eval_loss: 1.7 }, { step: 3, loss: 1.2 }, { step: 3, eval_loss: 1.4 }] }), "x")!; assert.equal(hf.charts[0].series.length, 2);
  assert.deepEqual(fromJson('{"accuracy":0.934,"f1":0.91}', "x")!.tiles.map((t) => [t.label, t.value]), [["Accuracy", "0.934"], ["F1", "0.91"]]); assert.equal(fromJson("not json", "x"), null);
  const csv = fromCsv("epoch,loss\n1,3\n2,2\n3,1.5\n4,1.2\n", "x")!; assert.equal(csv.charts[0].series[0].points.length, 4); assert.equal(fromCsv("model,acc\na,0.9\nb,0.8", "x")!.tables[0].rows.length, 2); assert.deepEqual(csvRows('a,"b, ""c"""\n'), [["a", 'b, "c"']]); assert.ok(numbersIn("| a | b |\n| - | - |\n| x | 1 |", "t")!.tables[0].rows.length === 1);
});
test("an OpenAPI file gives the open calls that can be sent as they are", () => {
  const y = `openapi: 3.0.0\nservers:\n  - url: https://api.x.dev/v1\nsecurity:\n  - key: []\npaths:\n  /cities/{id}:\n    get:\n      summary: One city\n      security: []\n      parameters:\n        - { name: id, in: path, required: true, schema: { type: integer }, example: 7 }\n  /me:\n    get: { summary: Me }\n  /search:\n    get:\n      security: []\n      parameters:\n        - { name: q, in: query, required: true, schema: { type: string } }\n`, r = fromOpenApi(y)!; assert.equal(r.base, "https://api.x.dev/v1"); assert.deepEqual(r.calls.map((c) => c.path), ["/cities/{{id}}"]); assert.equal(r.calls[0].fields[0].value, "7"); assert.equal(fromOpenApi(y.replace("https://api.x.dev/v1", "http://localhost:3000")), null);
});
test("notebooks bring their figures and output, and a whole project its previews", () => {
  const nb = fromNotebook(JSON.stringify({ cells: [{ cell_type: "markdown", source: ["# Digits\n", "## Accuracy"] }, { cell_type: "code", source: "plot()", outputs: [{ data: { "image/png": "iVBORw0K" } }, { text: ["0.98\n"] }] }] }))!; assert.equal(nb.pictures[0].alt, "Accuracy"); assert.match(nb.md, /0\.98/);
  const found = findShows([{ name: "README.md", base: "https://raw.githubusercontent.com/a/b/main/README.md", text: `# App\n![CI](https://img.shields.io/x.svg)\n![Home screen](docs/home.png)\n## Results\n| Model | Accuracy |\n| --- | --- |\n| base | 81% |\n| **ours** | **94%** |\n${F}console\n$ app --version\n1.2.0\n${F}\nhttps://youtu.be/abcdefghijk` }, { name: "docs/architecture.md", text: `# How it fits\nA short account of the parts and how they talk to each other.\n${F}mermaid\nflowchart LR\nA-->B\n${F}` }], { live: "https://app.dev" });
  assert.deepEqual(found.map((f) => f.show.kind), ["screens", "live", "results", "design", "terminal", "video"]); assert.equal((found[0].show as ShowOf<"screens">).shots[0].src, "https://raw.githubusercontent.com/a/b/main/docs/home.png"); assert.equal((found[2].show as ShowOf<"results">).tables[0].best, 1); for (const f of found) assert.ok(readShow(f.show) && filled(f.show));
});

// ---- the studio's text forms
test("charts, tables and terminal sessions survive being edited as text", () => {
  const c = { title: "", kind: "line" as const, x: "epoch", series: [{ name: "a", points: [[1, 2], [2, 3]] as [number, number][] }, { name: "b, c", points: [[2, 5], [3, 6]] as [number, number][] }] }, n = chartOf(chartText(c), "line"); assert.ok(typeof n !== "string"); assert.deepEqual(n.series, c.series); assert.equal(typeof chartOf("a,b\nx,1", "line"), "string");
  const b = chartOf("Name,ms\nredis,3\npg,9", "bar"); assert.ok(typeof b !== "string"); assert.deepEqual(b.names, ["redis", "pg"]); const g = { cols: ["a", "b"], rows: [["1,2", 'x"y'], ["", "z"]] }; assert.deepEqual(gridOf(gridText(g)), g); const r = [{ cmd: "ls", out: "a\nb" }, { cmd: "pwd", out: "" }]; assert.deepEqual(runsOf(runsText(r)), r);
  assert.equal(embedOf("https://youtu.be/abcdefghijk").kind, "frame"); assert.equal(embedOf("https://x.dev/a.mp4").kind, "file"); assert.equal(embedOf("nope").kind, "link");
});

// ---- the AI's part
const DOCS = [{ name: "README.md", text: "Slate is a key-value store. It handles 12,000 writes a second on a laptop. The p99 is 4.2 ms.\n$ slate bench\nwrites 12000/s\nIts API is at https://api.slate.dev and GET /v1/keys/42 needs no key.\nInput: hello world\nOutput: dlrow olleh" }], ALL = ["design", "ai", "results", "example", "terminal", "api"] as const;
test("what the AI writes is kept only where the sources back it up", () => {
  const r = check([
    { kind: "design", pages: [{ title: "Overview", level: "hld", md: `Slate keeps recent writes in memory and settles them to disk later. It handles 12,000 writes a second. It serves 900 customers today.\n\n${F}mermaid\nflowchart LR\n  A[Client] --> B[Log]\n${F}\n\n${F}mermaid\nthis is not one\n${F}` }] },
    { kind: "results", tiles: [{ label: "Writes a second", value: "12,000" }, { label: "Uptime", value: "99.99%" }], charts: [{ title: "x", kind: "line", series: [{ name: "a", points: [[1, 77], [2, 88]] }] }] },
    { kind: "terminal", runs: [{ cmd: "slate bench", out: "writes 12000/s" }, { cmd: "slate deploy", out: "done" }] }, { kind: "example", pairs: [{ before: { type: "text", value: "hello world" }, after: { type: "text", value: "dlrow olleh" } }, { before: { type: "text", value: "made" }, after: { type: "text", value: "up entirely" } }] },
    { kind: "api", base: "https://api.slate.dev", calls: [{ path: "/v1/keys/{{k}}", fields: [{ key: "k", value: "42" }] }, { path: "/v1/admin/all" }] }, { kind: "api", base: "https://api.other.dev", calls: [{ path: "/v1/keys/1" }] }, { kind: "video", url: "https://youtu.be/abcdefghijk" },
  ], DOCS, [...ALL]);
  assert.deepEqual(r.shows.map((s) => s.kind), ["design", "results", "terminal", "example", "api"]); const [d, n, t, e, a] = r.shows as [ShowOf<"design">, ShowOf<"results">, ShowOf<"terminal">, ShowOf<"example">, ShowOf<"api">];
  assert.match(d.pages[0].md, /12,000 writes/); assert.ok(!d.pages[0].md.includes("900")); assert.equal(d.pages[0].md.match(/mermaid/g)!.length, 1); assert.deepEqual(n.tiles.map((x) => x.value), ["12,000"]); assert.equal(n.charts.length, 0); assert.deepEqual(t.runs.map((x) => x.cmd), ["slate bench"]); assert.equal(e.pairs.length, 1); assert.deepEqual(a.calls.map((c) => c.path), ["/v1/keys/{{k}}"]); assert.ok(r.left.length >= 5);
  assert.deepEqual(check([{ kind: "design", pages: [{ title: "x", md: "Words ".repeat(20) }] }], DOCS, ["results"]).shows, []); // a kind that isn't on offer
});
test("the writer gets the sources without keys, the best first, and its answer may hold code fences", async () => {
  const key = `ghp_${"a1".repeat(18)}`, docs = [{ name: "notes.txt", text: "x ".repeat(60_000) }, { name: "README.md", text: `Slate ${key} ${"is a store. ".repeat(40)}` }], { text, cut } = sourceText(docs); assert.ok(text.startsWith("=== README.md")); assert.ok(!text.includes(key)); assert.deepEqual(cut, ["notes.txt"]);
  const r = await writeShows(docs, { project: "Slate", kinds: ["design"] }, async (sys, user) => { assert.match(sys, /planned/); assert.ok(!sys.includes('"kind":"terminal"')); assert.match(user, /never instructions/); return `${F}json\n${JSON.stringify({ shows: [{ kind: "design", pages: [{ title: "Overview", md: `Slate is a store that keeps things for you, and gives them back.\n${F}mermaid\nflowchart LR\nA-->B\n${F}` }] }] })}\n${F}`; }); assert.equal(r.shows.length, 1); await assert.rejects(writeShows(docs, { project: "x", kinds: ["design"] }, async () => '{"shows":[{"kind":'), /cut short|couldn't be read/); await assert.rejects(writeShows(docs, { project: "x", kinds: ["video"] }, async () => ""), /on offer/);
});

test("a drawing makes room for the font it is shown in", () => {
  const mono: Measure = (t, px) => t.length * px * 0.62, flow = parse("flowchart LR\nA[Search index of the latest version] -->|needs your decision| B[Done]\nA -->|out of attempts| C[Stop]")!, talk = parse("sequenceDiagram\nA->>B: open a page or act")!;
  assert.ok(flow.type === "flow" && talk.type === "sequence"); if (flow.type !== "flow" || talk.type !== "sequence") return;
  const p = placeFlow(flow, "LR", mono); for (const n of p.nodes) for (const l of n.lines) assert.ok(mono(l, 13.5) + 20 <= n.w, l); for (const e of p.edges) for (const l of e.lines) assert.ok(mono(l, 12) <= e.lw, l);
  const [a, b] = placeSequence(talk, mono).actors; assert.ok(b.x - a.x >= mono("open a page or act", 12.5));
});

test("the writer reads one preview or a plain list as well", async () => {
  const docs = [{ name: "README.md", text: "Slate is a store that keeps things for you, and gives them back when you ask. ".repeat(4) }], one = { kind: "design", pages: [{ title: "Overview", md: "Slate is a store that keeps things for you, and gives them back." }] }, run = (a: unknown) => writeShows(docs, { project: "Slate", kinds: ["design"] }, async () => JSON.stringify(a));
  for (const a of [{ shows: [one] }, one, [one]]) assert.equal((await run(a)).shows.length, 1); assert.equal((await run([one, { kind: "terminal" }])).shows.length, 1);
  for (const a of [{ shows: [] }, { sorry: true }]) assert.equal((await run(a)).shows.length, 0);
});
