"use client";
// One job (req11): the posting on the left with its keywords marked, what you'd send on the right, and the four things you
// do with them. Its resume opens on a page of its own under this one, so Back always comes back here. Everything else about
// the job is folded underneath.
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, ArrowLeft, BookOpen, CalendarPlus, Check, ChevronDown, Link2, Loader2, Mic, Pencil, Plus, Send, Sparkles, Trash2 } from "lucide-react";
import { useLinks } from "@/components/portfolio/List";
import { COMPANY_LIST } from "@/content/companies/registry";
import { aiReady } from "@/lib/ai";
import { ask } from "@/lib/ask";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { useHead, useStage, type Flag } from "@/lib/landscape/store";
import { asP, isLive, shareUrl } from "@/lib/portfolio/store";
import { runRules } from "@/lib/career/apply/actions";
import { applyTo, sendAgain, sentOf } from "@/lib/career/apply/send";
import { currentState, dayOf, groupOf } from "@/lib/career/apply/states";
import { jobTitle, saveJob, useApplications, type Job } from "@/lib/career/apply/store";
import { pdfFileName } from "@/lib/career/config";
import { initDocs, useDocs, useVersions } from "@/lib/career/docs";
import { bankFrom, matchOne } from "@/lib/career/find/match";
import { removeSaved, useHaves } from "@/lib/career/find/open";
import { entryOf } from "@/lib/career/keywords/extract";
import { hasJd, jobKeywords } from "@/lib/career/keywords/job";
import { useMenuAt } from "@/lib/career/menu";
import { compileResume, downloadPdf } from "@/lib/career/resume/export";
import { downloadUpload } from "@/lib/career/resume/files";
import { useFree } from "@/lib/career/resume/free";
import { useFacts } from "@/lib/career/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { Button, btnClass, cn } from "@/components/ui";
import { openEditJob } from "../apply/JobForm";
import { Rounds } from "../apply/Debrief";
import { ReferralCard } from "../apply/Referrals";
import { campsOf } from "../apply/stage";
import { StateControl, Timeline } from "../apply/State";
import { calendarFile, NextChip } from "../apply/Steps";
import { PostingLink, matchTone } from "../discover/parts";
import { Posting, type Marks } from "../discover/Posting";
import { closeDrawer, openDrawer } from "../Drawer";
import { Answers, Details } from "./Details";
import { JobKeywords } from "./Keywords";
import { useOptions, type Option } from "./options";
import "../discover/discover.css";

export const companyOf = (name: string) => { const n = name.trim().toLowerCase(); return n ? COMPANY_LIST.find((c) => c.name.toLowerCase() === n || c.id === n || n.startsWith(c.name.toLowerCase())) : undefined; };
const day = (iso: string) => new Date(`${iso}T12:00`).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: iso.slice(0, 4) === dayOf(Date.now()).slice(0, 4) ? undefined : "numeric" });

/** what every page of a job shares: the job, its name over the mountain, how far up it is, and which menu page it belongs to */
export function useJob(id: string, sub?: string) {
  const j = useApplications((s) => s.rows[id]), ready = useApplications((s) => s.ready), { states } = useCareerConfig(), here = j && !j.deleted ? j : undefined;
  useEffect(() => { useApplications.getState().init(); initDocs(); useFacts.getState().init(); }, []);
  const at = here ? currentState(here, states) : "", group = here ? groupOf(at, states) : undefined, applied = !!here && group !== "saved", state = states.find((x) => x.id === at)?.label ?? "";
  const camps = campsOf(states), camp = camps.find((c) => c.x.id === (at === "accepted" ? "offer" : at));
  useStage(camps.map(({ x, t }): Flag => ({ key: x.id, trail: "jobs", t, label: x === camp?.x ? here?.company || here?.role || "This job" : x.label, sub: x === camp?.x ? state : undefined, here: x === camp?.x, state: camp && t <= camp.t ? "done" : "todo", pri: x === camp?.x ? 9 : 4 })), camp ? { kind: "trail", trail: "jobs", t: camp.t, span: 0.2 } : { kind: "face", trail: "jobs" }, camp ? camp.t : null);
  useHead(here ? { title: here.company || here.role || "Untitled job", sub: sub ?? [here.company ? here.role : "", here.location].filter(Boolean).join(", ") } : { title: "Job", sub: "" });
  useMenuAt(applied ? "/career/applications" : "/career/discover");
  return { j: here, ready, applied, group };
}
export const Gone = () => <div className="card grid max-w-xl justify-items-start gap-3 p-6"><h2 className="display text-xl font-semibold">This job isn&apos;t here any more</h2><p className="text-[15px] text-mute">It was removed, or it belongs to another account.</p><div className="flex gap-2"><Link href="/career/discover" className={btnClass("primary")}>Discover jobs</Link><Link href="/career/applications" className={btnClass()}>Your applications</Link></div></div>;
export const Loading = () => <div className="grid h-40 place-items-center text-sm text-mute animate-pulse-soft">Loading…</div>;

