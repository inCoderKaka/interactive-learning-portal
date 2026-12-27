"use client";
// Everything Home and Learn's Today page are made of, worked out once. Each version (components/home/versions) only decides what comes
// first and how it is shown.
import { useMemo } from "react";
import { useShallow } from "zustand/react/shallow";
import { TOPICS, areaOf, counts, topicById } from "@/content";
import { useBriefSync } from "@/components/profile/brief";
import { useHidden } from "@/lib/focus";
import { badges, streakOf } from "@/lib/gamify";
import { inOrder, learnNeeds } from "@/lib/home/attention";
import { useHunt } from "@/lib/home/hunt";
import { campOf, cheerOf, climbOf, gainOf, coreOf, freshOf, nearlyOf, weekOf } from "@/lib/home/stats";
import { REVIEW_SESSION, useDue, useItems, useKeep, useMockLabels, usePlan } from "@/lib/hooks";
import { spotOf, spotOfDesign, spotOfProblem } from "@/lib/landscape/places";
import type { Flag, Scene } from "@/lib/landscape/store";
import { dailyStreak, deckOf, usePlay } from "@/lib/play";
import { useProfile } from "@/lib/profile/useProfile";
import { planNews } from "@/lib/plan-fit";
import { hoursOn } from "@/lib/schedule";
import { daysBetween, todayISO } from "@/lib/srs";
import { stopDone } from "@/lib/stage";
import { useStore } from "@/lib/store";
import { fmtMin } from "@/components/ui";

