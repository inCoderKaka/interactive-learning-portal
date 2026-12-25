"use client";
/** Tells you when the plan had to change (a backlog, a break), asks once what matters more, and offers changes that help. */
import Link from "next/link";
import { useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { CalendarCheck2, ListChecks, Route, Undo2 } from "lucide-react";
import { usePlan, useItems, useToday } from "@/lib/hooks";
import { changes, planNews, type Change } from "@/lib/plan-fit";
import { useStore } from "@/lib/store";
import type { Settings } from "@/lib/types";
import { leftFrom } from "@/components/TodayTrail";
import { Button, cn } from "@/components/ui";

const lastDay = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long" });

/** On time, or everything? Stays on the roadmap; the notice shows it until it is answered. */
export function AimChoice({ onPick }: { onPick?: (before: Partial<Settings>) => void }) {
  const aim = useStore((s) => s.settings.aim), set = useStore((s) => s.setSettings), end = usePlan().endDate;
  const opts = [["date", CalendarCheck2, "Finish on time", aim === "all" ? "The last day stays. What doesn’t fit is left out, least important first" : `${lastDay(end)} stays the last day. What doesn’t fit is left out, least important first`], ["all", ListChecks, "Finish everything", aim === "all" ? `Nothing is left out. The last day moves when it has to: now ${lastDay(end)}` : "Nothing is left out. The last day moves when it has to"]] as const;
  return (
    <div role="group" aria-label="What matters more to you?" className="@container"><div className="grid gap-2 @md:grid-cols-2">
      {opts.map(([id, I, t, sub]) => <button key={id} aria-pressed={aim === id} onClick={() => { if (aim === id) return; onPick?.({ aim }); set({ aim: id }); }} className={cn("flex items-start gap-2.5 rounded-xl border p-3 text-left transition", aim === id ? "border-accent/60 bg-accent/10" : "border-line hover:border-line2")}>
        <I size={18} className={cn("mt-0.5 shrink-0", aim === id ? "text-accent" : "text-mute")} /><span><b className="block text-[14px] font-semibold">{t}</b><span className="block text-[13px] leading-snug text-mute">{sub}</span></span></button>)}
    </div></div>
  );
}

/** The changes that would make everything fit, one press each. */
export function PlanChanges({ away = 0, onPick }: { away?: number; onPick?: (before: Partial<Settings>, c: Change) => void }) {
  const items = useItems(), today = useToday(), plan = usePlan(), progress = useStore((s) => s.progress), settings = useStore((s) => s.settings), set = useStore((s) => s.setSettings);
  const list = useMemo(() => changes(items, progress, settings, today, Object.keys(plan.since), away), [items, progress, settings, today, plan.since, away]);
  if (!list.length) return null;
  return (
    <ul className="space-y-2">{list.map((c) => <li key={c.id}><button onClick={() => { onPick?.(Object.fromEntries(Object.keys(c.patch).map((k) => [k, settings[k as keyof Settings]])), c); set(c.patch); }} className="w-full rounded-xl border border-line p-3 text-left transition hover:border-accent/60"><b className="block text-[14px] font-semibold">{c.title}</b><span className="block text-[13px] leading-snug text-mute">{c.sub}</span></button></li>)}</ul>
  );
}

export function PlanNotice({ className }: { className?: string }) {
  const plan = usePlan(), today = useToday(), here = usePathname(), progress = useStore((s) => s.progress), settings = useStore((s) => s.settings), settled = useStore((s) => s.settled), set = useStore((s) => s.setSettings);
  const [undo, setUndo] = useState<{ before: Partial<Settings>; what: string } | null>(null), [asked] = useState(() => !settings.aim);
  const news = useMemo(() => planNews(settings.trail, plan, plan.since, progress, settings, today), [settings, plan, progress, today]);
  if (!settled || !news || settings.planSeen === today) return null;
  const { waiting: w, missed } = news;
  const title = missed >= 2 ? `Welcome back. ${missed} study days went by, so the plan has changed` : `${w} ${w === 1 ? "thing" : "things"} from ${leftFrom(news.from)}${news.mixed ? " and later" : ""} ${w === 1 ? "was" : "were"} left over`;
  const brief = here !== "/roadmap" && !asked && !!settings.aim && missed < 2; // everyday leftovers: two lines, the rest is on the plan page
  return (
    <section className={cn("card @container p-5", className)} aria-labelledby="plan-news">
      <div className="flex items-start gap-3">
        <Route size={20} className="mt-0.5 shrink-0 text-accent" />
        <div className="min-w-0 flex-1"><h2 id="plan-news" className="text-[17px] font-semibold leading-snug">{title}</h2>
          <p className="mt-1 text-[14.5px] leading-relaxed text-mute">{missed >= 2 && w > 0 && `${w} ${w === 1 ? "thing is" : "things are"} waiting. `}{news.facts.join(" ")}</p></div>
      </div>
      {(asked || !settings.aim) && <div className="mt-4"><p className="mb-2 text-[14px] font-medium">What matters more to you?</p><AimChoice onPick={(before) => setUndo({ before, what: "Your choice is saved, and the plan follows it" })} /></div>}
      {!brief && <Suggest away={news.away} onPick={(before, c) => setUndo({ before, what: `Done: ${c.title.charAt(0).toLowerCase()}${c.title.slice(1)}` })} />}
      <div className="mt-4 flex flex-wrap items-center gap-2" aria-live="polite">
        <Button size="sm" onClick={() => set({ planSeen: today })}>{undo ? "Close" : brief ? "Got it" : "Leave it like this"}</Button>
        {undo && <><span className="text-[13.5px] text-mute">{undo.what}.</span><Button size="sm" variant="ghost" onClick={() => { set(undo.before); setUndo(null); }}><Undo2 size={14} />Undo</Button></>}
        {here !== "/roadmap" && <Link href="/roadmap" className="ml-auto text-[13.5px] font-medium text-accent hover:underline">{brief ? "Change the plan" : "See the whole plan"}</Link>}
      </div>
    </section>
  );
}
function Suggest(p: { away: number; onPick: (before: Partial<Settings>, c: Change) => void }) {
  const over = usePlan().overflow.length, aim = useStore((s) => s.settings.aim);
  if (!over && aim !== "all") return null;
  return <div className="mt-4 empty:hidden"><PlanChanges {...p} /></div>;
}
