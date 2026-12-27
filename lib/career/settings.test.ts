import { test } from "node:test";
import assert from "node:assert/strict";
import { cleanRoles, DEFAULT_ATS, MAX_ROLES, pdfFileName, resolveCareer } from "./config.ts";
import { atsRules } from "./resume/ats.ts";
import { MISTAKE_PRESETS, resolveProfile } from "../profile/config.ts";

test("career prefs merge over region defaults", () => {
  const d = resolveCareer();
  assert.equal(d.region, "india");
  assert.ok(d.platforms.includes("naukri"));
  assert.equal(d.pageSize, "a4");
  const us = resolveCareer({ region: "us", truthGuard: "strict", importReview: "accept-all" });
  assert.equal(us.pageSize, "letter");
  assert.equal(us.salaryUnit, "usd-year");
  assert.ok(!us.platforms.includes("naukri"));
  assert.equal(us.truthGuard, "strict");
  assert.equal(us.importReview, "accept-all");
});

test("old stages become states: labels and colours kept, custom stages added, empty list gives defaults", () => {
  const c = resolveCareer({ stages: [{ id: "applied", label: "Sent", color: "x" }, { id: "interview", label: "Loop", color: "y" }, { id: "s-1", label: "Recruiter call", color: "z" }] });
  assert.equal(c.states.find((s) => s.id === "applied")?.label, "Sent");
  assert.equal(c.states.find((s) => s.id === "interviewing")?.label, "Loop");
  assert.equal(c.states.find((s) => s.id === "s-1")?.group, "active");
  assert.equal(resolveCareer({ stages: [] }).states.length, 10);
  assert.equal(resolveCareer().weeklyTarget, 10);
});

test("ATS rules: per-rule changes, clamping, page warning follows the rule", () => {
  const c = resolveCareer({ ats: { pages: { max: 2 }, numbers: { pct: 140 }, phone: { on: false } } });
  assert.equal(c.ats.pages.max, 2);
  assert.equal(c.ats.numbers.pct, 100);
  assert.equal(c.ats.phone.on, false);
  assert.equal(c.ats.email.on, true);
  assert.equal(c.pageWarning, 2);
  assert.equal(resolveCareer({ ats: { pages: { on: false } } }).pageWarning, 0);
  assert.deepEqual(resolveCareer().ats, DEFAULT_ATS);
});

test("ATS checks skip rules that are off and use thresholds", () => {
  const text = "Jane Doe jane@x.com\nExperience\n• Built 3 services\n• Led team\n• Cut cost 20%\n" + "word ".repeat(300);
  const all = atsRules(text, 1);
  assert.ok(all.some((c) => c.id === "phone"));
  const off = atsRules(text, 1, resolveCareer({ ats: { phone: { on: false } } }).ats);
  assert.ok(!off.some((c) => c.id === "phone"));
  const nums = atsRules(text, 1, resolveCareer({ ats: { numbers: { pct: 70 } } }).ats).find((c) => c.id === "numbers")!;
  assert.equal(nums.ok, false); // 2 of 3 = 67% < 70%
  assert.equal(atsRules(text, 2, resolveCareer({ ats: { pages: { max: 2 } } }).ats).find((c) => c.id === "pages")!.ok, true);
});

test("PDF file name pattern", () => {
  assert.equal(pdfFileName("{name}_Resume_{company}", { name: "Asha Rao", company: "Razorpay" }), "Asha_Rao_Resume_Razorpay.pdf");
  assert.equal(pdfFileName("{name}_Resume_{company}", { name: "Asha" }), "Asha_Resume.pdf");
  assert.equal(pdfFileName("", {}), "Resume.pdf");
});

test("profile prefs: defaults and mistake presets", () => {
  const d = resolveProfile();
  assert.equal(d.mistakePreset, "medium");
  assert.deepEqual(d.mistakeRule, MISTAKE_PRESETS.medium);
  assert.equal(d.aiSummary, false);
  assert.equal(d.usage, true);
  assert.equal(d.sensitive, false);
  assert.equal(d.historyKept, "forever");
  assert.equal(resolveProfile({ mistakePreset: "strict" }).mistakeRule.times, 4);
  const c = resolveProfile({ mistakePreset: "custom", mistakeCustom: { times: 0, windowDays: 30 } }).mistakeRule;
  assert.equal(c.times, 1);
  assert.equal(c.windowDays, 30);
});

test("roles to search for: trimmed, none twice, kept up to the most allowed", () => {
  assert.deepEqual(cleanRoles([" SDE 2 ", "sde 2", "", 7, "Backend engineer"]), ["SDE 2", "Backend engineer"]);
  const many = Array.from({ length: MAX_ROLES + 5 }, (_, i) => `Role ${i + 1}`);
  assert.equal(cleanRoles(many).length, MAX_ROLES);
  assert.deepEqual(resolveCareer({ find: { roles: many.slice(0, 12) } } as Parameters<typeof resolveCareer>[0]).find.roles, many.slice(0, 12));
});
