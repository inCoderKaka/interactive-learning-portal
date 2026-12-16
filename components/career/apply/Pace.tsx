"use client";
// The weekly line above the job list (req8 feature 1): "4 of 10 this week · 6 to go, 3 days left · streak 3 weeks ·
// 2 in interviews", the target editable in place; and the chip for moves the time rules suggest.

import { useMemo, useState } from "react";
import { Flame, Sparkles, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { inLoops, paceStatus, weeklyStreak } from "@/lib/career/apply/pace";
import { dayOf, dismissMove, stateDef } from "@/lib/career/apply/states";
import { moveJob, suggestedMoves, toast } from "@/lib/career/apply/actions";
import { saveJob, useApplications, type Application } from "@/lib/career/apply/store";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";

export function PaceLine({ jobs }: { jobs: Application[] }) {
  const cfg = useCareerConfig();
  const prefs = useStore((s) => s.settings.career) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const [editing, setEditing] = useState(false);
  const today = dayOf(Date.now());
  const p = useMemo(() => paceStatus(jobs, cfg.weeklyTarget, today, cfg.weekStart), [jobs, cfg.weeklyTarget, cfg.weekStart, today]);
  const streak = useMemo(() => weeklyStreak(jobs, cfg.weeklyTarget, today, cfg.weekStart), [jobs, cfg.weeklyTarget, cfg.weekStart, today]);
  const loops = useMemo(() => inLoops(jobs, cfg.states), [jobs, cfg.states]);
  const pct = p.target ? Math.min(1, p.done / p.target) : 0;
  const left = Math.max(0, p.target - p.done);
  return (
    <section aria-label="This week" className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-xl border border-line bg-panel px-4 py-2.5">
      <div className="flex items-center gap-2.5">
        <Target size={15} className={p.done >= p.target && p.target ? "text-ok" : "text-accent"} />
        <span className="text-[13.5px]">
          <b className="num">{p.done}</b> of{" "}
          {editing ? (
            <input type="number" min={0} max={100} autoFocus aria-label="Applications a week" defaultValue={cfg.weeklyTarget}
              onBlur={(e) => { setSettings({ career: { ...prefs, weeklyTarget: Number(e.target.value) || 0 } }); setEditing(false); }}
              onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); if (e.key === "Escape") setEditing(false); }}
              className="h-6 w-12 rounded border border-line bg-bg px-1 text-center text-[13px]" />
          ) : <button onClick={() => setEditing(true)} title="Change your weekly target" className="num font-semibold underline decoration-dotted decoration-faint underline-offset-4 hover:decoration-text">{cfg.weeklyTarget}</button>}{" "}
          this week
        </span>
        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-white/[0.06]" aria-hidden><div className={cn("h-full rounded-full transition-all", pct >= 1 ? "bg-ok" : p.behindBy > 0 ? "bg-warn" : "bg-accent")} style={{ width: `${pct * 100}%` }} /></div>
      </div>
      <span className="text-[12.5px] text-mute">
        {!p.target ? "No weekly target" : left === 0 ? "Target met" : `${left} to go, ${p.daysLeft === 0 ? "last day" : `${p.daysLeft} day${p.daysLeft === 1 ? "" : "s"} left`}`}
        {p.behindBy > 0 && left > 0 && <span className="text-warn"> · {p.behindBy} behind an even pace</span>}
      </span>
      <span className={cn("inline-flex items-center gap-1 text-[12.5px]", streak.cur ? "text-warn" : "text-faint")} title={`Weeks in a row you met the target. Best: ${streak.best}`}><Flame size={13} />{streak.cur ? `${streak.cur}-week streak` : "No streak yet"}</span>
      {loops > 0 && <span className="text-[12.5px] text-mute"><b className="num text-text">{loops}</b> in interviews</span>}
      <Suggested />
    </section>
  );
}

/** "2 suggested moves": the time rules' suggestions, accepted or dismissed one by one. */
function Suggested() {
  const rows = useApplications((s) => s.rows);
  const list = useMemo(() => suggestedMoves(rows), [rows]);
  if (!list.length) return null;
  return (
    <button onClick={() => openDrawer("Suggested moves", <SuggestedPanel />)} className="ml-auto inline-flex items-center gap-1.5 rounded-full border border-ai/40 bg-ai/10 px-2.5 py-0.5 text-[12px] text-ai hover:bg-ai/15">
      <Sparkles size={12} />{list.length} suggested move{list.length === 1 ? "" : "s"}
    </button>
  );
}

function SuggestedPanel() {
  const cfg = useCareerConfig();
  const rows = useApplications((s) => s.rows);
  const list = useMemo(() => suggestedMoves(rows), [rows]);
  if (!list.length) return <p className="text-[13px] text-mute">Nothing to review. Rules suggest moves here, such as marking a job “No reply” after weeks of silence.</p>;
  return (
    <ul className="grid gap-2">
      {list.map(({ job, move }) => {
        const to = stateDef(move.to, cfg.states);
        return (
          <li key={job.id + move.key} className="grid gap-2 rounded-xl border border-line p-3">
            <div className="text-[13.5px]"><b>{job.company || job.role}</b>{job.company && job.role ? <span className="text-mute"> · {job.role}</span> : null}</div>
            <div className="text-[12.5px] text-mute">{move.reason}: move to <span style={{ color: to?.color }}>{to?.label}</span>?</div>
            <div className="flex gap-2">
              <Button size="sm" variant="primary" onClick={() => moveJob(job, move.to, "you", { ruleId: move.ruleId, key: move.key, note: move.reason })}>Move</Button>
              <Button size="sm" variant="ghost" onClick={() => { saveJob(dismissMove(job, move)); toast("Dismissed", () => saveJob(job)); }}>Dismiss</Button>
            </div>
          </li>
        );
      })}
    </ul>
  );
}
