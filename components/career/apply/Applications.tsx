"use client";
// Career → Applications (req11): the jobs you've applied to, and nothing else. Five ways to look at the same list: whose move
// it is, by stage, as a list, as a board, and what the numbers say. A job you've only saved is in Discover until you apply.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronDown, Plus, Search, Users, X } from "lucide-react";
import { initDocs, useDocs } from "@/lib/career/docs";
import { sentOf } from "@/lib/career/apply/send";
import { nextStep } from "@/lib/career/apply/next";
import { APP_SORTS, findJob, sortJobs, type AppSort } from "@/lib/career/apply/sort";
import { currentState, groupOf } from "@/lib/career/apply/states";
import { useApplications, type Application } from "@/lib/career/apply/store";
import { inLoops } from "@/lib/career/apply/pace";
import { useFacts } from "@/lib/career/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { Button, PageHead, btnClass, cn } from "@/components/ui";
import { create } from "zustand";
import { inputClass } from "../FactForm";
import { SortMenu } from "../discover/Filters";
import { InterviewDate } from "../job/Kit";
import { Board } from "./Board";
import { ExtensionInbox, ExtensionLine } from "./ExtensionCard";
import { Insights } from "./Insights";
import { Mono, Moves } from "./Moves";
import { PaceLine } from "./Pace";
import { openAddApplied } from "./JobForm";
import { openPeople } from "./Referrals";
import { useJobsStage } from "./stage";
import { StateControl } from "./State";
import { DueStrip, NextChip } from "./Steps";

type View = "moves" | "stage" | "list" | "board" | "insights";
const VIEWS: [View, string][] = [["moves", "Whose move"], ["stage", "Stage"], ["list", "List"], ["board", "Board"], ["insights", "Insights"]], KEY = "ascent:career:apply-view", isView = (v: string | null): v is View => VIEWS.some(([x]) => x === v);
const title = (j: Application) => j.company || j.role || "Untitled job", sub = (j: Application) => (j.company ? j.role : "");
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export function Applications() {
  const { states } = useCareerConfig(), rows = useApplications((s) => s.rows), ready = useApplications((s) => s.ready), router = useRouter(), params = useSearchParams(), asked = params.get("view"), [kept, setKept] = useState<View>("moves"), [only, setOnly] = useState<{ ids: string[]; label: string } | null>(null);
  useEffect(() => { useApplications.getState().init(); initDocs(); useFacts.getState().init(); const v = localStorage.getItem(KEY); if (isView(v)) setKept(v); }, []);
  useJobsStage("/career/applications");
  const view = only ? "list" : isView(asked) ? asked : kept, go = (v: View) => { setOnly(null); setKept(v); localStorage.setItem(KEY, v); if (asked) router.replace("/career/applications", { scroll: false }); };
  const jobs = useMemo(() => Object.values(rows).filter((j) => !j.deleted && groupOf(currentState(j, states), states) !== "saved").sort((a, b) => (b.appliedOn ?? "").localeCompare(a.appliedOn ?? "") || b.created - a.created), [rows, states]);
  const group = (j: Application) => groupOf(currentState(j, states), states), waiting = jobs.filter((j) => group(j) === "open").length, live = useMemo(() => inLoops(jobs, states), [jobs, states]);
  return (
    <div className="grid grid-cols-1 gap-[18px]">
      <PageHead tall={64} title="Applications" sub={!ready ? " " : jobs.length ? `${jobs.length} sent. ${waiting ? `${waiting} waiting to hear` : "None waiting to hear"}${live ? `, ${live} in interviews` : ""}.` : "Every job you apply to, with exactly what you sent."}
        right={ready && <><Button variant="primary" onClick={openAddApplied}><Plus size={14} />Add an application</Button><Button onClick={openPeople}><Users size={14} />People</Button></>}>
        {jobs.length > 0 && <div data-sky className="mt-auto pt-20 max-sm:pt-12"><div className="seg flex w-fit max-w-full gap-1 overflow-x-auto p-1 [scrollbar-width:none]" role="tablist" aria-label="Look at them by">{VIEWS.map(([v, l]) => <button key={v} role="tab" aria-selected={view === v} onClick={() => go(v)} className="whitespace-nowrap px-3.5 py-2 text-[14.5px] font-medium max-sm:px-2 max-sm:text-[13.5px]">{l}</button>)}</div></div>}
      </PageHead>
      <ExtensionInbox />
      {!ready ? <div className="grid h-40 place-items-center text-sm text-mute animate-pulse-soft">Loading…</div> : !jobs.length ? <Empty /> : <>
        <PaceLine jobs={jobs} />
        {view !== "moves" && view !== "insights" && !only && <DueStrip jobs={jobs} />}
        {only && <p className="card flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-3.5 text-[15px]"><span className="min-w-0 flex-1">{only.label}: {only.ids.length} job{only.ids.length === 1 ? "" : "s"}</span><Button size="sm" onClick={() => setOnly(null)}>Back to insights</Button></p>}
        {view === "moves" ? <Moves jobs={jobs} /> : view === "stage" ? <Stages jobs={jobs} /> : view === "board" ? <Board jobs={jobs} /> : view === "insights" ? <Insights jobs={jobs} show={(ids, label) => { setKept("insights"); setOnly({ ids, label }); window.scrollTo({ top: 0, behavior: "smooth" }); }} /> : <Rows jobs={only ? jobs.filter((j) => only.ids.includes(j.id)) : jobs} />}
      </>}
      <ExtensionLine />
    </div>
  );
}

