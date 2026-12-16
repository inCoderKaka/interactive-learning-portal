import { test } from "node:test";
import assert from "node:assert/strict";
import type { Application } from "./types.ts";
import { DEFAULT_RULES, DEFAULT_STATES, migrateStages, normaliseStates } from "./statedefs.ts";
import { applyExternal, applyRuleMove, atNoon, currentState, dayOf, daysInStates, dismissMove, editEvent, evaluateRules, eventsOf, isForward, likelyMoves, move, stateAt } from "./states.ts";
import { candidateSteps, dueLabel, dueSteps, icsFor, nextStep, setMyStep, stepDone, stepSkip, stepSnooze } from "./next.ts";
import { countInWeek, funnel, inLoops, paceStatus, weekOf, weeklyStreak } from "./pace.ts";

const S = DEFAULT_STATES, R = DEFAULT_RULES;
const T0 = atNoon("2026-12-01");
const DAY = 86_400_000;
const job = (p: Partial<Application> = {}): Application => ({ id: "j1", company: "Acme", role: "SDE 2", stage: "", created: T0, updated: T0, ...p });

test("backfill: old rows read as if they had a history, and render the same", () => {
  assert.equal(currentState(job()), "saved");
  const old = job({ appliedOn: "2026-12-02", stage: "interview", updated: T0 + 5 * DAY });
  const ev = eventsOf(old);
  assert.deepEqual(ev.map((e) => [e.from, e.to, e.by]), [["saved", "applied", "import"], ["applied", "interviewing", "import"]]);
  assert.equal(currentState(old, S), "interviewing");
  assert.equal(currentState(job({ appliedOn: "2026-12-02", stage: "closed" }), S), "rejected");
  assert.equal(currentState(job({ appliedOn: "2026-12-02", stage: "applied" }), S), "applied");
});

test("migrating stages keeps labels and colours, maps ids, adds custom stages before Interviewing", () => {
  const st = migrateStages([{ id: "applied", label: "Sent", color: "red" }, { id: "closed", label: "Done", color: "grey" }, { id: "s-x", label: "Team match", color: "blue" }]);
  assert.equal(st.find((s) => s.id === "applied")?.label, "Sent");
  assert.equal(st.find((s) => s.id === "rejected")?.label, "Done");
  const ids = st.map((s) => s.id);
  assert.ok(ids.indexOf("s-x") < ids.indexOf("interviewing"));
  assert.equal(normaliseStates([{ id: "a", label: "A", color: "", group: "open" }, { id: "a", label: "dup", color: "", group: "open" }]).filter((s) => s.id === "a").length, 1);
});

test("move: appends an event, keeps the stage cache, sets and clears appliedOn", () => {
  let a = move(job(), "applied", "you", S, { at: T0 + DAY });
  assert.equal(a.stage, "applied");
  assert.equal(a.appliedOn, "2026-12-02");
  assert.equal(a.events?.length, 1);
  a = move(a, "screen", "you", S, { at: T0 + 3 * DAY });
  assert.equal(currentState(a, S), "screen");
  assert.equal(a.appliedOn, "2026-12-02");
  const back = move(a, "saved", "you", S, { at: T0 + 4 * DAY });
  assert.equal(back.stage, "");
  assert.equal(back.appliedOn, undefined);
  // withdrawing before applying never sets appliedOn
  assert.equal(move(job(), "withdrawn", "you", S).appliedOn, undefined);
  assert.deepEqual(likelyMoves(a, S).map((s) => s.id), ["interviewing", "rejected"]);
});

test("custom and archived states: unknown ids fall back, archived ones aren't offered", () => {
  const st = S.map((s) => (s.id === "screen" ? { ...s, archived: true } : s));
  const a = move(job(), "applied", "you", st, { at: T0 });
  assert.deepEqual(likelyMoves(a, st).map((s) => s.id), ["rejected"]);
  const gone = job({ events: [{ id: "x", at: T0, from: "saved", to: "team-match", by: "you" }], appliedOn: "2026-12-01", stage: "team-match" });
  assert.equal(currentState(gone, S), "applied");
});