export function Kit({ id }: { id: string }) {
  const { j, ready, applied, group } = useJob(id), docsReady = useDocs((s) => s.ready), opts = useOptions(j), [pick, setPick] = useState<string | null>(null), [site, setSite] = useState<string | null>(null), box = useRef<HTMLDivElement>(null);
  const { links, signedIn } = useLinks(), docs = useDocs((s) => s.rows), settings = useStore((s) => s.settings), facts = useFacts((s) => s.facts);
  const chosen = opts.resumes.find((o) => o.id === pick) ?? opts.resumes[0], shown = opts.portfolios.find((o) => o.id === site) ?? opts.portfolios[0], live = (o?: Option) => (o ? (links ?? []).find((l) => l.document_id === o.id && isLive(l, asP(docs[o.id]))) : undefined), link = live(shown);
  // with no resume yet, the posting is marked against your details: it shows what a resume for it can say
  const haves = useHaves(), { keywordMethod } = useCareerConfig(), mine = useMemo(() => { const kws = !chosen && j && haves.from === "details" ? jobKeywords(j, keywordMethod) : []; return kws.length ? matchOne(bankFrom(kws), haves.list[0]) : undefined; }, [chosen, j, haves, keywordMethod]);
  const seen = chosen?.pct !== undefined ? chosen : mine;
  const marks = useMemo<Marks | undefined>(() => (seen ? { kws: [...seen.has, ...seen.missing].map((t) => ({ term: t, aliases: entryOf(t)?.aliases ?? [t] })), has: new Set(seen.has) } : undefined), [seen]);
  if (!ready || !docsReady) return <Loading />;
  if (!j) return <Gone />;
  const today = dayOf(Date.now()), co = companyOf(j.company);
  return (
    <div className="grid grid-cols-1 gap-[18px]">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={applied ? "/career/applications" : "/career/discover"} className="chip inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium"><ArrowLeft size={15} />{applied ? "Applications" : "Discover"}</Link>
        <div className="ml-auto flex gap-1.5"><Button onClick={() => openEditJob(j)}><Pencil size={14} />Edit</Button><Remove j={j} applied={applied} /></div>
      </div>
      <div className="card flex flex-wrap items-center gap-x-6 gap-y-3 px-5 py-4 text-[14.5px] text-mute">
        <StateControl j={j} />
        {applied && <span className="flex items-center gap-2">Next <NextChip j={j} empty="Set a step" /></span>}
        {applied ? j.appliedOn && <span>Applied {day(j.appliedOn)}</span> : <span>Saved {day(dayOf(j.created))}</span>}
        {applied && <label className="flex items-center gap-2">Interview <InterviewDate j={j} />{j.interviewAt && <button aria-label="Add the interview to your calendar" title="Add to calendar" onClick={() => calendarFile(j, "Interview", j.interviewAt!)} className="icn p-1.5 text-mute hover:text-text"><CalendarPlus size={15} /></button>}</label>}
        {group === "won" && <label className="flex items-center gap-2">Answer by <input type="date" aria-label="Offer deadline" value={j.offerDeadline ?? ""} onChange={(e) => saveJob({ ...j, offerDeadline: e.target.value || undefined })} className="field px-2.5 py-1.5 text-[14px]" /></label>}
        {applied && (j.interviewAt ?? "") >= today && <span className="flex flex-wrap gap-2">{co && <Link href={`/learn/${co.qpage}`} className="chip inline-flex h-8 items-center gap-1.5 px-3 text-[13.5px]"><BookOpen size={13} />{co.name} questions</Link>}<Link href={`/mock?kind=coding${co ? `&company=${co.id}` : ""}`} className="chip inline-flex h-8 items-center gap-1.5 px-3 text-[13.5px]"><Mic size={13} />Practise in a mock</Link></span>}
      </div>

      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
        <section aria-labelledby="posting" className="card order-2 overflow-hidden lg:order-1">
          <div className="flex items-center justify-between gap-4 px-6 pt-5 max-sm:px-5"><h2 id="posting" className="display text-[20px] font-semibold">The posting</h2>{marks && <span className="text-[13.5px] text-mute"><b className="font-semibold text-ok">In your {chosen ? "resume" : "details"}</b>, <b className="font-semibold text-warn">missing</b></span>}</div>
          {hasJd(j) ? <Fold><Posting text={j.jd!} marks={marks} /></Fold> : <div className="grid justify-items-start gap-3 px-6 pb-6 pt-2 max-sm:px-5"><p className="text-[15px] leading-[22px] text-mute">Its description isn&apos;t here yet. Add it, and Ascent marks what the job asks for and which resume fits it best.</p><Button variant="primary" onClick={() => openEditJob(j)}><Plus size={14} />Add the description</Button></div>}
        </section>

        <div ref={box} className="order-1 grid gap-[18px] lg:sticky lg:top-[84px] lg:order-2">
          {applied && <SentCard j={j} />}
          <section aria-labelledby="res" className="card p-6 max-sm:p-5">
            <h2 id="res" className="display text-[20px] font-semibold">Resume</h2>
            {opts.resumes.length ? <Rows options={opts.resumes} on={chosen?.id} set={setPick} name="resume" /> : <p className="mt-2 text-[15px] leading-[22px] text-mute">You have no resume yet. Make one for this job, or <Link href="/career/resumes" className="font-medium text-accent hover:underline">upload yours</Link>.</p>}
            <Create j={j} made={opts.resumes.some((o) => o.made)} />
          </section>
          <section aria-labelledby="site" className="card p-6 max-sm:p-5">
            <h2 id="site" className="display text-[20px] font-semibold">Portfolio</h2>
            {opts.portfolios.length ? <Rows options={opts.portfolios} on={shown?.id} set={setSite} name="portfolio" /> : <p className="mt-2 text-[15px] leading-[22px] text-mute">None yet. <Link href="/career/portfolio" className="font-medium text-accent hover:underline">Build your site</Link> from your details, and send its link with applications.</p>}
          </section>
          <button onClick={() => openDrawer("Your details, ready to copy", <Details facts={Object.values(facts)} />)} className="card card-hover flex items-center gap-4 px-6 py-4 text-left max-sm:px-5"><span className="min-w-0 flex-1"><b className="display block text-[18px] font-semibold">My details</b><span className="block text-[14.5px] text-mute">Name, phone, notice period and the rest, ready to copy</span></span><ChevronDown size={18} className="-rotate-90 text-mute" /></button>
          <div className="flex flex-wrap gap-2">
            {!applied && <Button variant="primary" onClick={() => applyTo(j, { box: box.current?.querySelector("section"), docId: chosen?.id, none: !chosen, site: link ? { docId: shown!.id, token: link.token } : undefined })}><Send size={14} />I&apos;ve applied</Button>}
            <PostingLink of={{ job: j }} />
            {chosen && <Download o={chosen} j={j} />}
            {shown && (link ? <CopyLink url={shareUrl(link.token)} /> : <Link href={shown.href()} className={btnClass()} title={signedIn ? "It has no link yet. Open it and press Share" : "Sign in to give it a link"}><Link2 size={14} />Get a portfolio link</Link>)}
          </div>
        </div>
      </div>

      <div className="card divide-y divide-line overflow-hidden">
        {applied && <More title="Interview rounds" sub="What each round asked, and how it went"><Rounds j={j} /></More>}
        <More title="Someone to refer you" sub={j.referral ? "Asked" : "A referral is answered far more often than a cold application"}><ReferralCard j={j} /></More>
        {hasJd(j) && <More title="Every keyword" sub="What the posting asks for, and where you show it"><JobKeywords j={j} options={opts.all} /></More>}
        <More title="Answers for the form" sub="Ones you've written before, and new ones"><Answers jd={j.jd ?? ""} company={j.company} aiOn={aiReady(settings)} /></More>
        <More title="Notes" sub={j.notes ? j.notes.slice(0, 80) : "Anything to remember about this job"}><textarea aria-label="Notes" rows={4} className="field w-full px-3.5 py-2.5 text-[15px]" defaultValue={j.notes ?? ""} placeholder="Recruiter's name, salary range, what to ask…" onBlur={(e) => { if (e.target.value !== (j.notes ?? "")) saveJob({ ...j, notes: e.target.value || undefined }); }} /></More>
        <More title="History" sub="Every move, with its date"><Timeline j={j} /></More>
      </div>
    </div>
  );
}

