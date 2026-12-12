import { test } from "node:test";
import assert from "node:assert/strict";
import { keyFor, normDate, normText, showDate, skillKey, sameThing } from "./identity.ts";
import { applyPlan, editFact, planImport, resolve, shownItems, undoImport } from "./merge.ts";
import type { Candidate, Fact } from "./types.ts";

const opts = { duplicateMatch: "normal", conflict: "ask", importReview: "every" } as const;
const meta = (ref: string) => ({ source: "resume" as const, sourceRef: ref, sourceLabel: `${ref}.pdf`, now: 1 });

test("dates in any common spelling normalise to YYYY-MM", () => {
  for (const s of ["Jun 2019", "June 2019", "06/2019", "2019-06", "June, 2019", "6/2019", "2019/06/15", "15 Jun 2019"]) assert.equal(normDate(s), "2019-06", s);
  assert.equal(normDate("Present"), "present");
  assert.equal(normDate("2020"), "2020");
  assert.equal(showDate("2019-06"), "Jun 2019");
  assert.equal(showDate("2019-06", "mm/yyyy"), "06/2019");
});

test("identity keys ignore formatting", () => {
  assert.equal(skillKey("PostgreSQL"), skillKey("postgres"));
  assert.equal(skillKey("Node.js"), skillKey("node"));
  assert.equal(normText("  Razorpay,  Inc. "), "razorpay inc");
  const a = keyFor("experience", { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "", bullets: [], tech: [] });
  const b = keyFor("experience", { org: "razorpay", role: "SDE-2", start: "06/2019", end: "present", bullets: [], tech: [] });
  assert.equal(a, b);
  assert.equal(keyFor("link", { label: "GH", url: "https://www.github.com/jane/" }), keyFor("link", { label: "", url: "github.com/jane" }));
  assert.ok(sameThing("project:order pipeline service", "project:order pipeline servce", "loose"));
  assert.ok(!sameThing("project:order pipeline service", "project:order pipeline servce", "normal"));
});

const job = (over: Partial<Record<string, unknown>> = {}): Candidate<"experience"> => ({ section: "experience", data: { org: "Razorpay", role: "SDE 2", start: "Jun 2019", end: "May 2024", bullets: ["Built payouts"], tech: ["Go"], ...over } as never });

test("a fresh import is all new; re-importing the same file changes nothing", () => {
  const first = planImport([], [job(), { section: "skill", data: { name: "Go" } }], opts);
  assert.deepEqual(first.map((i) => i.kind), ["new", "new"]);
  const facts = applyPlan(first, meta("r1"));
  assert.equal(facts.length, 2);
  const again = planImport(facts, [job({ start: "06/2019" }), { section: "skill", data: { name: "golang" } }], opts);
  assert.deepEqual(again.map((i) => i.kind), ["same", "same"]);
  assert.equal(applyPlan(again, meta("r2")).length, 0);
});

test("duplicates inside one import are folded", () => {
  const p = planImport([], [job(), job({ bullets: ["Cut latency 40%"], tech: ["Kafka"] })], opts);
  assert.equal(p.length, 1);
  assert.deepEqual((p[0].merged as { bullets: string[] }).bullets, ["Built payouts", "Cut latency 40%"]);
});

test("extra detail enriches, a different end date conflicts, and undo restores", () => {
  const base = applyPlan(planImport([], [job()], opts), meta("r1"));
  const p = planImport(base, [job({ bullets: ["Built payouts", "Led 4 engineers"], end: "Aug 2024" })], opts);
  assert.equal(p[0].kind, "conflict");
  assert.deepEqual(p[0].diffs, [{ field: "end", old: "May 2024", new: "Aug 2024" }]);
  assert.equal(p[0].resolution, "keep"); // conflict policy "ask" defaults to keeping yours
  assert.equal((p[0].merged as { end: string }).end, "May 2024");
  assert.deepEqual((p[0].merged as { bullets: string[] }).bullets, ["Built payouts", "Led 4 engineers"]);
  const taken = resolve(p[0], "replace");
  assert.equal((taken.merged as { end: string }).end, "Aug 2024");
  const rows = applyPlan([taken], meta("r2"));
  assert.equal(rows.length, 2);
  assert.equal(rows[1].status, "superseded");
  const all: Fact[] = [...base.filter((f) => !rows.some((r) => r.id === f.id)), ...rows];
  const undo = undoImport(all, "r2");
  assert.equal(undo.find((f) => f.id === rows[0].id)?.status, "removed");
  assert.equal(undo.find((f) => f.id === base[0].id)?.status, "active");
});

test("the newest policy takes imported values; review modes filter what is shown", () => {
  const base = applyPlan(planImport([], [job()], opts), meta("r1"));
  const p = planImport(base, [job({ end: "Aug 2024" }), { section: "skill", data: { name: "Rust" } }], { ...opts, conflict: "newest" });
  assert.equal(p[0].resolution, "replace");
  assert.equal(shownItems(p, "accept-all").length, 1);
  assert.equal(shownItems(p, "every").length, 2);
});

test("a user edit supersedes and keeps history", () => {
  const [f] = applyPlan(planImport([], [job()], opts), meta("r1"));
  const [nf, old] = editFact(f as Fact<"experience">, { ...(f.data as unknown as Record<string, unknown>), role: "Senior SDE" } as never);
  assert.equal(nf.source, "user");
  assert.equal(old.status, "superseded");
  assert.equal(old.supersededBy, nf.id);
});
