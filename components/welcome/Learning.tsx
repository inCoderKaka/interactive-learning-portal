"use client";
// The first mountain: a question to answer, the five sides, an algorithm to run, a plan, and a taste of an interview.
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight } from "lucide-react";
import { AREAS, ITEMS, TOPICS, topicById } from "@/content";
import { STEPS, PAGE_COUNT, SIDE_NAME } from "@/lib/landscape/places";
import { buildPlan } from "@/lib/schedule";
import { defaultSettings } from "@/lib/store";
import { todayISO } from "@/lib/srs";
import type { Area, Quiz } from "@/lib/types";
import { btnClass, cn, fmtMin } from "@/components/ui";
import { More, Stop } from "./bits";

const Player = dynamic(() => import("@/components/viz/Player"), { ssr: false, loading: () => <div className="card grid h-[480px] place-items-center text-[14.5px] text-mute">Loading the example…</div> });

// ---- one real question from each of three subjects, found by its first words so it stays the one in the lessons ----
const find = (start: string): { q: Quiz; topic: string } => { for (const t of TOPICS) { const q = t.quiz.find((x) => x.q.startsWith(start)); if (q) return { q, topic: t.id }; } return { q: TOPICS[0].quiz[0], topic: TOPICS[0].id }; };
export const ASKED = [{ id: "ai", name: "AI", ...find("Why can LLMs struggle to count letters") }, { id: "hld", name: "System design", ...find("Limit: 100/min with fixed windows") }, { id: "dsa", name: "Coding", ...find("A loop pushes each element onto a stack") }];
export type Picks = Record<string, number>;

export function Question({ at, setAt, picks, onPick, onGo }: { at: number; setAt: (i: number) => void; picks: Picks; onPick: (id: string, i: number, right: boolean) => void; onGo: (href: string) => void }) {
  const { id, q, topic } = ASKED[at], pick = picks[id], done = pick !== undefined, right = pick === q.answer, t = topicById.get(topic)!;
  return (
    <Stop id="try" title="Try one question" sub="These come straight from the lessons. Pick a subject and take your best guess.">
      <div className="card p-5 sm:p-6">
        <div role="group" aria-label="Subject" className="-mx-1 flex gap-1 overflow-x-auto [scrollbar-width:none]">{ASKED.map((a, i) => <button key={a.id} aria-pressed={i === at} onClick={() => setAt(i)} className="wl-tab">{a.name}</button>)}</div>
        <h3 className="mt-4 text-[19px] font-semibold leading-[27px]">{q.q}</h3>
        <div className="mt-4 grid gap-2">{q.options.map((o, i) => <button key={o} disabled={done} data-is={!done ? undefined : i === q.answer ? "right" : i === pick ? "wrong" : "off"} onClick={() => onPick(id, i, i === q.answer)} className="wl-opt">{o}{done && i === q.answer && <span className="sr-only"> (the right answer)</span>}</button>)}</div>
        <div aria-live="polite">{done && (
          <div className="mt-5 animate-rise">
            <p className="text-[16px] leading-[25px]"><b className={cn("font-semibold", right ? "text-ok" : "text-bad")}>{right ? "That’s right." : "Not this one."}</b> {q.why}</p>
            <p className="mt-3 text-[15px] leading-[23px] text-mute">Your flag is on the mountain, where this lesson is. {right && "The points are saved in this browser."}</p>
            <div className="mt-4 flex flex-wrap gap-2"><button onClick={() => onGo(`/learn/${topic}`)} className={btnClass("primary")}>Open the lesson</button>{Object.keys(picks).length < ASKED.length && <button onClick={() => setAt(ASKED.findIndex((a) => picks[a.id] === undefined))} className={btnClass()}>Try another subject</button>}</div>
            <p className="sr-only">The lesson is {t.title}.</p>
          </div>
        )}</div>
      </div>
    </Stop>
  );
}

