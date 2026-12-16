import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { findDuplicate, fromUrl, htmlToText, normaliseLink, normCompany, parsePosting, splitTitle } from "./posting.ts";

const fx = (f: string) => readFileSync(new URL(`./fixtures/${f}`, import.meta.url), "utf8");

test("Ashby page (real, trimmed): JobPosting data gives company, role, location, description, date", () => {
  const p = parsePosting(fx("ashby.html"), "https://jobs.ashbyhq.com/ramp/34413f8d-26bf-4bbc-8ade-eb309a0e2245");
  assert.equal(p.source, "jsonld");
  assert.equal(p.company, "Ramp");
  assert.match(p.role, /Software Engineer/);
  assert.ok(p.jd.length > 200);
  assert.match(p.postedAt ?? "", /^\d{4}-\d{2}-\d{2}$/);
});

test("Lever page (real, trimmed)", () => {
  const p = parsePosting(fx("lever.html"), "https://jobs.lever.co/cred/af4cc539-ea8b-4405-8067-2d7d729c9759");
  assert.equal(p.company.toLowerCase(), "cred");
  assert.ok(p.role.length > 3);
  assert.ok(p.location.length > 0);
});

test("Greenhouse pages (real, trimmed): hosted board title and a company's own page", () => {
  const h = parsePosting(fx("greenhouse.html"), "https://job-boards.greenhouse.io/anthropic/jobs/5456619008");
  assert.equal(h.company, "Anthropic");
  assert.equal(h.role, "3P Revenue Accounting & Reporting");
  const c = parsePosting(fx("greenhouse-custom.html"), "https://www.databricks.com/company/careers/open-positions/job?gh_jid=8805655002");
  assert.equal(c.company, "Databricks");
  assert.equal(c.role, "デリバリーソリューションアーキテクト");
});

test("LinkedIn, Google and Workday shapes", () => {
  const l = parsePosting(fx("linkedin.html"), "https://www.linkedin.com/jobs/view/senior-software-engineer-at-razorpay-4012345678/?trk=abc");
  assert.deepEqual([l.company, l.role, l.location], ["Razorpay", "Senior Software Engineer - Payments", "Bengaluru, Karnataka, India"]);
  assert.match(l.jd, /- Kafka, PostgreSQL/);
  const g = parsePosting(fx("google.html"), "https://www.google.com/about/careers/applications/jobs/results/123-software-engineer-iii");
  assert.deepEqual([g.company, g.role], ["Google", "Software Engineer III, Infrastructure, Core"]);
  const w = parsePosting(fx("workday.html"), "https://walmart.wd5.myworkdayjobs.com/en-US/WalmartExternal/job/Bangalore/Senior-SWE_R-123");
  assert.equal(w.company, "Walmart");
  assert.equal(w.role, "");
});

test("titles and addresses", () => {
  assert.deepEqual(splitTitle("Backend Engineer at Acme | Wellfound"), { role: "Backend Engineer", company: "Acme" });
  assert.deepEqual(splitTitle("Acme - Backend Engineer"), { company: "Acme", role: "Backend Engineer" });
  assert.equal(fromUrl("https://boards.greenhouse.io/phonepe/jobs/1").company, "Phonepe");
  assert.equal(fromUrl("https://jobs.lever.co/zeta/abc").ats, "lever");
  assert.equal(htmlToText("<p>A&amp;B</p><ul><li>one</li><li>two</li></ul>"), "A&B\n\n- one\n- two");
});

test("links: tracking stripped, LinkedIn by job id; duplicates by link or company + role", () => {
  assert.equal(normaliseLink("https://www.Example.com/jobs/1/?utm_source=x&gh_src=y&id=3"), "example.com/jobs/1?id=3");
  assert.equal(normaliseLink("https://jobs.lever.co/acme/123?lever-source=LinkedIn"), "jobs.lever.co/acme/123");
  assert.equal(normaliseLink("https://www.linkedin.com/jobs/view/senior-sde-at-acme-4012345678/?refId=1"), normaliseLink("https://in.linkedin.com/jobs/view/4012345678"));
  assert.equal(normaliseLink("https://www.linkedin.com/jobs/search/?currentJobId=4012345678&keywords=x"), "linkedin.com/jobs/view/4012345678");
  assert.equal(normCompany("Google LLC"), normCompany("google india"));
  assert.equal(normCompany("Razorpay Software Pvt. Ltd."), "razorpay");
  const now = Date.parse("2026-12-17T00:00:00Z");
  const jobs = [{ id: "a", company: "Google", role: "Software Engineer III", link: "https://careers.google.com/jobs/1?utm_medium=x", created: now - 40 * 86_400_000 }];
  assert.equal(findDuplicate(jobs, { link: "https://careers.google.com/jobs/1/", company: "", role: "" }, now)?.id, "a");
  assert.equal(findDuplicate(jobs, { company: "Google LLC", role: "software engineer iii" }, now), undefined); // older than 30 days
  assert.equal(findDuplicate(jobs, { company: "Google LLC", role: "Software Engineer III" }, now - 20 * 86_400_000)?.id, "a");
});

import { contactName, followUpTemplate, thankYouTemplate } from "./drafts.ts";
test("follow-up and thank-you templates", () => {
  assert.equal(contactName("Interviewer: Priya, asked about caching"), "Priya");
  const f = followUpTemplate({ company: "Acme", role: "SDE 2", appliedOn: "2026-12-02" }, "Asha");
  assert.match(f, /^Subject: Following up/);
  assert.match(f, /2 December/);
  assert.match(f, /Asha$/);
  assert.match(thankYouTemplate({ company: "Acme", role: "SDE 2", notes: "spoke to Rahul" }), /Hi Rahul,/);
});
