"use client";
// Career → Applications (req5 C17–C19, req7, req8): the jobs you want and have applied to. Each job you add with its description gets its own keywords
// (where they appear in your resumes and portfolios, which ones your details back), the resume that fits it best, your
// details and answers ready to copy, and a log of what you sent (the exact resume version is frozen). A job with an
// interview lined up is a target role: its keywords also drive Online profiles and your profile's goals.

import { answer, reach } from "@/lib/net";
import { ask } from "@/lib/ask";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, BarChart3, BookOpen, CalendarPlus, Check, Circle, CircleDot, Columns3, ExternalLink, GitBranch, LayoutTemplate, List, Loader2, Mic, Pencil, Plus, Route, Search, Sparkles, Star, Trash2, Users, X } from "lucide-react";
import { useLinks } from "@/components/portfolio/List";
import { asP, freezeVersion, isLive, portfoliosOf, pVersionsOf, shareUrl } from "@/lib/portfolio/store";
import { portfolioText, type PortfolioContent } from "@/lib/portfolio/model";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { aiKeywords, draftAnswer } from "@/lib/career/ai";
import { addFact } from "@/lib/career/merge";
import { useActive, useFacts } from "@/lib/career/store";
import { createDoc, docText, initDocs, latestVersion, resumeLabel, resumesOf, setVersion, snapshot, useDocs, useVersions, type Doc } from "@/lib/career/docs";
import { compileResume, downloadPdf } from "@/lib/career/resume/export";
import { downloadUpload } from "@/lib/career/resume/files";
import { mentions, type Cell, type Importance, type Keyword } from "@/lib/career/keywords/extract";
import { CATEGORY_LABEL } from "@/lib/career/keywords/dict";
import { factEvidence, learningEvidence } from "@/lib/career/keywords/evidence";
import { emptyKw, hasJd, isTargetRole, jobKeywords } from "@/lib/career/keywords/job";
import { rankResumes, yearsOfExperience } from "@/lib/career/apply/rank";
import { addJob, jobTitle, saveJob, useApplications, type Job } from "@/lib/career/apply/store";
import { APPLY_LABEL, BASIC_LABEL } from "@/lib/career/forms";
import { pdfFileName, careerConfig, SALARY_LABEL } from "@/lib/career/config";
import { htmlToMarkdown } from "@/lib/notes/import/read";
import { todayISO } from "@/lib/srs";
import { COMPANY_LIST } from "@/content/companies/registry";
import type { FieldData, SectionData } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";
import { closeDrawer, openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { CopyButton } from "../Copy";
import { AppliedInbox, ExtensionCard } from "./ExtensionCard";
import { StateControl, Timeline } from "./State";
import { calendarFile, DueStrip, NextChip } from "./Steps";
import { PaceLine } from "./Pace";
import { Board } from "./Board";
import { Moves } from "./Moves";
import { useHead, useLandscape, useStage, type Flag } from "@/lib/landscape/store";
import { CAREER, STAGE_AT } from "@/lib/landscape/career";
import { Insights } from "./Insights";
import { Rounds } from "./Debrief";
import { openPeople, ReferralCard } from "./Referrals";
import { QuickAdd } from "./QuickAdd";
import { currentState, groupOf } from "@/lib/career/apply/states";
import { logApplied, runRules } from "@/lib/career/apply/actions";
import { toast } from "@/lib/toast";

export function Apply() {
  const params = useSearchParams();
  const id = params.get("job");
  useEffect(() => { useApplications.getState().init(); initDocs(); useFacts.getState().init(); }, []);
  return id ? <JobView key={id} id={id} /> : <Jobs />;
}

function companyOf(name: string) {
  const n = name.trim().toLowerCase();
  return n ? COMPANY_LIST.find((c) => c.name.toLowerCase() === n || c.id === n || n.startsWith(c.name.toLowerCase())) : undefined;
}

const TargetBadge = () => (
  <span title="An interview is lined up, so this is one of your target roles" className="badge inline-flex items-center gap-1 bg-warn/10 px-2 py-px text-[11px] font-medium text-warn"><Star size={10} />Target role</span>
);

// ---------------------------------------------------------------- the list

type Filter = "all" | "todo" | "applied" | "targets" | "closed";
const FILTERS: [Filter, string][] = [["all", "All"], ["todo", "Not applied yet"], ["applied", "Applied"], ["targets", "Target roles"], ["closed", "Closed"]];
type View = "moves" | "list" | "board" | "insights";
const VIEW_KEY = "ascent:career:apply-view";

function Jobs() {
  const cfg = useCareerConfig();
  const ready = useApplications((s) => s.ready);
  const rows = useApplications((s) => s.rows);
  const docs = useDocs((s) => s.rows);
  const router = useRouter();
  const params = useSearchParams();
  const [filter, setFilter] = useState<Filter>("all");
  const [view, setViewState] = useState<View>("moves");
  const [only, setOnly] = useState<{ ids: string[]; label: string } | null>(null);
  useEffect(() => { const v = params.get("view") ?? localStorage.getItem(VIEW_KEY); if (v === "board" || v === "insights" || v === "list" || v === "moves") setViewState(v); }, [params]);
  const setView = (v: View) => { setViewState(v); setOnly(null); localStorage.setItem(VIEW_KEY, v); };
  const showIds = (ids: string[], label: string) => { setOnly({ ids, label }); setViewState("list"); setFilter("all"); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const today = todayISO();
  const group = useMemo(() => (j: Job) => groupOf(currentState(j, cfg.states), cfg.states), [cfg.states]);
  const target = useMemo(() => (j: Job) => isTargetRole(j, today, (st) => cfg.states.find((x) => x.id === st)?.group), [cfg.states, today]);
  const all = useMemo(() => Object.values(rows).filter((j) => !j.deleted).sort((a, b) => Number(target(b)) - Number(target(a)) || Number(group(a) === "closed") - Number(group(b) === "closed") || (b.appliedOn ?? "9999").localeCompare(a.appliedOn ?? "9999") || b.created - a.created), [rows, target, group]);
  const match = (f: Filter, j: Job) => { const g = group(j); return f === "all" ? true : f === "todo" ? g === "saved" : f === "applied" ? g === "open" || g === "active" || g === "won" : f === "targets" ? target(j) : g === "closed"; };
  const shown = all.filter((j) => (only ? only.ids.includes(j.id) : match(filter, j)));
  const count = (f: Filter) => all.filter((j) => match(f, j)).length;
  const passed = useLandscape((x) => x.reached?.jobs), far = passed ? CAREER.jobs.camps.filter((_, i) => passed[i]).at(-1)?.t ?? 0 : 0;
  const camps = useMemo<Flag[]>(() => [...CAREER.jobs.lodges.map((l): Flag => ({ key: l.href, trail: "jobs", t: l.t, label: l.label, state: "todo", here: l.href === "/career/applications", href: l.href, pri: l.href === "/career/applications" ? 40 : 4 })),
    ...campsOf(cfg.states).map(({ x, t }, i): Flag => { const n = all.filter((j) => currentState(j, cfg.states) === x.id).length; return { key: x.id, trail: "jobs", t, label: x.label, sub: n ? `${n} job${n === 1 ? "" : "s"}` : x.id === "offer" ? "The top" : t <= far ? undefined : "None yet", state: t <= far ? "done" : "todo", pri: 10 - i + (n ? 10 : 0) }; })], [cfg.states, all, far]);
  useStage(camps, { kind: "face", trail: "jobs" });
  const add = () => openDrawer("Add a job", <AddJob onDone={(id) => router.push(`/career/applications?job=${id}`)} />, true);
  if (!ready) return <div className="grid h-40 place-items-center text-sm text-faint animate-pulse-soft">Loading…</div>;

  return (
    <div className="grid grid-cols-1 gap-4">
      {all.length > 0 && <PaceLine jobs={all} />}
      {all.length > 0 && view !== "moves" && <DueStrip jobs={all} />}
      <AppliedInbox />
      <QuickAdd onManual={add} />
      {!all.length ? (
        <div className="card max-w-2xl px-6 py-7">
          <h2 className="display text-xl font-semibold">Your applications, in one place</h2>
          <p className="mt-1.5 text-sm text-mute">Paste the link of a job you applied to (or want to) above. Ascent reads the company and role, picks your best-matching resume and records exactly what you sent. Each job then moves through states (Applied, Screen, Interviewing, Offer…) with a next step and a date, so none goes quiet.</p>
          <p className="mt-2 text-sm text-mute">Looking for roles first? <Link href="/career/find" className="text-accent hover:underline">Find jobs</Link> has LinkedIn and Naukri searches for your roles and cities, and the careers pages of companies hiring in India.</p>
          <Button className="mt-4" variant="ghost" onClick={add}><Plus size={14} />Add a job by hand</Button>
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {view === "list" && only && (
              <div className="plate is-on flex items-center gap-2 px-3 py-1.5 text-[12.5px]">
                Showing {only.ids.length} job{only.ids.length === 1 ? "" : "s"}: {only.label}
                <button onClick={() => setOnly(null)} className="text-accent hover:underline">Show all</button>
                <button onClick={() => { setOnly(null); setView("insights"); }} className="text-mute hover:text-text">Back to insights</button>
              </div>
            )}
            {view === "list" && !only && (
              <div className="seg flex flex-wrap gap-1 p-1" role="tablist" aria-label="Show">
                {FILTERS.filter(([f]) => f === "all" || f === filter || count(f) > 0).map(([f, label]) => (
                  <button key={f} role="tab" aria-selected={filter === f} onClick={() => setFilter(f)} className="px-2.5 py-1 text-[12.5px]">{label}<span className="num ml-1.5 text-faint">{count(f)}</span></button>
                ))}
              </div>
            )}
            <button onClick={openPeople} title="People who could refer you" className="chip ml-auto inline-flex items-center gap-1.5 px-2.5 py-2 text-[12.5px] text-mute hover:text-text"><Users size={13} />People</button>
            <div className="seg flex gap-1 p-1" role="tablist" aria-label="View">
              {([["moves", "Moves", Route], ["list", "List", List], ["board", "Board", Columns3], ["insights", "Insights", BarChart3]] as const).map(([v, label, Icon]) => (
                <button key={v} role="tab" aria-selected={view === v} onClick={() => setView(v)} className="inline-flex items-center gap-1.5 px-2.5 py-1 text-[12.5px]"><Icon size={13} />{label}</button>
              ))}
            </div>
          </div>
          {view === "moves" ? <Moves jobs={all} /> : view === "insights" ? <Insights jobs={all} show={showIds} /> : view === "board" ? <Board jobs={all} /> : !shown.length ? <p className="flex flex-wrap items-center gap-3 text-sm text-mute">{only ? "Those jobs aren't in your list any more." : "No job is in this group now."}<Button size="sm" onClick={() => { setOnly(null); setFilter("all"); }}>Show all jobs</Button></p> : (
            <div className="plate overflow-x-auto">
              <table className="w-full min-w-[900px] text-[13px]">
                <thead><tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute">
                  <th className="px-3 py-2 font-medium">Job</th><th className="min-w-[280px] px-2 py-2 font-medium">State</th><th className="px-2 py-2 font-medium">Next step</th><th className="px-2 py-2 font-medium">Interview</th><th className="px-2 py-2 font-medium">Resume sent</th><th className="px-2 py-2 font-medium">Prep</th>
                </tr></thead>
                <tbody>{shown.map((j) => <JobRow key={j.id} j={j} docs={docs} target={target(j)} closed={group(j) === "closed"} />)}</tbody>
              </table>
            </div>
          )}
        </>
      )}
      <div className="max-w-xl"><ExtensionCard /></div>
    </div>
  );
}

function JobRow({ j, docs, target, closed }: { j: Job; docs: Record<string, Doc>; target: boolean; closed: boolean }) {
  const co = companyOf(j.company);
  const n = useMemo(() => jobKeywords(j, careerConfig().keywordMethod).length, [j]);
  const sent = j.docId ? docs[j.docId] : undefined;
  return (
    <tr className={cn("border-b border-line/60 align-top last:border-0 hover:bg-text/[0.03]", closed && "opacity-60 hover:opacity-100")}>
      <td className="px-3 py-2">
        <Link href={`/career/applications?job=${j.id}`} className="font-medium hover:text-accent">{j.company || j.role || "Untitled job"}</Link>
        {target && <span className="ml-2 align-middle"><TargetBadge /></span>}
        <div className="text-[12px] text-mute">{j.company ? j.role : ""}{j.link && <a href={j.link} target="_blank" rel="noreferrer" aria-label="Job posting" className="ml-1.5 inline-flex text-faint hover:text-text"><ExternalLink size={11} /></a>}</div>
        <div className="text-[11.5px]">{hasJd(j) ? <Link href={`/career/applications?job=${j.id}`} className="text-faint hover:text-mute">{n} keyword{n === 1 ? "" : "s"}</Link> : <Link href={`/career/applications?job=${j.id}`} className="text-warn/80 hover:underline">Add the description</Link>}{j.appliedOn && <span className="text-faint"> · applied {j.appliedOn}</span>}</div>
      </td>
      <td className="px-2 py-2"><StateControl j={j} /></td>
      <td className="px-2 py-2"><NextChip j={j} /></td>
      <td className="px-2 py-2"><InterviewDate j={j} /></td>
      <td className="px-2 py-2 text-[12.5px]">{sent ? <Link href={`/career/resumes?doc=${sent.id}`} className="hover:underline">{sent.title}{j.versionN ? ` · v${j.versionN}` : ""}</Link> : <span className="text-faint">—</span>}</td>
      <td className="px-2 py-2"><Prep co={co} /></td>
    </tr>
  );
}

function Prep({ co }: { co: ReturnType<typeof companyOf> }) {
  return (
    <div className="flex flex-wrap gap-1.5 text-[12px]">
      {co && <Link href={`/learn/${co.qpage}`} className="chip inline-flex items-center gap-1 px-2 py-0.5 text-mute hover:text-text"><BookOpen size={11} />{co.name} questions</Link>}
      <Link href={`/mock?kind=coding${co ? `&company=${co.id}` : ""}`} className="chip inline-flex items-center gap-1 px-2 py-0.5 text-mute hover:text-text"><Mic size={11} />Mock</Link>
    </div>
  );
}

/** The interview date. Setting it moves the job to Interviewing and adds a prep step (a time rule you can turn off). */
function InterviewDate({ j }: { j: Job }) {
  return (
    <input type="date" aria-label="Interview date" value={j.interviewAt ?? ""} title="Set when an interview is lined up: the job becomes a target role"
      onChange={(e) => { const at = e.target.value || undefined; saveJob({ ...j, interviewAt: at }); runRules(); }}
      className="field px-2 py-1 text-[12.5px]" />
  );
}

function OfferDeadline({ j }: { j: Job }) {
  return (
    <input type="date" aria-label="Offer deadline" value={j.offerDeadline ?? ""} title="When you must answer the offer: a decide step comes 2 days before"
      onChange={(e) => saveJob({ ...j, offerDeadline: e.target.value || undefined })}
      className="field px-2 py-1 text-[12.5px]" />
  );
}

// ---------------------------------------------------------------- adding and editing a job

async function fetchJob(link: string): Promise<{ jd: string; title: string }> {
  const res = await reach("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) });
  const j = await answer<{ html?: string; error?: string }>(res);
  if (!res.ok || !j.html) throw new Error(j.error ?? "Could not fetch the page.");
  const md = htmlToMarkdown(j.html);
  if (md.length < 300) throw new Error("The job page returned little text (it's probably built with JavaScript). Paste the job description instead.");
  const title = j.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "";
  return { jd: md.slice(0, 20000), title: title.split(/[|–-]/)[0].trim().slice(0, 80) };
}

function JobForm({ job, onSave, submit }: { job?: Job; onSave: (v: { link: string; company: string; role: string; jd: string }) => void; submit: string }) {
  const [link, setLink] = useState(job?.link ?? ""), [company, setCompany] = useState(job?.company ?? ""), [role, setRole] = useState(job?.role ?? ""), [jd, setJd] = useState(job?.jd ?? "");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async () => {
    setBusy(true); setErr("");
    try { const r = await fetchJob(link); setJd(r.jd); if (!role && r.title) setRole(r.title); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (company.trim() || role.trim()) onSave({ link: link.trim(), company: company.trim(), role: role.trim(), jd: jd.trim() }); }}>
      <div className="flex gap-2">
        <input className={inputClass} placeholder="The job link (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
        <Button type="button" disabled={!link.trim() || busy} onClick={go}>{busy ? <Loader2 size={14} className="animate-spin" /> : "Fetch"}</Button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[12.5px] text-mute">Company<input autoFocus={!job} className={inputClass} placeholder="Razorpay" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        <label className="grid gap-1 text-[12.5px] text-mute">Role<input className={inputClass} placeholder="SDE 2, Payments" value={role} onChange={(e) => setRole(e.target.value)} /></label>
      </div>
      <label className="grid gap-1 text-[12.5px] text-mute">Job description
        <textarea rows={12} className={inputClass} placeholder="Paste the full job posting. Its keywords come from this text." value={jd} onChange={(e) => setJd(e.target.value)} />
      </label>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[12.5px] text-bad">{err}</p>}
      {jd.trim() && jd.trim().length <= 40 && <p className="text-[12px] text-warn">That&apos;s too short to find keywords in. Paste the whole posting.</p>}
      <div><Button type="submit" variant="primary" disabled={!company.trim() && !role.trim()}>{submit}</Button></div>
    </form>
  );
}

function AddJob({ onDone }: { onDone: (id: string) => void }) {
  return <JobForm submit="Add the job" onSave={(v) => { const j = addJob({ company: v.company, role: v.role, link: v.link || undefined, jd: v.jd || undefined, kw: emptyKw() }); closeDrawer(); onDone(j.id); }} />;
}

// ---------------------------------------------------------------- one job

/** every state a job can be in, at its fixed point on the career trail; a state you added sits just above the one before it */
function campsOf(states: ReturnType<typeof useCareerConfig>["states"]) {
  return states.filter((x) => x.group !== "closed" && !x.archived && x.id !== "accepted").map((x, i, l) => { const near = l.slice(0, i).reverse().find((y) => y.id in STAGE_AT); return { x, t: STAGE_AT[x.id] ?? Math.min(0.97, (near ? STAGE_AT[near.id] : 0.35) + 0.06) }; });
}

function JobView({ id }: { id: string }) {
  const j = useApplications((s) => s.rows[id]);
  const ready = useApplications((s) => s.ready);
  const cfg = useCareerConfig();
  const router = useRouter();
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const [showJd, setShowJd] = useState(false);
  // the job's own place: the trail up to the stage it has reached
  const at = j ? currentState(j, cfg.states) : "", camps = campsOf(cfg.states), here = camps.find((c) => c.x.id === (at === "accepted" ? "offer" : at)), state = cfg.states.find((x) => x.id === at)?.label ?? "";
  useStage(camps.map(({ x, t }): Flag => ({ key: x.id, trail: "jobs", t, label: x === here?.x ? j?.company || j?.role || "This job" : x.label, sub: x === here?.x ? state : undefined, here: x === here?.x, state: here && t <= here.t ? "done" : "todo", pri: x === here?.x ? 9 : 4 })), here ? { kind: "trail", trail: "jobs", t: here.t, span: 0.2 } : { kind: "face", trail: "jobs" }, here ? here.t : null);
  useHead(j && !j.deleted ? { title: j.company || j.role || "Untitled job", sub: [j.company ? j.role : "", here ? "" : state].filter(Boolean).join(", ") } : null);
  useEffect(() => { window.scrollTo(0, 0); }, [id]);
  if (!ready) return <div className="grid h-40 place-items-center text-sm text-faint animate-pulse-soft">Loading…</div>;
  if (!j || j.deleted) return <div className="card max-w-xl px-6 py-7 text-sm text-mute">This job isn&apos;t here any more. <Link href="/career/applications" className="text-accent hover:underline">All jobs</Link></div>;
  const co = companyOf(j.company);
  const edit = () => openDrawer("Edit the job", <JobForm job={j} submit="Save" onSave={(v) => { saveJob({ ...j, company: v.company, role: v.role, link: v.link || undefined, jd: v.jd || undefined }); closeDrawer(); }} />, true);

  return (
    <div className="grid gap-5">
      <div className="grid gap-3">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
          <Link href="/career/applications" className="chip inline-flex w-fit items-center gap-1.5 px-3 py-2 text-[13.5px] text-mute hover:text-text"><ArrowLeft size={14} />All jobs</Link>
          {isTargetRole(j, todayISO()) && <TargetBadge />}
          {j.link && <a href={j.link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[12.5px] text-faint hover:text-text"><ExternalLink size={12} />Posting</a>}
          <div className="ml-auto flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={edit}><Pencil size={13} />Edit</Button>
            <Button size="sm" variant="ghost" aria-label="Delete job" onClick={async () => { if (await ask({ title: `Delete “${jobTitle(j)}”?`, body: "Its rounds, notes and moves go with it.", yes: "Delete", danger: true })) { saveJob({ ...j, deleted: Date.now() }); router.replace("/career/applications"); } }}><Trash2 size={13} /></Button>
          </div>
        </div>
        <div className="card flex flex-wrap items-center gap-3 p-3 text-[13px] text-mute">
          <StateControl j={j} />
          <span className="flex items-center gap-1.5">Next <NextChip j={j} empty="Set a step" /></span>
          <label className="flex items-center gap-1.5">Interview <InterviewDate j={j} />{j.interviewAt && <button aria-label="Add the interview to your calendar" title="Add to calendar" onClick={() => calendarFile(j, "Interview", j.interviewAt!)} className="icn p-1 text-faint hover:text-text"><CalendarPlus size={13} /></button>}</label>
          {groupOf(currentState(j, cfg.states), cfg.states) === "won" && <label className="flex items-center gap-1.5">Answer by <OfferDeadline j={j} /></label>}
          {j.appliedOn && <span>Applied {j.appliedOn}</span>}
          <Prep co={co} />
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <div className="grid min-w-0 content-start gap-5">
          {!hasJd(j) ? (
            <section className="card grid gap-2 p-4">
              <h3 className="font-medium">Add the job description</h3>
              <p className="text-[13px] text-mute">Only jobs with their description get keywords. Paste the posting (or fetch it from the link) and Ascent finds what it asks for.</p>
              <div><Button size="sm" variant="primary" onClick={edit}><Plus size={13} />Add the description</Button></div>
            </section>
          ) : (
            <>
              <JobKeywordsSection j={j} />
              <section className="grid gap-1">
                <button onClick={() => setShowJd(!showJd)} className="w-fit text-[12.5px] text-mute hover:text-text">{showJd ? "Hide" : "Show"} the job description</button>
                {showJd && <pre className="plate max-h-[50vh] overflow-auto whitespace-pre-wrap px-4 py-3 font-sans text-[12.5px] text-mute">{j.jd}</pre>}
              </section>
            </>
          )}
          <SendSection j={j} />
        </div>
        <div className="grid min-w-0 content-start gap-4">
          <section className="card grid gap-2 p-4">
            <h3 className="font-medium">History</h3>
            <Timeline j={j} />
          </section>
          <ReferralCard j={j} />
          <Rounds j={j} />
          <Details facts={Object.values(facts)} />
          <Answers jd={j.jd ?? ""} company={j.company} aiOn={aiReady(settings)} />
        </div>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- the job's keywords (was the Keywords tab)

const IMP: Record<Importance, { label: string; cls: string }> = {
  must: { label: "Must-have", cls: "text-bad border-bad/30 bg-bad/10" },
  team: { label: "Team signal", cls: "text-hld border-hld/30 bg-hld/10" },
  nice: { label: "Nice-to-have", cls: "text-mute border-line" },
};

function JobKeywordsSection({ j }: { j: Job }) {
  const cfg = useCareerConfig();
  const settings = useStore((s) => s.settings);
  const progress = useStore((s) => s.progress);
  const facts = useFacts((s) => s.facts);
  const docs = useDocs((s) => s.rows);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const [all, setAll] = useState(false), [add, setAdd] = useState("");
  const kw = j.kw ?? emptyKw();
  const keywords = useMemo(() => jobKeywords(j, cfg.keywordMethod), [j, cfg.keywordMethod]);
  // columns: this job's own resumes and portfolios first, then the rest
  const cols = useMemo(() => {
    const rs = resumesOf(docs), ps = portfoliosOf(docs);
    const mine = (d: { jobId?: string }) => (d.jobId === j.id ? 0 : 1);
    return [
      ...[...rs].sort((a, b) => mine(a) - mine(b)).map((d) => ({ id: d.id, label: resumeLabel(d, rs), kind: "resume" as const, own: d.jobId === j.id, text: docText(d), href: (t: string) => `/career/resumes?doc=${d.id}&kw=${encodeURIComponent(t)}&job=${j.id}` })),
      ...[...ps].sort((a, b) => mine(a) - mine(b)).map((d) => ({ id: d.id, label: d.title, kind: "portfolio" as const, own: d.jobId === j.id, text: portfolioText(d.draft as PortfolioContent), href: () => `/career/portfolio/${d.id}?job=${j.id}` })),
    ];
  }, [docs, j.id]);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const rows = useMemo(() => keywords.map((k) => {
    const ev = factEvidence(factList, k, cfg);
    const learn = cfg.evidence === "work+education+learning" ? learningEvidence(k, progress) : [];
    const cells: Record<string, Cell> = {};
    for (const c of cols) cells[c.id] = mentions(c.text, k) ? "present" : ev.length ? "evidence" : learn.some((l) => l.studied) ? "practised" : "missing";
    return { k, ev, learn, cells };
  }), [keywords, factList, cfg, progress, cols]);
  const shown = all ? rows : rows.slice(0, cfg.keywordsShown);
  const save = (patch: Partial<typeof kw>) => saveJob({ ...j, kw: { ...kw, ...patch } });
  const addWord = () => {
    const term = add.trim(), have = keywords.find((k) => k.term.toLowerCase() === term.toLowerCase() || k.aliases.some((a) => a.toLowerCase() === term.toLowerCase()));
    if (!term) return;
    if (!have) save({ added: [...kw.added.filter((k) => k.term.toLowerCase() !== term.toLowerCase()), { term, category: "other", importance: "nice", share: 0, count: 0, aliases: [term], source: "you" }], removed: kw.removed.filter((r) => r.toLowerCase() !== term.toLowerCase()) });
    // a new word goes last, which can be past the rows shown: show them all, and say what happened
    setAll(true); setAdd(""); toast(have ? `${have.term} is already in this list` : `Added: ${term}`);
  };

  const runAi = async () => {
    setBusy(true); setErr(null);
    try { save({ ai: await aiKeywords(settings, [j.jd ?? ""]) }); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const setImp = (k: Keyword) => { const order: Importance[] = ["must", "team", "nice"]; save({ importance: { ...kw.importance, [k.term]: order[(order.indexOf(k.importance) + 1) % 3] } }); };

  return (
    <section className="grid gap-2" aria-label="Keywords">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="font-medium">Keywords in this job</h3>
        <span className="text-[12px] text-faint">{keywords.length} found</span>
        {aiReady(settings) && cfg.keywordMethod !== "wordlist" && <Button size="sm" variant="ghost" className="ml-auto" disabled={busy} onClick={runAi}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}{kw.ai ? "Refresh AI keywords" : "Find more with AI"}</Button>}
      </div>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[13px] text-bad">{err}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mute">
        <span className="inline-flex items-center gap-1"><Check size={13} className="text-ok" />in it</span>
        <span className="inline-flex items-center gap-1"><CircleDot size={13} className="text-hld" />missing, but your details back it: add it</span>
        <span className="inline-flex items-center gap-1"><Circle size={12} className="text-ai" />practised on Ascent, not used at work</span>
        <span className="inline-flex items-center gap-1"><X size={13} className="text-bad" />no proof yet: learn it</span>
      </div>
      {!cols.length && <p className="text-[13px] text-warn">Add a resume in the Resumes tab (make one or upload yours) to see where each keyword appears.</p>}
      {!keywords.length ? <p className="text-[13px] text-mute">No known keywords in this description. Add your own below{aiReady(settings) ? ", or find more with AI" : ""}.</p> : (
        <div className="plate overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute">
                <th className="px-3 py-2 font-medium">Keyword</th>
                <th className="px-2 py-2 font-medium">Weight</th>
                {cols.map((c) => <th key={c.id} className="px-2 py-2 text-center font-medium" title={c.own ? "Made for this job" : undefined}>{c.kind === "portfolio" && <LayoutTemplate size={11} className="mr-1 inline" />}{c.label}{c.own && <span className="text-accent"> •</span>}</th>)}
                <th className="px-3 py-2 font-medium">Proof in your details</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map(({ k, ev, learn, cells }) => (
                <tr key={k.term} className="border-b border-line/60 last:border-0 hover:bg-text/[0.03]">
                  <td className="px-3 py-2">
                    <div className="font-medium">{k.term}</div>
                    <div className="text-[11px] text-faint">{k.source === "you" ? "added by you" : k.category === "other" ? "from the AI" : CATEGORY_LABEL[k.category]}{k.count > 1 ? ` · said ${k.count}×` : ""}</div>
                  </td>
                  <td className="px-2 py-2"><button title="Change weight" onClick={() => setImp(k)} className={cn("chip px-2 py-px text-[10.5px] font-medium", IMP[k.importance].cls)}>{IMP[k.importance].label}</button></td>
                  {cols.map((c) => {
                    const cell = cells[c.id];
                    return (
                      <td key={c.id} className="px-2 py-2 text-center">
                        {cell === "present" ? <Check size={15} className="mx-auto text-ok" aria-label="In it" />
                          : cell === "evidence" ? <Link href={c.href(k.term)} title={`Add it: backed by ${ev[0]?.title}`} className="inline-grid place-items-center"><CircleDot size={15} className="text-hld" aria-label="Add it" /></Link>
                          : cell === "practised" ? <span title="Practised on Ascent, not used at work yet" className="inline-grid place-items-center"><Circle size={13} className="text-ai" /></span>
                          : <X size={15} className="mx-auto text-bad/70" aria-label="No proof" />}
                      </td>
                    );
                  })}
                  <td className="max-w-[260px] px-3 py-2 text-[12px] text-mute">
                    {ev.length ? <span className="line-clamp-2">{ev.slice(0, 2).map((e) => e.title).join(" · ")}{ev.length > 2 ? ` +${ev.length - 2}` : ""}</span>
                      : learn.length ? <span className="inline-flex flex-wrap items-center gap-1">{learn.some((l) => l.studied) ? "Practised: " : <><BookOpen size={12} />Learn it: </>}{learn.slice(0, 2).map((l) => <Link key={l.topicId} href={l.href} className="underline decoration-line underline-offset-2 hover:text-text">{l.title}</Link>)}</span>
                      : <span className="text-faint">None yet</span>}
                  </td>
                  <td className="px-2 py-2"><button aria-label={`Remove ${k.term}`} className="icn p-1 text-faint hover:text-bad" onClick={() => save({ removed: [...kw.removed, k.term] })}><X size={13} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {rows.length > cfg.keywordsShown && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</Button>}
        <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); addWord(); }}>
          <input className={cn(inputClass, "h-8 w-48 py-1")} placeholder="Add a keyword" value={add} onChange={(e) => setAdd(e.target.value)} />
          <Button size="sm" type="submit" disabled={!add.trim()}>Add</Button>
        </form>
        {kw.removed.length > 0 && <button className="text-[12px] text-faint hover:text-text" onClick={() => save({ removed: [] })}>Bring back {kw.removed.length} removed</button>}
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- what you send

function SendSection({ j }: { j: Job }) {
  const cfg = useCareerConfig();
  const router = useRouter();
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [pick, setPick] = useState<string | null>(j.docId ?? null);
  const { links: shareLinks } = useLinks();
  const [plink, setPlink] = useState("");
  const liveLinks = useMemo(() => (shareLinks ?? []).filter((l) => isLive(l, asP(docs[l.document_id])) && docs[l.document_id]), [shareLinks, docs]);
  const resumes = useMemo(() => resumesOf(docs), [docs]);
  const kws = useMemo(() => jobKeywords(j, cfg.keywordMethod), [j, cfg.keywordMethod]);
  const ranked = useMemo(() => {
    const r = rankResumes(resumes.map((d) => ({ id: d.id, title: resumeLabel(d, resumes), text: docText(d) })), kws);
    // a resume made for this job wins a tie
    return r.sort((a, b) => b.pct - a.pct || Number(docs[b.id]?.jobId === j.id) - Number(docs[a.id]?.jobId === j.id));
  }, [resumes, kws, docs, j.id]);
  const chosenId = (pick && resumes.some((d) => d.id === pick) ? pick : undefined) ?? ranked[0]?.id ?? resumes[0]?.id;
  const chosen = resumes.find((d) => d.id === chosenId);
  const studioBase = (chosen && !chosen.upload && chosen.role === "base" ? chosen : undefined) ?? (chosen?.parentId && docs[chosen.parentId] && !docs[chosen.parentId].upload && !docs[chosen.parentId].deleted ? docs[chosen.parentId] : undefined) ?? resumes.find((d) => d.role === "base" && !d.upload);

  const download = async () => {
    if (!chosen) return;
    setErr("");
    if (chosen.upload) { try { await downloadUpload(chosen.upload); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } return; }
    setBusy(true);
    const r = await compileResume(chosen.draft);
    setBusy(false);
    if (!r.pdf) { setErr(r.error ?? "Could not build the PDF."); return; }
    downloadPdf(r.pdf, pdfFileName(cfg.pdfName, { name: chosen.draft.header.name, company: j.company, role: j.role, variant: chosen.role === "variant" ? chosen.title : "" }));
  };

  const makeVariant = () => {
    if (!studioBase) return;
    const v = latestVersion(versions, studioBase.id) ?? snapshot(studioBase, "manual");
    const d = createDoc(structuredClone(studioBase.draft), { title: [j.company, j.role].filter(Boolean).join(" · ") || "New variant", target: jobTitle(j), role: "variant", parentId: studioBase.id, basedOn: v?.id, jobId: j.id });
    router.push(`/career/resumes?doc=${d.id}`);
  };

  const markApplied = () => {
    let version = chosen ? latestVersion(versions, chosen.id) : undefined;
    const to = j.company || j.role;
    if (chosen && (!version || chosen.draftAt > (chosen.versionedAt ?? 0))) version = snapshot(chosen, "manual", `Sent to ${to}`) ?? version;
    if (version && cfg.freezeOnLog === "auto") setVersion(version, { frozen: { at: Date.now(), note: [j.company, j.role].filter(Boolean).join(", ") } });
    // the portfolio link sent (req6 P18): its published version is frozen too, so you know what they saw
    const sent = liveLinks.find((l) => l.id === plink);
    if (sent && cfg.freezeOnLog === "auto") {
      const pd = asP(docs[sent.document_id]);
      const pv = pd ? pVersionsOf(versions, pd.id).find((v) => v.id === pd.activeVersion) ?? pVersionsOf(versions, pd.id)[0] : undefined;
      if (pv) freezeVersion(pv, `Sent to ${[j.company, j.role].filter(Boolean).join(", ")}`);
    }
    logApplied(j, { docId: chosen?.id, versionId: version?.id, versionN: version?.n, portfolioLink: sent ? shareUrl(sent.token) : j.portfolioLink });
    toast(j.appliedOn ? "Logged what you sent" : `Logged: ${j.company || j.role}. Nice, keep going.`);
  };

  const sentDoc = j.docId ? docs[j.docId] : undefined;
  return (
    <section className="card grid gap-3 p-4">
      <div className="flex items-center gap-2"><h3 className="font-medium">Resume for this job</h3>{kws.length > 0 && <span className="text-[12px] text-faint">ranked by this job&apos;s keywords</span>}</div>
      {!resumes.length ? <p className="text-[13px] text-mute">Make a resume or upload yours in the <Link href="/career/resumes" className="text-accent hover:underline">Resumes tab</Link> first.</p> : (
        <>
          <ul className="grid gap-1.5">
            {(kws.length ? ranked : resumes.map((d) => ({ id: d.id, title: resumeLabel(d, resumes), pct: 0, missing: [] as string[], covered: 0, total: 0 }))).map((r, i) => (
              <li key={r.id}>
                <label className={cn("chip flex cursor-pointer items-center gap-2.5 px-3 py-2 text-[13px]", chosenId === r.id ? "is-on" : "")}>
                  <input type="radio" name="resume" checked={chosenId === r.id} onChange={() => setPick(r.id)} />
                  <span className="min-w-0 flex-1">
                    {r.title}
                    {docs[r.id]?.upload && <span className="ml-1.5 text-[11px] text-faint">uploaded</span>}
                    {docs[r.id]?.jobId === j.id && <span className="ml-1.5 text-[11px] text-accent">made for this job</span>}
                    {i === 0 && kws.length > 0 && <span className="ml-2 text-[11px] text-ok">best match</span>}
                    {kws.length > 0 && r.missing.length > 0 && <span className="block truncate text-[11.5px] text-faint">Missing: {r.missing.slice(0, 6).join(", ")}</span>}
                  </span>
                  {kws.length > 0 && <span className="num text-[12px] text-mute">{r.pct}%</span>}
                </label>
              </li>
            ))}
          </ul>
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" disabled={!chosen || busy} onClick={download}>{busy ? <Loader2 size={13} className="animate-spin" /> : <ArrowDownToLine size={13} />}Download</Button>
            {studioBase ? <Button size="sm" variant="ghost" onClick={makeVariant}><GitBranch size={13} />Make a variant for this job</Button>
              : chosen?.upload && <Link href={`/career/resumes?doc=${chosen.id}`} className="inline-flex items-center gap-1 px-2 text-[12.5px] text-accent hover:underline"><GitBranch size={13} />Edit it in Ascent to make variants (keeps your design)</Link>}
            {chosen && <Link href={`/career/resumes?doc=${chosen.id}&job=${j.id}`} className="inline-flex items-center gap-1 px-2 text-[12.5px] text-mute hover:text-text">Open it</Link>}
          </div>
          {err && <p role="alert" className="notice is-bad px-3 py-2 text-[12.5px] text-bad">{err}</p>}
        </>
      )}
      <div className="grid gap-2 border-t border-line pt-3">
        {liveLinks.length > 0 && (
          <label className="grid gap-1 text-[12.5px] text-mute">Portfolio link sent (optional)
            <select value={plink} onChange={(e) => setPlink(e.target.value)} className="field px-2.5 py-1.5 text-[13px]">
              <option value="">None</option>
              {liveLinks.map((l) => <option key={l.id} value={l.id}>{docs[l.document_id]?.title}{l.label ? ` · ${l.label}` : ""}</option>)}
            </select>
          </label>
        )}
        {j.appliedOn && <p className="text-[12.5px] text-mute">Applied {j.appliedOn}{sentDoc ? <> with <Link href={`/career/resumes?doc=${sentDoc.id}`} className="text-text hover:underline">{sentDoc.title}{j.versionN ? ` v${j.versionN}` : ""}</Link></> : ""}.</p>}
        <div><Button variant="soft" onClick={markApplied}><Check size={14} />{j.appliedOn ? "Log what I sent again" : "I've applied: log it"}</Button></div>
        <p className="text-[12px] text-faint">Logging {cfg.freezeOnLog === "auto" ? "freezes" : "records"} the exact resume version you send, so you always know what each company received.</p>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- details and answers

function Details({ facts }: { facts: ReturnType<typeof useFacts.getState>["facts"][string][] }) {
  const cfg = useCareerConfig();
  const field = (s: "basics" | "apply", f: string) => (facts.find((x) => x.status === "active" && x.section === s && (x.data as FieldData).field === f)?.data as FieldData | undefined)?.value ?? "";
  const exps = facts.filter((f) => f.status === "active" && f.section === "experience").map((f) => f.data as SectionData["experience"]);
  const cur = exps.find((e) => !e.end || /present/i.test(e.end));
  const edu = facts.find((f) => f.status === "active" && f.section === "education")?.data as SectionData["education"] | undefined;
  const links = facts.filter((f) => f.status === "active" && f.section === "link").map((f) => f.data as SectionData["link"]);
  const rows: [string, string][] = [
    ...(["name", "email", "phone", "location"] as const).map((f) => [BASIC_LABEL[f], field("basics", f)] as [string, string]),
    ["Current role", cur?.role ?? ""], ["Current company", cur?.org ?? ""], ["Years of experience", String(yearsOfExperience(facts) || "")],
    ["Highest education", edu ? [edu.degree, edu.field, edu.school].filter(Boolean).join(", ") : ""],
    ...links.map((l) => [l.label || "Link", l.url] as [string, string]),
    ...cfg.applyFields.map((f) => [`${APPLY_LABEL[f]}${/Ctc$/.test(f) && SALARY_LABEL[cfg.salaryUnit] ? ` (${SALARY_LABEL[cfg.salaryUnit]})` : ""}`, field("apply", f)] as [string, string]),
  ];
  const copyText = (k: string, v: string) => (cfg.copyFormat === "label-value" ? `${k}: ${v}` : v);
  return (
    <section className="card grid min-w-0 content-start gap-2 p-4">
      <div><h3 className="font-medium">Your details, ready to copy</h3><p className="text-[12.5px] text-mute">From My details. Missing ones are worth filling in there once.</p></div>
      <ul className="grid min-w-0 gap-1">
        {rows.map(([k, v]) => (
          <li key={k + v} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-text/[0.03]">
            <span className="w-36 shrink-0 text-[12px] text-mute">{k}</span>
            <span title={v} className={cn("min-w-0 flex-1 truncate text-[13px]", !v && "text-faint")}>{v || "—"}</span>
            {v && <CopyButton text={copyText(k, v)} />}
          </li>
        ))}
      </ul>
      <CopyButton text={rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")} label="Copy all" className="justify-self-start" />
    </section>
  );
}

function Answers({ jd, company, aiOn }: { jd: string; company: string; aiOn: boolean }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const saved = useActive("answer");
  const [q, setQ] = useState(""), [find, setFind] = useState(""), [draft, setDraft] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const shown = saved.filter((a) => !find || `${a.data.question} ${a.data.answer} ${a.data.tags.join(" ")}`.toLowerCase().includes(find.toLowerCase()));
  return (
    <section className="card grid gap-3 p-4">
      <h3 className="font-medium">Saved answers</h3>
      {saved.length > 3 && <div className="relative"><Search size={13} className="absolute left-3 top-2.5 text-faint" /><input className={cn(inputClass, "pl-8")} placeholder="Find an answer" value={find} onChange={(e) => setFind(e.target.value)} /></div>}
      {!saved.length && <p className="text-[12.5px] text-faint">None yet. Add them in My details, or draft one below.</p>}
      {saved.length > 0 && !shown.length && <p className="text-[12.5px] text-faint">No saved answer matches. <button className="text-accent hover:underline" onClick={() => setFind("")}>Show all</button></p>}
      <ul className="grid gap-1.5">
        {shown.map((a) => (
          <li key={a.id} className="plate px-3 py-2">
            <div className="flex items-start gap-2"><span className="min-w-0 flex-1 text-[13px] font-medium">{a.data.question}</span><CopyButton text={a.data.answer} /></div>
            <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-mute">{a.data.answer}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 border-t border-line pt-3">
        <label className="grid gap-1 text-[12.5px] text-mute">A question this form asks
          <input className={inputClass} placeholder="Why do you want to join us?" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {aiOn ? (
          <Button size="sm" variant="ghost" disabled={!q.trim() || busy} onClick={async () => { setBusy(true); setErr(""); try { setDraft(await draftAnswer(settings, { question: q, jd, company, facts: Object.values(facts), saved: saved.map((a) => a.data) })); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Draft an answer with AI
          </Button>
        ) : <p className="text-[12px] text-faint">With an AI key (Settings → AI), Ascent drafts answers from your details.</p>}
        {err && <p className="text-[12px] text-bad">{err}</p>}
        {(draft || (!aiOn && q)) && (
          <>
            <textarea rows={5} className={inputClass} value={draft} placeholder="Your answer" onChange={(e) => setDraft(e.target.value)} />
            <div className="flex gap-2">
              <CopyButton text={draft} />
              <Button size="sm" disabled={!draft.trim() || !q.trim()} onClick={() => { write([addFact("answer", { question: q.trim(), answer: draft.trim(), tags: [] })]); setQ(""); setDraft(""); setFind(""); toast("Answer saved"); }}>Save for next time</Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
