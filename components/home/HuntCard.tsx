"use client";
// The job hunt on Today: what needs you now, most pressing first, or the next camp to reach when nothing does. An interview
// soon, then steps that are due, then the weekly pace when it's behind, then the weekly review.
import { useEffect, useMemo } from "react";
import Link from "next/link";
import { ArrowRight, BarChart3, Briefcase, CalendarClock, Clock, Flag, Target, type LucideIcon } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useApplications } from "@/lib/career/apply/store";
import { dueSteps } from "@/lib/career/apply/next";
import { paceStatus } from "@/lib/career/apply/pace";
import { reviewNudgeDay, reviewWeekFor } from "@/lib/career/apply/insights";
import { COMPANY_LIST } from "@/content/companies/registry";
import { CAREER, SIDES } from "@/lib/landscape/career";
import { useLandscape } from "@/lib/landscape/store";
import { daysBetween, todayISO } from "@/lib/srs";
import CareerMarks from "@/components/landscape/CareerMarks";

interface Row { icon: LucideIcon; title: string; sub: string; href: string; color: string }
const SHOWN = 3;

export default function HuntCard() {
  const apps = useApplications((s) => s.rows), ready = useApplications((s) => s.ready), cfg = useCareerConfig(), reached = useLandscape((s) => s.reached);
  useEffect(() => { useApplications.getState().init(); }, []);
  const { rows, more } = useMemo(() => {
    const today = todayISO(), live = Object.values(apps).filter((a) => !a.deleted), out: Row[] = [];
    for (const a of live.filter((x) => x.interviewAt && x.interviewAt >= today && daysBetween(today, x.interviewAt) <= cfg.countdownDays).sort((x, y) => x.interviewAt!.localeCompare(y.interviewAt!))) {
      const d = daysBetween(today, a.interviewAt!), co = COMPANY_LIST.find((c) => c.name.toLowerCase() === a.company.trim().toLowerCase());
      out.push({ icon: CalendarClock, color: "var(--color-warn)", title: `Interview at ${a.company || a.role} ${d <= 0 ? "today" : d === 1 ? "tomorrow" : `in ${d} days`}`, sub: co ? `Prepare with the ${co.name} page` : "Open the application", href: co ? `/learn/${co.qpage}` : "/career/applications" });
    }
    for (const { step, job } of dueSteps(live, cfg.states, cfg.rules, Date.now())) { const late = daysBetween(step.due, today); out.push({ icon: Clock, color: "var(--color-hld)", title: step.label, sub: `${[job.company, job.role].filter(Boolean).join(", ")}${late > 0 ? `, due ${late === 1 ? "yesterday" : `${late} days ago`}` : ", due today"}`, href: "/career/applications" }); }
    // the pace and the review only speak up once you've started applying
    if (live.some((a) => a.appliedOn)) {
      const p = cfg.weeklyTarget > 0 ? paceStatus(live, cfg.weeklyTarget, today, cfg.weekStart) : null, left = p && p.behindBy > 0 ? p.target - p.done : 0;
      if (left > 0) out.push({ icon: Target, color: "var(--color-accent)", title: `${left} application${left === 1 ? "" : "s"} to go this week`, sub: `${p!.done} of ${p!.target} sent`, href: "/career/find" });
      if (reviewNudgeDay(today, cfg.weekStart) && localStorage.getItem("ascent:career:review-opened") !== reviewWeekFor(today, cfg.weekStart)) out.push({ icon: BarChart3, color: "var(--color-ai)", title: "Your weekly review is ready", sub: "What you sent, and what came back", href: "/career/applications?view=insights" });
    }
    // nothing pressing: the first camp you haven't reached, in the order the hunt goes
    if (!out.length && reached) for (const s of ["details", "resumes", "jobs", "portfolio"] as const) { const i = reached[s].indexOf(false); if (i >= 0) { const c = CAREER[s].camps[i]; out.push({ icon: Flag, color: "var(--color-accent)", title: c.todo, sub: `The next camp on the ${CAREER[s].name} side`, href: c.href }); break; } }
    return { rows: out.slice(0, SHOWN), more: out.length - SHOWN };
  }, [apps, cfg, reached]);
  return (
    <section className="card overflow-hidden" aria-labelledby="hunt-h">
      <CareerMarks />
      <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4"><div><h2 id="hunt-h" className="eyebrow flex items-center gap-1.5"><Briefcase size={13} />Your job hunt</h2></div><Link href="/career/journey" className="text-[13.5px] font-medium text-accent hover:underline">See the mountain</Link></div>
      <ul className="divide-y divide-line">
        {ready && rows.map((r) => <li key={r.title + r.sub}><Link href={r.href} className="group flex items-center gap-4 px-5 py-3.5 transition hover:bg-text/[0.035]"><span className="grid h-8 w-8 shrink-0 place-items-center" style={{ color: r.color }}><r.icon size={18} /></span><span className="min-w-0 flex-1"><span className="block truncate text-[15px] font-medium">{r.title}</span><span className="mt-0.5 block truncate text-[13px] text-mute">{r.sub}</span></span><ArrowRight size={16} className="shrink-0 text-faint transition group-hover:translate-x-1 group-hover:text-accent" /></Link></li>)}
        {ready && !rows.length && reached && <li className="px-5 py-4 text-[14.5px] text-mute">Nothing needs you today.</li>}
        {more > 0 && <li><Link href="/career/applications" className="block px-5 py-3 text-[13.5px] font-medium text-accent hover:underline">{more} more on Applications</Link></li>}
      </ul>
      {reached && <div className="grid grid-cols-2 border-t border-line sm:grid-cols-4">{SIDES.map((s) => { const n = reached[s].filter(Boolean).length; return <Link key={s} href={CAREER[s].lodges.at(s === "jobs" ? -1 : 0)!.href} className="px-5 py-3 text-[13.5px] transition hover:bg-text/[0.035]"><span className="block font-medium">{CAREER[s].name}</span><span className="num text-mute">{n} of {reached[s].length} camps</span></Link>; })}</div>}
    </section>
  );
}
