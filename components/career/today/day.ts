"use client";
// What the day in the job hunt is made of, worked out once for all three ways the Today page can open: what needs you, in
// the order it presses; the week by day; and the new jobs since you were last here.
import { useMemo, useState } from "react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useDocs } from "@/lib/career/docs";
import { dueLabel, dueSteps, stepSnooze, type Step } from "@/lib/career/apply/next";
import { addDaysISO, currentState, dayOf, daysFrom, eventsOf, groupOf, stateDef } from "@/lib/career/apply/states";
import { saveJob, useApplications, type Application } from "@/lib/career/apply/store";
import { weekPlan, type Day } from "@/lib/career/apply/week";
import { isNewSince, useDiscover, useOpenJobs, type Item } from "@/lib/career/find/open";
import { ranked } from "@/lib/career/find/picks";
import { useYears } from "@/lib/career/find/open";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { openStep } from "../apply/Steps";
import { useLastVisit } from "../discover/Discover";

/** one thing to do: what to call it on the mountain, and how to say it in a list */
export interface Todo { id: string; who: string; title: string; sub: string; line: string; go: string; href?: string; run?: () => void; later?: () => void; /** the day it came up, for "since last time" */ at: string }
export interface CareerDay { ready: boolean; /** nothing saved or sent yet */ fresh: boolean; hasResume: boolean; todo: Todo[]; week: Day[]; sent: number; target: number; interviews: number; news: Item[]; best: Item[]; last: number; open: number; first: boolean; moved: { job: Application; at: number; say: string }[] }

