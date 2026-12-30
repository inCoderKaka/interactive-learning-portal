"use client";
// Career → Discover (req11): jobs to judge. On the mountain, what you saved and haven't applied to, then today's three best
// new ones; below, the next best and the way to the whole list. Every company is on from the start, so there are real jobs
// here on the first visit, before you've told Ascent anything.
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, Loader2, RefreshCw, Send } from "lucide-react";
import { applyTo } from "@/lib/career/apply/send";
import { saveJob, type Application } from "@/lib/career/apply/store";
import { dayOf } from "@/lib/career/apply/states";
import { useDocs } from "@/lib/career/docs";
import { bankOf, bestMatch } from "@/lib/career/find/match";
import { isNewSince, removeSaved, setFind, stillWanted, useDiscover, useHaves, useOpenJobs, useSaved, useYears, type Item } from "@/lib/career/find/open";
import { dailyPicks, ranked } from "@/lib/career/find/picks";
import { FED, readBoards, usePosts } from "@/lib/career/find/posts";
import { sinceLabel, visit } from "@/lib/career/find/visit";
import { useCareerConfig } from "@/lib/career/useConfig";
import { toast } from "@/lib/toast";
import { Button, PageHead, btnClass } from "@/components/ui";
import { Mono } from "../apply/Moves";
import { useJobsStage } from "../apply/stage";
import { ExtensionLine } from "../apply/ExtensionCard";
import { Filters, openCompanies } from "./Filters";
import { JobLine, Pct, PickCard } from "./parts";

const PICKS = "ascent:career:picks", NEXT = 6;
type Kept = { day: string; keys: string[] };
/** when your last visit ended; read once, so it doesn't move while the page is open */
export function useLastVisit() { const [last, set] = useState(0); useEffect(() => { set(visit()); const t = setInterval(visit, 60_000); return () => clearInterval(t); }, []); return last; }
/** the day's picks: chosen once the lists are in, then kept until you act on them */
export function usePicks(items: Item[], ready: boolean): Item[] {
  const n = useCareerConfig().find.dailyPicks, years = useYears(), today = dayOf(Date.now()), [kept, setKept] = useState<Kept | null>(() => { try { return JSON.parse(localStorage.getItem(PICKS) ?? "null"); } catch { return null; } });
  const keys = useMemo(() => dailyPicks(items, today, n, kept ?? undefined, years), [items, today, n, kept, years]);
  useEffect(() => { if (!ready || !keys.length || (kept?.day === today && JSON.stringify(kept.keys) === JSON.stringify(keys))) return; const now = { day: today, keys }; setKept(now); try { localStorage.setItem(PICKS, JSON.stringify(now)); } catch { /* storage full or blocked: they stay for this visit */ } }, [ready, keys, kept, today]);
  // while the first lists are still coming in the best three keep changing, and cards that swap under a finger are worse than a short wait
  const show = ready || kept?.day === today;
  return useMemo(() => { if (!show) return []; const by = new Map(items.map((i) => [i.key, i])); return keys.flatMap((k) => by.get(k) ?? []); }, [items, keys, show]);
}

export function Discover() {
  useDiscover(); useJobsStage("/career/discover");
  const { all, items, ready, first } = useOpenJobs(), saved = useSaved(), last = useLastVisit(), years = useYears(), haves = useHaves(), { running, checked, done, of } = usePosts(), settled = ready && (checked || (of > 0 && done >= of * 0.85)), picks = usePicks(items, settled), broken = usePosts((s) => Object.values(s.by).length > 0 && Object.values(s.by).every((b) => !b.ok && !b.posts.length));
  const today = dayOf(Date.now()), next = useMemo(() => { const on = new Set(picks.map((p) => p.key)); return ranked(items, today, years).filter((i) => !on.has(i.key)).slice(0, NEXT); }, [items, picks, today, years]), fresh = items.filter((i) => isNewSince(i, last)).length;
  const sub = !ready || (first && !items.length) ? "Looking through the job pages of companies that hire in India." : <>{fresh > 0 && <><b className="font-semibold">{fresh} new since {sinceLabel(last)}</b>, </>}{items.length} software job{items.length === 1 ? "" : "s"} open in India{items.length < all.length ? ` that fit${items.length === 1 ? "s" : ""} your filters` : ""}.</>;
  return (
    <div className="grid grid-cols-1 gap-[18px]">
      <PageHead tall={saved.length ? 84 : 78} title="Discover" sub={sub}>
        <div className="pointer-events-none mt-auto grid gap-[18px] pt-24 [&>*]:pointer-events-auto max-sm:pt-9">
          {saved.length > 0 && <Ready jobs={saved} />}
          <div className="grid gap-3">
            <Filters all={all} />
            {picks.length ? <section data-sky aria-label="Today's jobs" className="dc-picks">{picks.map((i) => <PickCard key={i.key} i={i} last={last} />)}</section>
              : !settled ? <Reading done={done} of={of} /> : <Nothing broken={broken} filtered={all.length > 0} />}
          </div>
        </div>
      </PageHead>
      {next.length > 0 && picks.length > 0 && <section aria-label="More open jobs" className="card overflow-hidden">
        <ul>{next.map((i) => <JobLine key={i.key} i={i} last={last} />)}</ul>
        <Link href="/career/discover/all" className="flex items-center justify-center gap-2 border-t border-line py-4 text-[15.5px] font-semibold text-accent hover:bg-text/[0.03]">See all {items.length}<ArrowRight size={16} /></Link>
      </section>}
      {ready && !haves.from && items.length > 0 && <p className="card flex flex-wrap items-center gap-x-4 gap-y-3 px-5 py-4 text-[15px]"><span className="min-w-0 flex-1 basis-60">Add your resume, and each job shows how well it fits you.</span><Link href="/career" className={btnClass("soft")}>Add my resume</Link></p>}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 px-1 text-[14.5px] text-mute">
        <Link href="/career/discover/elsewhere" className="font-medium text-accent hover:underline">Search LinkedIn, Naukri and others</Link>
        <button disabled={running} onClick={async () => { const n = await readBoards(true); toast(n ? `${n} new job${n === 1 ? "" : "s"}` : "Nothing new since the last check"); }} className="inline-flex items-center gap-1.5 hover:text-text disabled:opacity-60">{running ? <Loader2 size={14} className="animate-spin" /> : <RefreshCw size={14} />}{running ? `Checking, ${done} of ${of}` : "Check for new jobs"}</button>
      </div>
      <ExtensionLine />
    </div>
  );
}

