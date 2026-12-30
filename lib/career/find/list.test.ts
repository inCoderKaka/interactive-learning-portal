import { test } from "node:test";
import assert from "node:assert/strict";
import { countIf, finder, filtering, sorted, sortFor, SORTS, wanted, type Ctx, type Listed, type Wants } from "./list.ts";
import { agoLabel } from "./picks.ts";
import { findJob, sortJobs } from "../apply/sort.ts";
import type { Application } from "../apply/types.ts";

const ctx: Ctx = { today: "2026-12-30", years: 4, last: 1000, fits: true }, any: Wants = { levels: [], cities: [], posted: 0, match: 0, only: [] };
const mk = (key: string, p: Partial<Listed> = {}): Listed => ({ key, company: key, role: "Software Engineer", location: "Bengaluru", level: "mid", seenAt: 0, ...p });
const l = [
  mk("starred", { fitPct: 57, fitOf: 20, postedAt: "2026-12-29", companyRank: 0, followed: 1, seenAt: 2000 }), mk("old", { fitPct: 90, fitOf: 20, postedAt: "2026-10-01", location: "Pune" }),
  mk("today", { fitPct: 64, fitOf: 20, postedAt: "2026-12-30", level: "senior", contact: true }), mk("unread", { postedAt: "2026-12-24", location: "India" }), mk("undated", { fitPct: 68, fitOf: 20, location: "Remote - India", seenAt: 2000 }),
];
const keys = (x: Listed[]) => x.map((i) => i.key).join(" "), pass = (p: Partial<Wants>, c = ctx) => keys(l.filter((i) => wanted(i, { ...any, ...p }, c)));

test("best match goes by the percentage shown, from the first row down; a job without one comes last", () => {
  assert.equal(keys(sorted(l, "fit", ctx)), "old undated today starred unread");
  for (let n = 0; n < 40; n++) { const r = Array.from({ length: 60 }, (_, k) => mk(`${n}-${k}`, { company: `c${k % 5}`, fitPct: (k * 37 + n * 11) % 101, fitOf: 5 + (k % 20), postedAt: `2026-12-${10 + (k % 20)}` })), p = sorted(r, "fit", ctx).map((i) => i.fitPct!); assert.deepEqual(p, [...p].sort((a, b) => b - a)); }
});
test("newest goes by date, undated last; company by name whatever the case; recommended is its own order", () => {
  assert.equal(keys(sorted(l, "new", ctx)), "today starred unread old undated");
  assert.deepEqual(sorted([mk("1", { company: "zeta" }), mk("2", { company: "Acme" }), mk("3", { company: "beta" })], "company", ctx).map((i) => i.company), ["Acme", "beta", "zeta"]);
  assert.equal(sorted(l, "top", ctx)[0].key, "starred");
  for (const s of SORTS) assert.equal(sorted(l, s.id, ctx).length, l.length);
  assert.equal(sortFor("fit", false), "top"); assert.equal(sortFor("fit", true), "fit"); assert.equal(sortFor("new", false), "new");
});
test("filters: each on its own, together, and the count beside an option is what choosing it leaves", () => {
  assert.equal(pass({}), "starred old today unread undated"); assert.equal(pass({ levels: ["senior"] }), "today");
  assert.equal(pass({ cities: ["pune"] }), "old unread"); assert.equal(pass({ cities: ["remote"] }), "unread undated"); // a job naming no city fits every city
  assert.equal(pass({ posted: 1 }), "starred today"); assert.equal(pass({ posted: 7 }), "starred today unread"); // no date: not known to be recent
  assert.equal(pass({ match: 60 }), "old today undated"); assert.equal(pass({ match: 60 }, { ...ctx, fits: false }), pass({})); // no resume: it can't empty the list
  assert.equal(pass({ only: ["new"] }), "starred undated"); assert.equal(pass({ only: ["new", "starred"] }), "starred"); assert.equal(pass({ only: ["referral"] }), "today"); assert.equal(pass({ only: ["new"] }, { ...ctx, last: 0 }), "");
  assert.equal(pass({ posted: 7, match: 60 }), "today"); assert.equal(countIf(l, { ...any, posted: 7 }, ctx, { match: 60 }), 1);
  assert.ok(!filtering(any, ctx)); assert.ok(filtering({ ...any, posted: 3 }, ctx)); assert.ok(!filtering({ ...any, match: 60 }, { fits: false }));
});
test("search: every word starts a word of the job, old city names work, and so do skills", () => {
  const i = mk("k", { role: "Full-Stack Engineer (C++)", company: "MongoDB", location: "Bengaluru; Gurugram", post: { bank: [["Kafka", 1], ["Spring Boot", 0]] } }), f = (q: string) => finder(q)(i);
  for (const q of ["", "  ", "mongo", "engineer mongo", "full stack", "Bangalore", "gurgaon", "c++", "kafka", "spring", "eng beng"]) assert.ok(f(q), q);
  for (const q of ["go", "kafka pune", "stackk", "(((x"]) assert.ok(!f(q), q);
});
test("how long ago", () => { assert.deepEqual(["2026-12-30", "2026-12-29", "2026-12-20", "2026-10-30", undefined].map((d) => agoLabel(d, ctx.today)), ["today", "yesterday", "10 days ago", "2 months ago", ""]); });
test("applications: newest, oldest, next step, company, and finding one", () => {
  const j = (id: string, company: string, appliedOn?: string, created = 1): Application => ({ id, company, role: "SDE 2", stage: "applied", appliedOn, created, updated: 1 }), a = [j("a", "zeta", "2026-12-01"), j("b", "Acme", "2026-12-20"), j("c", "Beta", undefined), j("d", "acme", "2026-12-10")], due: Record<string, string> = { a: "2026-12-31", c: "2026-12-30" };
  const o = (s: Parameters<typeof sortJobs>[1]) => sortJobs(a, s, (x) => due[x.id]).map((x) => x.id).join("");
  assert.equal(o("new"), "bdac"); assert.equal(o("old"), "adbc"); assert.equal(o("company"), "bdca"); assert.equal(o("step"), "cabd"); assert.equal(a[0].id, "a");
  assert.ok(findJob("acme sde")(a[1])); assert.ok(!findJob("acme beta")(a[1]));
});