const ABOUT: Record<Area, string> = {
  dsa: "The coding rounds: how to spot the pattern behind a problem, and why it works.",
  hld: "Big systems on a whiteboard: how to size them, split them up and keep them running.",
  lld: "Classes, interfaces and code that other people can change without fear.",
  craft: "Telling your stories well, thinking out loud, and what companies look for.",
  ai: "How language models work, and how to build products on them.",
};
export function Sides({ at, setAt, onGo }: { at: Area; setAt: (a: Area) => void; onGo: (href: string) => void }) {
  return (
    <Stop id="sides" title={`Five sides, ${PAGE_COUNT} lessons`} sub="Each subject is a side of the mountain, and each lesson has its place on the trail. Pick a side to fly there.">
      <div className="card overflow-hidden">
        {AREAS.map((a) => { const on = a.id === at, l = STEPS[a.id]; return (
          <div key={a.id}>
            <button aria-expanded={on} onClick={() => setAt(a.id)} className="wl-row"><i className="h-3 w-3 flex-none rounded-full" style={{ background: a.color }} /><span className="flex-1 text-[17px] font-semibold">{SIDE_NAME[a.id]}</span><span className="num flex-none text-[15px] text-mute">{l.length} lessons</span></button>
            <More open={on}><div className="border-b border-line px-5 pb-5 pt-4"><p className="text-[15.5px] leading-[24px]">{ABOUT[a.id]}</p><p className="mt-2 text-[15px] leading-[23px] text-mute">It starts with “{l[0].title}”.</p><button onClick={() => onGo(`/learn/${l[0].id}`)} className={btnClass("soft", "md", "mt-4")}>Open the first lesson</button></div></More>
          </div>
        ); })}
      </div>
    </Stop>
  );
}

export function Run() {
  return <Stop id="run" title="Press play on the hard parts" sub="Algorithms run in front of you, one step at a time. Before the clever step, you get to guess what happens next." wide={<div className="max-w-[1000px]"><Player id="floyd-cycle" /></div>} />;
}

// ---- the plan ----
export interface Pace { weeks: number; hours: number }
const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", o);
/** the plan the app would make for someone starting today. Dates depend on the visitor's clock, so only once the page is running */
export function usePace(p: Pace) {
  const [today, setToday] = useState<string | null>(null); useEffect(() => setToday(todayISO()), []);
  return useMemo(() => {
    if (!today) return null;
    const plan = buildPlan(ITEMS, {}, { ...defaultSettings(), startDate: today, weeks: p.weeks, hoursPerDay: p.hours }, today), all = plan.days.flatMap((d) => d.items), n = (k: string[]) => all.filter((i) => k.includes(i.kind)).length;
    const core = ITEMS.filter((i) => !i.optional && i.tier === 1), inPlan = new Set(all.map((i) => i.id));
    return { end: day(plan.endDate, { day: "numeric", month: "long", year: "numeric" }), week: plan.days.slice(0, 5), lessons: n(["topic"]), practice: n(["problem", "design", "checkpoint"]), mocks: n(["mock"]), core: core.filter((i) => inPlan.has(i.id)).length / core.length };
  }, [today, p.weeks, p.hours]);
}
export function Plan({ pace, setPace, onUse, guest }: { pace: Pace; setPace: (p: Pace) => void; onUse: () => void; guest: boolean }) {
  const plan = usePace(pace), hours = `${pace.hours} ${pace.hours === 1 ? "hour" : "hours"}`;
  return (
    <Stop id="plan" title="Say how long you’ve got" sub="The plan puts the most important things first and fills each day. Miss a day, and it moves the rest." wide={
      <div className="card grid max-w-[1080px] overflow-hidden lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-7 p-6 sm:p-8">
          <label className="block"><span className="flex items-baseline justify-between"><span className="text-[16px] font-medium">Weeks until you’re ready</span><b className="num text-[24px] font-semibold">{pace.weeks}</b></span><input type="range" min={2} max={24} value={pace.weeks} onChange={(e) => setPace({ ...pace, weeks: +e.target.value })} className="mt-3 h-6 w-full" /></label>
          <label className="block"><span className="flex items-baseline justify-between"><span className="text-[16px] font-medium">Hours a day</span><b className="num text-[24px] font-semibold">{pace.hours}</b></span><input type="range" min={0.5} max={8} step={0.5} value={pace.hours} onChange={(e) => setPace({ ...pace, hours: +e.target.value })} className="mt-3 h-6 w-full" /></label>
          <div className="min-h-[104px] text-[16.5px] leading-[26px]">{plan && <p>By <b className="font-semibold">{plan.end}</b> you’d have worked through <b className="num font-semibold">{plan.lessons}</b> lessons and <b className="num font-semibold">{plan.practice}</b> exercises, and sat <b className="num font-semibold">{plan.mocks}</b> mock interviews. That covers <b className="num font-semibold">{Math.round(plan.core * 100)}%</b> of the must-know material.</p>}</div>
          {guest && <div className="mt-auto"><button onClick={onUse} className={btnClass("primary")}>Start this plan</button></div>}
        </div>
        <div className="border-t border-line bg-panel2/60 p-6 sm:p-8 lg:border-l lg:border-t-0">
          <h3 className="text-[16px] font-semibold">Your first days, at {hours} a day</h3>
          <ol className="mt-4 min-h-[330px] divide-y divide-line">{plan?.week.map((d, i) => <li key={d.date} className="grid grid-cols-[88px_1fr] gap-3 py-3"><span className="text-[15px] font-medium text-mute">{i === 0 ? "Today" : i === 1 ? "Tomorrow" : day(d.date, { weekday: "long" })}</span><span className="min-w-0 text-[15.5px] leading-[23px]"><span className="block truncate">{d.items[0]?.title ?? "Reviews only"}</span><span className="text-[14.5px] text-mute">{d.items.length > 1 ? `and ${d.items.length - 1} more, ` : ""}{fmtMin(d.minutes)}</span></span></li>)}</ol>
        </div>
      </div>
    } />
  );
}

