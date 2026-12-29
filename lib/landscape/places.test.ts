import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createJiti } from "jiti";
import { CAREER_SUMMIT, CAREER_TRAILS, LEARN_SUMMIT, LEARN_TRAILS } from "./trails.gen.ts";
import { CAREER, SIDES, reachedIn, walkedOf, type CareerData } from "./career.ts";

const root = new URL("../../", import.meta.url).pathname, load = createJiti(import.meta.url, { alias: { "@": root } });
const { whereIs, STEPS } = await load.import<typeof import("./places.ts")>("./places.ts"), { SITE, SETTINGS, takesNotes } = await load.import<typeof import("../sitemap.ts")>("../sitemap.ts");
type P = [number, number];
const pages = JSON.parse(readFileSync(root + "scripts/landscape/pages.json", "utf8")) as Record<"learn" | "career", Record<string, number>>;
const flat = (p: P[]) => p.slice(1).reduce((s, a, i) => s + Math.hypot(a[0] - p[i][0], a[1] - p[i][1]), 0);
const MAP = { learn: [LEARN_TRAILS, LEARN_SUMMIT], career: [CAREER_TRAILS, CAREER_SUMMIT] } as unknown as Record<"learn" | "career", [Record<string, P[]>, P]>;

for (const place of ["learn", "career"] as const) {
  const [trails, top] = MAP[place], ids = Object.keys(pages[place]);
  test(`${place}: every side climbs to the same summit from its own direction`, () => {
    const sides = ids.map((id) => { const t = trails[id], [u, v] = t[0], e = t[t.length - 1]; assert.ok(Math.hypot(e[0] - top[0], e[1] - top[1]) < 0.02, `${id} ends at the summit`); return (Math.atan2(v - top[1], u - top[0]) * 180) / Math.PI; }).sort((a, b) => a - b);
    sides.forEach((a, i) => { const gap = i ? a - sides[i - 1] : a + 360 - sides[sides.length - 1]; assert.ok(gap > 30, `two trails start within ${gap.toFixed(0)} degrees of each other`); });
  });
  test(`${place}: more to do means a longer trail`, () => { for (const a of ids) for (const b of ids) if (pages[place][a] > pages[place][b]) assert.ok(flat(trails[a]) > flat(trails[b]), `${a} should be longer than ${b}`); });
  test(`${place}: every page has one place, and no two share it`, () => {
    const hrefs = [...SITE[place].flatMap((p) => [p.href, ...(p.tabs ?? []).map((t) => t.href)]), SETTINGS[place].href, "/settings", "/feedback"].filter((h) => !["/learn", "/career/journey", "/learn/today", "/career/today"].includes(h)), seen = new Map<string, string>();
    for (const h of new Set(hrefs)) { const w = whereIs(h, place); assert.ok(w, `${h} has no place`); assert.ok(w.at || (w.trail && w.trail in trails), `${h} is on the other mountain`); const k = JSON.stringify([w.at ?? [w.trail, w.t]]); assert.ok(!seen.has(k), `${h} and ${seen.get(k)} share a place`); seen.set(k, h); }
  });
}
test("notes are pinned on Learn's pages only", () => {
  for (const p of ["/learn/today", "/learn", "/learn/hash-maps", "/problem/two-sum", "/design/url-shortener", "/practice/questions", "/review", "/mock", "/roadmap", "/progress", "/profile"]) assert.ok(takesNotes(p), p);
  for (const p of ["/", "/notes", "/settings", "/learn/settings", "/career/settings", "/feedback", "/admin", "/login", "/design/cat", "/design/controls", "/design/portfolio", ...SITE.career.flatMap((x) => [x.href, ...(x.tabs ?? []).map((t) => t.href)])]) assert.ok(!takesNotes(p), p);
});
test("every lesson has its own place on its area's trail", () => {
  for (const [area, l] of Object.entries(STEPS)) { const at = l.map((s) => whereIs(`/learn/${s.id}`, "learn")); at.forEach((w, i) => { assert.equal(w?.trail, area); if (i) assert.ok(w!.t! > at[i - 1]!.t!, `${l[i].id} comes after ${l[i - 1].id}`); }); }
});
test("career camps are in order up each side", () => { for (const s of SIDES) { const t = CAREER[s].camps.map((c) => c.t); t.forEach((x, i) => assert.ok(x > (t[i - 1] ?? 0) && x <= 1)); } });

const none: CareerData = { facts: [], docs: [], jobs: [], profiles: { linkedin: false, github: false }, find: { roles: [], follow: [] } };
test("nothing saved, nothing walked", () => { for (const [s, got] of Object.entries(reachedIn(none))) { assert.ok(got.every((x) => !x), s); assert.deepEqual(walkedOf(s as "jobs", got), []); } });
test("a job at interviews passes every stage below it, even a skipped one, but not the offer", () => {
  const got = reachedIn({ ...none, jobs: [{ stages: ["saved", "applied", "interviewing"], docId: "r1" }, { stages: ["saved", "applied", "rejected"] }] });
  assert.deepEqual(got.jobs, [true, true, true, true, true, true, true, false]); assert.deepEqual(got.resumes, [false, false, true]);
});
test("a saved job is not an application", () => { const got = reachedIn({ ...none, jobs: [{ stages: ["saved"], docId: "r1", portfolioLink: "x" }] }); assert.equal(got.jobs.filter(Boolean).length, 3); assert.equal(got.resumes[2], false); assert.equal(got.portfolio[2], false); });
test("removed details and deleted documents don't count", () => {
  const fact = (section: string, status: string, data: object = {}) => ({ section, status, source: "user", data }) as CareerData["facts"][number];
  const got = reachedIn({ ...none, facts: [fact("basics", "active", { field: "name", value: "A" }), fact("basics", "active", { field: "email", value: "a@b.c" }), fact("experience", "removed"), fact("project", "active")], docs: [{ kind: "resume", role: "base", deleted: 1 }, { kind: "portfolio", role: "base", activeVersion: "v1" }] });
  assert.deepEqual(got.details, [true, false, false, false, true, false, false]); assert.deepEqual(got.resumes, [false, false, false]); assert.deepEqual(got.portfolio, [true, true, false]);
});
