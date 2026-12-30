"use client";
// Starting a resume (req11). It first asks how much you want to decide: nothing, two quick things, or everything. All three
// end in the same place: a page that fits, checked against the scorecard, where anything can still be changed.
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, Copy, FileUp, ListChecks, Loader2, Sparkles, Wand2, Zap } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { jobTitle, type Job } from "@/lib/career/apply/store";
import { createDoc, resumesOf, setRole, useDocs } from "@/lib/career/docs";
import { buildJobBank, jobKeywords } from "@/lib/career/keywords/job";
import { activeFacts, aimFor, check, makeResume, withKey, type Step } from "@/lib/career/resume/make";
import { askFree, useFree } from "@/lib/career/resume/free";
import { fromPicks, pick, picksOf, roleWords, type Picks } from "@/lib/career/resume/select";
import { TEMPLATES } from "@/lib/career/resume/templates";
import type { TemplateId } from "@/lib/career/resume/model";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useFacts } from "@/lib/career/store";
import { titleOf } from "@/lib/career/forms";
import type { Fact, SectionData } from "@/lib/career/types";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { AddResumePanel } from "./AddResume";

type How = "none" | "two" | "all";
const HOW: { id: How; icon: typeof Zap; title: string; sub: string }[] = [
  { id: "none", icon: Zap, title: "Nothing, make it for me", sub: "Ascent picks your strongest work and fits it to the page. Swap anything after." },
  { id: "two", icon: Wand2, title: "Two quick things", sub: "The role you want, and the work that must be on it. Ascent does the rest." },
  { id: "all", icon: ListChecks, title: "Everything", sub: "Pick each point yourself and watch the page fill up." },
];
const STEPS: { id: Step; label: string }[] = [{ id: "choose", label: "Choosing your strongest work" }, { id: "fit", label: "Fitting it to the page" }, { id: "words", label: "Sharpening the words" }, { id: "check", label: "Checking it against the scorecard" }];

