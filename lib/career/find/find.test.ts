import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { feedUrl, filterPosts, isIndia, levelOf, levelsFor, mergeRoles, normalise, placesOf, textOf, titleOk } from "./feeds.ts";
import { bankOf, bestMatch, haveOf, matchOne } from "./match.ts";
import { nextVisit, sinceLabel } from "./visit.ts";
import { spansOf } from "../keywords/extract.ts";
import { BOARDS, DEFAULT_PLACES, googleJobsUrl, indeedUrl, linkedinCompanyUrl, linkedinLevels, linkedinUrl, naukriUrl, wellfoundRole, wellfoundUrl } from "./search.ts";
import { dailyPicks, freshness, postedLabel, ranked, score, type Candidate } from "./picks.ts";
import { COMPANIES } from "../../../content/career/sources.ts";

const fx = (f: string) => JSON.parse(readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8"));

test("feeds: Greenhouse, Lever and Ashby (recorded) read into one shape; India only, whole words", () => {
  const gh = normalise("greenhouse", fx("greenhouse.json"));
  assert.ok(gh.every((p) => p.id.startsWith("gh-") && p.url.startsWith("https://")));
  const india = gh.filter(isIndia);
  assert.ok(india.length >= 3);
  assert.ok(!india.some((p) => /Indiana|Tokyo|Seoul/.test(p.location)), "Indiana, Tokyo and Seoul are not India");
  const lv = normalise("lever", fx("lever.json"));
  assert.ok(lv.length > 0 && lv.every((p) => p.id.startsWith("lv-") && p.postedAt?.match(/^\d{4}-\d{2}-\d{2}$/)));
  const abp = normalise("ashby", fx("ashby.json"));
  assert.ok(abp.length > 0 && abp.every((p) => p.url.includes("ashbyhq.com")));
  assert.ok(isIndia({ location: "IN-Bangalore-MSO" }) && isIndia({ location: "Remote - India" }) && isIndia({ location: "x", country: "IN" }));
  assert.ok(!isIndia({ location: "Remote, Indiana" }) && !isIndia({ location: "Indianapolis, Indiana, United States" }));
  assert.throws(() => feedUrl("greenhouse", "../../etc"));
  assert.equal(feedUrl("lever", "cred"), "https://api.lever.co/v0/postings/cred?mode=json");
});

test("titles: software roles at every level; places from locations", () => {
  assert.ok(titleOk("Software Engineer II, Payments"));
  assert.ok(titleOk("Senior Backend Developer"));
  assert.ok(titleOk("SDE 2"));
  assert.ok(!titleOk("Engineering Manager"));
  assert.ok(!titleOk("Solutions Engineer"));
  assert.ok(titleOk("Software Engineering Intern")); assert.ok(titleOk("Principal Software Engineer")); assert.ok(titleOk("Staff Engineer, Security Architecture"));
  assert.ok(!titleOk("Sales Engineer")); assert.ok(titleOk("Software Engineer, Support Tools"));
  assert.ok(!titleOk("Senior Backend Developer", { include: [], exclude: ["senior"] })); assert.ok(!titleOk("SDE 2", { include: ["golang"], exclude: [] }));
  assert.ok(!titleOk("Account Executive"));
  assert.deepEqual(placesOf({ location: "Bengaluru, India; Gurgaon" }), ["bengaluru", "gurugram"]);
  assert.deepEqual(placesOf({ location: "India", remote: true }), ["remote"]);
  const posts = [{ id: "1", title: "Software Engineer", location: "Mumbai, India", url: "u" }, { id: "2", title: "Software Engineer", location: "Bengaluru, India", url: "u" }, { id: "3", title: "Software Engineer", location: "India", url: "u" }];
  assert.deepEqual(filterPosts(posts, { places: ["bengaluru"] }).map((p) => p.id), ["2", "3"]); // a post naming no city stays
});

test("search links: LinkedIn, Naukri, Indeed, Google, Wellfound", () => {
  const q = { role: "Software Engineer", place: "bengaluru" as const, years: 4, days: 7 as const };
  const li = new URL(linkedinUrl(q));
  assert.equal(li.searchParams.get("location"), "Bengaluru, Karnataka, India");
  assert.equal(li.searchParams.get("f_TPR"), "r604800");
  assert.equal(li.searchParams.get("f_E"), "3,4");
  assert.equal(li.searchParams.get("sortBy"), "DD");
  const remote = new URL(linkedinUrl({ ...q, place: "remote", days: 1, easyApply: true }));
  assert.deepEqual([remote.searchParams.get("geoId"), remote.searchParams.get("f_WT"), remote.searchParams.get("f_TPR"), remote.searchParams.get("f_AL")], ["102713980", "2", "r86400", "true"]);
  assert.equal(naukriUrl(q), "https://www.naukri.com/software-engineer-jobs-in-bangalore?experience=4&jobAge=7");
  assert.equal(naukriUrl({ ...q, place: "remote" }), "https://www.naukri.com/software-engineer-jobs?experience=4&jobAge=7&wfhType=2");
  assert.match(indeedUrl(q), /^https:\/\/in\.indeed\.com\/jobs\?q=Software\+Engineer&l=Bengaluru%2C\+Karnataka&fromage=7&sort=date$/);
  assert.match(googleJobsUrl(q), /udm=8$/);
  assert.equal(wellfoundUrl({ ...q, role: "Senior Backend Engineer" }), "https://wellfound.com/role/l/backend-engineer/bangalore");
  assert.equal(wellfoundUrl({ ...q, place: "chennai" }), "");
  assert.equal(wellfoundRole("SDE 2"), "software-engineer");
  assert.equal(linkedinLevels(1), "2,3");
  assert.match(linkedinCompanyUrl("Razorpay", "Software Engineer", 7), /keywords=Software\+Engineer\+Razorpay/);
  assert.ok(DEFAULT_PLACES.includes("remote") && DEFAULT_PLACES.includes("chennai"));
  assert.ok(BOARDS[0].id === "linkedin");
});

test("sources: unique ids, real addresses, boards named", () => {
  const ids = new Set<string>();
  for (const c of COMPANIES) {
    assert.ok(!ids.has(c.id), `duplicate ${c.id}`); ids.add(c.id);
    assert.match(c.careers, /^https:\/\//);
    assert.ok(c.cities.length && c.cities.every(Boolean), c.id);
    if (c.board) assert.match(c.board.token, /^[a-z0-9][a-z0-9_.-]*$/);
  }
  assert.ok(COMPANIES.filter((c) => c.board).length >= 40);
});

test("picks: score, freshness, stable daily picks", () => {
  const today = "2026-12-17";
  assert.equal(freshness("2026-12-14", today), 1);
  assert.ok(freshness("2026-11-01", today) < 0.4 && freshness("2026-09-01", today) === 0.1);
  assert.equal(postedLabel("2026-12-16", today), "Posted yesterday");
  const mk = (key: string, p: Partial<Candidate> = {}): Candidate => ({ key, company: key, role: "SWE", ...p });
  const top = mk("a", { fitPct: 90, postedAt: "2026-12-16", companyRank: 0, followed: 3 });
  const mid = mk("b", { fitPct: 60, postedAt: "2026-12-10" });
  const low = mk("c", { fitPct: 20, postedAt: "2026-10-01" });
  assert.ok(score(top, today) > score(mid, today) && score(mid, today) > score(low, today));
  assert.deepEqual(ranked([low, mid, top], today).map((c) => c.key), ["a", "b", "c"]);
  // stable: a better candidate arriving later today doesn't push out a kept pick
  const first = dailyPicks([low, mid], today, 2);
  const better = mk("d", { fitPct: 100, postedAt: today, companyRank: 0, followed: 1 });
  assert.deepEqual(dailyPicks([low, mid, better], today, 2, { day: today, keys: first }), first);
  // once one is acted on (gone from the list), the best new one fills its slot; a new day starts fresh
  assert.deepEqual(dailyPicks([mid, better], today, 2, { day: today, keys: first }), ["b", "d"]);
  assert.deepEqual(dailyPicks([low, mid, better], "2026-12-18", 2, { day: today, keys: first }), ["d", "b"]);
});

test("levels: read from the title, and guessed from your years", () => {
  for (const [t, l] of [["SDE 1", "junior"], ["Software Engineer II", "mid"], ["Software Engineer III", "senior"], ["Sr. Backend Engineer", "senior"], ["Member of Technical Staff", "mid"], ["Senior Staff Engineer", "staff"], ["Graduate Engineer", "junior"], ["Software Engineering Intern", "intern"], ["Internal Tools Engineer", "mid"]]) assert.equal(levelOf(t), l, t);
  assert.equal(levelsFor(0)[0], "junior"); assert.equal(levelsFor(6)[0], "senior"); assert.equal(levelsFor(12)[0], "staff");
});
test("a description keeps its headings and lists, and nothing that could run", () => {
  const t = textOf('<h3>What you&rsquo;ll do</h3><ul><li><p>Build <b>APIs</b></p></li><li>Own &lt;T&gt; types</li></ul><script>alert(1)</script><p>Thanks&nbsp;all</p>');
  assert.equal(t, "**What you’ll do**\n- Build APIs\n- Own <T> types\n\nThanks all");
});
test("one role posted in two cities is one job; a different one with the same title is not", () => {
  const jd = "Design services in Golang and Kafka with strong ownership across teams and reliable delivery every quarter", p = (id: string, location: string, d = jd) => ({ id, title: "Backend Engineer", location, url: `u${id}`, postedAt: "2026-12-01", jd: d });
  const l = mergeRoles([p("1", "Bangalore, India"), p("2", "Hyderabad, India"), p("3", "Pune, India", "Completely unrelated words about mobile rendering pipelines")]);
  assert.equal(l.length, 2); assert.deepEqual(l[0].ids, ["1", "2"]); assert.equal(l[0].location, "Bengaluru; Hyderabad"); assert.equal(l[0].links[1].url, "u2");
});
test("match: the better resume wins, and too few words say nothing", () => {
  const bank = bankOf("Requirements: strong experience with Go, Kafka and Kubernetes. Nice to have: gRPC and PostgreSQL. You will build backend services."), a = haveOf("a", "Java", "Java Spring Boot"), b = haveOf("b", "Go", "Golang, Kafka, Kubernetes and PostgreSQL");
  assert.ok(bank.length >= 4); const m = bestMatch(bank, [a, b])!; assert.equal(m.id, "b"); assert.ok(m.pct > 60 && m.has.includes("Kafka") && m.missing.includes("gRPC")); assert.equal(matchOne(bank, a).has.length, 0);
  assert.equal(bestMatch(bank.slice(0, 2), [b]), undefined); assert.equal(bestMatch(bank, []), undefined);
});
test("a visit ends after four quiet hours, not on a reload", () => {
  const h = 3_600_000, a = nextVisit(null, 100 * h); assert.equal(a.last, 0); const b = nextVisit(a, 101 * h); assert.equal(b.last, 0); const c = nextVisit(b, 120 * h); assert.equal(c.last, 101 * h); assert.equal(nextVisit(c, 121 * h).last, 101 * h);
  const now = new Date(2026, 11, 30, 10).getTime(); assert.equal(sinceLabel(new Date(2026, 11, 29, 23).getTime(), now), "yesterday"); assert.equal(sinceLabel(new Date(2026, 11, 28, 9).getTime(), now), "Monday");
});
test("keywords are found where they stand, by any of their names, without overlaps", () => {
  const x = "We use Golang and PostgreSQL. Postgres is loved.", l = spansOf(x, [{ term: "Go", aliases: ["golang", "go"] }, { term: "PostgreSQL", aliases: ["postgres", "postgresql"] }]);
  assert.deepEqual(l.map((s) => [x.slice(s.from, s.to), s.term]), [["Golang", "Go"], ["PostgreSQL", "PostgreSQL"], ["Postgres", "PostgreSQL"]]);
});
