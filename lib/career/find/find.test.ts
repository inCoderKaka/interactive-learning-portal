import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { feedUrl, filterPosts, isIndia, normalise, placesOf, titleOk } from "./feeds.ts";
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

test("titles: software roles at a mid level; places from locations", () => {
  assert.ok(titleOk("Software Engineer II, Payments"));
  assert.ok(titleOk("Senior Backend Developer"));
  assert.ok(titleOk("SDE 2"));
  assert.ok(!titleOk("Engineering Manager"));
  assert.ok(!titleOk("Solutions Engineer"));
  assert.ok(!titleOk("Software Engineering Intern"));
  assert.ok(!titleOk("Principal Software Engineer"));
  assert.ok(!titleOk("Staff Engineer, Security Architecture"));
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
  assert.equal(freshness("2026-11-01", today), 0);
  assert.equal(postedLabel("2026-12-16", today), "posted yesterday");
  const mk = (key: string, p: Partial<Candidate> = {}): Candidate => ({ key, kind: "lead", company: key, role: "SWE", created: 0, ...p });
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