export function NewResume({ job, onDone, back }: { job?: Job; onDone: (docId: string) => void; back?: { href: string; label: string } }) {
  const rows = useFacts((s) => s.facts), ready = useFacts((s) => s.ready), facts = useMemo(() => activeFacts(rows), [rows]), docs = useDocs((s) => s.rows), cfg = useCareerConfig(), settings = useStore((s) => s.settings), free = useFree();
  const aim = useMemo(() => aimFor(facts), [facts]), resumes = useMemo(() => resumesOf(docs), [docs]), base = resumes.find((d) => d.role === "base" && !d.upload), own = aiReady(settings);
  const [how, setHow] = useState<How | null>(null), [role, setRoleText] = useState(""), [must, setMust] = useState<string[]>([]), [picks, setPicks] = useState<Picks | null>(null), [template, setTemplate] = useState<TemplateId>(base?.draft.template ?? "classic"), [ai, setAi] = useState(true), [step, setStep] = useState<Step | null>(null), [err, setErr] = useState("");
  const stop = useRef<AbortController | null>(null); useEffect(() => () => stop.current?.abort(), []);
  const work = facts.filter((f) => f.section === "experience" || f.section === "project"), canAi = own || !!(free?.on && free.left > 0), useAi = ai && canAi;
  const kws = useMemo(() => (job ? jobKeywords(job, cfg.keywordMethod) : how === "two" && role.trim() ? buildJobBank(`${role} ${roleWords(role)}`) : []), [job, cfg.keywordMethod, how, role]);
  const look = useMemo(() => ({ template, page: cfg.pageSize, dateStyle: cfg.dateDisplay }), [template, cfg.pageSize, cfg.dateDisplay]);

  const make = async () => {
    setErr(""); setStep("choose"); const ctl = (stop.current = new AbortController());
    try {
      const m = await makeResume({ facts, kws, job: job?.jd ?? role, must: how === "two" ? must : undefined, from: how === "all" && picks ? fromPicks(facts, picks, aim.years, look) : undefined, look, ai: useAi ? (own ? withKey(settings) : askFree) : undefined, step: setStep, signal: ctl.signal });
      const asBase = !job && !resumes.some((d) => d.role === "base"), title = job ? [job.company, job.role].filter(Boolean).join(" · ") || "New resume" : asBase ? "Base resume" : role.trim() || `Resume ${resumes.length + 1}`;
      const d = createDoc(m.content, { title, role: asBase ? "base" : "variant", jobId: job?.id, target: job ? jobTitle(job) : role.trim() || undefined });
      if (!asBase && base) setRole(useDocs.getState().rows[d.id] ?? d, "variant", base.id);
      if (m.aiFailed) toast(`Made with your own words: ${m.aiFailed}`); else if (m.sharpened) toast(`${m.sharpened} ${m.sharpened === 1 ? "line was" : "lines were"} sharpened by AI, using only your details`);
      onDone(d.id);
    } catch (e) { if ((e as Error).name !== "AbortError") setErr(e instanceof Error ? e.message : String(e)); setStep(null); }
  };

  if (!ready) return <div className="grid h-60 place-items-center text-sm text-faint animate-pulse-soft">Reading your details…</div>;
  const top = <div className="flex flex-wrap items-center gap-3">{back && <Link href={back.href} className="chip inline-flex items-center gap-1.5 px-3 py-2 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} />{back.label}</Link>}{how && !step && <button type="button" onClick={() => { setHow(null); setErr(""); }} className="chip px-3 py-2 text-[13px] text-mute hover:text-text">Change how much you decide</button>}</div>;

  if (step) return (
    <div className="card mx-auto grid w-full max-w-md gap-4 px-6 py-7" role="status" aria-live="polite">
      <h2 className="display text-lg font-semibold">Making your resume</h2>
      <ol className="grid gap-2.5">{STEPS.filter((s) => s.id !== "words" || useAi).map((s, i, l) => { const at = l.findIndex((x) => x.id === step), state = i < at ? "done" : i === at ? "now" : "next"; return <li key={s.id} className={cn("flex items-center gap-2.5 text-[13.5px]", state === "next" ? "text-faint" : "")}><span className="grid h-5 w-5 place-items-center">{state === "done" ? <Check size={15} className="text-ok" /> : state === "now" ? <Loader2 size={15} className="animate-spin text-accent" /> : <span className="h-1.5 w-1.5 rounded-full bg-current opacity-50" />}</span>{s.label}</li>; })}</ol>
      <Button size="sm" variant="ghost" className="w-fit" onClick={() => { stop.current?.abort(); setStep(null); }}>Stop</Button>
    </div>);

  if (!work.length) return (
    <div className="grid max-w-3xl gap-4">{top}
      <div className="card grid gap-3 px-6 py-7">
        <h2 className="display text-xl font-semibold">First, what have you done?</h2>
        <p className="text-sm text-mute">Ascent makes resumes from your details: your jobs, projects and skills, kept once. Bring them in from a resume you have, LinkedIn or GitHub, or type them in. It takes a few minutes, and only once.</p>
        <div className="flex flex-wrap gap-2"><Link href="/career" className="btn btn-main h-10 px-[18px] text-sm">Add your details</Link><Button onClick={() => openDrawer("Upload a resume", <AddResumePanel how="upload" role={base ? "variant" : "base"} onCreated={onDone} />, true)}><FileUp size={14} />Use a resume file as it is</Button></div>
      </div>
    </div>);

  const aiRow = (
    <div className="grid gap-1 border-t border-line/60 pt-4 text-[13px]">
      {canAi ? <label className="flex cursor-pointer items-start gap-2.5"><input type="checkbox" className="mt-0.5" checked={ai} onChange={(e) => setAi(e.target.checked)} /><span><span className="inline-flex items-center gap-1.5 font-medium"><Sparkles size={13} className="text-ai" />Sharpen the words with AI</span><span className="block text-[12.5px] text-mute">Only from what is in your details: a number or tool you don&apos;t have is thrown out. {own ? "Uses your AI key, usually well under a cent." : `Free: ${free!.left} of ${free!.of} left this month. Sent to Claude without your name or contact details.`}</span></span></label>
        : free ? <p className="text-[12.5px] text-mute">Made without AI, from your own words.{free.on ? " Your free AI resumes for this month are used up." : ""} To have them sharpened, add an AI key in <Link href="/settings#ai" className="text-accent hover:underline">Settings</Link>.</p> : null}
    </div>);
  const lookRow = <details className="group text-[13px]"><summary className="w-fit cursor-pointer text-mute hover:text-text">Design: {TEMPLATES.find((t) => t.id === template)?.name}</summary><div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4" role="radiogroup" aria-label="Design">{TEMPLATES.map((t) => <button key={t.id} type="button" role="radio" aria-checked={template === t.id} onClick={() => setTemplate(t.id)} className={cn("tile px-3 py-2 text-left", template === t.id && "is-on")}><span className="block text-[13px] font-medium">{t.name}</span><span className="text-[11.5px] text-mute">{t.hint}</span></button>)}</div></details>;
  const go = <div className="flex flex-wrap items-center gap-3"><Button variant="primary" onClick={() => void make()} disabled={how === "all" && (!picks || !Object.keys(picks).length)}>Make the resume</Button><span className="text-[12.5px] text-mute">{aim.limit === 1 ? "One page" : "Up to two pages"}, checked against the scorecard.</span></div>;

  return (
    <div className="grid max-w-3xl gap-4">
      {top}
      {!how ? (<>
        <div className="card grid gap-4 px-5 py-6 sm:px-6">
          <div><h2 className="display text-xl font-semibold">How much do you want to decide?</h2><p className="mt-1 text-sm text-mute">{job ? `For ${jobTitle(job)}. ` : ""}You can change anything once it&apos;s made.</p></div>
          <div className="grid gap-2.5">{HOW.map((h) => <button key={h.id} type="button" onClick={() => { setHow(h.id); if (h.id === "all" && !picks) setPicks(picksOf(pick(facts, { ...aim, kws: job ? jobKeywords(job, cfg.keywordMethod) : [] }))); }} className="tile flex items-center gap-4 px-4 py-3.5 text-left"><h.icon size={19} className="shrink-0 text-accent" /><span><span className="block text-[14.5px] font-medium">{h.title}</span><span className="block text-[13px] text-mute">{h.sub}</span></span></button>)}</div>
        </div>
        <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-[13px] text-mute"><span>Or</span>
          <button type="button" className="inline-flex items-center gap-1.5 hover:text-text" onClick={() => openDrawer("Upload a resume", <AddResumePanel how="upload" role={base ? "variant" : "base"} onCreated={onDone} />, true)}><FileUp size={13} />upload one you have</button>
          {resumes.some((d) => !d.upload) && <button type="button" className="inline-flex items-center gap-1.5 hover:text-text" onClick={() => openDrawer("Copy a resume", <AddResumePanel how="copy" from={base} role="variant" onCreated={onDone} />, true)}><Copy size={13} />copy one of yours</button>}
        </div>
      </>) : (
        <div className="card grid gap-5 px-5 py-6 sm:px-6">
          {how === "none" && <div><h2 className="display text-xl font-semibold">Ascent will choose</h2><p className="mt-1 text-sm text-mute">Points with results first, newest work first{job ? `, and what ${job.company || "this job"} asks for ahead of the rest` : ""}. What doesn&apos;t fit is listed beside the page, ready to swap in.</p></div>}
          {how === "two" && <>
            {job ? <div><h2 className="display text-xl font-semibold">{jobTitle(job)}</h2><p className="mt-1 text-sm text-mute">The role is known, so there is one thing left to choose.</p></div> : <label className="grid gap-1.5"><span className="display text-lg font-semibold">Which role is it for?</span><input autoFocus list="roles" className={inputClass} placeholder="Backend engineer" value={role} onChange={(e) => setRoleText(e.target.value)} /><datalist id="roles">{["Backend engineer", "Full-stack engineer", "Frontend engineer", "Data engineer", "Machine learning engineer", "DevOps engineer", "Android engineer", "iOS engineer"].map((r) => <option key={r} value={r} />)}</datalist></label>}
            <MustPick work={work} must={must} set={setMust} />
          </>}
          {how === "all" && picks && <PickAll facts={facts} picks={picks} set={setPicks} look={look} years={aim.years} limit={aim.limit} />}
          {lookRow}{aiRow}
          {err && <p role="alert" className="notice is-bad px-3 py-2 text-[13px] text-bad">{err}</p>}
          {how === "all" ? <div className="pop sticky bottom-[128px] z-10 px-4 py-3 lg:bottom-3">{go}</div> : go}
        </div>)}
    </div>
  );
}

function MustPick({ work, must, set }: { work: Fact[]; must: string[]; set: (m: string[]) => void }) {
  const [all, setAll] = useState(false), order = [...work].sort((a, b) => (a.section === b.section ? 0 : a.section === "experience" ? -1 : 1)), list = all ? order : order.slice(0, 8);
  return (
    <fieldset className="grid gap-1.5"><legend className="display mb-1.5 text-lg font-semibold">What must be on it?</legend><p className="mb-1 text-[13px] text-mute">Up to four. Leave it empty and Ascent chooses.</p>
      {list.map((f) => { const on = must.includes(f.id); return <label key={f.id} className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] hover:bg-text/[0.04]", !on && must.length >= 4 && "opacity-50")}><input type="checkbox" checked={on} disabled={!on && must.length >= 4} onChange={() => set(on ? must.filter((x) => x !== f.id) : [...must, f.id])} /><span className="min-w-0 flex-1 truncate">{titleOf(f.section, f.data)}</span><span className="text-[12px] text-faint">{f.section === "experience" ? "Job" : "Project"}</span></label>; })}
      {order.length > 8 && <button type="button" onClick={() => setAll(!all)} className="w-fit px-2 text-[12.5px] text-mute hover:text-text">{all ? "Show fewer" : `Show all ${order.length}`}</button>}
    </fieldset>);
}

const GROUPS: [Fact["section"], string][] = [["experience", "Jobs"], ["project", "Projects"], ["skill", "Skills"], ["education", "Education"], ["certification", "Certificates"], ["achievement", "Achievements"]];
function PickAll({ facts, picks, set, look, years, limit }: { facts: Fact[]; picks: Picks; set: (p: Picks) => void; look: Parameters<typeof fromPicks>[3]; years: number; limit: number }) {
  const [size, setSize] = useState<{ pages: number; filled: number } | null>(null), [open, setOpen] = useState<string[]>(["experience", "project"]);
  useEffect(() => { let live = true; const t = setTimeout(() => check(fromPicks(facts, picks, years, look), { years, limit }).then((r) => { void r.doc.loadingTask.destroy(); if (live) setSize(r.look); }, () => {}), 250); return () => { live = false; clearTimeout(t); }; }, [facts, picks, look, years, limit]);
  const used = size ? size.pages - 1 + size.filled : 0, over = !!size && size.pages > limit, toggle = (f: Fact) => { const n = { ...picks }; if (f.id in n) delete n[f.id]; else n[f.id] = ((f.data as { bullets?: string[] }).bullets ?? []).slice(0, 3); set(n); };
  const point = (f: Fact, b: string) => { const now = picks[f.id] ?? [], all = (f.data as { bullets?: string[] }).bullets ?? []; set({ ...picks, [f.id]: all.filter((x) => (x === b ? !now.includes(b) : now.includes(x))) }); };
  return (
    <div className="grid gap-4">
      <div className="sticky top-2 z-10 pop grid gap-1.5 px-4 py-3">
        <div className="flex items-baseline justify-between gap-3 text-[13px]"><span className="font-medium">{!size ? "Measuring the page…" : over ? `Too much for ${limit === 1 ? "one page" : "two pages"}` : used > limit - 0.12 ? "Nicely full" : "Room for more"}</span><span className="num text-mute">{size ? `${used.toFixed(1)} of ${limit} ${limit === 1 ? "page" : "pages"}` : ""}</span></div>
        <div className="bar h-2" role="meter" aria-label="How full the page is" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((used / limit) * 100))}><div className={cn("h-full rounded-full transition-[width] duration-500", over ? "bg-warn" : "bg-ok")} style={{ width: `${Math.min(100, (used / limit) * 100)}%` }} /></div>
        {over && <span className="text-[12px] text-mute">Take something off, or leave it: the weakest points come off to fit.</span>}
      </div>
      {GROUPS.map(([sec, label]) => { const list = facts.filter((f) => f.section === sec); if (!list.length) return null; const n = list.filter((f) => f.id in picks).length, on = open.includes(sec); return (
        <section key={sec} className="grid gap-1">
          <button type="button" aria-expanded={on} onClick={() => setOpen(on ? open.filter((x) => x !== sec) : [...open, sec])} className="flex items-baseline gap-2 py-1 text-left"><span className="font-medium">{label}</span><span className="text-[12.5px] text-mute">{n} of {list.length}</span><span className="ml-auto text-[12.5px] text-mute">{on ? "Hide" : "Show"}</span></button>
          {on && (sec === "skill" ? <div className="flex flex-wrap gap-1.5">{list.map((f) => <button key={f.id} type="button" aria-pressed={f.id in picks} onClick={() => toggle(f)} className="chip px-2.5 py-1 text-[12.5px]">{(f.data as SectionData["skill"]).name}</button>)}</div>
            : <ul className="grid gap-0.5">{list.map((f) => { const has = f.id in picks, bullets = (f.data as { bullets?: string[] }).bullets ?? []; return <li key={f.id}><label className="flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13.5px] font-medium hover:bg-text/[0.04]"><input type="checkbox" checked={has} onChange={() => toggle(f)} /><span className="min-w-0">{titleOf(f.section, f.data)}</span></label>
              {has && bullets.length > 0 && <ul className="mb-1.5 ml-[30px] grid gap-0.5">{bullets.map((b, i) => <li key={i}><label className="flex cursor-pointer items-start gap-2.5 rounded-lg px-2 py-1 text-[13px] text-mute hover:bg-text/[0.04]"><input type="checkbox" className="mt-0.5" checked={picks[f.id].includes(b)} onChange={() => point(f, b)} /><span>{b}</span></label></li>)}</ul>}</li>; })}</ul>)}
        </section>); })}
    </div>);
}
