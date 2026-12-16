"use client";
// Next steps on screen (req8 feature 4): one chip per job ("Follow up · in 3 days"), a Due strip for steps due today or
// late, and a drawer per step with Done, Snooze, Skip and its action: follow-up and thank-you notes to copy (Ascent never
// sends anything), prep links, a calendar file, or your own step and date.

import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, CalendarPlus, Check, Clock, Loader2, Mic, SkipForward, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { draftFollowUp } from "@/lib/career/ai";
import { saveJob, useApplications, type Application } from "@/lib/career/apply/store";
import { dueLabel, dueSteps, icsFor, nextStep, setMyStep, stepDone, stepSkip, stepSnooze, STEP_LABEL, type Step } from "@/lib/career/apply/next";
import { addDaysISO, currentState, dayOf, likelyMoves } from "@/lib/career/apply/states";
import { followUpTemplate, thankYouTemplate } from "@/lib/career/apply/drafts";
import { moveJob, toast } from "@/lib/career/apply/actions";
import type { StepKind } from "@/lib/career/apply/types";
import { useFacts } from "@/lib/career/store";
import type { FieldData } from "@/lib/career/types";
import { COMPANY_LIST } from "@/content/companies/registry";
import { Button, cn } from "@/components/ui";
import { closeDrawer, openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { CopyButton } from "../Copy";
import { openDebrief } from "./Debrief";
import { openAsk, openPeople } from "./Referrals";
import { useContacts } from "@/lib/career/contactsStore";
import { contactsAt } from "@/lib/career/referrals";

function ReferralStep({ j }: { j: Application }) {
  const rows = useContacts((s) => s.rows);
  const c = j.referral ? rows[j.referral.contactId] : contactsAt(j.company, Object.values(rows))[0];
  return c ? <Button size="sm" onClick={() => openAsk(j, c)}>{j.referral?.status === "asked" ? `Nudge ${c.name.split(" ")[0]}` : `Ask ${c.name.split(" ")[0]}`}</Button> : <Button size="sm" onClick={openPeople}>Add someone who could refer you</Button>;
}

const title = (j: Application) => j.company || j.role || "Untitled job";

export function useNextStep(j: Application): Step | undefined {
  const cfg = useCareerConfig();
  return useMemo(() => nextStep(j, cfg.states, cfg.rules, Date.now()), [j, cfg.states, cfg.rules]);
}

/** One chip: the step and when it's due. Opens the step drawer. */
export function NextChip({ j, empty = "—" }: { j: Application; empty?: string }) {
  const st = useNextStep(j);
  const today = dayOf(Date.now());
  if (!st) return <button onClick={() => openStep(j)} className="text-[12px] text-faint hover:text-mute">{empty}</button>;
  const late = st.due < today, now = st.due === today;
  return (
    <button onClick={() => openStep(j)} title="Open this step"
      className={cn("inline-flex max-w-[210px] items-center gap-1 truncate rounded-md border px-1.5 py-0.5 text-[12px]", late ? "border-bad/40 bg-bad/10 text-bad" : now ? "border-warn/40 bg-warn/10 text-warn" : "border-line text-mute hover:text-text")}>
      <Clock size={11} className="shrink-0" /><span className="truncate">{st.label}</span><span className="shrink-0 opacity-75">· {dueLabel(st.due, today)}</span>
    </button>
  );
}

export const openStep = (j: Application) => openDrawer(title(j), <StepPanel id={j.id} />);

function download(name: string, text: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([text], { type: "text/calendar" }));
  a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
export function calendarFile(j: Application, what: string, date: string) {
  download(`${(j.company || "job").replace(/\W+/g, "_")}_${date}.ics`, icsFor({ title: `${what}: ${title(j)}${j.role && j.company ? `, ${j.role}` : ""}`, date, uid: `${j.id}-${what}-${date}`.replace(/\s+/g, "-"), url: j.link }));
}

function StepPanel({ id }: { id: string }) {
  const j = useApplications((s) => s.rows[id]);
  const cfg = useCareerConfig();
  const st = useNextStep(j);
  if (!j) return null;
  const today = dayOf(Date.now());
  const cur = currentState(j, cfg.states);
  const moves = likelyMoves(j, cfg.states);
  const act = (next: Application, msg: string) => { saveJob(next); toast(msg, () => saveJob(j)); };
  return (
    <div className="grid gap-5">
      {st ? (
        <section className="grid gap-3">
          <div>
            <div className="eyebrow">Next step{st.mine ? " (yours)" : ""}</div>
            <h3 className="display text-lg font-semibold">{st.label}</h3>
            <p className="text-[13px] text-mute">Due {dueLabel(st.due, today)}{st.due !== today ? ` (${st.due})` : ""}. Steps are optional: skip any that don&apos;t fit.</p>
            {st.note && <p className="mt-1 text-[13px]">{st.note}</p>}
          </div>
          <StepAction j={j} st={st} />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="primary" onClick={() => act(stepDone(j, st, Date.now()), `Done: ${st.label}`)}><Check size={13} />Done</Button>
            <Button size="sm" onClick={() => act(stepSnooze(j, st, addDaysISO(today, 3)), "Snoozed 3 days")}><Clock size={13} />Snooze 3 days</Button>
            <Button size="sm" variant="ghost" onClick={() => act(stepSkip(j, st, Date.now()), `Skipped: ${st.label}`)}><SkipForward size={13} />Skip</Button>
            <Button size="sm" variant="ghost" onClick={() => calendarFile(j, st.label, st.due)}><CalendarPlus size={13} />Add to calendar</Button>
          </div>
          {moves.length > 0 && (
            <div className="grid gap-1.5 border-t border-line pt-3">
              <span className="text-[12px] text-mute">Marking a step done never moves the job. Did it move?</span>
              <div className="flex flex-wrap gap-1.5">{moves.map((m) => <Button key={m.id} size="sm" onClick={() => { moveJob(j, m.id); closeDrawer(); }}>{m.verb || m.label}</Button>)}</div>
            </div>
          )}
        </section>
      ) : <p className="text-[13px] text-mute">{cfg.states.find((s) => s.id === cur)?.group === "closed" || cur === "accepted" ? "This job is closed, so it has no next step." : "No next step right now."}</p>}
      <MyStep j={j} />
    </div>
  );
}

function StepAction({ j, st }: { j: Application; st: Step }) {
  const co = COMPANY_LIST.find((c) => c.name.toLowerCase() === j.company.trim().toLowerCase());
  if (st.kind === "follow_up" || st.kind === "thank_you") return <Draft j={j} kind={st.kind} />;
  if (st.kind === "prep") return (
    <div className="flex flex-wrap gap-2 text-[12.5px]">
      {co && <Link href={`/learn/${co.qpage}`} onClick={closeDrawer} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-mute hover:text-text"><BookOpen size={12} />{co.name} questions</Link>}
      <Link href={`/mock?kind=coding${co ? `&company=${co.id}` : ""}`} onClick={closeDrawer} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-mute hover:text-text"><Mic size={12} />Practise in a mock</Link>
      <Link href="/learn" onClick={closeDrawer} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-mute hover:text-text">Review topics</Link>
      {j.interviewAt && <button onClick={() => calendarFile(j, "Interview", j.interviewAt!)} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-mute hover:text-text"><CalendarPlus size={12} />Interview to calendar</button>}
    </div>
  );
  if (st.kind === "referral") return <ReferralStep j={j} />;
  if (st.kind === "debrief") return <Button size="sm" onClick={() => openDebrief(j)}>Write the debrief</Button>;
  if (st.kind === "apply" || st.kind === "tailor") return <Link href={`/career/applications?job=${j.id}`} onClick={closeDrawer} className="text-[13px] text-accent hover:underline">Open the job: pick the best resume and log it</Link>;
  return null;
}

function Draft({ j, kind }: { j: Application; kind: "follow_up" | "thank_you" }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const me = Object.values(facts).find((f) => f.status === "active" && f.section === "basics" && (f.data as FieldData).field === "name");
  const name = (me?.data as FieldData | undefined)?.value || settings.name || "";
  const [text, setText] = useState(() => (kind === "thank_you" ? thankYouTemplate(j, name) : followUpTemplate(j, name)));
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const ai = aiReady(settings);
  const run = async () => {
    setBusy(true); setErr("");
    try { setText(await draftFollowUp(settings, { kind, company: j.company, role: j.role, appliedOn: j.appliedOn, interviewAt: j.interviewAt, notes: j.notes, jd: j.jd, name })); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-2">
      <textarea rows={10} className={inputClass} value={text} onChange={(e) => setText(e.target.value)} aria-label="Your note" />
      <div className="flex flex-wrap items-center gap-2">
        <CopyButton text={text} label="Copy" />
        {ai && <Button size="sm" variant="ghost" disabled={busy} onClick={run}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Write it with AI</Button>}
        <span className="text-[12px] text-faint">Send it yourself from your email or LinkedIn.</span>
      </div>
      {err && <p role="alert" className="text-[12px] text-bad">{err}</p>}
    </div>
  );
}

const KINDS: StepKind[] = ["follow_up", "prep", "thank_you", "debrief", "referral", "decide", "custom"];

function MyStep({ j }: { j: Application }) {
  const today = dayOf(Date.now());
  const [kind, setKind] = useState<StepKind>(j.next && !j.next.done ? j.next.kind : "custom");
  const [label, setLabel] = useState(j.next && !j.next.done ? j.next.label ?? "" : "");
  const [due, setDue] = useState(j.next && !j.next.done ? j.next.due : addDaysISO(today, 2));
  return (
    <section className="grid gap-2 border-t border-line pt-4">
      <h4 className="text-[13px] font-medium">Set your own next step</h4>
      <div className="grid gap-2 sm:grid-cols-[150px_minmax(0,1fr)_140px]">
        <select aria-label="Kind of step" value={kind} onChange={(e) => setKind(e.target.value as StepKind)} className={inputClass}>{KINDS.map((k) => <option key={k} value={k}>{k === "custom" ? "Other" : STEP_LABEL[k]}</option>)}</select>
        <input aria-label="What to do" className={inputClass} placeholder={kind === "custom" ? "Call the recruiter" : STEP_LABEL[kind]} value={label} onChange={(e) => setLabel(e.target.value)} />
        <input aria-label="By when" type="date" className={cn(inputClass, "[color-scheme:dark]")} value={due} onChange={(e) => setDue(e.target.value)} />
      </div>
      <div className="flex gap-2">
        <Button size="sm" disabled={!due} onClick={() => { saveJob(setMyStep(j, kind, due, label)); toast("Next step set"); }}>Set step</Button>
        {j.next && !j.next.done && <Button size="sm" variant="ghost" onClick={() => saveJob({ ...j, next: undefined })}>Use the suggested steps</Button>}
      </div>
    </section>
  );
}

/** Steps due today or late, oldest first. Shows three; the rest behind "Show all". */
export function DueStrip({ jobs }: { jobs: Application[] }) {
  const cfg = useCareerConfig();
  const [all, setAll] = useState(false);
  const due = useMemo(() => dueSteps(jobs, cfg.states, cfg.rules, Date.now()), [jobs, cfg.states, cfg.rules]);
  if (!due.length) return null;
  const today = dayOf(Date.now());
  const shown = all ? due : due.slice(0, 3);
  return (
    <section aria-label="Due now" className="rounded-xl border border-warn/30 bg-warn/[0.04]">
      <div className="flex items-center gap-2 px-3.5 pt-2.5 text-[12.5px] font-medium text-warn"><Clock size={13} />Due now <span className="num text-faint">{due.length}</span></div>
      <ul className="grid px-1.5 pb-1.5">
        {shown.map(({ job, step }) => (
          <li key={job.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-lg px-2 py-1.5 hover:bg-white/[0.03]">
            <button onClick={() => openStep(job)} className="min-w-0 flex-1 text-left text-[13px]">
              <span className="font-medium">{step.label}</span><span className="text-mute"> · {title(job)}{job.company && job.role ? `, ${job.role}` : ""}</span>
              <span className={cn("ml-2 text-[12px]", step.due < today ? "text-bad" : "text-warn")}>{dueLabel(step.due, today)}</span>
            </button>
            <div className="flex gap-1">
              <Button size="sm" variant="ghost" onClick={() => openStep(job)}>{step.kind === "follow_up" || step.kind === "thank_you" ? "Draft" : "Open"}</Button>
              <Button size="sm" variant="ghost" aria-label={`Done: ${step.label}`} onClick={() => { saveJob(stepDone(job, step, Date.now())); toast(`Done: ${step.label}`, () => saveJob(job)); }}><Check size={13} /></Button>
              <Button size="sm" variant="ghost" aria-label="Snooze 3 days" title="Snooze 3 days" onClick={() => { saveJob(stepSnooze(job, step, addDaysISO(today, 3))); toast("Snoozed 3 days", () => saveJob(job)); }}><Clock size={13} /></Button>
            </div>
          </li>
        ))}
      </ul>
      {due.length > 3 && <button onClick={() => setAll(!all)} className="w-full border-t border-warn/20 py-1.5 text-[12px] text-mute hover:text-text">{all ? "Show fewer" : `Show all ${due.length}`}</button>}
    </section>
  );
}
