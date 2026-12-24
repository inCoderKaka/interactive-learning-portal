"use client";
// Home for someone who has gone in: what's next on both mountains. The opening says hello and names one next thing; below
// it, today's stops and the job hunt, then what keeps it going (reviews, the daily round, the last two weeks).
import dynamic from "next/dynamic";
import { useStage, type Flag } from "@/lib/landscape/store";
import { spotOf, spotOfDesign, spotOfProblem } from "@/lib/landscape/places";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { ArrowRight, Brain, CalendarClock, Check, Compass, EyeOff, Gamepad2, Play, RefreshCw, Sparkles } from "lucide-react";
import { dailyStreak, usePlay } from "@/lib/play";
import { useStore } from "@/lib/store";
import { REVIEW_SESSION, useDue, useItems, usePlan, useMockLabels } from "@/lib/hooks";
import { addDays, daysBetween, todayISO } from "@/lib/srs";
import { AREAS, TOPICS, areaOf, counts } from "@/content";
import { useHidden } from "@/lib/focus";
import { aiReady } from "@/lib/ai";
import { XP } from "@/lib/gamify";
import { AreaPill, Bar, Pill, cn, fmtMin, PageHead, btnClass } from "@/components/ui";
import type { Quiz } from "@/lib/types";
import { Warmup } from "@/components/play/Warmup";
import { kindLabel } from "@/components/TodayTrail";
import { ProfileTodayLine } from "@/components/profile/TodayFocus";

// Learn doesn't carry the career code: the card brings it along when it's drawn
const HuntCard = dynamic(() => import("./HuntCard"), { ssr: false, loading: () => <div className="card h-[230px]" /> });