function Empty() {
  return <div className="card grid max-w-2xl justify-items-start gap-3 p-7"><h2 className="display text-[22px] font-semibold">Nothing sent yet</h2><p className="text-[15.5px] leading-[23px] text-mute">When you apply to a job, it comes here by itself, with the resume and portfolio you sent. From then on you see whose move it is and what to do next.</p><div className="mt-1 flex flex-wrap gap-2"><Link href="/career/discover" className={btnClass("primary")}>Discover jobs</Link><Button onClick={openAddApplied}>I&apos;ve already applied to some</Button></div></div>;
}

function JobRow({ j, children }: { j: Application; children?: React.ReactNode }) {
  return <li className="flex flex-wrap items-center gap-x-4 gap-y-2.5 border-t border-line px-5 py-3.5 first:border-0"><Mono text={title(j)} /><Link href={`/career/jobs/${j.id}`} className="min-w-0 flex-1 basis-40 hover:text-accent"><b className="block truncate text-[16px] font-semibold leading-[22px]">{title(j)}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{sub(j)}</span></Link>{children}</li>;
}

/** by stage: the furthest first, since those need you most. Closed ones are folded at the end */
function Stages({ jobs }: { jobs: Application[] }) {
  const { states } = useCareerConfig(), by = useMemo(() => { const m = new Map<string, Application[]>(); for (const j of jobs) { const s = currentState(j, states); m.set(s, [...(m.get(s) ?? []), j]); } return m; }, [jobs, states]);
  const open = states.filter((s) => s.group !== "closed" && by.has(s.id)).reverse(), closed = states.filter((s) => s.group === "closed" && by.has(s.id)), n = closed.reduce((k, s) => k + by.get(s.id)!.length, 0);
  const list = (l: Application[]) => <ul className="border-t border-line">{l.map((j) => <JobRow key={j.id} j={j}>{j.interviewAt ? <span className="text-[14.5px] text-mute">Interview {day(j.interviewAt)}</span> : j.appliedOn && <span className="text-[14.5px] text-mute">Applied {day(j.appliedOn)}</span>}<NextChip j={j} empty="" /></JobRow>)}</ul>;
  const head = (s: (typeof states)[number]) => <><span className="h-2.5 w-2.5 rounded-full" style={{ background: s.color }} /><h2 className="display text-[19px] font-semibold">{s.label}</h2><span className="num text-[15px] text-mute">{by.get(s.id)!.length}</span></>;
  return (
    <div className="grid grid-cols-1 gap-[18px]">
      {open.map((s) => <section key={s.id} className="card overflow-hidden" aria-label={s.label}><div className="flex items-center gap-2.5 px-5 py-4">{head(s)}</div>{list(by.get(s.id)!)}</section>)}
      {n > 0 && <details className="card group overflow-hidden"><summary className="flex cursor-pointer list-none items-center gap-2.5 px-5 py-4 [&::-webkit-details-marker]:hidden"><h2 className="display text-[19px] font-semibold">Closed</h2><span className="num text-[15px] text-mute">{n}</span><ChevronDown size={18} className="ml-auto text-mute transition group-open:rotate-180" /></summary>{closed.map((s) => <div key={s.id}><div className="flex items-center gap-2.5 border-t border-line px-5 py-3.5">{head(s)}</div>{list(by.get(s.id)!)}</div>)}</details>}
    </div>
  );
}