const who = (j: Application) => j.company || j.role || "this job", role = (j: Application) => (j.company ? j.role : "");
const weekday = (iso: string, today: string) => { const d = daysFrom(today, iso); return d <= 0 ? "today" : d === 1 ? "tomorrow" : d < 7 ? `on ${new Date(`${iso}T12:00`).toLocaleDateString("en-IN", { weekday: "long" })}` : `on ${new Date(`${iso}T12:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long" })}`; };
function sayStep(j: Application, st: Step, today: string): Pick<Todo, "title" | "sub" | "line" | "go"> {
  const n = j.appliedOn ? daysFrom(j.appliedOn, today) : 0, late = st.due < today ? ` ${dueLabel(st.due, today).replace(/^./, (c) => c.toUpperCase())}.` : "", w = who(j), ago = `${n} day${n === 1 ? "" : "s"}`;
  if (st.kind === "follow_up") return { title: `Follow up with ${w}`, sub: `You applied ${ago} ago and haven’t heard back.`, line: `No reply for ${ago}`, go: "Write the follow-up" };
  if (st.kind === "thank_you") return { title: `Thank ${w}`, sub: "A short note after the interview, while they remember you.", line: "Send a thank-you", go: "Write the note" };
  if (st.kind === "debrief") return { title: `How did ${w} go?`, sub: "Write down what they asked while it’s fresh.", line: "Write down what they asked", go: "Write it down" };
  if (st.kind === "prep") return { title: `Get ready for ${w}`, sub: j.interviewAt ? `Your interview is ${weekday(j.interviewAt, today)}.` : `An interview is coming.${late}`, line: j.interviewAt ? `Interview ${weekday(j.interviewAt, today)}` : "Prepare for the interview", go: "Prepare" };
  if (st.kind === "decide") return { title: `Answer ${w}`, sub: j.offerDeadline ? `They need to hear from you ${weekday(j.offerDeadline, today)}.` : "Your offer is waiting for an answer.", line: "Decide on the offer", go: "Decide" };
  if (st.kind === "referral") return { title: `${st.label === "Ask for a referral" ? "Ask for a referral at" : "Your referral at"} ${w}`, sub: `${st.label}.${late}`, line: st.label, go: "Open" };
  return { title: st.label, sub: `${[w, role(j)].filter(Boolean).join(", ")}.${late}`, line: st.label, go: "Open" };
}

export function useCareerDay(): CareerDay {
  useDiscover();
  const cfg = useCareerConfig(), rows = useApplications((s) => s.rows), docs = useDocs((s) => s.rows), docsReady = useDocs((s) => s.ready), { items, ready, first } = useOpenJobs(), last = useLastVisit(), years = useYears(), [now] = useState(Date.now), today = dayOf(now);
  const jobs = useMemo(() => Object.values(rows).filter((j) => !j.deleted), [rows]), group = (j: Application) => groupOf(currentState(j, cfg.states), cfg.states);
  const todo = useMemo(() => {
    const out: (Todo & { rank: number })[] = [], taken = new Set<string>();
    for (const j of jobs) {
      const d = j.interviewAt ? daysFrom(today, j.interviewAt) : -1; if (d < 0 || d > cfg.countdownDays) continue; taken.add(j.id);
      out.push({ rank: 10 + d, id: `i-${j.id}`, who: who(j), title: `Get ready for ${who(j)}`, sub: `Your interview is ${weekday(j.interviewAt!, today)}.`, line: `Interview ${weekday(j.interviewAt!, today)}`, go: "Prepare", href: `/career/jobs/${j.id}`, at: today });
    }
    for (const j of jobs) {
      const d = j.offerDeadline ? daysFrom(today, j.offerDeadline) : -1; if (d < 0 || d > 7 || group(j) !== "won" || currentState(j, cfg.states) === "accepted" || taken.has(j.id)) continue; taken.add(j.id);
      out.push({ rank: 5 + d, id: `o-${j.id}`, who: who(j), title: `Answer ${who(j)}`, sub: `They need to hear from you ${weekday(j.offerDeadline!, today)}.`, line: `Answer the offer ${weekday(j.offerDeadline!, today)}`, go: "Decide", href: `/career/jobs/${j.id}`, at: today });
    }
    for (const { job: j, step } of dueSteps(jobs, cfg.states, cfg.rules, now)) {
      if (taken.has(j.id) || group(j) === "saved") continue; taken.add(j.id); // a saved job has its own line below
      out.push({ rank: 20, id: `s-${j.id}`, who: who(j), ...sayStep(j, step, today), run: () => openStep(j), at: step.due, later: () => { saveJob(stepSnooze(j, step, addDaysISO(today, 1))); toast(`${who(j)}: back tomorrow`, () => saveJob(j)); } });
    }
    const made = new Set(Object.values(docs).flatMap((d) => (!d.deleted && d.kind === "resume" && d.jobId ? [d.jobId] : [])));
    for (const j of jobs.filter((x) => group(x) === "saved").sort((a, b) => Number(made.has(b.id)) - Number(made.has(a.id)) || b.created - a.created).slice(0, 4)) out.push(made.has(j.id)
      ? { rank: 30, id: `a-${j.id}`, who: who(j), title: `Apply to ${who(j)}`, sub: `${role(j) ? `${role(j)}. The` : "Its"} resume is ready and hasn’t been sent.`, line: `Resume ready${role(j) ? `, ${role(j)}` : ", not sent yet"}`, go: "Apply", href: `/career/jobs/${j.id}`, at: dayOf(j.created) }
      : { rank: 40, id: `a-${j.id}`, who: who(j), title: `Get ${who(j)} ready to send`, sub: `You saved ${role(j) || "it"} and haven’t made a resume for it.`, line: role(j) ? `Needs a resume, ${role(j)}` : "Saved, no resume made for it", go: "Get ready", href: `/career/jobs/${j.id}`, at: dayOf(j.created) });
    return out.sort((a, b) => a.rank - b.rank);
  }, [jobs, docs, cfg, today, now]); // eslint-disable-line react-hooks/exhaustive-deps -- `group` only reads cfg
  const week = useMemo(() => weekPlan(jobs, { target: cfg.weeklyTarget, days: cfg.applyDays, weekStart: cfg.weekStart, states: cfg.states, rules: cfg.rules, now }), [jobs, cfg, now]);
  const best = useMemo(() => ranked(items, today, years), [items, today, years]), news = useMemo(() => best.filter((i) => isNewSince(i, last)), [best, last]);
  // what moved by itself while you were away: a rule, or the extension
  const moved = useMemo(() => jobs.flatMap((job) => eventsOf(job).filter((e) => last > 0 && e.at > last && (e.by === "rule" || e.by === "extension")).map((e) => ({ job, at: e.at, say: `Moved to ${stateDef(e.to, cfg.states)?.label ?? e.to}` }))), [jobs, last, cfg.states]);
  return { ready: ready && docsReady, fresh: !jobs.length, hasResume: Object.values(docs).some((d) => d.kind === "resume" && !d.deleted), todo, week, sent: week.reduce((n, d) => n + d.sent.length, 0), target: cfg.weeklyTarget, interviews: week.reduce((n, d) => n + d.things.filter((t) => t.kind === "interview").length, 0), news, best, last, open: items.length, first, moved };
}
/** how many a week and on which days: kept with your Career settings */
export function setWeek(p: { weeklyTarget?: number; applyDays?: number[] }) { const { settings, setSettings } = useStore.getState(); setSettings({ career: { ...settings.career, ...p } }); }
