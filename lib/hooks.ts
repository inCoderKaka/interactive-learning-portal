"use client";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { useStore } from "./store";
import { useHidden } from "./focus";
import { buildItems, problemById } from "@/content";
import { MAX_WEEKS, fitPlan } from "./plan-fit";
import { mockSlots } from "./schedule";
import { solvedButOpen } from "./solve";
import { leftovers, nextLog } from "./trail";
import { recommendMocks } from "./interview/core/recommender";
import { isDue, todayISO } from "./srs";
import { studyOrder } from "./known";
import { withRefreshers } from "./stage";
import { toKeep, type Keep } from "./keep";
import type { Item, Problem } from "./types";

/** Extra (video-backed) problems the learner has opened or rated: from then on they count like any other. */
function useStartedExtras(): Problem[] {
  const progress = useStore((s) => s.progress);
  const key = Object.keys(progress).filter((k) => (problemById.get(k)?.extra || problemById.get(k)?.company)).sort().join(",");
  return useMemo(() => (key ? key.split(",").map((k) => problemById.get(k)!) : []), [key]);
}

export function useItems(): Item[] {
  const custom = useStore((s) => s.custom);
  const started = useStartedExtras();
  const hidden = useHidden();
  // company focus: pages and chapters of companies out of focus leave the plan, totals and review
  return useMemo(() => {
    const all = buildItems(custom, started);
    return hidden.size ? all.filter((i) => !hidden.has(i.topic) && !(i.kind === "topic" && hidden.has(i.id.slice(2)))) : all;
  }, [custom, started, hidden]);
}

export function useProblem(id: string): Problem | undefined {
  const custom = useStore((s) => s.custom);
  // a page of the portal first; the learner's own imported problems are the ones it has no page for
  return useMemo(() => problemById.get(id) ?? custom.find((c) => c.id === id), [id, custom]);
}

const onDayTick = (f: () => void) => {
  const t = setInterval(f, 60000);
  document.addEventListener("visibilitychange", f);
  return () => { clearInterval(t); document.removeEventListener("visibilitychange", f); };
};
/** Today's date, kept right in a tab that stays open past midnight. */
export const useToday = () => useSyncExternalStore(onDayTick, () => todayISO(), () => todayISO());

/** What the plan is made of: in an order that fits what you already know, with those lessons cut down to refreshers. */
export function usePlanItems(): Item[] {
  const items = useItems(), today = useToday(), progress = useStore((s) => s.progress);
  return useMemo(() => withRefreshers(studyOrder(items, progress), progress, today), [items, progress, today]);
}

/** The study plan, with what was left over from earlier days placed first. `since`: leftover id → the day it was planned. */
export function usePlan() {
  const items = usePlanItems(), today = useToday();
  const progress = useStore((s) => s.progress);
  const settings = useStore((s) => s.settings);
  return useMemo(() => {
    const since = leftovers(settings.trail, progress, today);
    return { ...fitPlan(items, progress, settings, today, Object.keys(since)), since };
  }, [items, progress, settings, today]);
}

/** Ticks off problems that were solved but left "in progress" (see lib/solve.ts). Mounted once, in the shell. */
export function useSolvedRepair() {
  const settled = useStore((s) => s.settled), progress = useStore((s) => s.progress), attempts = useStore((s) => s.attempts);
  useEffect(() => {
    if (!settled) return;
    for (const [id, p] of Object.entries(solvedButOpen(progress, attempts))) useStore.getState().patch(id, p);
  }, [settled, progress, attempts]);
}

/** Remembers what today's plan held, so that tomorrow knows what was left over. Mounted once, in the shell. */
export function useTrailLog() {
  const plan = usePlan(), today = useToday();
  const settled = useStore((s) => s.settled), log = useStore((s) => s.settings.trail);
  useEffect(() => {
    if (!settled) return; // the account's own record may still be on its way
    const day = plan.days.find((d) => d.date === today);
    const next = nextLog(log, today, day && { rest: day.rest, ids: day.items.map((i) => i.id), end: plan.endDate, over: plan.overflow.length }, plan.since);
    if (!next || next === log) return;
    const t = setTimeout(() => useStore.getState().setSettings({ trail: next }), 1500); // a slider being dragged is not a plan yet
    return () => clearTimeout(t);
  }, [plan, today, settled, log]);
}

/** Cards in one review session; anything beyond waits for the next session, most overdue first. */
export const REVIEW_SESSION = 20;

export function useDue(): Item[] {
  const items = useItems(), today = useToday();
  const progress = useStore((s) => s.progress);
  return useMemo(() => {
    // folder overviews are never reviewed (older versions let you rate them, so some carry a due date)
    // whatever has waited longest comes first; what is about to fade is a quick check's job (useKeep)
    return items.filter((i) => !i.overview && isDue(progress[i.id], today)).sort((a, b) => (progress[a.id].due! < progress[b.id].due! ? -1 : 1));
  }, [items, progress, today]);
}

/** Revised things that are about to fade, or just did: a quick check each keeps them. Only the areas you study count, as in the climb */
export function useKeep(): Keep<Item> {
  const items = useItems(), today = useToday(), progress = useStore((s) => s.progress), areas = useStore((s) => s.settings.areas);
  return useMemo(() => toKeep(items.filter((i) => !i.overview && areas[i.area]), progress, today), [items, areas, progress, today]);
}

/** Count-up stopwatch in seconds that pauses when the tab is hidden. */
export function useStopwatch(running = true) {
  const [sec, setSec] = useState(0);
  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => {
      if (!document.hidden) setSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(t);
  }, [running]);
  return [sec, setSec] as const;
}

/** Logs time spent on a page into today's activity, one minute at a time. */
export function useTrackTime() {
  const logMinutes = useStore((s) => s.logMinutes);
  const acc = useRef(0);
  useEffect(() => {
    const t = setInterval(() => {
      if (document.hidden) return;
      acc.current += 5;
      if (acc.current >= 60) {
        acc.current -= 60;
        logMinutes(1);
      }
    }, 5000);
    return () => clearInterval(t);
  }, [logMinutes]);
}

/** Upcoming mock slots labelled with what the recommender suggests for each, in order. */
export function useMockLabels(): Map<string, { title: string; href: string; reason: string }> {
  const items = useItems();
  const progress = useStore((s) => s.progress);
  const attempts = useStore((s) => s.attempts);
  const settings = useStore((s) => s.settings);
  return useMemo(() => {
    const recs = recommendMocks({ items, progress, attempts, areas: settings.areas }, 4);
    const out = new Map<string, { title: string; href: string; reason: string }>();
    if (!recs.length) return out;
    mockSlots(MAX_WEEKS).filter((m) => progress[m.id]?.status !== "done").forEach((m, i) => {
      const r = recs[i % recs.length];
      const q = new URLSearchParams({ kind: r.kind, ...(r.pool.topics?.length ? { topics: r.pool.topics.join(",") } : {}) });
      out.set(m.id, { title: i < recs.length ? r.title : `${r.title} (repeat)`, href: `/mock?${q}`, reason: r.reason });
    });
    return out;
  }, [items, progress, attempts, settings.areas]);
}