function WarmUp() {
  const progress = useStore((s) => s.progress);
  const addXp = useStore((s) => s.addXp);
  const [seed] = useState(() => Math.random());
  const [pick, setPick] = useState<number | null>(null);
  const q = useMemo(() => {
    const done = TOPICS.filter((t) => progress[`t-${t.id}`]?.status === "done" && t.quiz.length);
    const pool = (done.length ? done : TOPICS.slice(0, 3)).flatMap((t) => t.quiz.map((quiz) => ({ quiz, t })));
    return pool[Math.floor(seed * pool.length)] as { quiz: Quiz; t: (typeof TOPICS)[number] };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [seed]);
  const blind = useStore((s) => s.settings.blind);
  return (
    <div className="card p-5">
      <div className="flex items-center justify-between"><div className="eyebrow flex items-center gap-1.5"><Brain size={13} />60-second warm-up</div>{!blind && <span className="text-[11.5px] text-faint">{q.t.title}</span>}</div>
      <p className="mt-3 text-[15px] font-medium leading-snug">{q.quiz.q}</p>
      <div className="mt-3 grid gap-2">
        {q.quiz.options.map((o, i) => {
          const state = pick === null ? "idle" : i === q.quiz.answer ? "right" : i === pick ? "wrong" : "off";
          return (
            <button key={i} disabled={pick !== null} onClick={() => { setPick(i); if (i === q.quiz.answer) addXp(XP.quiz, "Warm-up"); }}
              className={cn("rounded-xl border px-3.5 py-2.5 text-left text-[13.5px] transition", state === "idle" && "border-line bg-panel2 hover:border-line2", state === "right" && "border-ok/60 bg-ok/10 text-ok", state === "wrong" && "border-bad/60 bg-bad/10 text-bad", state === "off" && "border-line opacity-50")}>{o}</button>
          );
        })}
      </div>
      {pick !== null && <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="mt-3 text-[13px] leading-relaxed text-mute">{q.quiz.why}</motion.p>}
    </div>
  );
}

/** The daily quick-play round: a pull back every day, with its streak. */
function DailyPlay() {
  const play = usePlay();
  const today = todayISO();
  const done = play.daily[today];
  const streak = dailyStreak(play.daily, today);
  return (
    <Link href="/play" className={cn("card card-hover group relative block overflow-clip p-5", !done && "border-accent/40")}>
      <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-accent/10 blur-3xl transition group-hover:bg-accent/20" />
      <div className="relative flex items-center justify-between">
        <div className="eyebrow flex items-center gap-1.5 text-accent"><Gamepad2 size={13} />Daily round</div>
        {streak > 0 && <span className="num inline-flex items-center gap-1 rounded-full bg-lld/10 px-2 py-0.5 text-[11.5px] font-semibold text-lld"><Gamepad2 size={12} />{streak}-day round streak</span>}
      </div>
      <div className="display relative mt-2 text-xl font-semibold">{done ? `${done.score}/${done.total} today. Nice.` : "7 quick challenges, 2 minutes"}</div>
      <p className="relative mt-1 text-[13px] leading-relaxed text-mute">{done ? "New round at midnight. Fancy a 60-second lightning round meanwhile?" : "True or false, spot the bug, put it in order, estimate. Keep your round streak alive."}</p>
      <div className="relative mt-3 inline-flex items-center gap-1.5 text-[13px] font-semibold text-accent">{done ? <>Open the arcade<ArrowRight size={14} className="transition group-hover:translate-x-1" /></> : <><Play size={13} fill="currentColor" />Play now</>}</div>
    </Link>
  );
}

/** today's leaf of a tear-off calendar, for the Paper desk look (hidden in the others) */
function TearOff() {
  const d = new Date(), t = (o: Intl.DateTimeFormatOptions) => d.toLocaleDateString("en-GB", o);
  return <div className="tearoff" aria-hidden><small>{t({ month: "long" })}</small><b>{d.getDate()}</b><small>{t({ weekday: "long" })}</small></div>;
}

export default function Today() {
  const s = useStore();
  const items = useItems();
  const hidden = useHidden();
  const plan = usePlan();
  const mockLabels = useMockLabels();
  const due = useDue();
  const today = todayISO();
  const day = plan.days.find((d) => d.date === today);
  const log = s.activity[today] ?? { min: 0, xp: 0, done: 0 };
  const target = Math.round(s.settings.hoursPerDay * 60);
  const total = items.filter((i) => s.settings.areas[i.area] && counts(i));
  const doneCount = total.filter((i) => s.progress[i.id]?.status === "done").length;
  const left = Math.max(0, daysBetween(today, plan.endDate));
  const fresh = doneCount === 0 && !Object.values(s.activity).some((d) => d.min > 0 || d.done > 0); // points from the landing page's question don't count as a start
  const hour = new Date().getHours();
  const hello = hour < 5 ? "Burning the midnight oil" : hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening";

  // neglected topic: started area, least recent activity. Counteracts the pull toward favourite topics.
  const neglected = useMemo(() => {
    const scored = TOPICS.filter((t) => s.settings.areas[t.area] && !hidden.has(t.id) && t.tier <= 2).map((t) => {
      const its = items.filter((i) => i.topic === t.id && counts(i));
      const d = its.filter((i) => s.progress[i.id]?.status === "done");
      const scores = its.map((i) => s.progress[i.id]?.score).filter((x): x is number => x != null);
      const last = Math.max(0, ...its.map((i) => s.progress[i.id]?.updated ?? 0));
      return { t, ratio: d.length / Math.max(1, its.length), avg: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, last, started: d.length > 0 };
    });
    const weak = scored.filter((x) => x.avg !== null && x.avg < 60).sort((a, b) => a.avg! - b.avg!)[0];
    const stale = scored.filter((x) => x.started && x.ratio < 1 && Date.now() - x.last > 5 * 86400000).sort((a, b) => a.last - b.last)[0];
    return weak ? { ...weak, why: `Your average score here (quizzes and AI reviews) is ${Math.round(weak.avg!)}.` } : stale ? { ...stale, why: `Untouched for ${Math.round((Date.now() - stale.last) / 86400000)} days and only ${Math.round(stale.ratio * 100)}% done.` } : null;
  }, [items, s.progress, s.settings.areas, hidden]);

  const queue = useMemo(() => day?.items ?? [], [day]);
  const next = queue.find((i) => s.progress[i.id]?.status !== "done");

  const flags = useMemo<Flag[]>(() => queue.flatMap((it, i): Flag[] => { const sp = it.kind === "topic" ? spotOf(it.id.slice(2)) : it.kind === "problem" ? spotOfProblem(it.id) : it.kind === "design" ? spotOfDesign(it.id) : null; return sp ? [{ key: it.id, trail: sp.trail, t: sp.t, label: it.title.length > 32 ? it.title.slice(0, 30).trimEnd() + "…" : it.title, sub: `${areaOf(it.area).short}, ${fmtMin(it.est)}`, state: s.progress[it.id]?.status === "done" ? "done" : it === next ? "next" : "todo", here: it === next, href: it.href, pri: it === next ? 20 : 10 - i }] : []; }), [queue, next, s.progress]);
  const lead = flags.find((f) => f.here);
  useStage(flags, lead ? { kind: "trail", trail: lead.trail, t: lead.t, span: 0.12 } : { kind: "whole" });
  const words = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Many"];
  const finished = queue.filter((i) => s.progress[i.id]?.status === "done").length, title = (i: typeof queue[number]) => mockLabels.get(i.id)?.title ?? i.title;
  // how long since you were last here: a gap is met with a way back in, not with what was missed
  const lastDay = Object.keys(s.activity).filter((d) => d < today && (s.activity[d].min > 0 || s.activity[d].done > 0)).sort().at(-1), away = lastDay && !log.min && !log.done ? daysBetween(lastDay, today) : 0;
  const fortnight = Array.from({ length: 14 }, (_, i) => addDays(today, i - 13)), studied = fortnight.filter((d) => (s.activity[d]?.min ?? 0) >= 10 || (s.activity[d]?.done ?? 0) > 0).length, minutes = fortnight.reduce((n, d) => n + (s.activity[d]?.min ?? 0), 0), ended = fortnight.reduce((n, d) => n + (s.activity[d]?.done ?? 0), 0);
  const opening = !queue.length ? (day?.rest ? "It’s a rest day. Your reviews are here if you feel like it." : "Nothing is planned for today. Pick anything you like, or change the plan’s dates.")
    : !next ? "That’s today’s trail done. Anything from here is extra."
    : <>{away >= 3 ? `It’s been ${away} days. The plan has already moved everything along, so just take the next stop: ` : finished ? "Next up: " : "Your first stop today: "}<b className="font-semibold">{title(next)}</b>, {next.est < 60 ? `${next.est} minutes` : fmtMin(next.est)}.</>;

  return (
    <div className="space-y-4">
      <PageHead tall={66} title={<>{away >= 3 ? "Welcome back" : hello}{s.settings.name ? <>,<br />{s.settings.name.trim().split(/\s+/)[0]}</> : ""}</>} sub={opening}
        right={<>{next && <Link href={mockLabels.get(next.id)?.href ?? next.href} className={btnClass("primary")}>{finished || log.min ? "Carry on" : "Start"}<ArrowRight size={16} /></Link>}{due.length > 0 && <Link href="/review" className={btnClass()}>Review {Math.min(REVIEW_SESSION, due.length)} card{due.length === 1 ? "" : "s"}</Link>}<span className="num px-2 text-[14.5px] text-mute">{log.min} of {target} min today</span></>}>
        <TearOff />
      </PageHead>
      <ProfileTodayLine />

      {fresh && (
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-hidden p-6">
          <div className="absolute -right-16 -top-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
          <div className="eyebrow flex items-center gap-1.5 text-accent"><Compass size={13} />Start here</div>
          <h2 className="display mt-2 text-2xl font-semibold">Three decisions, then you climb.</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-3">
            {[
              { n: "1", t: "Set your timeline", d: `Currently ${s.settings.weeks} weeks at ${s.settings.hoursPerDay} h/day. The plan re-flows whenever you change it.`, href: "/roadmap", cta: "Tune the roadmap", ok: false },
              { n: "2", t: "Connect an AI reviewer", d: "Gemini, Claude, OpenAI or your local-server grades code and designs and runs the voice interviewer. Keys stay in this browser.", href: "/settings#ai", cta: "Add a key", ok: aiReady(s.settings) },
              { n: "3", t: "Save across devices", d: "Sign in to keep progress, notes and reviews in your account. Guest mode works too.", href: "/login", cta: "Sign in", ok: !!s.user },
            ].map((x) => (
              <Link key={x.n} href={x.href} className="card card-hover block bg-panel2 p-4">
                <div className="flex items-center gap-2"><span className={cn("grid h-6 w-6 place-items-center rounded-full text-[12px] font-bold", x.ok ? "bg-ok text-ink" : "bg-accent/15 text-accent")}>{x.ok ? <Check size={13} /> : x.n}</span><span className="font-semibold">{x.t}</span></div>
                <p className="mt-2 text-[13px] leading-relaxed text-mute">{x.d}</p>
                <div className="mt-3 flex items-center gap-1 text-[13px] font-medium text-accent">{x.cta}<ArrowRight size={14} /></div>
              </Link>
            ))}
          </div>
        </motion.div>
      )}

      <Warmup compact />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="space-y-6">
        <section className="card overflow-hidden">
          <div className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
            <div><h2 className="display text-xl font-semibold">{queue.length ? `${words[Math.min(queue.length, 9)]} stop${queue.length === 1 ? "" : "s"} ${hour < 12 ? "this morning" : hour < 18 ? "today" : "tonight"}` : "Today’s trail"}</h2><div className="mt-0.5 text-[13.5px] text-mute">{queue.length ? `${finished} of ${queue.length} done, about ${fmtMin(day!.minutes)} in all` : day?.rest ? "Rest day" : "Your plan is complete or outside its dates."}</div></div>
            <Link href="/roadmap" className="text-[13.5px] font-medium text-accent hover:underline">See the plan</Link>
          </div>
          <ol className="divide-y divide-line">
            {queue.map((it, i) => {
              const done = s.progress[it.id]?.status === "done";
              const a = areaOf(it.area);
              const ml = it.kind === "mock" && !done ? mockLabels.get(it.id) : undefined;
              return (
                <motion.li key={it.id} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: i * 0.04 }}>
                  <Link href={ml?.href ?? it.href} title={ml?.reason} className="group flex items-center gap-4 px-5 py-3.5 transition hover:bg-text/[0.035]">
                    <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full border text-[12px] font-semibold num", done ? "border-ok bg-ok text-ink" : it === next ? "border-accent text-accent" : "border-line text-faint")}>{done ? <Check size={15} /> : i + 1}</span>
                    <div className="min-w-0 flex-1">
                      <div className={cn("truncate text-[15px] font-medium", done && "text-mute line-through decoration-faint")}>{ml?.title ?? it.title}</div>
                      <div className="mt-0.5 flex items-center gap-2 text-[12px] text-faint"><span className="h-1.5 w-1.5 rounded-full" style={{ background: a.color }} />{a.short} · {kindLabel(it.kind)} · {fmtMin(it.est)}</div>
                    </div>
                    <ArrowRight size={16} className="shrink-0 text-faint transition group-hover:translate-x-1 group-hover:text-accent" />
                  </Link>
                </motion.li>
              );
            })}
            {!queue.length && <li className="px-5 py-10 text-center text-sm text-mute">Open the <Link href="/roadmap" className="text-accent underline underline-offset-4">roadmap</Link> to adjust dates, or pick anything from <Link href="/learn" className="text-accent underline underline-offset-4">Learn</Link>.</li>}
          </ol>
          {queue.length > 0 && <p className="border-t border-line px-5 py-3.5 text-[13.5px] leading-[20px] text-mute">{left} days to your target date. {plan.coverage >= 0.995 ? "You’re on pace to cover everything." : <>At {s.settings.hoursPerDay} h a day you’ll get through {Math.round(plan.coverage * 100)}% of what’s left, the most important first. <Link href="/roadmap" className="font-medium text-accent hover:underline">Change the pace</Link></>}</p>}
        </section>
        <HuntCard />
        {neglected ? (
            <Link href={`/learn/${neglected.t.id}`} className="card card-hover block p-5">
              <div className="eyebrow flex items-center gap-1.5 text-craft"><EyeOff size={13} />Blind spot</div>
              <div className="mt-2 flex items-center gap-2"><span className="font-semibold">{neglected.t.title}</span><AreaPill area={neglected.t.area} /></div>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">{neglected.why} We drift toward what already feels good; ten minutes here is worth more than another favourite.</p>
            </Link>
          ) : (
            <Link href="/learn/biases" className="card card-hover block p-5">
              <div className="eyebrow flex items-center gap-1.5 text-craft"><Sparkles size={13} />Train honestly</div>
              <p className="mt-2 text-[13px] leading-relaxed text-mute">Recognising a solution is not the same as producing one. See the twelve traps this portal is built to counter.</p>
            </Link>
          )}
        </div>

        <div className="space-y-6">
          <Link href="/review" className={cn("card card-hover block p-5", due.length && "border-accent/40")}>
            <div className="flex items-center justify-between">
              <div className="eyebrow flex items-center gap-1.5"><RefreshCw size={13} />Spaced review</div>
              {due.length > 0 && <Pill color="var(--color-accent)">{Math.min(REVIEW_SESSION, due.length)} today</Pill>}
            </div>
            <div className="display mt-2 text-xl font-semibold">{due.length ? `${Math.min(REVIEW_SESSION, due.length)} card${due.length > 1 ? "s" : ""} to review` : "Memory is fresh"}</div>
            <p className="mt-1 text-[13px] leading-relaxed text-mute">{due.length ? `About ${fmtMin(Math.min(REVIEW_SESSION, due.length) * 3)}.${due.length > REVIEW_SESSION ? ` ${due.length - REVIEW_SESSION} more wait for later sessions.` : ""} Reviews are shown blind and mixed across topics, so you practise recognising the pattern, not just executing it.` : "Completed items come back here right before you would forget them."}</p>
          </Link>
          <section className="card p-5" aria-labelledby="two-weeks">
            <h2 id="two-weeks" className="eyebrow flex items-center gap-1.5"><CalendarClock size={13} />Last two weeks</h2>
            <p className="display mt-2 text-xl font-semibold">{studied ? `${studied} day${studied === 1 ? "" : "s"} on the trail` : "Your first day starts here"}</p>
            <p className="num mt-1 text-[13.5px] text-mute">{studied ? `${fmtMin(minutes)} and ${ended} thing${ended === 1 ? "" : "s"} finished` : "Ten minutes, or one finished item, counts as a day."}</p>
            <div className="mt-4 flex items-end gap-1.5">
              {fortnight.map((d) => { const m = s.activity[d]?.min ?? 0, h = Math.min(1, m / target); return <div key={d} title={`${d}: ${m} min`} className="flex h-16 flex-1 items-end rounded-md bg-panel2"><div className="w-full rounded-md" style={{ height: `${Math.max(m ? 12 : 0, h * 100)}%`, background: d === today ? "var(--color-accent)" : "var(--color-dsa)", opacity: 0.35 + h * 0.65 }} /></div>; })}
            </div>
          </section>
          <DailyPlay />
          <WarmUp />
        </div>
      </div>

      <div>
        <section className="card p-5">
          <div className="flex items-center justify-between"><div className="eyebrow">Readiness by area</div><span className="num text-[13px] text-mute">{doneCount} / {total.length} items</span></div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {AREAS.filter((a) => s.settings.areas[a.id]).map((a) => {
              const its = total.filter((i) => i.area === a.id), d = its.filter((i) => s.progress[i.id]?.status === "done").length;
              const core = its.filter((i) => i.tier === 1), cd = core.filter((i) => s.progress[i.id]?.status === "done").length;
              return (
                <Link key={a.id} href={`/learn#${a.id}`} className="rounded-xl border border-line bg-panel2 p-4 transition hover:border-line2">
                  <div className="flex items-center justify-between"><span className="font-semibold" style={{ color: a.color }}>{a.short}</span><span className="num text-[12px] text-mute">{d}/{its.length}</span></div>
                  <div className="mt-1 text-[12px] text-faint">{a.tag}</div>
                  <Bar className="mt-3" value={d / Math.max(1, its.length)} color={a.color} />
                  <div className="mt-2 text-[11.5px] text-mute">Must-know core: <span className="num font-semibold text-text">{cd}/{core.length}</span></div>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
