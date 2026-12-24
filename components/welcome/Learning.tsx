"use client";
// The two parts of the landing page that are for trying: a question from the lessons, and a plan of your own.
import { TOPICS, topicById } from "@/content";
import type { Quiz } from "@/lib/types";
import { PaceHours, PaceSays, PaceWeeks, day, usePace, type Pace } from "@/components/home/pace";
import { btnClass, cn, fmtMin } from "@/components/ui";
import { Stop } from "./bits";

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

export function Plan({ pace, setPace, onUse, guest }: { pace: Pace; setPace: (p: Pace) => void; onUse: () => void; guest: boolean }) {
  const plan = usePace(pace), hours = `${pace.hours} ${pace.hours === 1 ? "hour" : "hours"}`;
  return (
    <Stop id="plan" title="Say how long you’ve got" sub="The plan puts the most important things first and fills each day. Miss a day, and it moves the rest." wide={
      <div className="card grid max-w-[1080px] overflow-hidden lg:grid-cols-[1fr_1.15fr]">
        <div className="flex flex-col gap-7 p-6 sm:p-8">
          <PaceWeeks pace={pace} set={setPace} />
          <PaceHours pace={pace} set={setPace} />
          <PaceSays plan={plan} />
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
