"use client";
// One line on Today from Career (req5 §2.1, req8): never more than one. In order: an interview soon ("Interview at
// Razorpay in 5 days → prep"), then steps due ("2 follow-ups due → Applications"), then the weekly pace when behind
// ("6 applications to go this week → Applications").

import { useEffect, useMemo } from "react";
import Link from "next/link";
import { BarChart3, CalendarClock, Clock, Target } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useApplications } from "@/lib/career/apply/store";
import { dueSteps } from "@/lib/career/apply/next";
import { paceStatus } from "@/lib/career/apply/pace";
import { reviewNudgeDay, reviewWeekFor } from "@/lib/career/apply/insights";
import { COMPANY_LIST } from "@/content/companies/registry";
import { daysBetween, todayISO } from "@/lib/srs";

const cls = "flex items-center gap-2.5 rounded-xl border px-4 py-2.5 text-[13.5px]";

export function CareerTodayLine() {
  const apps = useApplications((s) => s.rows);
  const ready = useApplications((s) => s.ready);
  const cfg = useCareerConfig();
  useEffect(() => { useApplications.getState().init(); }, []);
  const line = useMemo(() => {
    const today = todayISO();
    const live = Object.values(apps).filter((a) => !a.deleted);
    const next = live.filter((a) => a.interviewAt && a.interviewAt >= today).sort((a, b) => a.interviewAt!.localeCompare(b.interviewAt!))[0];
    if (next?.interviewAt && daysBetween(today, next.interviewAt) <= cfg.countdownDays) return { kind: "interview" as const, job: next, days: daysBetween(today, next.interviewAt) };
    const due = dueSteps(live, cfg.states, cfg.rules, Date.now());
    if (due.length) {
      const same = due.every((d) => d.step.kind === due[0].step.kind);
      const text = due.length === 1 ? `${due[0].step.label}: ${due[0].job.company || due[0].job.role}` : same && due[0].step.kind === "follow_up" ? `${due.length} follow-ups due` : `${due.length} next steps due`;
      return { kind: "due" as const, text };
    }
    // only once you've started logging: a new user sees nothing here
    if (live.some((a) => a.appliedOn) && cfg.weeklyTarget > 0) {
      const p = paceStatus(live, cfg.weeklyTarget, today, cfg.weekStart);
      if (p.behindBy > 0) return { kind: "pace" as const, left: p.target - p.done };
    }
    // lowest: the weekly review, on the week's last day and the next week's first, until you open it
    if (live.some((a) => a.appliedOn) && reviewNudgeDay(today, cfg.weekStart) && localStorage.getItem("ascent:career:review-opened") !== reviewWeekFor(today, cfg.weekStart)) return { kind: "review" as const };
    return null;
  }, [apps, cfg]);
  if (!ready || !line) return null;
  if (line.kind === "interview") {
    const co = COMPANY_LIST.find((c) => c.name.toLowerCase() === line.job.company.trim().toLowerCase());
    const when = line.days <= 0 ? "today" : line.days === 1 ? "tomorrow" : `in ${line.days} days`;
    return <Link href={co ? `/learn/${co.qpage}` : "/career/applications"} className={`${cls} border-warn/30 bg-warn/5 text-warn hover:bg-warn/10`}><CalendarClock size={15} />Interview at {line.job.company || line.job.role} {when} → prep</Link>;
  }
  if (line.kind === "due") return <Link href="/career/applications" className={`${cls} border-hld/30 bg-hld/5 text-hld hover:bg-hld/10`}><Clock size={15} />{line.text} → Applications</Link>;
  if (line.kind === "review") return <Link href="/career/applications?view=insights" className={`${cls} border-ai/30 bg-ai/5 text-ai hover:bg-ai/10`}><BarChart3 size={15} />Your weekly review is ready → Insights</Link>;
  return <Link href="/career/find" className={`${cls} border-accent/30 bg-accent/5 text-accent hover:bg-accent/10`}><Target size={15} />{line.left} application{line.left === 1 ? "" : "s"} to go this week → Find jobs</Link>;
}