function Reading({ done, of }: { done: number; of: number }) {
  return <div role="status" data-sky className="dc-picks">{[0, 1, 2].map((i) => <div key={i} className="card grid min-h-[188px] content-between p-5"><div className="grid animate-pulse-soft gap-3"><span className="h-3.5 w-24 rounded-full bg-text/10" /><span className="h-5 w-4/5 rounded-full bg-text/10" /><span className="h-3.5 w-1/2 rounded-full bg-text/10" /></div>{i === 0 && <p className="text-[14.5px] text-mute">{of ? `Reading company job pages, ${done} of ${of}` : "Getting ready"}</p>}</div>)}</div>;
}
function Nothing({ broken, filtered }: { broken: boolean; filtered: boolean }) {
  const { off } = useCareerConfig().find, none = off.length >= FED.length;
  return (
    <div className="card grid max-w-xl gap-3 p-6">
      <h2 className="display text-xl font-semibold">{broken ? "The job pages didn’t answer" : none ? "Every company is off" : filtered ? "No open job fits these filters" : "You’ve seen them all"}</h2>
      <p className="text-[15px] leading-[22px] text-mute">{broken ? "Check your connection and try again. Jobs you’ve saved are still here." : none ? "Switch on the companies you’d like to hear from, and their jobs come in by themselves." : filtered ? "Show every level and city, or change them above." : "New ones come in twice a day. You can also search LinkedIn and Naukri from here."}</p>
      <div>{broken ? <Button variant="primary" onClick={() => void readBoards(true)}>Try again</Button> : none ? <Button variant="primary" onClick={openCompanies}>Choose companies</Button> : filtered ? <Button variant="primary" onClick={() => setFind({ levels: [], cities: [] })}>Show every job</Button> : <Link href="/career/discover/elsewhere" className={btnClass("primary")}>Search other sites</Link>}</div>
    </div>
  );
}

/** saved and not applied to: each says whether its resume is made, and an old one asks if you still want it */
function Ready({ jobs }: { jobs: Application[] }) {
  const docs = useDocs((s) => s.rows), haves = useHaves().list, [now] = useState(Date.now);
  return (
    <section aria-labelledby="ready">
      <h2 id="ready" data-sky className="sky-sub mb-2.5 text-[17px] font-semibold">Ready to apply <span className="num font-normal opacity-80">{jobs.length}</span></h2>
      <ul data-sky className="dc-ready">{jobs.map((j) => <ReadyCard key={j.id} j={j} ask={stillWanted(j, now)} made={Object.values(docs).some((d) => !d.deleted && d.kind === "resume" && d.jobId === j.id)} pct={bestMatch(bankOf(j.jd), haves)?.pct} />)}</ul>
    </section>
  );
}
function ReadyCard({ j, ask, made, pct }: { j: Application; ask: boolean; made: boolean; pct?: number }) {
  const href = `/career/jobs/${j.id}`, name = j.company || j.role || "Untitled job";
  return (
    <li className="card flex min-w-0 items-center gap-3 p-3.5">
      <Mono text={name} />
      <Link href={href} className="min-w-0 flex-1 hover:text-accent"><b className="block truncate text-[15.5px] font-semibold leading-[21px]">{ask ? <><span className="max-sm:hidden">Still want </span>{name}?</> : name}</b><span title={j.role || undefined} className="block truncate text-[14px] leading-5 text-mute">{ask ? <>{j.company && j.role ? j.role : "Saved a while ago"}</> : made ? <span className="inline-flex items-center gap-1 text-ok"><Check size={13} className="shrink-0" />Resume made<span className="text-mute">{j.company && j.role ? ` ${j.role}` : ""}</span></span> : <>{j.company ? j.role : "No resume made yet"}{pct !== undefined && <>, <Pct pct={pct} className="font-medium" /></>}</>}</span></Link>
      {ask ? <div className="flex flex-none gap-1.5"><Button size="sm" onClick={() => { saveJob({ ...j, wanted: Date.now() }); toast(`Kept: ${name}`); }}>Yes</Button><Button size="sm" variant="ghost" onClick={() => removeSaved(j)}>No</Button></div>
        : made ? <Button size="sm" variant="primary" onClick={(e) => applyTo(j, { box: e.currentTarget.closest("li") })}><Send size={13} />I&apos;ve applied</Button> : <Link href={href} className={btnClass("soft", "sm")}>Get ready</Link>}
    </li>
  );
}