/** the interview date. Setting it moves the job to Interviewing and adds a prep step (a time rule you can turn off) */
export function InterviewDate({ j }: { j: Job }) {
  return <input type="date" aria-label="Interview date" value={j.interviewAt ?? ""} title="Set when an interview is lined up" onChange={(e) => { saveJob({ ...j, interviewAt: e.target.value || undefined }); runRules(); }} className="field px-2.5 py-1.5 text-[14px]" />;
}
function Remove({ j, applied }: { j: Job; applied: boolean }) {
  const router = useRouter();
  return <Button aria-label="Remove this job" title="Remove this job" onClick={async () => {
    if (!applied) { router.replace("/career/discover"); removeSaved(j); return; }
    if (await ask({ title: `Delete “${jobTitle(j)}”?`, body: "Its rounds, notes and history go with it.", yes: "Delete", danger: true })) { saveJob({ ...j, deleted: Date.now() }); toast(`Deleted: ${j.company || j.role}`, () => saveJob(j)); router.replace("/career/applications"); }
  }}><Trash2 size={14} /></Button>;
}
/** a long posting starts folded, so the page isn't as long as it is */
function Fold({ children }: { children: ReactNode }) {
  const [open, setOpen] = useState(false), [long, setLong] = useState(true), box = useRef<HTMLDivElement>(null);
  useEffect(() => { const e = box.current; if (!e) return; const o = new ResizeObserver(() => setLong(e.scrollHeight > 640)); o.observe(e.firstElementChild!); return () => o.disconnect(); }, []);
  return <><div ref={box} className={cn("relative px-6 pb-6 pt-3 max-sm:px-5", !open && long && "max-h-[600px] overflow-hidden max-lg:max-h-[340px] [mask-image:linear-gradient(#000_78%,transparent)]")}><div>{children}</div></div>{long && <button aria-expanded={open} onClick={() => setOpen(!open)} className="w-full border-t border-line py-3.5 text-[15px] font-semibold text-accent hover:bg-text/[0.03]">{open ? "Show less" : "Read all of it"}</button>}</>;
}
function More({ title, sub, children }: { title: string; sub: string; children: ReactNode }) {
  return <details className="group"><summary className="flex cursor-pointer list-none items-center gap-4 px-6 py-4 hover:bg-text/[0.03] max-sm:px-5 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold">{title}</b><span className="block truncate text-[14.5px] text-mute">{sub}</span></span><ChevronDown size={18} className="text-mute transition group-open:rotate-180" /></summary><div className="px-6 pb-6 pt-1 max-sm:px-5">{children}</div></details>;
}

