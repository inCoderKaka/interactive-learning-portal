"use client";
// Settings → Career → Applications (req8 feature 0 and 1): the weekly target, the states a job moves through (add,
// rename, recolour, reorder, archive; likely moves and optional steps per state) and the time rules (on or off, do it
// or suggest it, after how many days). Stored in the `career` pref.

import { useState } from "react";
import { Archive, ArchiveRestore, ArrowDown, ArrowUp, ChevronRight, Plus, RotateCcw, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { STAGE_COLORS, type CareerPrefs, type RuleDef, type StateDef, type StateGroup } from "@/lib/career/config";
import { useApplications } from "@/lib/career/apply/store";
import { currentState } from "@/lib/career/apply/states";
import { moveJob } from "@/lib/career/apply/actions";
import { STEP_LABEL } from "@/lib/career/apply/next";
import type { StepKind } from "@/lib/career/apply/types";
import { Button, cn } from "@/components/ui";
import { Row, Seg } from "./CareerSettings";

const GROUPS: { id: StateGroup; label: string; hint: string }[] = [
  { id: "saved", label: "Not applied yet", hint: "Jobs you plan to apply to" },
  { id: "open", label: "Applied, waiting", hint: "Counts as applied; no reply yet" },
  { id: "active", label: "In process", hint: "Screens, assessments, interviews" },
  { id: "won", label: "Offer", hint: "An offer or an accepted job" },
  { id: "closed", label: "Closed", hint: "Rejected, withdrawn, no reply" },
];
const KINDS: StepKind[] = ["apply", "tailor", "referral", "follow_up", "thank_you", "prep", "debrief", "decide", "custom"];
const sel = "h-8 rounded-lg border border-line bg-bg px-2 text-[12.5px] outline-none focus:border-accent/60";
const num = "h-8 w-14 rounded-lg border border-line bg-bg px-1.5 text-center text-[12.5px] outline-none focus:border-accent/60";

export function ApplicationSettings() {
  const prefs = useStore((s) => s.settings.career) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const cfg = useCareerConfig();
  const set = (p: Partial<CareerPrefs>) => setSettings({ career: { ...prefs, ...p } });
  return (
    <>
      <Row title="Weekly target" sub="How many applications a week you aim for. The Applications tab shows your pace and a weekly streak.">
        <div className="flex flex-wrap items-center gap-3 text-[13px] text-mute">
          <label className="flex items-center gap-1.5"><input type="number" min={0} max={100} className={num} value={cfg.weeklyTarget} onChange={(e) => set({ weeklyTarget: Number(e.target.value) })} />a week</label>
          <Seg label="Weeks start on" value={cfg.weekStart} onChange={(weekStart) => set({ weekStart })} options={[{ id: "mon", label: "Monday" }, { id: "sun", label: "Sunday" }]} />
        </div>
      </Row>
      <States states={cfg.states} save={(states) => set({ states })} reset={prefs.states || prefs.stages ? () => set({ states: undefined, stages: undefined }) : undefined} />
      <Rules rules={cfg.rules} states={cfg.states} save={(rules) => set({ rules })} reset={prefs.rules ? () => set({ rules: undefined }) : undefined} />
    </>
  );
}

function States({ states, save, reset }: { states: StateDef[]; save: (s: StateDef[]) => void; reset?: () => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const [archiving, setArchiving] = useState<{ id: string; to: string } | null>(null);
  const rows = useApplications((s) => s.rows);
  const jobsIn = (id: string) => Object.values(rows).filter((j) => !j.deleted && currentState(j, states) === id);
  const patch = (id: string, p: Partial<StateDef>) => save(states.map((s) => (s.id === id ? { ...s, ...p } : s)));
  const swap = (i: number, d: number) => { const n = [...states]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); save(n); };
  const archive = (s: StateDef) => {
    const jobs = jobsIn(s.id);
    if (!s.archived && jobs.length) { setArchiving({ id: s.id, to: states.find((x) => x.id !== s.id && !x.archived && x.group === s.group)?.id ?? states.find((x) => x.id !== s.id && !x.archived)!.id }); return; }
    patch(s.id, { archived: !s.archived });
  };
  return (
    <Row title="Application states" sub="The states a job moves through. Rename, recolour, reorder or add your own (Take-home, Team match). Archived states stay in each job's history but leave the menus.">
      <ul className="grid gap-1.5">
        {states.map((s, i) => (
          <li key={s.id} className={cn("rounded-lg border border-line bg-panel2", s.archived && "opacity-55")}>
            <div className="flex flex-wrap items-center gap-2 px-2.5 py-1.5">
              <button aria-label={`Colour of ${s.label}: click to change`} title="Click to change the colour" onClick={() => patch(s.id, { color: STAGE_COLORS[(STAGE_COLORS.indexOf(s.color) + 1) % STAGE_COLORS.length] })} className="h-4 w-4 shrink-0 rounded-full ring-2 ring-transparent hover:ring-line" style={{ background: s.color }} />
              <input aria-label={`Name of state ${i + 1}`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 text-[13px] outline-none focus:border-accent/60" value={s.label} onChange={(e) => patch(s.id, { label: e.target.value })} />
              <select aria-label={`Kind of ${s.label}`} className={sel} value={s.group} title={GROUPS.find((g) => g.id === s.group)?.hint} onChange={(e) => patch(s.id, { group: e.target.value as StateGroup })}>{GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}</select>
              <button aria-label="Move up" disabled={i === 0} onClick={() => swap(i, -1)} className="rounded p-1 text-faint hover:text-text disabled:opacity-30"><ArrowUp size={14} /></button>
              <button aria-label="Move down" disabled={i === states.length - 1} onClick={() => swap(i, 1)} className="rounded p-1 text-faint hover:text-text disabled:opacity-30"><ArrowDown size={14} /></button>
              <button aria-label={s.archived ? `Bring back ${s.label}` : `Archive ${s.label}`} title={s.archived ? "Bring back" : "Archive"} onClick={() => archive(s)} className="rounded p-1 text-faint hover:text-text">{s.archived ? <ArchiveRestore size={14} /> : <Archive size={14} />}</button>
              <button aria-label={`Moves and steps of ${s.label}`} aria-expanded={open === s.id} onClick={() => setOpen(open === s.id ? null : s.id)} className="rounded p-1 text-faint hover:text-text"><ChevronRight size={14} className={cn("transition", open === s.id && "rotate-90")} /></button>
            </div>
            {archiving?.id === s.id && (
              <div className="flex flex-wrap items-center gap-2 border-t border-line px-3 py-2 text-[12.5px]">
                <span>{jobsIn(s.id).length} job(s) are in {s.label}. Move them to</span>
                <select className={sel} value={archiving.to} onChange={(e) => setArchiving({ ...archiving, to: e.target.value })}>{states.filter((x) => x.id !== s.id && !x.archived).map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}</select>
                <Button size="sm" onClick={() => { for (const j of jobsIn(s.id)) moveJob(j, archiving.to, "you", { quiet: true, note: `${s.label} was archived` }); patch(s.id, { archived: true }); setArchiving(null); }}>Move and archive</Button>
                <Button size="sm" variant="ghost" onClick={() => setArchiving(null)}>Cancel</Button>
              </div>
            )}
            {open === s.id && <StateDetail s={s} states={states} patch={(p) => patch(s.id, p)} />}
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="sm" disabled={states.length >= 16} onClick={() => { const id = `s-${Date.now().toString(36)}`; save([...states.slice(0, states.findIndex((x) => x.group === "won")), { id, label: "New state", color: STAGE_COLORS[states.length % STAGE_COLORS.length], group: "active", verb: "New state", to: [], steps: [] }, ...states.slice(states.findIndex((x) => x.group === "won"))]); setOpen(id); }}><Plus size={13} />Add a state</Button>
        {reset && <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={13} />Reset to defaults</Button>}
      </div>
    </Row>
  );
}

function StateDetail({ s, states, patch }: { s: StateDef; states: StateDef[]; patch: (p: Partial<StateDef>) => void }) {
  const to = s.to ?? [], steps = s.steps ?? [];
  const toggle = (id: string) => patch({ to: to.includes(id) ? to.filter((x) => x !== id) : [...to, id] });
  return (
    <div className="grid gap-3 border-t border-line px-3 py-3 text-[12.5px]">
      <label className="flex flex-wrap items-center gap-2 text-mute">Button label when moving here
        <input className="h-8 w-48 rounded-lg border border-line bg-bg px-2 text-[12.5px] text-text outline-none focus:border-accent/60" value={s.verb ?? ""} placeholder={s.label} onChange={(e) => patch({ verb: e.target.value })} />
      </label>
      <div className="grid gap-1.5">
        <span className="text-mute">Likeliest next states (the first two show as buttons on each job; every state stays in the menu)</span>
        <div className="flex flex-wrap gap-1.5">{states.filter((x) => x.id !== s.id && !x.archived).map((x) => (
          <button key={x.id} onClick={() => toggle(x.id)} className={cn("rounded-md border px-2 py-0.5", to.includes(x.id) ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>{to.includes(x.id) && <span className="num mr-1 text-accent">{to.indexOf(x.id) + 1}</span>}{x.label}</button>
        ))}</div>
      </div>
      <div className="grid gap-1.5">
        <span className="text-mute">Optional next steps on entering this state (a step with days gets a due date)</span>
        <ul className="grid gap-1">{steps.map((st, i) => (
          <li key={st.id + i} className="flex flex-wrap items-center gap-1.5">
            <input aria-label="Step" className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2 text-[12.5px] outline-none focus:border-accent/60" value={st.label} onChange={(e) => patch({ steps: steps.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) })} />
            <select aria-label="Kind" className={sel} value={st.kind} onChange={(e) => patch({ steps: steps.map((x, k) => (k === i ? { ...x, kind: e.target.value as StepKind } : x)) })}>{KINDS.map((k) => <option key={k} value={k}>{k === "custom" ? "Other" : STEP_LABEL[k]}</option>)}</select>
            <label className="flex items-center gap-1 text-mute">due after<input type="number" min={0} max={90} aria-label="Days" className={num} value={st.dueAfterDays ?? ""} placeholder="–" onChange={(e) => patch({ steps: steps.map((x, k) => (k === i ? { ...x, dueAfterDays: e.target.value === "" ? undefined : Number(e.target.value) } : x)) })} />days</label>
            <button aria-label="Remove step" onClick={() => patch({ steps: steps.filter((_, k) => k !== i) })} className="rounded p-1 text-faint hover:text-bad"><X size={13} /></button>
          </li>
        ))}</ul>
        <div><Button size="sm" variant="ghost" onClick={() => patch({ steps: [...steps, { id: `st-${Date.now().toString(36)}`, label: "New step", kind: "custom", dueAfterDays: 2 }] })}><Plus size={13} />Add a step</Button></div>
      </div>
    </div>
  );
}

function Rules({ rules, states, save, reset }: { rules: RuleDef[]; states: StateDef[]; save: (r: RuleDef[]) => void; reset?: () => void }) {
  const patch = (id: string, p: Partial<RuleDef>) => save(rules.map((r) => (r.id === id ? { ...r, ...p } : r)));
  const name = (id: string) => states.find((s) => s.id === id)?.label ?? id;
  return (
    <Row title="Time rules" sub="Rules that move jobs or add steps for you. “Do it” moves the job on its own (you can undo it in the job's history); “Suggest” asks first. Your own moves always win.">
      <ul className="grid gap-1">
        {rules.map((r) => (
          <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-line bg-panel2 px-3 py-2">
            <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
              <input type="checkbox" checked={r.enabled} onChange={(e) => patch(r.id, { enabled: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
              <span className="min-w-0 text-[13px]">{r.label}{"idleDays" in r.when && <span className="block text-[11.5px] text-faint">In: {r.when.in.map(name).join(", ")}</span>}</span>
            </label>
            {"idleDays" in r.when && <label className="flex items-center gap-1 text-[12.5px] text-mute">after<input type="number" min={1} max={120} aria-label="Quiet days" className={num} value={r.when.idleDays} onChange={(e) => patch(r.id, { when: { ...(r.when as { idleDays: number; in: string[] }), idleDays: Number(e.target.value) || 1 } })} />quiet days</label>}
            {r.then.moveTo && <Seg label={`${r.label}: mode`} value={r.mode} onChange={(mode) => patch(r.id, { mode })} options={[{ id: "auto", label: "Do it" }, { id: "suggest", label: "Suggest" }]} />}
          </li>
        ))}
      </ul>
      {reset && <div><Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={13} />Reset to defaults</Button></div>}
    </Row>
  );
}
