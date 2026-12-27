"use client";
// Two pictures of the time put in: everything finished since the first day, drawn as a ridge with the plan's way ahead
// dotted in front of it, and a calendar of the days.
import Link from "next/link";
import { useMemo, useState } from "react";
import type { HomeData } from "./useHome";
import { Panel, dayName, s } from "./parts";
import { calendarOf } from "@/lib/home/stats";
import { useStore } from "@/lib/store";
import { daysBetween } from "@/lib/srs";
import { pct } from "@/lib/stage";
import { cn, fmtMin } from "@/components/ui";

const W = 1000, H = 270;
/** Everything the plan leads to is the top of it. The strong line is what you've completed and revised, the light one what you've
 *  completed: the ground between them only needs a revision. */
export function Ridge({ h }: { h: HomeData }) {
  const { past, ahead } = h.climb, all = useMemo(() => [...past, ...ahead.slice(1)], [past, ahead]), from = all[0].date, span = Math.max(1, daysBetween(from, all[all.length - 1].date)), now = past[past.length - 1], end = all[all.length - 1], top = Math.max(0.02, end.done, end.rev) * 1.24, [at, setAt] = useState<number | null>(null);
  const x = (d: string) => daysBetween(from, d) / span, y = (n: number) => 1 - n / top, line = (l: typeof past, k: "rev" | "done") => l.map((p, i) => `${i ? "L" : "M"}${(x(p.date) * W).toFixed(1)} ${(y(p[k]) * H).toFixed(1)}`).join(""), nx = x(now.date), on = at === null ? null : all[at];
  const near = (px: number) => { let b = 0; all.forEach((p, i) => { if (Math.abs(x(p.date) - px) < Math.abs(x(all[b].date) - px)) b = i; }); return b; };
  const months = useMemo(() => all.filter((p, i) => i > 0 && p.date.slice(8) === "01"), [all]), step = Math.ceil(months.length / 6) || 1, isAhead = on && on.date > now.date, side = nx > 0.3 ? { right: `calc(${(1 - nx) * 100}% + 4px)`, textAlign: "right" as const, maxWidth: `calc(${nx * 100}% - 4px)`, whiteSpace: "normal" as const } : { left: `${nx * 100}%` };
  const gap = now.done - now.rev > 0.005, apart = (now.done - now.rev) / top > 0.24, c = h.camp;
  return (
    <Panel id="ridge" title="Your climb" aside={<Link href="/roadmap">See the plan</Link>}>
      <div className="hm-climb" role="img" tabIndex={0} aria-label={`${pct(now.rev)} of your climb completed and revised${gap ? `, ${pct(now.done)} completed` : ""}. The plan reaches ${pct(end.rev)} by ${dayName(end.date)}.`}
        onPointerMove={(e) => { const r = e.currentTarget.getBoundingClientRect(); setAt(near((e.clientX - r.left) / r.width)); }} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
        onKeyDown={(e) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); setAt((i) => Math.max(0, Math.min(all.length - 1, (i ?? past.length - 1) + d))); }}>
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" aria-hidden>
          <path d={`M0 ${H - 0.5}H${W}`} stroke="var(--color-line)" vectorEffect="non-scaling-stroke" />
          {gap && <><path d={`${line(past, "done")}L${nx * W} ${H}L0 ${H}Z`} fill="var(--color-accent)" opacity=".09" /><path d={line(past, "done")} fill="none" stroke="var(--color-accent)" strokeWidth="2" opacity=".42" strokeLinejoin="round" vectorEffect="non-scaling-stroke" /></>}
          <path d={`${line(past, "rev")}L${nx * W} ${H}L0 ${H}Z`} fill="var(--color-accent)" opacity=".22" />
          <path d={line(ahead, "rev")} fill="none" stroke="var(--color-mute)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          <path d={line(past, "rev")} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <span className="dot" style={{ left: `${nx * 100}%`, top: `${y(now.rev) * 100}%` }} />
        {!on && <span className="tag" style={{ ...side, top: `${y(now.rev) * 100}%`, transform: "translateY(calc(-100% - 18px))" }}><b>{pct(now.rev)} completed and revised</b>Today</span>}
        {!on && gap && apart && <span className="tag" style={{ ...side, top: `${y(now.done) * 100}%`, transform: "translateY(calc(-100% - 10px))" }}>{pct(now.done)} completed</span>}
        {!on && nx < 0.72 && end.rev > now.rev && <span className="tag" style={{ right: 0, top: `${y(end.rev) * 100}%`, transform: "translateY(-46px)", textAlign: "right" }}><b>{pct(end.rev)} by {dayName(end.date)}</b>Where the plan leads</span>}
        {on && <><span className="rule" style={{ left: `${x(on.date) * 100}%` }} /><span className="tip" style={x(on.date) > 0.7 ? { right: `calc(${(1 - x(on.date)) * 100}% + 10px)` } : { left: `calc(${x(on.date) * 100}% + 10px)` }}><b>{pct(on.rev)} {isAhead ? "planned" : "completed and revised"}</b>{!isAhead && on.done - on.rev > 0.005 && <><br />{pct(on.done)} completed</>}<br />{dayName(on.date, { weekday: "short", day: "numeric", month: "long" })}</span></>}
      </div>
      <div className="hm-axis" aria-hidden><span style={{ left: 0 }}>{dayName(from, { day: "numeric", month: "short" })}</span>{months.filter((p, i) => i % step === 0 && x(p.date) > 0.17 && x(p.date) < 0.88).map((p) => <span key={p.date} style={{ left: `${x(p.date) * 100}%`, transform: "translateX(-50%)" }}>{dayName(p.date, { month: "short" })}</span>)}<span style={{ right: 0 }}>{dayName(end.date, { day: "numeric", month: "short" })}</span></div>
      <div className="hm-camp">
        <div className="hm-camps" role="img" aria-label={now.rev >= 0.9995 ? "All ten camps reached" : `Camp ${c.n} of ${c.of}, ${pct(c.share)} of the way there`}>{Array.from({ length: c.of }, (_, i) => <i key={i}><b style={{ width: `${(i + 1 < c.n || now.rev >= 0.9995 ? 1 : i + 1 === c.n ? c.share : 0) * 100}%` }} /></i>)}</div>
        <p>{now.rev >= 0.9995 ? "You’re at the top. A few quick checks a week keep you there." : <><b>{c.n === c.of ? "The summit" : `Camp ${c.n}`}</b> is next, {pct(c.share)} of the way there{c.by && c.by > h.today ? `. Your plan gets there by ${dayName(c.by, { day: "numeric", month: "long" })}` : ""}.{h.gain > 0 && ` Today added ${pct(h.gain)}.`}{gap && now.rev < now.done && " The lighter part is what you know already: a short revision counts it in."}</>}</p>
      </div>
    </Panel>
  );
}

