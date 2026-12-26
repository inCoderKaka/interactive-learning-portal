"use client";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { loadHistory, type SessionRecord } from "@/lib/interview/results";
import { SIGNATURES, sigByKey, sigKey, type Signature } from "@/content/mistakes";
import { evidenceFromNotes } from "@/lib/notes/filed";
import { useNotes } from "@/lib/notes/store";
import { buildModel, applyMarks, type ProfileModel } from "./model";
import { fromAttempts, fromInterviews, fromProgress } from "./derive";
import { mistakesFromAttempts, mistakesFromEvents, mistakesFromInterviews } from "./mistakes";
import { classify, type MistakeStatus } from "./classify";
import { useProfileConfig } from "@/lib/career/useConfig";
import { initProfile, useEvents, useMarks } from "./store";
import type { Evidence, Origin } from "./types";

const sigKeys = new Map(SIGNATURES.map((s) => [s.id, sigKey(s)]));

export interface MistakeRow { key: string; sig: Signature | null; title: string; status: MistakeStatus; ev: Evidence[]; origin: Origin; hidden: boolean }

/** The whole profile model, rebuilt when any of its inputs change. */
export function useProfile(): { model: ProfileModel; mistakes: MistakeRow[]; ready: boolean; interviews: SessionRecord[] } {
  const progress = useStore((s) => s.progress);
  const attempts = useStore((s) => s.attempts);
  const events = useEvents((s) => s.rows);
  const marks = useMarks((s) => s.rows);
  const evReady = useEvents((s) => s.ready), mkReady = useMarks((s) => s.ready);
  const ready = evReady && mkReady;
  const cfg = useProfileConfig();
  const [interviews, setInterviews] = useState<SessionRecord[]>([]);
  useEffect(() => { initProfile(); try { setInterviews(loadHistory()); } catch { /* none */ } }, []);
  const notes = useNotes((s) => s.notes);
  const stored = useMemo(() => Object.values(events), [events]);
  const model = useMemo(() => buildModel([...fromProgress(progress), ...fromAttempts(attempts), ...fromInterviews(interviews), ...stored.filter((e) => e.facet.startsWith("skill:"))], marks, progress), [progress, attempts, interviews, stored, marks]);

  const mistakes = useMemo(() => {
    const aiMapped = new Set(stored.filter((e) => e.facet === "mistake:_mapped").map((e) => e.ref!));
    const all = applyMarks([
      ...stored.filter((e) => e.facet.startsWith("mistake:") && e.facet !== "mistake:_mapped"),
      ...mistakesFromEvents(stored),
      ...mistakesFromAttempts(attempts, aiMapped),
      ...mistakesFromInterviews(interviews),
      ...evidenceFromNotes(Object.values(notes), (id) => sigKeys.get(id)),
    ], marks);
    const by = new Map<string, Evidence[]>();
    for (const e of all) { const l = by.get(e.facet); if (l) l.push(e); else by.set(e.facet, [e]); }
    const now = Date.now();
    return [...by].map(([key, ev]) => {
      ev.sort((a, b) => b.at - a.at);
      const sig = sigByKey.get(key) ?? null;
      const origin: Origin = marks[key]?.confirmed ? "stated" : ev.some((e) => e.origin !== "guessed") ? "observed" : "guessed";
      const title = sig?.name ?? key.replace(/^mistake:other\./, "").replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
      return { key, sig, title, status: classify(ev, cfg.mistakeRule, now), ev, origin, hidden: !!marks[key]?.hidden } as MistakeRow;
    }).filter((m) => !marks[m.key]?.rejected && m.status.times > 0)
      .sort((a, b) => b.status.faded - a.status.faded || b.status.last - a.status.last);
  }, [stored, attempts, interviews, notes, marks, cfg.mistakeRule]);

  return { model, mistakes, ready, interviews };
}

/** Keys of your confirmed or observed common mistakes (for ordering practice). */
export function useCommonMistakes(): Set<string> {
  const { mistakes } = useProfile();
  return useMemo(() => new Set(mistakes.filter((m) => m.status.state === "common" && m.origin !== "guessed").map((m) => m.key)), [mistakes]);
}
