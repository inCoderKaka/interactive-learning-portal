"use client";
// Small shared pieces of the Profile page: origin tags, skill labels with their range, "why?" evidence, and the
// per-facet actions (this is wrong, hide, forget, audience).
import { useState } from "react";
import Link from "next/link";
import { ArrowDown, ArrowUp, ChevronDown, EyeOff, Lock, Trash2, Users } from "lucide-react";
import { LABEL_COLOR, LABEL_TEXT } from "@/lib/profile/estimate";
import { correctSkill, forgetFacet, hideFacet, setAudience } from "@/lib/profile/store";
import { audienceOf, type SkillNode } from "@/lib/profile/model";
import type { Audience, Evidence, Origin, SkillEstimate } from "@/lib/profile/types";
import { cn } from "@/components/ui";

export const ORIGIN_TEXT: Record<Origin, string> = { observed: "observed", stated: "stated", imported: "imported", guessed: "guessed" };
const ORIGIN_HINT: Record<Origin, string> = {
  observed: "Worked out from your answers on Ascent.",
  stated: "You said so.",
  imported: "From your resume, LinkedIn or GitHub.",
  guessed: "Inferred, not confirmed. Other features don't use it until you confirm it.",
};
export function OriginTag({ o }: { o: Origin }) {
  return <span title={ORIGIN_HINT[o]} className={cn("rounded-full border px-1.5 py-px text-[10.5px]", o === "guessed" ? "border-dashed border-faint italic text-faint" : "border-line text-faint")}>{ORIGIN_TEXT[o]}</span>;
}

export function LabelChip({ est }: { est: SkillEstimate }) {
  return <span className="inline-flex items-center gap-1.5 text-[12px] font-medium" style={{ color: LABEL_COLOR[est.label] }}><span className="h-1.5 w-1.5 rounded-full" style={{ background: LABEL_COLOR[est.label] }} />{LABEL_TEXT[est.label]}</span>;
}

/** The estimate as a dot on a 0–100% track with its range shaded. */
export function RangeBar({ est, className }: { est: SkillEstimate; className?: string }) {
  const c = LABEL_COLOR[est.label];
  return (
    <span className={cn("relative block h-1.5 w-full rounded-full bg-panel2", className)} title={`${Math.round(est.estimate * 100)}% (range ${Math.round(est.lo * 100)}–${Math.round(est.hi * 100)}%) from ${est.n} piece${est.n === 1 ? "" : "s"} of evidence`}>
      <span className="absolute inset-y-0 rounded-full opacity-35" style={{ left: `${est.lo * 100}%`, width: `${Math.max(1, (est.hi - est.lo) * 100)}%`, background: c }} />
      <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-bg" style={{ left: `${est.estimate * 100}%`, background: c }} />
    </span>
  );
}

const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 86_400_000); return d <= 0 ? "today" : d === 1 ? "yesterday" : d < 30 ? `${d} days ago` : new Date(t).toLocaleDateString(); };

export function WhyList({ ev }: { ev: Evidence[] }) {
  if (!ev.length) return <p className="text-[12.5px] text-faint">No evidence yet.</p>;
  // runs of the same line on the same day fold into one ("… ×8"), so a busy round doesn't fill the list
  const rows: { e: Evidence; n: number }[] = [];
  for (const e of ev) {
    const last = rows[rows.length - 1];
    if (last && last.e.label === e.label && ago(last.e.at) === ago(e.at)) last.n++;
    else rows.push({ e, n: 1 });
  }
  return (
    <ul className="grid gap-1">
      {rows.slice(0, 10).map(({ e, n }) => (
        <li key={e.id} className="flex items-baseline gap-2 text-[12.5px]">
          <span className={cn("h-1.5 w-1.5 shrink-0 translate-y-[-1px] rounded-full", e.outcome >= 0.7 ? "bg-ok" : e.outcome >= 0.4 ? "bg-warn" : "bg-bad")} />
          <span className="min-w-0 flex-1 text-mute">{e.label}{n > 1 && <span className="num text-faint"> ×{n}</span>}</span>
          <span className="shrink-0 text-faint">{ago(e.at)}</span>
        </li>
      ))}
      {rows.length > 10 && <li className="text-[12px] text-faint">…and {rows.slice(10).reduce((k, r) => k + r.n, 0)} older.</li>}
    </ul>
  );
}

