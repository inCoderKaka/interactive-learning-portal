"use client";
// What the job list does when you act (req8): move a job (with XP for applying and a 10-second Undo), mark steps, and the
// time-rule runner (when Career opens and hourly while it's open; no server cron). The engines are pure modules:
// states.ts, next.ts, pace.ts.

import { useEffect } from "react";
import { create } from "zustand";
import { useStore } from "@/lib/store";
import { XP } from "@/lib/gamify";
import { careerConfig } from "../config";
import { saveJob, useApplications, type Application } from "./store";
import { applyRuleMove, currentState, evaluateRules, groupOf, move, stateDef, type Move, type MoveOpts } from "./states";
import type { MoveBy } from "./types";

// ---------------------------------------------------------------- undo toast

interface Toast { id: number; text: string; undo?: () => void }
export const useToast = create<{ t: Toast | null }>(() => ({ t: null }));
let timer: ReturnType<typeof setTimeout> | undefined;
export function toast(text: string, undo?: () => void, ms = 10_000) {
  clearTimeout(timer);
  useToast.setState({ t: { id: Date.now(), text, undo } });
  timer = setTimeout(() => useToast.setState({ t: null }), ms);
}
export const dropToast = () => { clearTimeout(timer); useToast.setState({ t: null }); };

/** Save a changed job with Undo (puts the previous version back). */
export function saveWithUndo(before: Application, after: Application, text: string) {
  saveJob(after);
  toast(text, () => saveJob(before));
}

// ---------------------------------------------------------------- moves

/** True the first time a job leaves Saved for an applied state: that's when applying earns XP. */
const firstApply = (before: Application, after: Application) => !before.appliedOn && !!after.appliedOn;

export function moveJob(j: Application, to: string, by: MoveBy = "you", o: MoveOpts & { quiet?: boolean } = {}): Application {
  const cfg = careerConfig();
  const next = move(j, to, by, cfg.states, o);
  if (next === j) return j;
  saveJob(next);
  if (firstApply(j, next)) useStore.getState().addXp(XP.apply, `Applied: ${j.company || j.role || "a job"}`);
  if (!o.quiet) {
    const label = stateDef(to, cfg.states)?.label ?? to;
    toast(`${j.company || j.role || "Job"} → ${label}`, () => {
      saveJob(j);
      if (firstApply(j, next)) useStore.getState().addXp(-XP.apply);
    });
  }
  return next;
}

/** Log "I've applied" with what was sent (the Apply kit, quick add, the extension). */
export function logApplied(j: Application, patch: Partial<Application>, by: MoveBy = "you"): Application {
  const cfg = careerConfig();
  const base = { ...j, ...patch };
  const cur = currentState(base, cfg.states);
  const applied = cfg.states.find((s) => s.group === "open" && !s.archived)?.id ?? "applied";
  const next = groupOf(cur, cfg.states) === "saved" ? move(base, applied, by, cfg.states) : base;
  saveJob(next);
  if (firstApply(j, next)) useStore.getState().addXp(XP.apply, `Applied: ${j.company || j.role || "a job"}`);
  return next;
}

// ---------------------------------------------------------------- the rule runner

/** Make every automatic move the rules call for now; returns how many jobs moved. */
export function runRules(now = Date.now()): number {
  const A = useApplications.getState();
  if (!A.ready) return 0;
  const cfg = careerConfig();
  const out: Application[] = [];
  for (const j of Object.values(A.rows)) {
    if (j.deleted) continue;
    let cur = j;
    // a chain (Applied → Interviewing on a date) settles within a couple of passes
    for (let i = 0; i < 3; i++) {
      const r = evaluateRules(cur, cfg.rules, cfg.states, now);
      if (!r.auto.length) break;
      cur = applyRuleMove(cur, r.auto[0], cfg.states, now);
    }
    if (cur !== j) out.push({ ...cur, updated: now });
  }
  if (out.length) A.write(out);
  return out.length;
}

/** Suggested moves waiting for you (e.g. "21 quiet days: mark it No reply?"). */
export function suggestedMoves(rows: Record<string, Application>, now = Date.now()): { job: Application; move: Move }[] {
  const cfg = careerConfig();
  return Object.values(rows).filter((j) => !j.deleted).flatMap((job) => evaluateRules(job, cfg.rules, cfg.states, now).suggest.map((m) => ({ job, move: m })));
}

/** Run the rules when the jobs load and every hour while the page is open. */
export function useRuleRunner() {
  const ready = useApplications((s) => s.ready);
  const rulesKey = useStore((s) => JSON.stringify(s.settings.career?.rules ?? null));
  useEffect(() => {
    if (!ready) return;
    runRules();
    const t = setInterval(() => runRules(), 3_600_000);
    return () => clearInterval(t);
  }, [ready, rulesKey]);
}
