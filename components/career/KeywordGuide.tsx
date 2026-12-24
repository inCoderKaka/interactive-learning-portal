"use client";
// The keyword guide (req7): pick the job a resume or portfolio is for, and see that job's keywords sorted into "in
// already", "missing, but your details back it: add it", and "no proof yet". Used beside the resume editor and in the
// portfolio editor. Guide only: nothing is changed in the resume or portfolio itself.

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { Check, ChevronDown, CircleDot, Target, X } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useFacts } from "@/lib/career/store";
import { docText, setJob, useDocs } from "@/lib/career/docs";
import { useApplications, jobTitle, type Job } from "@/lib/career/apply/store";
import { hasJd, isTargetRole, jobKeywords } from "@/lib/career/keywords/job";
import { mentions, type Keyword } from "@/lib/career/keywords/extract";
import { factEvidence } from "@/lib/career/keywords/evidence";
import { portfolioText, type PortfolioContent } from "@/lib/portfolio/model";
import { todayISO } from "@/lib/srs";
import { cn } from "@/components/ui";

/** Jobs that have keywords, the doc's own job first, then target roles, then the newest. */
export function useKeywordJobs(): Job[] {
  const rows = useApplications((s) => s.rows);
  useEffect(() => { useApplications.getState().init(); }, []);
  return useMemo(() => {
    const today = todayISO();
    return Object.values(rows).filter((j) => !j.deleted && hasJd(j))
      .sort((a, b) => Number(isTargetRole(b, today)) - Number(isTargetRole(a, today)) || b.created - a.created);
  }, [rows]);
}

export function JobSelect({ jobs, value, onChange, className }: { jobs: Job[]; value: string | undefined; onChange: (id: string | undefined) => void; className?: string }) {
  const today = todayISO();
  return (
    <select aria-label="Job" value={value ?? ""} onChange={(e) => onChange(e.target.value || undefined)} className={cn("max-w-full rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px] text-text", className)}>
      <option value="">No job picked</option>
      {jobs.map((j) => <option key={j.id} value={j.id}>{isTargetRole(j, today) ? "★ " : ""}{jobTitle(j)}</option>)}
    </select>
  );
}

export function KeywordGuide({ docId, preferJob, onPick, collapsible }: { docId: string; preferJob?: string | null; onPick?: (term: string) => void; collapsible?: boolean }) {
  const doc = useDocs((s) => s.rows[docId]);
  const facts = useFacts((s) => s.facts);
  const cfg = useCareerConfig();
  const jobs = useKeywordJobs();
  const [open, setOpen] = useState(!collapsible);
  useEffect(() => { useFacts.getState().init(); }, []);
  // arriving with ?job= from the Apply grid picks that job for this document
  const applied = useRef<string | null>(null);
  useEffect(() => {
    if (!doc || !preferJob || applied.current === preferJob || !jobs.some((j) => j.id === preferJob)) return;
    applied.current = preferJob;
    if (doc.jobId !== preferJob) setJob(doc, preferJob);
  }, [doc, preferJob, jobs]);
  const job = jobs.find((j) => j.id === doc?.jobId);
  const text = useMemo(() => (!doc ? "" : doc.kind === "portfolio" ? portfolioText(doc.draft as unknown as PortfolioContent) : docText(doc)), [doc]);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const rows = useMemo(() => (job ? jobKeywords(job, cfg.keywordMethod) : []).map((k) => ({ k, present: mentions(text, k), backed: factEvidence(factList, k, cfg).length > 0 })), [job, text, factList, cfg]);
  if (!doc) return null;
  const present = rows.filter((r) => r.present), add = rows.filter((r) => !r.present && r.backed), none = rows.filter((r) => !r.present && !r.backed);
  const what = doc.kind === "portfolio" ? "portfolio" : "resume";

  if (!jobs.length) return (
    <p className="flex items-start gap-2 rounded-xl border border-line px-4 py-2.5 text-[12.5px] text-mute">
      <Target size={13} className="mt-1 shrink-0 text-faint" /><span>Add the job you want in <Link href="/career/applications" className="text-accent hover:underline">Career → Applications</Link>, with its description, and its keywords show here.</span>
    </p>
  );

  return (
    <section className="grid gap-2 rounded-xl border border-line px-4 py-3" aria-label="Job keywords">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <Target size={14} className="text-accent" />
        <span className="text-mute">Keywords for</span>
        <JobSelect jobs={jobs} value={job?.id} onChange={(id) => setJob(doc, id)} />
        {job && rows.length > 0 && (
          <span className="text-[12.5px] text-mute">
            <span className="num text-ok">{present.length}</span> of <span className="num">{rows.length}</span> in{add.length > 0 && <> · <span className="num text-hld">{add.length}</span> to add</>}
          </span>
        )}
        {collapsible && job && rows.length > 0 && (
          <button onClick={() => setOpen(!open)} aria-expanded={open} className="ml-auto inline-flex items-center gap-1 text-[12.5px] text-mute hover:text-text">{open ? "Hide" : "Show"}<ChevronDown size={13} className={cn("transition", open && "rotate-180")} /></button>
        )}
      </div>
      {!job ? <p className="text-[12.5px] text-faint">Pick the job this {what} is for. ★ marks your target roles (an interview is lined up).</p>
        : !rows.length ? <p className="text-[12.5px] text-faint">No keywords found in this job&apos;s description.</p>
        : open && (
          <div className="grid gap-2">
            {add.length > 0 && <Group icon={<CircleDot size={12} className="text-hld" />} label="Missing, and your details back them: work these in" items={add.map((r) => r.k)} cls="border-hld/40 bg-hld/10 text-hld" onPick={onPick} />}
            {none.length > 0 && <Group icon={<X size={12} className="text-bad" />} label="Missing, no proof in your details yet" items={none.map((r) => r.k)} cls="border-line text-mute" />}
            {present.length > 0 && <Group icon={<Check size={12} className="text-ok" />} label={`In the ${what} already`} items={present.map((r) => r.k)} cls="border-ok/30 text-ok" />}
            <p className="text-[11.5px] text-faint">Underlined = a must-have for this job. <Link href={`/career/applications?job=${job.id}`} className="hover:text-text hover:underline">Edit this job&apos;s keywords</Link></p>
          </div>
        )}
    </section>
  );
}

function Group({ icon, label, items, cls, onPick }: { icon: React.ReactNode; label: string; items: Keyword[]; cls: string; onPick?: (t: string) => void }) {
  return (
    <div className="grid gap-1">
      <span className="inline-flex items-center gap-1.5 text-[11.5px] text-mute">{icon}{label}</span>
      <div className="flex flex-wrap gap-1">
        {items.map((k) => {
          const body = <span className={cn(k.importance === "must" && "underline decoration-1 underline-offset-2")}>{k.term}</span>;
          return onPick ? (
            <button key={k.term} onClick={() => onPick(k.term)} title="Show what backs it up" className={cn("rounded-full border px-2 py-px text-[12px] hover:brightness-125", cls)}>{body}</button>
          ) : <span key={k.term} className={cn("rounded-full border px-2 py-px text-[12px]", cls)}>{body}</span>;
        })}
      </div>
    </div>
  );
}
