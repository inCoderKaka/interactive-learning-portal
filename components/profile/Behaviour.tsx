"use client";
// How you learn (U18) on the Learning tab, and your habits (U19) on the Habits tab.
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { useStore } from "@/lib/store";
import { liveChats, useChats } from "@/lib/chat/store";
import { confusionMap, difficulty, habits, prerequisiteGaps, retention, velocity } from "@/lib/profile/behaviour";
import { useDays, wipeUsage } from "@/lib/profile/usage";
import { useProfileConfig } from "@/lib/career/useConfig";
import type { ProfileModel } from "@/lib/profile/model";
import { Bar, Button, cn } from "@/components/ui";
import { WellbeingCard } from "./Extras";

function Card({ title, sub, children }: { title: string; sub?: string; children: React.ReactNode }) {
  return <section className="card p-5"><h2 className="display text-[17px] font-semibold">{title}</h2>{sub && <p className="mb-3 mt-0.5 text-[12.5px] text-mute">{sub}</p>}{children}</section>;
}
const none = (t: string) => <p className="text-[13px] text-faint">{t}</p>;

export function useUsageDays() {
  const rows = useDays((s) => s.rows);
  useEffect(() => { useDays.getState().init(); }, []);
  return useMemo(() => Object.values(rows), [rows]);
}

export function BehaviourCards({ model }: { model: ProfileModel }) {
  const progress = useStore((s) => s.progress);
  const attempts = useStore((s) => s.attempts);
  const notes = useStore((s) => s.notes);
  const chats = useChats((s) => s.chats);
  useEffect(() => { useChats.getState().init(); }, []);
  const days = useUsageDays();
  const ret = useMemo(() => retention(progress), [progress]);
  const vel = useMemo(() => velocity(progress), [progress]);
  const diff = useMemo(() => difficulty(attempts), [attempts]);
  const pre = useMemo(() => prerequisiteGaps(model, progress), [model, progress]);
  const conf = useMemo(() => confusionMap(liveChats(chats), notes, days), [chats, notes, days]);
  const maxW = Math.max(1, ...vel.weeks.map((w) => w.pages));
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card title="Pace" sub="Pages finished each week (last 8 weeks).">
        <div className="flex h-20 items-end gap-1.5">{vel.weeks.map((w) => <div key={w.start} title={`Week of ${w.start}: ${w.pages} pages`} className="flex-1 rounded-t bg-accent/70" style={{ height: `${Math.max(3, (w.pages / maxW) * 100)}%`, opacity: w.pages ? 1 : 0.25 }} />)}</div>
        <p className="mt-2 text-[12.5px] text-mute">About <span className="text-text">{vel.perWeek}</span> pages a week lately.{vel.timeRatio !== null && <> Pages take you <span className="text-text">{vel.timeRatio.toFixed(1)}×</span> their estimated time{vel.timeRatio > 1.5 ? ": normal while learning; plan a little extra time" : ""}.</>}</p>
      </Card>
      <Card title="What you forget fast" sub="Reviews you got wrong (“again”) per review, by chapter.">
        {ret.some((r) => r.lapses) ? <ul className="grid gap-1.5">{ret.filter((r) => r.lapses).slice(0, 5).map((r) => <li key={r.chapter} className="flex items-center gap-3 text-[13px]"><Link href={`/learn/${r.chapter}`} className="min-w-0 flex-1 truncate hover:text-accent">{r.title}</Link><div className="w-24 shrink-0"><Bar value={r.lapseRate} color="var(--color-warn)" /></div><span className="num w-24 shrink-0 text-right text-[12px] text-mute">forgot {r.lapses} of {r.reps}</span></li>)}</ul> : none(ret.length ? "Nothing forgotten in your reviews so far." : "Needs a few reviews first.")}
      </Card>
      <Card title="By difficulty" sub="Average AI score on problems.">
        <div className="grid grid-cols-3 gap-3">{diff.map((d) => <div key={d.diff} className="rounded-lg border border-line px-3 py-2"><div className="text-[12px] text-mute">{d.label}</div><div className="num display text-lg font-semibold">{d.avg ?? "—"}</div><div className="text-[11.5px] text-faint">{d.attempts} attempt{d.attempts === 1 ? "" : "s"}</div></div>)}</div>
      </Card>
      <Card title="Shaky foundations" sub="Weak topics whose prerequisites are weak or not studied yet. Fix the foundation first.">
        {pre.length ? <ul className="grid gap-2">{pre.map((g) => <li key={g.topic} className="text-[13px]"><Link href={`/learn/${g.topic}`} className="font-medium hover:text-accent">{g.title}</Link><div className="text-[12.5px] text-mute">needs {g.weakPrereqs.map((p, i) => <span key={p.id}>{i ? ", " : ""}<Link href={`/learn/${p.id}`} className="text-text hover:text-accent">{p.title}</Link> ({p.why})</span>)}</div></li>)}</ul> : none("No weak foundations found.")}
      </Card>
      <div className="md:col-span-2">
        <Card title="Where you got stuck" sub="Pages where you asked Explain or Doubt, or wrote notes, and the words you looked up most.">
          <div className="grid gap-4 md:grid-cols-2">
            {conf.pages.length ? <ul className="grid gap-1.5">{conf.pages.map((c) => <li key={c.page} className="flex items-center gap-3 text-[13px]"><Link href={c.page} className="min-w-0 flex-1 truncate hover:text-accent">{c.title}</Link><span className="text-[12px] text-mute">{[c.doubts && `${c.doubts} chat${c.doubts === 1 ? "" : "s"}`, c.notes && `${c.notes} note${c.notes === 1 ? "" : "s"}`].filter(Boolean).join(" · ")}</span></li>)}</ul> : none("No chats or notes yet.")}
            {conf.terms.length ? <div className="flex flex-wrap content-start gap-1.5">{conf.terms.map((t) => <span key={t.term} className="rounded-md border border-line px-2 py-0.5 text-[12px] text-mute">{t.term} <span className="num text-faint">{t.n}</span></span>)}</div> : none("Hover-definition lookups show here (while Usage insights is on).")}
          </div>
        </Card>
      </div>
    </div>
  );
}

