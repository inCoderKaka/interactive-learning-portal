"use client";
// Applications → Insights (req8 feature 5): this week's review, then six cards, one idea each: pace, funnel, what gets
// responses, speed, interviews and the pipeline. Plain CSS bars, no chart library. Every number opens the job list
// filtered to the jobs behind it. No network calls.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownToLine, BookOpen, Loader2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { reviewSummary } from "@/lib/career/ai";
import { useDocs } from "@/lib/career/docs";
import { dayOf } from "@/lib/career/apply/states";
import { weekOf } from "@/lib/career/apply/pace";
import { BY_LABEL, reviewWeekFor, eventsCsv, funnelIn, interviews, paceGrid, pipeline, RANGE_LABEL, ROUND_LABEL, responsesBy, speed, weekReview, type By, type Ctx, type Range } from "@/lib/career/apply/insights";
import type { Application } from "@/lib/career/apply/types";
import { facetTitle, hrefOfKey } from "@/lib/profile/keys";
import { cn } from "@/components/ui";

export const REVIEW_KEY = "ascent:career:review-opened";

type Show = (ids: string[], label: string) => void;

function Card({ title, sub, children, className }: { title: string; sub?: string; children: React.ReactNode; className?: string }) {
  return (
    <section className={cn("card grid min-w-0 content-start gap-3 p-4", className)}>
      <div><h3 className="font-medium">{title}</h3>{sub && <p className="text-[12px] text-mute">{sub}</p>}</div>
      {children}
    </section>
  );
}
const Num = ({ ids, label, show, children, className }: { ids: string[]; label: string; show: Show; children: React.ReactNode; className?: string }) =>
  ids.length ? <button onClick={() => show(ids, label)} title="Show these jobs" className={cn("num underline decoration-dotted decoration-faint underline-offset-4 hover:decoration-text", className)}>{children}</button> : <span className={cn("num", className)}>{children}</span>;
const pct = (r: number | null) => (r === null ? "—" : `${Math.round(r * 100)}%`);
const NotEnough = ({ n }: { n: number }) => <span className="text-[11.5px] text-faint" title="A rate from fewer than 5 jobs would mislead">not enough data yet ({n})</span>;