const LEVELS = [0, 30, 55, 80, 100];
export function Calendar({ h }: { h: HomeData }) {
  const activity = useStore((x) => x.activity), weeks = useMemo(() => calendarOf(activity, h.today), [activity, h.today]), days = weeks.flat(), n = days.filter((d) => d && (d.min >= 10 || d.done > 0)).length, level = (m: number, done: number) => (m <= 0 ? (done ? 1 : 0) : Math.min(4, 1 + Math.floor((m / h.target) * 3)));
  return (
    <Panel id="days" title="Your days" aside={<span>{n} in {weeks.length} weeks</span>}>
      <div className="hm-cal" role="img" aria-label={`You studied on ${n} of the last ${days.filter(Boolean).length} days.`}>{days.map((d, i) => <i key={i} className={cn(!d && "no")} title={d ? `${dayName(d.date, { weekday: "short", day: "numeric", month: "short" })}: ${d.min ? fmtMin(d.min) : "no study time"}${d.done ? `, ${d.done} finished` : ""}` : undefined} style={d && level(d.min, d.done) ? { background: `color-mix(in srgb, var(--color-accent) ${LEVELS[level(d.min, d.done)]}%, var(--color-track))` } : undefined} />)}</div>
      <p className="flex flex-wrap items-center gap-x-2 px-6 pb-5 pt-4 text-[14.5px] text-mute max-sm:px-[18px]"><span className="flex gap-1" aria-hidden>{LEVELS.map((l) => <i key={l} className="h-3 w-3 rounded-[3px]" style={{ background: `color-mix(in srgb, var(--color-accent) ${l}%, var(--color-track))` }} />)}</span>From no study time to your {fmtMin(h.target)} a day. {h.hours} hour{s(h.hours)} in all.</p>
    </Panel>
  );
}