const FEAT: Record<string, string> = { today: "Home", learn: "Learn", review: "Review", play: "Play", mock: "Mock", notes: "Notes", career: "Career", roadmap: "Roadmap", progress: "Progress", profile: "Profile", settings: "Settings", other: "Other" };
const hourLabel = (h: number) => `${((h + 11) % 12) + 1} ${h < 12 ? "am" : "pm"}`;

export function HabitsTab() {
  const cfg = useProfileConfig();
  const setSettings = useStore((s) => s.setSettings);
  const prefs = useStore((s) => s.settings.profile);
  const activity = useStore((s) => s.activity);
  const hoursPerDay = useStore((s) => s.settings.hoursPerDay), weekendHours = useStore((s) => s.settings.weekendHours), daysPerWeek = useStore((s) => s.settings.daysPerWeek);
  const days = useUsageDays();
  const h = useMemo(() => habits(days, activity, { hoursPerDay, weekendHours, daysPerWeek }), [days, activity, hoursPerDay, weekendHours, daysPerWeek]);
  if (!cfg.usage) return (
    <section className="card p-6">
      <h2 className="display text-[17px] font-semibold">Usage insights are off</h2>
      <p className="mt-1 text-[13px] text-mute">Ascent isn&apos;t recording how you use it, so there are no habits to show.{days.length > 0 && ` ${days.length} earlier day${days.length === 1 ? " is" : "s are"} still stored.`}</p>
      <div className="mt-3 flex gap-2"><Button size="sm" variant="primary" onClick={() => setSettings({ profile: { ...prefs, usage: true } })}>Turn on</Button>{days.length > 0 && <Button size="sm" variant="danger" onClick={() => void wipeUsage()}>Delete stored days</Button>}</div>
    </section>
  );
  const maxH = Math.max(1, ...h.hours), maxWd = Math.max(1, ...h.weekday), maxA = Math.max(1, ...h.adherence.map((a) => Math.max(a.planned, a.done)));
  return (
    <div className="grid gap-5 md:grid-cols-2">
      {h.days === 0 && <p className="card p-5 text-[13px] text-mute md:col-span-2">Nothing recorded yet. Habits appear after a few days of use (daily totals only).</p>}
      <Card title="Your best hours" sub={h.bestHours.length ? `You study most around ${h.bestHours.map(hourLabel).join(", ")}.` : "Active minutes by hour of day."}>
        <div className="flex h-20 items-end gap-[2px]">{h.hours.map((m, i) => <div key={i} title={`${hourLabel(i)}: ${Math.round(m)} min`} className={cn("flex-1 rounded-t", h.bestHours.includes(i) ? "bg-accent" : "bg-accent/40")} style={{ height: `${Math.max(2, (m / maxH) * 100)}%` }} />)}</div>
        <div className="mt-1 flex justify-between text-[10.5px] text-faint"><span>12 am</span><span>6 am</span><span>12 pm</span><span>6 pm</span><span>11 pm</span></div>
      </Card>
      <Card title="Week pattern" sub="Active minutes by weekday.">
        <div className="flex h-20 items-end gap-2">{h.weekday.map((m, i) => <div key={i} className="flex flex-1 flex-col items-center gap-1"><div title={`${Math.round(m)} min`} className="w-full rounded-t bg-hld/70" style={{ height: `${Math.max(3, (m / maxWd) * 64)}px` }} /><span className="text-[10.5px] text-faint">{"MTWTFSS"[i]}</span></div>)}</div>
      </Card>
      <Card title="Where your time goes" sub="Share of active time by part of Ascent.">
        {h.mix.length ? <ul className="grid gap-1.5">{h.mix.slice(0, 7).map((x) => <li key={x.feat} className="flex items-center gap-3 text-[13px]"><span className="w-20 shrink-0">{FEAT[x.feat] ?? x.feat}</span><div className="flex-1"><Bar value={x.share} /></div><span className="num w-16 text-right text-[12px] text-mute">{x.min} min</span></li>)}</ul> : none("No data yet.")}
        {h.device.phone + h.device.desktop > 0 && <p className="mt-2 text-[12px] text-faint">{Math.round((h.device.phone / (h.device.phone + h.device.desktop)) * 100)}% on a phone.</p>}
      </Card>
      <Card title="Plan vs done" sub="Minutes planned per day (your plan, spread over the week) vs minutes logged, last 14 days.">
        <div className="flex h-20 items-end gap-1">{h.adherence.map((a) => <div key={a.day} title={`${a.day}: ${a.done} of ${a.planned} min`} className="relative flex h-full flex-1 flex-col justify-end"><div className="absolute bottom-0 w-full border-t border-dashed border-faint" style={{ height: `${(a.planned / maxA) * 100}%` }} /><div className={cn("w-full rounded-t", a.done >= a.planned * 0.8 ? "bg-ok/80" : "bg-ok/40")} style={{ height: `${Math.max(2, (a.done / maxA) * 100)}%` }} /></div>)}</div>
        <p className="mt-2 text-[12px] text-faint">{h.adherence.filter((a) => a.done >= a.planned * 0.8).length} of 14 days on plan.</p>
      </Card>
      <WellbeingCard />
      {h.dropoffs.length > 0 && (
        <div className="md:col-span-2"><Card title="Pages left halfway" sub="Lessons you left before the end and haven't finished. Pick one back up.">
          <ul className="grid gap-1.5 sm:grid-cols-2">{h.dropoffs.map((d) => <li key={d.page} className="flex items-center gap-3 text-[13px]"><Link href={`/learn/${d.page}`} className="min-w-0 flex-1 truncate hover:text-accent">{d.title}</Link><span className="text-[12px] text-mute">read {Math.round(d.depth * 100)}%</span></li>)}</ul>
        </Card></div>
      )}
    </div>
  );
}
