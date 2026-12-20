"use client";
// The default way to see your jobs: whose turn it is. Yours first, then what's booked, then everyone you're waiting on,
// one column per day of silence. A quiet job climbs one column a day until it's your move again.
import Link from "next/link";
import { useMemo } from "react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { currentState, dayOf, daysFrom, groupOf, lastActivity, stateDef } from "@/lib/career/apply/states";
import { dueLabel, nextStep, type Step } from "@/lib/career/apply/next";
import type { Application } from "@/lib/career/apply/types";
import { Button, cn } from "@/components/ui";
import { openStep } from "./Steps";

const name = (j: Application) => j.company || j.role || "Untitled job";
export const Mono = ({ text, className }: { text: string; className?: string }) => { const k = ["var(--color-lld)", "var(--color-hld)", "var(--color-dsa)", "var(--color-craft)", "var(--color-ai)", "var(--color-ok)"][[...text].reduce((s, c) => s + c.charCodeAt(0), 0) % 6]; return <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl text-[16px] font-semibold", className)} style={{ color: k, background: `color-mix(in srgb, ${k} 15%, transparent)` }}>{text[0]?.toUpperCase()}</span>; };

export function Moves({ jobs }: { jobs: Application[] }) {
  const cfg = useCareerConfig(), today = dayOf(Date.now()), limit = cfg.rules.find((r) => r.id === "follow-up")?.when, idle = limit && "idleDays" in limit ? limit.idleDays : 10;
  const { mine, booked, waiting, saved } = useMemo(() => {
    const mine: { j: Application; st: Step }[] = [], booked: Application[] = [], waiting: { j: Application; d: number }[] = [], saved: Application[] = [];
    for (const j of jobs) { const g = groupOf(currentState(j, cfg.states), cfg.states); if (g === "closed") continue; const st = nextStep(j, cfg.states, cfg.rules, Date.now()), up = !!j.interviewAt && j.interviewAt >= today; if (up) booked.push(j); if (st && st.due <= today) mine.push({ j, st }); else if (g === "saved") saved.push(j); else if (!up) waiting.push({ j, d: Math.max(0, daysFrom(dayOf(lastActivity(j)), today)) }); }
    return { mine: mine.sort((a, b) => a.st.due.localeCompare(b.st.due)), booked: booked.sort((a, b) => a.interviewAt!.localeCompare(b.interviewAt!)), waiting: waiting.sort((a, b) => a.d - b.d), saved };
  }, [jobs, cfg, today]);
  const cols = Array.from({ length: idle }, (_, d) => waiting.filter((w) => Math.min(idle - 1, w.d) === d)), tall = Math.max(1, ...cols.map((c) => Math.min(6, c.length))), H = 92 + tall * 34 + 40, rise = (x: number) => 26 + 96 * x ** 1.9, path = Array.from({ length: 41 }, (_, i) => `${i ? "L" : "M"}${i * 25} ${(H - rise(i / 40)).toFixed(1)}`).join("");
  const when = (iso: string) => (iso === today ? "Today" : daysFrom(today, iso) === 1 ? "Tomorrow" : new Date(iso + "T12:00").toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" }));
  return (
    <div className="grid grid-cols-1 gap-4">
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]">
        <section className="card p-6"><h2 className="display text-[22px] font-semibold">Your move</h2>
          <ul className="mt-1">{mine.map(({ j, st }) => <li key={j.id} className="flex items-center gap-3.5 border-t border-line py-3 first:border-0"><Mono text={name(j)} /><Link href={`/career/applications?job=${j.id}`} className="group min-w-0 flex-1"><span className="block truncate text-[16px] font-semibold group-hover:text-accent">{name(j)}</span><span className="block truncate text-[14px] text-mute">{j.company ? `${j.role}. ` : ""}{st.due < today ? "Late, " : ""}{dueLabel(st.due, today)}</span></Link><Button size="sm" onClick={() => openStep(j)}>{st.label}</Button></li>)}</ul>
          {!mine.length && <p className="py-5 text-mute">Nothing is waiting on you today.</p>}
        </section>
        <section className="card p-6"><h2 className="display text-[22px] font-semibold">Booked</h2>
          <ul className="mt-1">{booked.map((j) => <li key={j.id} className="relative border-t border-line py-3 first:border-0"><Link href={`/career/applications?job=${j.id}`} className="group flex items-center gap-3.5"><span className={cn("w-[84px] shrink-0 text-[14.5px]", j.interviewAt === today ? "font-semibold text-accent" : "text-mute")}>{when(j.interviewAt!)}</span><span className="min-w-0"><span className="block truncate text-[16px] font-semibold group-hover:text-accent">{name(j)}</span><span className="block truncate text-[14px] text-mute">{stateDef(currentState(j, cfg.states), cfg.states)?.label}{j.company ? `, ${j.role}` : ""}</span></span></Link></li>)}</ul>
          {!booked.length && <p className="py-5 text-mute">No interview dates yet. Set one on a job and it shows here with prep.</p>}
        </section>
      </div>
      <section className="card overflow-hidden"><div className="px-6 pt-6"><h2 className="display text-[22px] font-semibold">Waiting on them</h2><p className="text-[14.5px] text-mute">{waiting.length ? `${waiting.length} application${waiting.length === 1 ? "" : "s"}, by days since you last heard. At day ${idle} it's your move.` : "Applications you've sent wait here, by days since you last heard."}</p></div>
        {waiting.length > 0 && <div className="overflow-x-auto"><div className="relative min-w-[760px]" style={{ height: H }}>
          <svg viewBox={`0 0 1000 ${H}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full" aria-hidden><defs><linearGradient id="wait-slope"><stop stopColor="var(--color-accent)" stopOpacity=".04" /><stop offset="1" stopColor="var(--color-accent)" stopOpacity=".42" /></linearGradient></defs><path d={`${path}L1000 ${H}L0 ${H}Z`} fill="url(#wait-slope)" /><path d={path} fill="none" stroke="var(--color-accent)" strokeOpacity=".75" strokeWidth="2" vectorEffect="non-scaling-stroke" /></svg>
          <ol className="absolute inset-0 grid px-4" style={{ gridTemplateColumns: `repeat(${idle}, minmax(0, 1fr))` }}>{cols.map((c, d) => <li key={d} className="flex flex-col justify-end gap-1 px-1" style={{ paddingBottom: Math.max(4, rise((d + 0.5) / idle) - 26) }}>{c.length > 6 && <span className="pl-2 text-[13px] text-mute">{c.length - 6} more</span>}{c.slice(0, 6).map(({ j }) => <Link key={j.id} href={`/career/applications?job=${j.id}`} title={`${name(j)}${j.company ? `, ${j.role}` : ""}`} className={cn("block h-[30px] truncate rounded-[10px] border bg-panel2 px-2 text-[14px] font-medium leading-7 hover:border-accent", d > idle - 3 ? "border-accent/60" : "border-line")}>{name(j)}</Link>)}<span className="pl-1 pt-1.5 text-[13px] font-medium leading-[18px]">{d === 0 ? "Today" : d === 1 ? "1 day" : `${d} days`}</span></li>)}</ol>
        </div></div>}
      </section>
      {saved.length > 0 && <section className="card p-6"><h2 className="display text-[22px] font-semibold">Saved for later</h2><div className="mt-3 flex flex-wrap gap-2">{saved.map((j) => <Link key={j.id} href={`/career/applications?job=${j.id}`} className="rounded-xl border border-line bg-panel2 px-3 py-1.5 text-[14.5px] font-medium hover:border-accent">{name(j)}</Link>)}</div></section>}
    </div>
  );
}
