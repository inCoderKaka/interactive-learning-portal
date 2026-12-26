"use client";
/**
 * Today's trail inside an item page: where you are in today's plan, what is done, and the next item to open, which
 * may sit in another area. Shown on any page of today's trail, and on later pages of the same browser session once
 * the trail was started (so wandering into the course's next page does not lose the way back).
 */
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, CalendarCheck2, Check, ChevronDown, Flag, MapPin, RefreshCw, Target } from "lucide-react";
import { useStore } from "@/lib/store";
import { useMockLabels, usePlan } from "@/lib/hooks";
import { todayISO } from "@/lib/srs";
import { pct, stopDone } from "@/lib/stage";
import { useClimb } from "@/lib/home/useClimb";
import { TODAY } from "@/lib/sitemap";
import { areaOf } from "@/content";
import { AreaPill, btnClass, cn, fmtMin } from "@/components/ui";
import type { Item } from "@/lib/types";

const SESSION_KEY = "ascent:trail-session";

export const kindLabel = (k: Item["kind"], refresher?: boolean) =>
  refresher ? "short refresher" : k === "topic" ? "concept lesson" : k === "mock" ? "mock interview" : k === "checkpoint" ? "interview checkpoint" : k === "design" ? "design exercise" : "problem";

export interface TrailStep { item: Item; title: string; href: string; reason?: string; done: boolean; since?: string }

/** "Wed 16 Dec": the day a leftover was first planned. */
export const leftFrom = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });

/** Today's planned items, finished ones included, in plan order. */
export function useTodayTrail() {
  const plan = usePlan();
  const progress = useStore((s) => s.progress);
  const mockLabels = useMockLabels();
  return useMemo(() => {
    const day = plan.days.find((d) => d.date === todayISO());
    const steps: TrailStep[] = (day?.items ?? []).map((it) => {
      const done = stopDone(it, progress[it.id]);
      const ml = it.kind === "mock" && !done ? mockLabels.get(it.id) : undefined;
      return { item: it, title: ml?.title ?? it.title, href: ml?.href ?? it.href, reason: ml?.reason, done, since: done ? undefined : plan.since[it.id] };
    });
    const after = plan.days.find((d) => d.date > todayISO() && d.items.length), first = after?.items.find((i) => i.kind !== "mock") ?? after?.items[0];
    return { steps, minutes: day?.minutes ?? 0, done: steps.filter((s) => s.done).length, /** what the next study day starts with */ tomorrow: first };
  }, [plan, progress, mockLabels]);
}

/** Where `current` sits on today's trail, the next open step after it (wrapping round), and whether to show at all. */
function useTrailContext(current?: string) {
  const trail = useTodayTrail();
  const idx = trail.steps.findIndex((s) => s.item.id === current);
  const [session, setSession] = useState(false);
  useEffect(() => {
    const today = todayISO();
    if (idx >= 0) sessionStorage.setItem(SESSION_KEY, today);
    setSession(sessionStorage.getItem(SESSION_KEY) === today);
  }, [idx]);
  const n = trail.steps.length;
  let next: TrailStep | undefined;
  for (let k = 1; k <= n; k++) {
    const s = trail.steps[((idx < 0 ? -1 : idx) + k + n) % n];
    if (s && !s.done && s.item.id !== current) { next = s; break; }
  }
  return { ...trail, idx, next, show: n > 0 && (idx >= 0 || session) };
}

function Segments({ steps, idx }: { steps: TrailStep[]; idx: number }) {
  return (
    <div className="flex gap-1" aria-hidden>
      {steps.map((s, i) => (
        <span key={s.item.id} className={cn("h-1.5 flex-1 rounded-full", s.done ? "bg-ok" : i === idx ? "bg-accent" : "bg-line")} />
      ))}
    </div>
  );
}