function Rows({ options, on, set, name }: { options: Option[]; on?: string; set: (id: string) => void; name: string }) {
  return (
    <ul className="mt-3 grid gap-2">{options.map((o) => (
      <li key={o.id} className={cn("tile flex items-center gap-3 px-4 py-3", on === o.id && options.length > 1 && "is-on")}>
        <label className="flex min-w-0 flex-1 cursor-pointer items-center gap-3">
          {options.length > 1 && <input type="radio" name={name} checked={on === o.id} onChange={() => set(o.id)} />}
          <span className="min-w-0 flex-1"><b className="block truncate text-[15.5px] font-semibold">{o.label}</b><span className="block text-[14px] leading-5 text-mute">{[o.made ? "Made for this job" : o.best && o.pct !== undefined && !o.base ? "Fits it best" : "", o.base ? `Your base ${name}${o.best && o.pct !== undefined && options.length === 1 ? ", and the best fit" : ""}` : ""].filter(Boolean).join(", ") || (o.upload ? "Uploaded file" : "")}{o.pct !== undefined && o.missing.length > 0 && <span className="block truncate">Missing: {o.missing.slice(0, 4).join(", ")}{o.missing.length > 4 ? ` and ${o.missing.length - 4} more` : ""}</span>}</span></span>
          {o.pct !== undefined && <span className={cn("num text-[16px] font-semibold", matchTone(o.pct))}>{o.pct}%</span>}
        </label>
        <Link href={o.href()} aria-label={`Open ${o.label}`} className={btnClass("soft", "sm")}>Open</Link>
      </li>))}</ul>
  );
}
function Create({ j, made }: { j: Job; made: boolean }) {
  const own = useStore((s) => aiReady(s.settings)), free = useFree(), ai = own || !!(free?.on && free.left > 0);
  return <div className="mt-4 flex flex-wrap items-center gap-3"><Link href={`/career/jobs/${j.id}/new-resume`} className={btnClass(made ? "soft" : "primary")}>{ai ? <Sparkles size={14} /> : <Plus size={14} />}{made ? "Create another" : "Create a resume for this job"}{ai && !made ? " with AI" : ""}</Link>{!own && free?.on && <span className="text-[14px] text-mute">{free.left} of {free.of} free left this month</span>}</div>;
}
function CopyLink({ url }: { url: string }) {
  const [done, setDone] = useState(false);
  return <Button onClick={() => void navigator.clipboard.writeText(url).then(() => { setDone(true); setTimeout(() => setDone(false), 1600); }, () => toast(`Couldn't copy. The link is ${url}`))}>{done ? <Check size={14} className="text-ok" /> : <Link2 size={14} />}{done ? "Copied" : "Copy portfolio link"}</Button>;
}
function Download({ o, j }: { o: Option; j: Job }) {
  const [busy, setBusy] = useState(false), cfg = useCareerConfig();
  const run = async () => {
    const d = useDocs.getState().rows[o.id]; if (!d) return; setBusy(true);
    try { if (d.upload) await downloadUpload(d.upload); else { const r = await compileResume(d.draft); if (!r.pdf) throw new Error(r.error ?? "The PDF could not be made."); downloadPdf(r.pdf, pdfFileName(cfg.pdfName, { name: d.draft.header.name, company: j.company, role: j.role, variant: d.role === "variant" ? d.title : "" })); } }
    catch (e) { toast(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return <Button disabled={busy} onClick={run}>{busy ? <Loader2 size={14} className="animate-spin" /> : <ArrowDownToLine size={14} />}Download resume</Button>;
}

/** the exact versions that went out. Sending something new adds to this; nothing here is ever written over */
function SentCard({ j }: { j: Job }) {
  const docs = useDocs((s) => s.rows), versions = useVersions((s) => s.rows), list = [...sentOf(j)].reverse(), [all, setAll] = useState(false);
  const when = (t: number) => new Date(t).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
  return (
    <section aria-labelledby="sent" className="card p-6 max-sm:p-5">
      <h2 id="sent" className="display text-[20px] font-semibold">What you sent</h2>
      {!list.length && <p className="mt-2 text-[15px] leading-[22px] text-mute">Nothing was recorded. Add the resume you used, so you know what they are looking at when they call.</p>}
      <ul className="mt-1">{(all ? list : list.slice(0, 1)).map((s) => { const d = s.docId ? docs[s.docId] : undefined, p = s.siteId ? docs[s.siteId] : undefined; return (
        <li key={s.id} className="border-t border-line py-3 first:border-0">
          <span className="text-[13.5px] text-mute">{when(s.at)}</span>
          {(s.docId || s.title) && <div className="flex items-center gap-3"><span className="min-w-0 flex-1 text-[15.5px]"><b className="font-semibold">{d?.title ?? s.title ?? "Resume"}</b>{s.versionN ? `, version ${s.versionN}` : ""}</span>{d && !d.deleted && (s.versionId && versions[s.versionId] && !d.upload ? <SentPdf j={j} vid={s.versionId} /> : <Link href={`/career/jobs/${j.id}/resume/${d.id}`} className={btnClass("soft", "sm")}>Open</Link>)}</div>}
          {(s.link || p) && <div className="mt-1.5 flex items-center gap-3"><span className="min-w-0 flex-1 truncate text-[15.5px]">{p?.title ?? s.siteTitle ?? "Portfolio"}</span>{s.link && <a href={s.link} target="_blank" rel="noreferrer" className={btnClass("soft", "sm")}>See it</a>}</div>}
        </li>); })}</ul>
      <div className="mt-2 flex flex-wrap gap-2"><Button size="sm" onClick={() => openDrawer("Sent something new?", <Again id={j.id} />)}>{list.length ? "Sent something new" : "Add what you sent"}</Button>{list.length > 1 && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? "Only the latest" : `All ${list.length}`}</Button>}</div>
    </section>
  );
}
function SentPdf({ j, vid }: { j: Job; vid: string }) {
  const [busy, setBusy] = useState(false);
  return <Button size="sm" disabled={busy} title="The PDF exactly as it was sent" onClick={async () => { const v = useVersions.getState().rows[vid]; if (!v) return; setBusy(true); const r = await compileResume(v.content); setBusy(false); if (r.pdf) downloadPdf(r.pdf, `${(j.company || j.role || "Sent").replace(/\W+/g, "_")}_as_sent_v${v.n}.pdf`); else toast(r.error ?? "The PDF could not be made."); }}>{busy ? <Loader2 size={13} className="animate-spin" /> : <ArrowDownToLine size={13} />}As sent</Button>;
}
function Again({ id }: { id: string }) {
  const j = useApplications((s) => s.rows[id]), { every } = useOptions(j), docs = useDocs((s) => s.rows), { links } = useLinks(), [doc, setDoc] = useState(j?.docId ?? every[0]?.id ?? ""), [site, setSite] = useState("");
  if (!j) return null; const live = (links ?? []).filter((l) => docs[l.document_id] && isLive(l, asP(docs[l.document_id]))), l = live.find((x) => x.id === site);
  return (
    <div className="grid gap-5">
      <p className="text-[14.5px] leading-[21px] text-mute">A corrected resume, or a portfolio they asked for. It is added under what you sent before, which stays as it was.</p>
      <label className="grid gap-1.5 text-[14px] text-mute">Resume<select className="field px-3 py-2 text-[15px]" value={doc} onChange={(e) => setDoc(e.target.value)}><option value="">None this time</option>{every.map((o) => <option key={o.id} value={o.id}>{o.label}</option>)}</select></label>
      {live.length > 0 && <label className="grid gap-1.5 text-[14px] text-mute">Portfolio link<select className="field px-3 py-2 text-[15px]" value={site} onChange={(e) => setSite(e.target.value)}><option value="">None this time</option>{live.map((x) => <option key={x.id} value={x.id}>{docs[x.document_id]?.title}{x.label ? `, ${x.label}` : ""}</option>)}</select></label>}
      <div><Button variant="primary" disabled={!doc && !l} onClick={() => { sendAgain(j, doc || undefined, l ? { docId: l.document_id, token: l.token } : undefined); closeDrawer(); }}>Add to what I sent</Button></div>
    </div>
  );
}