export function Insights({ jobs, show }: { jobs: Application[]; show: Show }) {
  const cfg = useCareerConfig();
  const docs = useDocs((s) => s.rows);
  const [range, setRange] = useState<Range>("4w");
  const today = dayOf(Date.now());
  const ctx: Ctx = useMemo(() => ({ states: cfg.states, rules: cfg.rules, weeklyTarget: cfg.weeklyTarget, weekStart: cfg.weekStart, today, now: Date.now() }), [cfg, today]);
  const docTitle = (id: string) => (docs[id]?.role === "base" && /^base/i.test(docs[id]?.title ?? "") ? "Base resume" : docs[id]?.title ?? "A deleted resume");
  useEffect(() => { localStorage.setItem(REVIEW_KEY, reviewWeekFor(today, cfg.weekStart)); }, [today, cfg.weekStart]);
  const download = () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([eventsCsv(jobs, cfg.states, docTitle)], { type: "text/csv" }));
    a.download = `ascent-applications-${today}.csv`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  };
  if (!jobs.some((j) => j.appliedOn)) return <div className="card max-w-2xl px-6 py-6 text-sm text-mute">Insights appear once you&apos;ve logged a few applications: how many a week, how many get replies, which resume and source work, and where jobs stall.</div>;
  return (
    <div className="grid grid-cols-1 gap-4">
      <Review jobs={jobs} ctx={ctx} docTitle={docTitle} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg border border-line p-1 text-[12.5px]" role="radiogroup" aria-label="Range">
          {(Object.keys(RANGE_LABEL) as Range[]).map((r) => <button key={r} role="radio" aria-checked={range === r} onClick={() => setRange(r)} className={cn("rounded-md px-2.5 py-1", range === r ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{RANGE_LABEL[r]}</button>)}
        </div>
        <button onClick={download} className="ml-auto inline-flex items-center gap-1.5 text-[12.5px] text-mute hover:text-text"><ArrowDownToLine size={13} />Download CSV</button>
      </div>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        <Pace jobs={jobs} ctx={ctx} show={show} />
        <Funnel jobs={jobs} ctx={ctx} range={range} show={show} />
        <Works jobs={jobs} ctx={ctx} range={range} show={show} docTitle={docTitle} />
        <SpeedCard jobs={jobs} ctx={ctx} show={show} />
        <InterviewCard jobs={jobs} />
        <Pipeline jobs={jobs} ctx={ctx} show={show} />
      </div>
    </div>
  );
}

function Review({ jobs, ctx, docTitle }: { jobs: Application[]; ctx: Ctx; docTitle: (id: string) => string }) {
  const settings = useStore((s) => s.settings);
  const thisWeek = weekOf(ctx.today, ctx.weekStart);
  const week = reviewWeekFor(ctx.today, ctx.weekStart);
  const r = useMemo(() => weekReview(jobs, ctx, week, docTitle), [jobs, ctx, week]); // eslint-disable-line react-hooks/exhaustive-deps
  const [ai, setAi] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async () => {
    setBusy(true); setErr("");
    try { setAi(await reviewSummary(settings, { week, done: r.done, target: r.target, moves: r.moves.map((m) => `${m.label}: ${m.n}`), suggestions: r.suggestions, dueNext: r.dueNext })); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const label = week === thisWeek ? "This week so far" : "Last week";
  return (
    <section className="card grid gap-3 p-4" aria-label="Weekly review">
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <h3 className="display text-lg font-semibold">{label}</h3>
        <span className="text-[12.5px] text-mute">from {week}</span>
        <span className={cn("ml-auto text-[13.5px]", r.target && r.done >= r.target ? "text-ok" : "text-text")}><b className="num">{r.done}</b> of {r.target} applications</span>
      </div>
      {r.moves.length > 0 && <div className="flex flex-wrap gap-x-4 gap-y-1 text-[12.5px] text-mute">{r.moves.map((m) => <span key={m.id}><span className="num text-text">{m.n}</span> moved to <span style={{ color: m.color }}>{m.label}</span></span>)}</div>}
      {r.suggestions.length ? <ul className="grid gap-1.5">{r.suggestions.map((x) => <li key={x} className="rounded-lg border border-accent/25 bg-accent/5 px-3 py-2 text-[13px]">{x}</li>)}</ul> : <p className="text-[12.5px] text-faint">No suggestions yet: they appear once there&apos;s enough data to stand on (5 or more jobs per comparison).</p>}
      <div className="flex flex-wrap items-center gap-3 text-[12.5px] text-mute">
        {r.dueNext > 0 && <span>{r.dueNext} step{r.dueNext === 1 ? "" : "s"} come due next week.</span>}
        {aiReady(settings) && <button disabled={busy} onClick={run} className="inline-flex items-center gap-1 text-accent hover:underline disabled:opacity-50">{busy ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}Summarise with AI</button>}
      </div>
      {ai && <p className="rounded-lg bg-panel2 px-3 py-2 text-[13px] leading-relaxed">{ai}</p>}
      {err && <p role="alert" className="text-[12px] text-bad">{err}</p>}
    </section>
  );
}

function Pace({ jobs, ctx, show }: { jobs: Application[]; ctx: Ctx; show: Show }) {
  const g = useMemo(() => paceGrid(jobs, ctx.today, ctx.weekStart), [jobs, ctx]);
  const max = Math.max(ctx.weeklyTarget, ...g.weeks.map((w) => w.total), 1);
  const names = ctx.weekStart === "mon" ? ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] : ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  const peak = Math.max(...g.byWeekday, 1);
  return (
    <Card title="Pace" sub={`Applications a week for 12 weeks. The line is your target of ${ctx.weeklyTarget}.`}>
      <div className="relative flex h-28 items-end gap-1">
        {ctx.weeklyTarget > 0 && <div className="pointer-events-none absolute inset-x-0 border-t border-dashed border-accent/50" style={{ bottom: `${(ctx.weeklyTarget / max) * 100}%` }} />}
        {g.weeks.map((w) => (
          <button key={w.start} onClick={() => show(Object.entries(g.ids).filter(([d]) => d >= w.start && d < new Date(Date.parse(`${w.start}T12:00:00Z`) + 7 * 86_400_000).toISOString().slice(0, 10)).flatMap(([, x]) => x), `Applied in the week of ${w.start}`)}
            title={`Week of ${w.start}: ${w.total}`} className="flex flex-1 flex-col items-center justify-end">
            <div className={cn("w-full rounded-t", w.total >= ctx.weeklyTarget && ctx.weeklyTarget ? "bg-ok/70" : "bg-accent/50")} style={{ height: `${(w.total / max) * 100}%`, minHeight: w.total ? 3 : 0 }} />
          </button>
        ))}
      </div>
      <div className="grid gap-[3px]" style={{ gridTemplateColumns: "28px repeat(12, minmax(0,1fr))" }} aria-label="Days you applied">
        {names.map((n, d) => (
          <div key={n} className="contents">
            <span className="text-[10px] leading-3 text-faint">{n}</span>
            {g.weeks.map((w) => { const v = w.days[d]; return <span key={w.start + d} title={`${v} on ${new Date(Date.parse(`${w.start}T12:00:00Z`) + d * 86_400_000).toISOString().slice(0, 10)}`} className="h-3 rounded-[3px]" style={{ background: v ? `color-mix(in srgb, var(--color-accent) ${Math.min(100, 25 + v * 25)}%, transparent)` : "rgba(255,255,255,0.04)" }} />; })}
          </div>
        ))}
      </div>
      <p className="text-[12px] text-mute">You apply most on {names[g.byWeekday.indexOf(peak)]}s{g.byWeekday.filter((x) => x === peak).length > 1 ? " (and others)" : ""}.</p>
    </Card>
  );
}

function Funnel({ jobs, ctx, range, show }: { jobs: Application[]; ctx: Ctx; range: Range; show: Show }) {
  const f = useMemo(() => funnelIn(jobs, ctx, range), [jobs, ctx, range]);
  const top = Math.max(1, f[0]?.n ?? 1);
  if (!f[0]?.n) return <Card title="Funnel" sub="Where jobs stall."><p className="text-[12.5px] text-faint">No applications in this range.</p></Card>;
  return (
    <Card title="Funnel" sub={`Jobs applied to in this range and how far each got. ${range !== "all" ? "Grey: the range before." : ""}`}>
      <ul className="grid gap-1.5">
        {f.map((s) => (
          <li key={s.id} className="grid grid-cols-[96px_minmax(0,1fr)_88px] items-center gap-2 text-[12.5px]">
            <span className="truncate" style={{ color: s.color }}>{s.label}</span>
            <div className="h-3 overflow-hidden rounded bg-white/[0.04]"><div className="h-full rounded" style={{ width: `${(s.n / top) * 100}%`, background: s.color, opacity: 0.75 }} /></div>
            <span className="text-right"><Num ids={s.ids} label={`Reached ${s.label}`} show={show}>{s.n}</Num>{s.prevN !== null && <span className="ml-1 text-[11px] text-faint">({s.prevN})</span>}{s.next !== null && <span className="ml-1.5 text-[11px] text-mute">→ {Math.round(s.next * 100)}%</span>}</span>
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-faint">The % is the share that moved on to the next step. Many applications and few screens point at the resume or the targeting.</p>
    </Card>
  );
}

function Works({ jobs, ctx, range, show, docTitle }: { jobs: Application[]; ctx: Ctx; range: Range; show: Show; docTitle: (id: string) => string }) {
  const [by, setBy] = useState<By>("resume");
  const rows = useMemo(() => responsesBy(jobs, ctx, range, by, docTitle), [jobs, ctx, range, by]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Card title="What gets responses" sub="Share of applications that reached a screen, an assessment, interviews or an offer within 30 days.">
      <div className="flex flex-wrap gap-1 text-[12px]">{(Object.keys(BY_LABEL) as By[]).map((b) => <button key={b} onClick={() => setBy(b)} className={cn("rounded-md border px-2 py-0.5", by === b ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>{BY_LABEL[b]}</button>)}</div>
      {!rows.length ? <p className="text-[12.5px] text-faint">{by === "timing" ? "Shows once jobs have a posted date (Find jobs adds it)." : "No applications in this range."}</p> : (
        <ul className="grid gap-1.5">
          {rows.slice(0, 8).map((g) => (
            <li key={g.label} className="grid grid-cols-[minmax(0,1fr)_96px_92px] items-center gap-2 text-[12.5px]">
              <span className="truncate" title={g.label}>{g.label}</span>
              <div className="h-2.5 overflow-hidden rounded bg-white/[0.04]">{g.rate !== null && <div className="h-full rounded bg-ok/70" style={{ width: `${g.rate * 100}%` }} />}</div>
              <span className="text-right">{g.rate !== null ? <><b>{pct(g.rate)}</b> <Num ids={g.yesIds} label={`${g.label}: responses`} show={show} className="text-[11px] text-mute">{g.yes}</Num><span className="text-[11px] text-faint">/<Num ids={g.ids} label={g.label} show={show}>{g.n}</Num></span></> : <NotEnough n={g.n} />}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

function SpeedCard({ jobs, ctx, show }: { jobs: Application[]; ctx: Ctx; show: Show }) {
  const sp = useMemo(() => speed(jobs, ctx), [jobs, ctx]);
  return (
    <Card title="Speed" sub="Median days in each state, and how long companies take to answer.">
      <div className="flex flex-wrap gap-1.5">{sp.perState.map((s) => <span key={s.id} className="rounded-lg border border-line px-2 py-1 text-[12px]"><span style={{ color: s.color }}>{s.label}</span> <b className="num">{s.median ?? "—"}</b>{s.median !== null && <span className="text-faint"> d</span>}</span>)}</div>
      <p className="text-[12.5px] text-mute">First answer after applying: {sp.firstResponse !== null ? <b className="text-text">{sp.firstResponse} days</b> : <NotEnough n={sp.firstN} />}{sp.overdue > 0 && <> · <span className="text-bad">{sp.overdue} step{sp.overdue === 1 ? "" : "s"} overdue</span></>}</p>
      {sp.aging.length > 0 && (
        <div className="grid gap-1">
          <span className="text-[12px] text-mute">Quiet the longest</span>
          <ul className="grid gap-0.5">{sp.aging.slice(0, 5).map((a) => { const j = jobs.find((x) => x.id === a.id)!; const s = ctx.states.find((x) => x.id === a.state); return <li key={a.id} className="flex items-center gap-2 text-[12.5px]"><Link href={`/career/applications?job=${a.id}`} className="min-w-0 flex-1 truncate hover:text-accent">{j.company || j.role}</Link><span style={{ color: s?.color }}>{s?.label}</span><span className="num w-14 text-right text-mute">{a.days} d</span></li>; })}</ul>
          {sp.aging.length > 5 && <button onClick={() => show(sp.aging.map((a) => a.id), "Open jobs, quietest first")} className="w-fit text-[12px] text-faint hover:text-text">All {sp.aging.length} open jobs</button>}
        </div>
      )}
    </Card>
  );
}

function InterviewCard({ jobs }: { jobs: Application[] }) {
  const iv = useMemo(() => interviews(jobs), [jobs]);
  return (
    <Card title="Interviews" sub="From your round debriefs: pass rate by round and the topics that cost you.">
      {!iv.total ? <p className="text-[12.5px] text-faint">After a real interview, open the job and add a short debrief: what they asked, how it went. Your weak topics then show here and in your profile.</p> : (
        <>
          <ul className="grid gap-1">{iv.byKind.map((k) => <li key={k.kind} className="flex items-center gap-2 text-[12.5px]"><span className="min-w-0 flex-1">{ROUND_LABEL[k.kind]}</span><span className="text-mute">{k.n} round{k.n === 1 ? "" : "s"}</span><span className="w-20 text-right">{k.rate !== null ? `${pct(k.rate)} passed` : <span className="text-[11px] text-faint">{k.passed} passed</span>}</span></li>)}</ul>
          {iv.weak.length > 0 && (
            <div className="grid gap-1">
              <span className="text-[12px] text-mute">Topics to practise</span>
              <div className="flex flex-wrap gap-1.5">{iv.weak.map((w) => { const href = hrefOfKey(w.topic); const t = facetTitle(w.topic); return href ? <Link key={w.topic} href={href} className="inline-flex items-center gap-1 rounded-md border border-bad/30 bg-bad/5 px-2 py-0.5 text-[12px] hover:border-bad/60"><BookOpen size={11} />{t} <span className="text-faint">×{w.low}</span></Link> : <span key={w.topic} className="rounded-md border border-line px-2 py-0.5 text-[12px]">{t} ×{w.low}</span>; })}</div>
            </div>
          )}
        </>
      )}
    </Card>
  );
}

function Pipeline({ jobs, ctx, show }: { jobs: Application[]; ctx: Ctx; show: Show }) {
  const p = useMemo(() => pipeline(jobs, ctx.states), [jobs, ctx]);
  return (
    <Card title="Pipeline" sub="Open jobs by state right now.">
      <div className="flex flex-wrap gap-2">{p.map((s) => <div key={s.id} className="grid min-w-[84px] gap-0.5 rounded-lg border border-line px-3 py-2"><span className="text-[11.5px]" style={{ color: s.color }}>{s.label}</span><Num ids={s.ids} label={`Now in ${s.label}`} show={show} className="text-xl font-semibold">{s.ids.length}</Num></div>)}</div>
    </Card>
  );
}