// ---- the interview: a scripted example, and labelled as one ----
const TALK: { say: string; back: string; note: string }[] = [
  { say: "“I’d start with the database tables.”", back: "“Before the tables: how many new links a day, and how often is each one opened?”", note: "Jumped to storage before asking what the system has to do. The interviewer had to pull it back." },
  { say: "“How many links a day? And how often is each one opened?”", back: "“Say 100 million new links a month, each opened a hundred times. What does that tell you?”", note: "Asked about size first. Every choice after this has something to stand on." },
  { say: "“I’d put a cache in front of it.”", back: "“What would you keep in it? And how do you know that reading is the slow part?”", note: "A good idea, but offered before there was a reason for it. Say the reason first." },
];
export function Talk({ onGo }: { onGo: (href: string) => void }) {
  const [pick, setPick] = useState<number | null>(null);
  return (
    <Stop id="talk" title="Say it out loud before it counts" sub="The mock interviewer asks, listens and pushes back. Then it scores the round and tells you what worked and what didn’t.">
      <div className="card p-5 sm:p-6">
        <p className="text-[14.5px] text-mute">A short example, written for this page</p>
        <p className="mt-3 text-[18px] font-medium leading-[27px]">“Design a service that makes long links short. Where do you start?”</p>
        <div className="mt-4 grid gap-2" role="group" aria-label="Your reply">{TALK.map((t, i) => <button key={t.say} aria-pressed={pick === i} onClick={() => setPick(i)} className={cn("wl-opt", pick === i && "!border-accent")}>{t.say}</button>)}</div>
        <div aria-live="polite" className="min-h-[164px] pt-5">{pick === null ? <p className="text-[15.5px] text-mute">Choose a reply to hear the answer.</p> : <div key={pick} className="animate-rise"><p className="text-[17px] leading-[26px]">{TALK[pick].back}</p><p className="mt-3 text-[15.5px] leading-[24px] text-mute"><b className="font-semibold text-text">In your notes afterwards:</b> {TALK[pick].note}</p></div>}</div>
        <p className="border-t border-line pt-4 text-[15px] leading-[23px] text-mute">The real one answers what you actually say, by voice or in writing. It runs on an AI key of your own. <Link href="/mock" onClick={(e) => { e.preventDefault(); onGo("/mock"); }} className="inline-flex items-center gap-1 font-medium text-accent hover:underline">See the interview room<ArrowRight size={14} /></Link></p>
      </div>
    </Stop>
  );
}