const AUD: { id: Audience; label: string; icon: typeof Lock }[] = [
  { id: "private", label: "Only you", icon: Lock },
  { id: "coach", label: "You + AI coach", icon: Users },
  { id: "shareable", label: "Shareable", icon: Users },
];
export function AudiencePick({ facet, marks }: { facet: string; marks: Parameters<typeof audienceOf>[1] }) {
  const cur = audienceOf(facet, marks);
  return (
    <select aria-label="Who can see this" value={cur} onChange={(e) => setAudience(facet, e.target.value as Audience)} className="rounded-md border border-line bg-panel2 px-1.5 py-0.5 text-[12px] text-mute">
      {AUD.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
    </select>
  );
}

/** One skill row: title, label, range, and on open: why, and what you can do about it. */
export function SkillRow({ n, ev, marks }: { n: SkillNode; ev: Evidence[]; marks: Parameters<typeof audienceOf>[1] }) {
  const [open, setOpen] = useState(false);
  const [confirmForget, setConfirmForget] = useState(false);
  return (
    <li className="rounded-xl border border-line">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="grid w-full grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1.5 px-3.5 py-2.5 text-left sm:grid-cols-[minmax(0,1fr)_7rem_10rem_auto]">
        <span className="min-w-0 truncate text-[13.5px] font-medium">{n.title}</span>
        <span className="justify-self-end sm:justify-self-start"><LabelChip est={n.est} /></span>
        <RangeBar est={n.est} className="col-span-2 sm:col-span-1" />
        <ChevronDown size={14} className={cn("hidden text-faint transition sm:block", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-3 border-t border-line px-3.5 py-3">
          <p className="text-[12.5px] text-mute">About {Math.round(n.est.estimate * 100)}% right, likely between {Math.round(n.est.lo * 100)}% and {Math.round(n.est.hi * 100)}%, from {n.est.n} piece{n.est.n === 1 ? "" : "s"} of evidence. Newer answers count more; old ones fade over about a month.</p>
          <div><div className="eyebrow mb-1.5">Why Ascent thinks this</div><WhyList ev={ev} /></div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            {n.href && <Link href={n.href} className="rounded-lg border border-accent/40 px-2.5 py-1 text-accent hover:bg-accent/10">Practise this</Link>}
            <span className="text-faint">This is wrong:</span>
            <button onClick={() => correctSkill(n.key, true)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-mute hover:text-text"><ArrowUp size={12} />I&apos;m stronger</button>
            <button onClick={() => correctSkill(n.key, false)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2 py-1 text-mute hover:text-text"><ArrowDown size={12} />I&apos;m weaker</button>
            <span className="mx-1 h-4 w-px bg-line" />
            <button onClick={() => hideFacet(n.key)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-mute hover:text-text" title="Hide from every view; the evidence stays"><EyeOff size={12} />Hide</button>
            {confirmForget
              ? <span className="inline-flex items-center gap-1.5 text-bad">Forget all evidence here?<button onClick={() => { void forgetFacet(n.key); setConfirmForget(false); }} className="rounded-md border border-bad/50 px-2 py-0.5">Forget</button><button onClick={() => setConfirmForget(false)} className="text-faint">Keep</button></span>
              : <button onClick={() => setConfirmForget(true)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-mute hover:text-bad" title="Delete the evidence behind this"><Trash2 size={12} />Forget</button>}
            <span className="ml-auto"><AudiencePick facet={n.key} marks={marks} /></span>
          </div>
        </div>
      )}
    </li>
  );
}