type Filter = "all" | "open" | "active" | "won" | "closed";
const FILTERS: [Filter, string][] = [["all", "All"], ["open", "Waiting"], ["active", "In progress"], ["won", "Offers"], ["closed", "Closed"]];
/** the order you chose, kept while you open a job and come back */
const useSort = create<{ by: AppSort }>(() => ({ by: "new" }));
/** everything about each job in one line, to change without opening it */
function Rows({ jobs }: { jobs: Application[] }) {
  const { states, rules } = useCareerConfig(), docs = useDocs((s) => s.rows), by = useSort((s) => s.by), [q, setQ] = useState(""), [f, setF] = useState<Filter>("all"), [now] = useState(Date.now), found = useMemo(() => sortJobs(jobs.filter(findJob(q)), by, (j) => nextStep(j, states, rules, now)?.due), [jobs, q, by, states, rules, now]), g = (j: Application) => groupOf(currentState(j, states), states), count = (x: Filter) => (x === "all" ? found.length : found.filter((j) => g(j) === x).length), shown = found.filter((j) => f === "all" || g(j) === f);
  const sent = (j: Application) => { const s = sentOf(j).at(-1), t = s?.docId ? docs[s.docId]?.title ?? s.title : s?.title; return t ? `${t}${s?.versionN ? `, version ${s.versionN}` : ""}` : "No resume recorded"; };
  return (
    <div className="grid grid-cols-1 gap-3">
      {jobs.length > 1 && <div className="flex items-center gap-2">
        <div className="relative min-w-0 flex-1 sm:max-w-72"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input aria-label="Search your applications" className={cn(inputClass, "h-10 pl-10")} placeholder="Company, role or city" value={q} onChange={(e) => setQ(e.target.value)} />{q && <button aria-label="Clear" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-mute hover:text-text"><X size={14} /></button>}</div>
        <SortMenu options={APP_SORTS} on={by} set={(x) => useSort.setState({ by: x })} />
      </div>}
      {jobs.length > 1 && <div className="flex flex-wrap gap-2" role="group" aria-label="Show">{FILTERS.filter(([x]) => x === "all" || x === f || jobs.some((j) => g(j) === x)).map(([x, l]) => <button key={x} aria-pressed={f === x} onClick={() => setF(x)} className="chip h-9 px-3.5 text-[14px] font-medium">{l} <span className="num text-mute">{count(x)}</span></button>)}</div>}
      <section aria-label="Applications" className="card overflow-hidden"><ul>{shown.map((j) => (
        <li key={j.id} className={cn("grid gap-3 border-t border-line px-5 py-4 first:border-0 lg:grid-cols-[minmax(200px,1.3fr)_minmax(230px,1.25fr)_minmax(150px,.9fr)_auto] lg:items-center", g(j) === "closed" && "opacity-70 hover:opacity-100")}>
          <div className="flex min-w-0 items-center gap-3.5"><Mono text={title(j)} /><Link href={`/career/jobs/${j.id}`} className="min-w-0 hover:text-accent"><b className="block truncate text-[16px] font-semibold leading-[22px]">{title(j)}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{sub(j)}</span></Link></div>
          <StateControl j={j} /><NextChip j={j} empty="No next step" />
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[13.5px] leading-5 text-mute lg:grid lg:justify-items-end"><span>{j.appliedOn ? `Applied ${day(j.appliedOn)}` : ""}</span><span className="max-w-[220px] truncate">{sent(j)}</span>{(j.interviewAt || g(j) === "active") && <label className="flex items-center gap-2">Interview <InterviewDate j={j} /></label>}</div>
        </li>))}{!shown.length && <li className="flex items-center gap-4 px-5 py-6 text-[15px] text-mute">{q ? "Nothing matches your search." : "None here now."}<Button size="sm" onClick={() => { setF("all"); setQ(""); }}>Show all</Button></li>}</ul></section>
    </div>
  );
}