test("timeline edits: changing a date or removing a move keeps the history consistent", () => {
  let a = move(job(), "applied", "you", S, { at: T0 + DAY });
  a = move(a, "screen", "you", S, { at: T0 + 2 * DAY });
  const first = a.events![0].id;
  const moved = editEvent(a, first, { at: T0 + 3 * DAY * 0 + 12 * 3600_000 }, S);
  assert.equal(moved.appliedOn, dayOf(T0 + 12 * 3600_000));
  const removed = editEvent(a, a.events![1].id, null, S);
  assert.equal(currentState(removed, S), "applied");
  assert.equal(removed.stage, "applied");
});

test("rules: interview date moves to Interviewing once, adds prep, then debrief and thank-you after", () => {
  const a = move(job(), "applied", "you", S, { at: T0 });
  const withDate = { ...a, interviewAt: "2026-12-10" };
  const now = atNoon("2026-12-05");
  const r = evaluateRules(withDate, R, S, now);
  assert.deepEqual(r.auto.map((m) => m.to), ["interviewing"]);
  assert.ok(r.steps.some((s) => s.kind === "prep" && s.due === "2026-12-05"));
  const moved = applyRuleMove(withDate, r.auto[0], S, now);
  assert.equal(currentState(moved, S), "interviewing");
  // you move it back: the same trigger never moves it again
  const back = move(moved, "applied", "you", S, { at: now + 1000 });
  assert.equal(evaluateRules(back, R, S, now + 2000).auto.length, 0);
  // after the interview: debrief and thank-you, due the interview day
  const after = evaluateRules(moved, R, S, atNoon("2026-12-11"));
  assert.deepEqual(after.steps.filter((s) => s.ruleId === "interview-passed").map((s) => [s.kind, s.due]), [["thank_you", "2026-12-10"], ["debrief", "2026-12-10"]]);
});

test("rules: quiet days add a follow-up (auto) and suggest No reply (suggest), timed in India", () => {
  const a = move(job(), "applied", "you", S, { at: atNoon("2026-12-01") });
  const day10 = evaluateRules(a, R, S, atNoon("2026-12-11"));
  assert.ok(day10.steps.some((s) => s.kind === "follow_up" && s.due === "2026-12-11"));
  assert.equal(day10.suggest.length, 0);
  const day21 = evaluateRules(a, R, S, atNoon("2026-12-22"));
  assert.deepEqual(day21.suggest.map((m) => m.to), ["ghosted"]);
  // dismissing remembers it for this trigger
  assert.equal(evaluateRules(dismissMove(a, day21.suggest[0]), R, S, atNoon("2026-12-22")).suggest.length, 0);
  // India time: 23:30 IST on Dec 21 is already Dec 21 there (18:00 UTC)
  assert.equal(dayOf(Date.parse("2026-12-21T18:00:00Z")), "2026-12-21");
  assert.equal(dayOf(Date.parse("2026-12-21T18:31:00Z")), "2026-12-22");
});

test("rules never move a job backwards or out of a closed state", () => {
  assert.equal(isForward("interviewing", "applied", S), false);
  assert.equal(isForward("rejected", "offer", S), false);
  assert.equal(isForward("applied", "rejected", S), true);
  const rej = move(move(job(), "applied", "you", S, { at: T0 }), "rejected", "you", S, { at: T0 + DAY });
  assert.equal(evaluateRules({ ...rej, interviewAt: "2026-12-30" }, R, S, atNoon("2026-12-05")).auto.length, 0);
});

