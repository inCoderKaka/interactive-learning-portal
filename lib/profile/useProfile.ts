"use client";
import { useEffect, useMemo, useState } from "react";
import { useStore } from "@/lib/store";
import { loadHistory, type SessionRecord } from "@/lib/interview/results";
import { buildModel, type ProfileModel } from "./model";
import { fromAttempts, fromInterviews, fromProgress } from "./derive";
import { initProfile, useEvents, useMarks } from "./store";

/** The whole profile model, rebuilt when any of its inputs change. */
export function useProfile(): { model: ProfileModel; ready: boolean } {
  const progress = useStore((s) => s.progress);
  const attempts = useStore((s) => s.attempts);
  const events = useEvents((s) => s.rows);
  const marks = useMarks((s) => s.rows);
  const evReady = useEvents((s) => s.ready), mkReady = useMarks((s) => s.ready);
  const ready = evReady && mkReady;
  const [interviews, setInterviews] = useState<SessionRecord[]>([]);
  useEffect(() => { initProfile(); try { setInterviews(loadHistory()); } catch { /* none */ } }, []);
  const model = useMemo(() => buildModel([...fromProgress(progress), ...fromAttempts(attempts), ...fromInterviews(interviews), ...Object.values(events)], marks, progress), [progress, attempts, interviews, events, marks]);
  return { model, ready };
}