export function useHome() {
  const s = useStore(useShallow((s) => ({ progress: s.progress, activity: s.activity, settings: s.settings, user: s.user, settled: s.settled }))), items = useItems(), hidden = useHidden(), plan = usePlan(), labels = useMockLabels(), due = useDue(), keep = useKeep(), play = usePlay(), hunt = useHunt(), { model, mistakes } = useProfile();
  useBriefSync(model, mistakes);
  const today = todayISO(), hour = new Date().getHours(), { progress, activity, settings } = s;
  const mine = useMemo(() => items.filter((i) => settings.areas[i.area] && counts(i)), [items, settings.areas]);
  const day = plan.days.find((d) => d.date === today), log = activity[today] ?? { min: 0, xp: 0, done: 0 };

  const stops = useMemo(() => (day?.items ?? []).map((i) => { const done = stopDone(i, progress[i.id]), l = done ? undefined : labels.get(i.id); return { item: i, title: l?.title ?? i.title, href: l?.href ?? i.href, why: l?.reason, done, since: plan.since[i.id] as string | undefined }; }), [day, progress, labels, plan.since]);
  const next = stops.find((x) => !x.done), finishedToday = stops.filter((x) => x.done).length;

  const n = useMemo(() => {
    const finished = mine.filter((i) => progress[i.id]?.status === "done").length, days = Object.keys(activity).filter((d) => activity[d].min > 0 || activity[d].done > 0).sort(), hours = Math.round(Object.values(activity).reduce((a, d) => a + d.min, 0) / 60), streak = streakOf(activity, today, settings.daysPerWeek), week = weekOf(activity, today);
    const nearly = nearlyOf(mine, progress).map((x) => ({ ...x, title: topicById.get(x.chapter)?.title ?? "" })), since = days[0] ?? null, last = days.filter((d) => d < today).at(-1), climb = climbOf(mine, progress, plan, today, REVIEW_SESSION), climbed = climb.past[climb.past.length - 1].rev;
    return { finished, total: mine.length, days: days.length, hours, streak, week, nearly, since, away: last && !log.min && !log.done ? daysBetween(last, today) : 0, core: coreOf(mine, progress, today, plan.endDate), fresh: freshOf(items, progress, today), climb, climbed, camp: campOf(climb), gain: gainOf(climb), cheer: cheerOf({ streak, week, nearly, climbed, hours, since, today , once: climb.past.at(-1)?.done }) };
  }, [mine, items, progress, activity, plan, today, log.min, log.done, settings.daysPerWeek]);
  // a badge for days in a row counts the longest run; what is within reach is the run you are on
  const run = n.streak.cur, goals = useMemo(() => badges(progress, activity, items).map((b) => (/^s\d+$/.test(b.id) && !b.got ? { ...b, n: run } : b)).filter((b) => !b.got && b.n > 0).sort((a, b) => b.n / b.of - a.n / a.of).slice(0, 3), [progress, activity, items, run]);

  // a started subject that scores low, or that you've drifted away from: we go back to what already feels good
  const weak = useMemo(() => {
    const l = TOPICS.filter((t) => settings.areas[t.area] && !hidden.has(t.id) && t.tier <= 2).map((t) => { const own = mine.filter((i) => i.topic === t.id), done = own.filter((i) => progress[i.id]?.status === "done"), scores = own.map((i) => progress[i.id]?.score).filter((x): x is number => x != null); return { t, ratio: done.length / Math.max(1, own.length), avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, last: Math.max(0, ...own.map((i) => progress[i.id]?.updated ?? 0)), started: done.length > 0 }; });
    const low = l.filter((x) => x.avg !== null && x.avg < 60).sort((a, b) => a.avg! - b.avg!)[0], old = l.filter((x) => x.started && x.ratio < 1 && Date.now() - x.last > 7 * 86400000).sort((a, b) => a.last - b.last)[0], x = low ?? old; if (!x) return null;
    return { title: x.t.title, href: `/learn/${x.t.id}`, why: low ? `You average ${Math.round(x.avg!)} out of 100 there` : `Not touched for ${Math.round((Date.now() - x.last) / 86400000)} days, and ${Math.round(x.ratio * 100)}% done` };
  }, [mine, progress, settings.areas, hidden]);

  const round = play.daily[today], roundStreak = dailyStreak(play.daily, today), slip = mistakes.find((m) => m.status.state === "common" && m.origin !== "guessed" && m.sig?.lesson);
  const changed = useMemo(() => s.settled && settings.planSeen !== today && !!planNews(settings.trail, plan, plan.since, progress, settings, today), [s.settled, settings, plan, progress, today]);
  const learn = inOrder(learnNeeds({
    hour, streak: n.streak, due: due.length, session: REVIEW_SESSION, waited: due[0] ? daysBetween(progress[due[0].id].due!, today) : 0, retry: deckOf(play.miss, today).due.length, planOver: plan.endDate < today && plan.overflow.length + (plan.totalMin > 0 ? 1 : 0) > 0, planNews: changed,
    weak, mistake: slip ? { title: slip.title, times: slip.status.times, href: `/play/${slip.sig!.lesson}` } : null, roundDone: !!round, roundStreak, unsaved: s.user ? 0 : n.finished, keep: keep.today.length,
  })), needs = inOrder([...hunt.needs, ...learn]);

  const flags = useMemo<Flag[]>(() => stops.flatMap(({ item: it, done, href }, i): Flag[] => { const sp = it.kind === "topic" ? spotOf(it.id.slice(2)) : it.kind === "problem" ? spotOfProblem(it.id) : it.kind === "design" ? spotOfDesign(it.id) : null, on = it === next?.item; return sp ? [{ key: it.id, trail: sp.trail, t: sp.t, label: it.title.length > 32 ? it.title.slice(0, 30).trimEnd() + "…" : it.title, sub: `${areaOf(it.area).short}, ${fmtMin(it.est)}`, state: done ? "done" : on ? "next" : "todo", here: on, href, pri: on ? 20 : 10 - i }] : []; }), [stops, next]);
  // where Learn's Today page stands: at the next stop
  const lead = flags.find((f) => f.here), scene: Scene = lead ? { kind: "trail", trail: lead.trail, t: lead.t, span: 0.12, on: "learn" } : { kind: "whole", on: "learn" };

  const first = settings.name.trim().split(/\s+/)[0], hello = n.away >= 3 ? "Welcome back" : hour < 5 ? "Still up" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";
  return { ...n, user: s.user, settings, first, hello, hour, today, plan, day, log, target: Math.round(hoursOn(today, settings) * 60), stops, next, finishedToday, /** both places in one list */ needs, /** Learn's own */ learn, /** Career's own */ career: hunt.needs, goals, due: due.length, round, roundStreak, hunt: hunt.numbers, huntReady: hunt.ready, lead: hunt.lead, flags, scene, left: Math.max(0, daysBetween(today, plan.endDate)), mine, progress,
    /** nothing started yet: points from the landing page's question don't count */ isNew: n.finished === 0 && n.days === 0, /** too little done for numbers to mean anything */ early: n.finished < 3 && n.days < 3 };
}
export type HomeData = ReturnType<typeof useHome>;