test("inbox moves: your later move wins, the same mail is never applied twice, only forward", () => {
  const a = move(job(), "applied", "you", S, { at: atNoon("2026-12-02") });
  const ev = { kind: "gmail" as const, messageId: "m1", subject: "Your application", date: "2026-12-03" };
  const r1 = applyExternal(a, { to: "rejected", by: "inbox", at: atNoon("2026-12-03"), evidence: ev }, S);
  assert.equal(currentState(r1!, S), "rejected");
  assert.equal(applyExternal(r1!, { to: "rejected", by: "inbox", at: atNoon("2026-12-03"), evidence: ev }, S), null);
  const youLater = move(a, "screen", "you", S, { at: atNoon("2026-12-05") });
  assert.equal(applyExternal(youLater, { to: "oa", by: "inbox", at: atNoon("2026-12-04"), evidence: { ...ev, messageId: "m2" } }, S), null);
  assert.equal(applyExternal(youLater, { to: "applied", by: "inbox", at: atNoon("2026-12-06") }, S), null);
});

test("history readers: state on a day and days in each state", () => {
  let a = move(job(), "applied", "you", S, { at: atNoon("2026-12-02") });
  a = move(a, "screen", "you", S, { at: atNoon("2026-12-06") });
  assert.equal(stateAt(a, "2026-12-03"), "applied");
  assert.equal(stateAt(a, "2026-12-06"), "screen");
  const d = daysInStates(a, atNoon("2026-12-08"));
  assert.equal(Math.round(d.applied), 4);
  assert.equal(Math.round(d.screen), 2);
});

test("next steps: state steps and rule steps, earliest first; done, skip, snooze; none when closed", () => {
  const a = move(job(), "applied", "you", S, { at: atNoon("2026-12-01") });
  const now = atNoon("2026-12-03");
  const st = nextStep(a, S, R, now)!;
  assert.equal(st.kind, "follow_up");
  assert.equal(st.due, "2026-12-11");
  const snoozed = stepSnooze(a, st, "2026-12-14");
  assert.equal(nextStep(snoozed, S, R, now)!.due, "2026-12-14");
  assert.equal(nextStep(stepDone(a, st, now), S, R, now), undefined);
  assert.equal(nextStep(stepSkip(a, st, now), S, R, now), undefined);
  const mine = setMyStep(a, "custom", "2026-12-04", "Call the recruiter");
  assert.equal(nextStep(mine, S, R, now)!.label, "Call the recruiter");
  assert.equal(nextStep(move(a, "rejected", "you", S, { at: now }), S, R, now), undefined);
  assert.equal(nextStep(move(a, "accepted", "you", S, { at: now }), S, R, now), undefined);
  const saved = job({ created: atNoon("2026-12-01") });
  assert.deepEqual(candidateSteps(saved, S, R, now).map((x) => x.kind), ["apply"]);
  const due = dueSteps([a, saved], S, R, atNoon("2026-12-04"));
  assert.deepEqual(due.map((d) => d.step.kind), ["apply"]);
  assert.equal(dueLabel("2026-12-03", "2026-12-05"), "2 days late");
  assert.equal(dueLabel("2026-12-06", "2026-12-05"), "tomorrow");
});

test("calendar file for a date", () => {
  const ics = icsFor({ title: "Interview, Acme; round 2", date: "2026-12-10", uid: "j1-int" }, Date.parse("2026-12-01T00:00:00Z"));
  assert.match(ics, /DTSTART;VALUE=DATE:20261210/);
  assert.match(ics, /DTEND;VALUE=DATE:20261211/);
  assert.match(ics, /SUMMARY:Interview\\, Acme\\; round 2/);
  assert.ok(ics.endsWith("\r\n"));
});

