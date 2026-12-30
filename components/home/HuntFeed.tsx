"use client";
// Draws nothing. Reads the job hunt and tells Home and Career's Today page (lib/home/hunt.ts) what is waiting there and how it is going.
import { useEffect, useMemo } from "react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useApplications } from "@/lib/career/apply/store";
import { isNewSince, useDiscover, useOpenJobs, useYears } from "@/lib/career/find/open";
import { ranked } from "@/lib/career/find/picks";
import { visit } from "@/lib/career/find/visit";
import { dueSteps, nextStep } from "@/lib/career/apply/next";
import { inLoops, paceStatus } from "@/lib/career/apply/pace";
import { currentState, groupOf } from "@/lib/career/apply/states";
import { reviewNudgeDay, reviewWeekFor } from "@/lib/career/apply/insights";
import { COMPANY_LIST } from "@/content/companies/registry";
import { AT, type Need } from "@/lib/home/attention";
import { useHunt, type Coming } from "@/lib/home/hunt";
import { daysBetween, todayISO } from "@/lib/srs";
import CareerMarks from "@/components/landscape/CareerMarks";

const inDays = (d: number) => (d <= 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`);
export default function HuntFeed() {
  const apps = useApplications((s) => s.rows), ready = useApplications((s) => s.ready), found = useOpenJobs().items, years = useYears(), cfg = useCareerConfig();
  useDiscover(false); // what is already on this device: Career itself reads the job pages
  const hunt = useMemo(() => {
    const today = todayISO(), live = Object.values(apps).filter((a) => !a.deleted), needs: Need[] = [], where = (a: { company: string; role: string }) => [a.company, a.role].filter(Boolean).join(", ");
    for (const a of live) {
      const d = a.interviewAt ? daysBetween(today, a.interviewAt) : -1, co = COMPANY_LIST.find((c) => c.name.toLowerCase() === a.company.trim().toLowerCase());
      if (d >= 0 && d <= cfg.countdownDays) needs.push({ id: `interview-${a.id}`, at: AT.interview + Math.min(7, d), mark: "interview", hard: true, title: `Interview at ${a.company || a.role} ${inDays(d)}`, sub: co ? `What ${co.name} asks, from people who sat it` : a.role, href: co ? `/learn/${co.qpage}` : `/career/jobs/${a.id}`, go: "Prepare" });
      const o = a.offerDeadline ? daysBetween(today, a.offerDeadline) : -1;
      if (o >= 0 && o <= 7 && groupOf(currentState(a, cfg.states), cfg.states) === "won" && currentState(a, cfg.states) !== "accepted") needs.push({ id: `offer-${a.id}`, at: AT.offer, mark: "offer", hard: true, title: `Answer ${a.company || "the offer"} ${o <= 1 ? inDays(o) : `within ${o} days`}`, sub: a.role, href: `/career/jobs/${a.id}`, go: "Decide" });
    }
    for (const { step, job } of dueSteps(live, cfg.states, cfg.rules, Date.now())) {
      const late = daysBetween(step.due, today); if (step.kind === "prep" && needs.some((n) => n.id === `interview-${job.id}`)) continue; // the interview's own row says it already
      needs.push({ id: `step-${job.id}`, at: late > 0 ? AT.late : AT.due, mark: "step", title: `${step.label}: ${job.company || job.role}`, sub: `${job.company ? job.role : ""}${job.company && job.role ? ", " : ""}${late > 0 ? `${late === 1 ? "a day" : `${late} days`} late` : "due today"}`, href: `/career/jobs/${job.id}`, go: "Open" });
    }
    // the next week, once today's are dealt with: interviews too far off to be pressing yet, and steps with a later date
    const coming: Coming[] = [], soon = (d: string) => { const n = daysBetween(today, d); return n > 0 && n <= 7; };
    for (const a of live) {
      const href = `/career/jobs/${a.id}`, d = a.interviewAt ? daysBetween(today, a.interviewAt) : -1, st = nextStep(a, cfg.states, cfg.rules, Date.now());
      if (d > cfg.countdownDays && d <= 21) coming.push({ id: `i-${a.id}`, on: a.interviewAt!, title: `Interview at ${a.company || a.role}`, sub: a.company ? a.role : "", href });
      if (st && soon(st.due) && !(st.kind === "prep" && d >= 0)) coming.push({ id: `s-${a.id}`, on: st.due, title: `${st.label}: ${a.company || a.role}`, sub: a.company ? a.role : "", href });
    }
    coming.sort((a, b) => a.on.localeCompare(b.on));
    // the pace and the review only speak up once you've started applying
    const sent = live.filter((a) => a.appliedOn), p = paceStatus(live, cfg.weeklyTarget, today, cfg.weekStart);
    if (sent.length) {
      if (cfg.weeklyTarget > 0 && p.behindBy > 0) needs.push({ id: "pace", at: AT.pace, mark: "pace", title: `${p.target - p.done} application${p.target - p.done === 1 ? "" : "s"} to go this week`, sub: `${p.done} of ${p.target} sent`, href: "/career/discover", go: "Discover" });
      if (reviewNudgeDay(today, cfg.weekStart) && localStorage.getItem("ascent:career:review-opened") !== reviewWeekFor(today, cfg.weekStart)) needs.push({ id: "report", at: AT.report, mark: "report", title: "Your week of applications, summed up", sub: "What you sent, and what came back", href: "/career/applications?view=insights", go: "Read it" });
    }
    // only what came in since you last looked: with every company on there is always a long list, and that needs nobody
    const last = visit(), leads = ranked(found.filter((l) => isNewSince(l, last)), today, years);
    if (leads.length) needs.push({ id: "leads", at: AT.lead, mark: "lead", title: `${leads.length} new job${leads.length === 1 ? "" : "s"} to look at`, sub: leads.slice(0, 2).map(where).join("; "), href: "/career/discover", go: "Look" });
    const open = (a: (typeof live)[number]) => groupOf(currentState(a, cfg.states), cfg.states);
    const posts = leads.map((l) => ({ id: l.key, title: l.role, sub: [l.company, l.location].filter(Boolean).join(", ") }));
    return { needs, coming, leads: posts.slice(0, 4), lead: posts[0] ?? null, numbers: { sent: sent.length, week: p.done, target: cfg.weeklyTarget, live: inLoops(live, cfg.states), waiting: sent.filter((a) => open(a) === "open").length, saved: live.filter((a) => !a.appliedOn && open(a) === "saved").length } };
  }, [apps, found, years, cfg]);
  useEffect(() => { if (ready) useHunt.setState({ ready, ...hunt }); }, [ready, hunt]);
  return <CareerMarks />;
}