/** Compact bar for the top of an item page; opens into the whole of today's list. */
export function TrailBar({ current, className }: { current?: string; className?: string }) {
  const t = useTrailContext(current);
  const [open, setOpen] = useState(false);
  if (!t.show) return null;
  const n = t.steps.length;
  const here = t.idx >= 0;
  return (
    <div data-read-skip className={cn("card overflow-hidden", className)}>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-2.5">
        <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-3 text-left">
          <span className="eyebrow flex shrink-0 items-center gap-1.5 text-accent"><Target size={13} />Today&apos;s trail</span>
          <span className="num shrink-0 text-[12.5px] text-mute">{here ? `Step ${t.idx + 1} of ${n} · ` : ""}{t.done}/{n} done</span>
          <span className="hidden min-w-[80px] flex-1 sm:block"><Segments steps={t.steps} idx={t.idx} /></span>
          <ChevronDown size={15} className={cn("shrink-0 text-faint transition", open && "rotate-180")} />
        </button>
        {t.next ? (
          <Link href={t.next.href} title={t.next.reason} className="group flex min-w-0 max-w-full items-center gap-1.5 text-[13px] font-medium text-accent sm:max-w-[45%]">
            <span className="shrink-0 text-faint">Next:</span><span className="truncate">{t.next.title}</span><ArrowRight size={14} className="shrink-0 transition group-hover:translate-x-0.5" />
          </Link>
        ) : (
          <span className="flex items-center gap-1.5 text-[13px] font-medium text-ok"><Flag size={13} />{t.done === n ? "Done for today" : "Last one today"}</span>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ol initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="divide-y divide-line overflow-hidden border-t border-line">
            {t.steps.map((s, i) => {
              const a = areaOf(s.item.area);
              const me = i === t.idx;
              return (
                <li key={s.item.id}>
                  <Link href={s.href} title={s.reason} onClick={() => setOpen(false)} className={cn("group flex items-center gap-3 px-4 py-2.5 transition hover:bg-text/[0.035]", me && "bg-accent/[0.05]")}>
                    <span className={cn("num grid h-6 w-6 shrink-0 place-items-center rounded-full border text-[11px] font-semibold", s.done ? "border-ok bg-ok text-ink" : me ? "border-accent text-accent" : "border-line text-faint")}>{s.done ? <Check size={12} /> : i + 1}</span>
                    <span className="min-w-0 flex-1">
                      <span className={cn("block truncate text-[13.5px] font-medium", s.done && "text-mute line-through decoration-faint")}>{s.title}</span>
                      <span className="mt-0.5 flex items-center gap-1.5 text-[11.5px] text-faint"><span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />{a.short} · {kindLabel(s.item.kind, s.item.refresher)} · {fmtMin(s.item.est)}{s.since && <span className="text-accent">· left from {leftFrom(s.since)}</span>}</span>
                    </span>
                    {me ? <span className="flex shrink-0 items-center gap-1 text-[11px] font-semibold text-accent"><MapPin size={12} />You are here</span> : <ArrowRight size={14} className="shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-accent" />}
                  </Link>
                </li>
              );
            })}
            <li><Link href={TODAY.learn} className="flex items-center gap-1.5 px-4 py-2.5 text-[12.5px] text-mute hover:text-text"><CalendarCheck2 size={13} />Open Today</Link></li>
          </motion.ol>
        )}
      </AnimatePresence>
    </div>
  );
}

/** what today added to the climb */
function Gain() {
  const { gain, climbed, camp } = useClimb();
  if (gain <= 0) return null;
  return <p className="mt-3 text-[15.5px] font-medium">You climbed {pct(gain)} today, to {pct(climbed)}.{camp.n < camp.of && <span className="font-normal text-mute"> {pct(camp.share)} of the way to camp {camp.n}.</span>}</p>;
}

/** The card at the bottom of an item page: the next item on today's trail, whatever its area. */
export function TrailNext({ current, className }: { current?: string; className?: string }) {
  const t = useTrailContext(current);
  if (!t.show) return null;
  const n = t.steps.length;
  const here = t.idx >= 0 ? t.steps[t.idx] : undefined;
  const head = (
    <div className="flex items-center justify-between gap-3">
      <div className="eyebrow flex items-center gap-1.5 text-accent"><Target size={13} />{t.next ? "Up next on today's trail" : "Today's trail"}</div>
      <span className="num text-[12px] text-mute">{t.done}/{n} done</span>
    </div>
  );
  if (!t.next) {
    const finished = t.done === n;
    return (
      <section data-read-skip className={cn("card p-5", className)}>
        {head}
        <div className="mt-3"><Segments steps={t.steps} idx={t.idx} /></div>
        {finished && <Gain />}
        <p className="mt-3 text-[14px] leading-relaxed text-mute">{finished ? <>Today&apos;s trail is done. Reviews keep it from fading.{t.tomorrow && <> Your next study day starts with <b className="font-semibold text-text">{t.tomorrow.title}</b>, {fmtMin(t.tomorrow.est)}.</>}</> : here ? "This is the last item on today's trail. Rate it above to finish the day." : "Everything else on today's trail is done."}</p>
        {finished && (
          <div className="mt-3 flex flex-wrap gap-2">
            <Link href="/review" className={btnClass("primary", "sm")}><RefreshCw size={14} />Spaced review</Link>
            <Link href={TODAY.learn} className={btnClass("soft", "sm")}><CalendarCheck2 size={14} />Back to Today</Link>
          </div>
        )}
      </section>
    );
  }
  const nx = t.next;
  const a = areaOf(nx.item.area);
  const switching = here && here.item.area !== nx.item.area;
  return (
    <section data-read-skip className={cn("card relative overflow-hidden border-accent/40 p-5", className)}>
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-accent/10 blur-3xl" />
      <div className="relative">
        {head}
        <div className="mt-3"><Segments steps={t.steps} idx={t.idx} /></div>
        <Link href={nx.href} title={nx.reason} className="tile group mt-4 flex items-center gap-4 p-4">
          <span className="num grid h-9 w-9 shrink-0 place-items-center rounded-full border border-accent text-[13px] font-semibold text-accent">{t.steps.indexOf(nx) + 1}</span>
          <span className="min-w-0 flex-1">
            <span className="block truncate text-[15.5px] font-semibold">{nx.title}</span>
            <span className="mt-1 flex flex-wrap items-center gap-2 text-[12px] text-faint"><AreaPill area={nx.item.area} />{kindLabel(nx.item.kind, nx.item.refresher)} · {fmtMin(nx.item.est)}{nx.since && <span className="text-accent">· left from {leftFrom(nx.since)}</span>}{switching && <span style={{ color: a.color }}>· switches to {a.short}</span>}</span>
          </span>
          <ArrowRight size={18} className="shrink-0 text-accent transition group-hover:translate-x-1" />
        </Link>
        {here && !here.done && <p className="mt-2.5 text-[12px] text-faint">Rate this one first so it counts toward today.</p>}
      </div>
    </section>
  );
}