test("pace: weeks (Monday or Sunday start), even pace, streaks", () => {
  assert.equal(weekOf("2026-12-17", "mon"), "2026-12-14"); // a Thursday
  assert.equal(weekOf("2026-12-14", "mon"), "2026-12-14");
  assert.equal(weekOf("2026-12-13", "mon"), "2026-12-07"); // Sunday belongs to the week before
  assert.equal(weekOf("2026-12-13", "sun"), "2026-12-13");
  const apps: Application[] = [];
  const add = (day: string, n: number) => { for (let i = 0; i < n; i++) apps.push(job({ id: `${day}-${i}`, appliedOn: day, stage: "applied" })); };
  add("2026-11-30", 10); add("2026-12-08", 10); add("2026-12-15", 4);
  apps.push(job({ id: "saved" }));
  assert.equal(countInWeek(apps, "2026-12-14"), 4);
  const p = paceStatus(apps, 10, "2026-12-17");
  assert.deepEqual([p.done, p.expectedByToday, p.behindBy, p.daysLeft], [4, 6, 2, 3]);
  assert.deepEqual(weeklyStreak(apps, 10, "2026-12-17"), { cur: 2, best: 2, thisWeekMet: false });
  add("2026-12-16", 6);
  assert.deepEqual(weeklyStreak(apps, 10, "2026-12-17"), { cur: 3, best: 3, thisWeekMet: true });
  // a missed week breaks it
  assert.equal(weeklyStreak(apps, 10, "2027-01-06").cur, 0);
});

test("funnel reads history: a job that reached Interviewing counts for Applied and Screen; loops counted", () => {
  let a = move(job({ id: "a" }), "applied", "you", S, { at: T0 });
  a = move(a, "interviewing", "you", S, { at: T0 + DAY });
  let b = move(job({ id: "b" }), "applied", "you", S, { at: T0 });
  b = move(b, "rejected", "you", S, { at: T0 + DAY });
  const old = job({ id: "c", appliedOn: "2026-12-01", stage: "offer" });
  const f = Object.fromEntries(funnel([a, b, old], S).map((x) => [x.id, x.n]));
  assert.equal(f.applied, 3);
  assert.equal(f.screen, 2);
  assert.equal(f.interviewing, 2);
  assert.equal(f.offer, 1);
  assert.equal(f.accepted, 0);
  assert.equal(inLoops([a, b, old], S), 1);
});

test("next steps: an old row's guessed dates don't make its state steps late; a rule's date wins for its kind", () => {
  const old = job({ appliedOn: "2026-11-20", stage: "interview", interviewAt: "2026-12-20", updated: atNoon("2026-12-01") });
  const st = nextStep(old, S, R, atNoon("2026-12-17"))!;
  assert.equal(st.kind, "prep");
  assert.equal(st.due, "2026-12-17"); // the interview is 3 days away: prep is due now, not "16 days late"
  let a = move(job(), "applied", "you", S, { at: atNoon("2026-12-01") });
  a = move(a, "interviewing", "you", S, { at: atNoon("2026-12-02") });
  const withDate = { ...a, interviewAt: "2026-12-30" };
  assert.equal(nextStep(withDate, S, R, atNoon("2026-12-05"))!.due, "2026-12-23"); // a week before, not the state's day-1 prep
});

test("next steps: a state's own steps drop two weeks after their date; quiet-job follow-ups stay", () => {
  let a = move(job(), "applied", "you", S, { at: atNoon("2026-11-01") });
  a = move(a, "screen", "you", S, { at: atNoon("2026-11-02") });
  const st = nextStep(a, S, R, atNoon("2026-12-17"))!;
  assert.equal(st.kind, "follow_up"); // "Prepare your pitch" (due Nov 3) is stale; the quiet follow-up remains
});

test("next steps: a referral ask with no answer for a week adds a nudge", () => {
  const a = { ...move(job(), "saved", "you", S), referral: { contactId: "c1", status: "asked" as const, askedOn: "2026-12-01" } };
  const st = candidateSteps(a, S, R, atNoon("2026-12-09")).find((x) => x.kind === "referral")!;
  assert.equal(st.due, "2026-12-08");
  assert.ok(!candidateSteps({ ...a, referral: { ...a.referral, status: "referred" as const } }, S, R, atNoon("2026-12-09")).some((x) => x.kind === "referral"));
});
