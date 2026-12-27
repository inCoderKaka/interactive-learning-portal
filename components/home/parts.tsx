"use client";
// The blocks Home and the two Today pages are built from. Each answers one question; the versions put them in a different order.
import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { ArrowRight, BarChart3, Briefcase, CalendarClock, Check, CheckCheck, Clock, CloudUpload, EyeOff, Flame, Gamepad2, GraduationCap, Handshake, RefreshCw, Repeat, RotateCcw, Route, Target, type LucideIcon } from "lucide-react";
import { AREAS, TOPICS, areaOf } from "@/content";
import { XP } from "@/lib/gamify";
import type { Mark, Need } from "@/lib/home/attention";
import { CAREER, SIDES, type Side } from "@/lib/landscape/career";
import { SIDE_NAME } from "@/lib/landscape/places";
import { REVIEW_SESSION } from "@/lib/hooks";
import { TODAY } from "@/lib/sitemap";
import { useLandscape } from "@/lib/landscape/store";
import { useStore } from "@/lib/store";
import type { Quiz } from "@/lib/types";
import { aiReady } from "@/lib/ai";
import { kindLabel, leftFrom } from "@/components/TodayTrail";
import { paceWords } from "@/lib/schedule";
import { pct, stageOf } from "@/lib/stage";
import { cn, fmtMin } from "@/components/ui";
import type { HomeData } from "./useHome";

export const s = (n: number) => (n === 1 ? "" : "s");
export const dayName = (iso: string, o: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" }) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", o);
export function Panel({ title, aside, children, className, id }: { title: ReactNode; aside?: ReactNode; children: ReactNode; className?: string; id: string }) { return <section className={cn("card overflow-hidden", className)} aria-labelledby={id}><div className="hm-h"><h2 id={id}>{title}</h2>{aside}</div>{children}</section>; }

const ICON: Record<Mark, LucideIcon> = { interview: CalendarClock, offer: Handshake, step: Clock, pace: Target, report: BarChart3, lead: Briefcase, streak: Flame, review: RefreshCw, keep: CheckCheck, retry: RotateCcw, plan: Route, weak: EyeOff, mistake: Repeat, round: Gamepad2, account: CloudUpload };
const Row = ({ n }: { n: Need }) => { const I = ICON[n.mark]; return <li><Link href={n.href} className={cn("hm-row", n.hard && "is-hard")}><I size={20} strokeWidth={1.9} /><span className="t"><b>{n.title}</b><small>{n.sub}</small></span><span className="go">{n.go}</span></Link></li>; };
/** what is waiting, most pressing first: from both places on Home, from its own on a Today page */
export function NeedsYou({ needs, show = 5 }: { needs: Need[]; show?: number }) {
  const [all, setAll] = useState(false), l = all ? needs : needs.slice(0, show), more = needs.length - show;
  return (
    <Panel id="needs" title="Needs you" aside={needs.length > 0 && <span>{needs.length} thing{s(needs.length)}</span>}>
      {l.length ? <ul>{l.map((n) => <Row key={n.id} n={n} />)}</ul> : <p className="border-t border-line px-6 py-6 text-[15.5px] text-mute">Nothing is waiting on you.</p>}
      {more > 0 && <button onClick={() => setAll(!all)} aria-expanded={all} className="hm-row w-full text-[14.5px] font-medium text-accent">{all ? "Show fewer" : `Show ${more} more`}</button>}
    </Panel>
  );
}

/** the two places side by side, each with how its day stands: the way in to its Today page */
export function Doors({ h }: { h: HomeData }) {
  const reached = useLandscape((x) => x.reached), { stops, next, finishedToday: n, career: c, hunt } = h, todo = SIDES.map((x) => ({ x, i: reached?.[x].indexOf(false) ?? -1 })).find((y) => y.i >= 0);
  const doors = [
    { id: "learn", I: GraduationCap, name: "Learn", href: TODAY.learn, say: !stops.length ? (h.day?.rest ? "A rest day" : "Nothing planned today") : next ? `${stops.length - n} stop${s(stops.length - n)} to go today` : "Today’s trail is done", sub: next ? `Next: ${next.title}, ${fmtMin(next.item.est)}` : h.learn[0]?.title ?? "Anything from here is extra" },
    { id: "career", I: Briefcase, name: "Career", href: TODAY.career, say: !h.huntReady ? " " : c.length ? `${c.length} thing${s(c.length)} need${c.length === 1 ? "s" : ""} you` : hunt.sent || hunt.saved ? "Nothing needs you today" : "Not started yet", sub: !h.huntReady ? " " : c[0]?.title ?? (hunt.waiting ? `${hunt.waiting} application${s(hunt.waiting)} waiting to hear` : todo ? `Next: ${CAREER[todo.x].camps[todo.i].todo.replace(/^./, (y) => y.toLowerCase())}` : "Every step is done") },
  ];
  return <nav aria-label="Today in each place" className="hm-two is-even">{doors.map((d) => <Link key={d.id} href={d.href} className="card hm-door"><span className="n"><d.I size={18} strokeWidth={1.9} />{d.name}<span className="go">Open today<ArrowRight size={16} /></span></span><b>{d.say}</b><small>{d.sub}</small></Link>)}</nav>;
}

/** today's stops, in order */
export function Trail({ h }: { h: HomeData }) {
  const { stops, day, plan, left } = h, when = h.hour >= 5 && h.hour < 12 ? "this morning" : h.hour < 18 ? "today" : "tonight", word = ["No", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"][stops.length] ?? String(stops.length);
  return (
    <Panel id="trail" title={stops.length ? `${word} stop${s(stops.length)} ${when}` : "Today’s trail"} aside={<Link href="/roadmap">See the plan</Link>}>
      <ol>{stops.map((x) => <li key={x.item.id}><Link href={x.href} title={x.why} className={cn("hm-row", x.done && "is-done")}><span className={cn("hm-tick", x.done ? "is-done" : x === h.next && "is-next")}>{x.done && <Check size={15} strokeWidth={3} aria-label="Done" />}</span><span className="t"><b>{x.title}</b><small>{areaOf(x.item.area).short}, {kindLabel(x.item.kind, x.item.refresher)}, {fmtMin(x.item.est)}{x.since && !x.done && <span className="text-accent">, left from {leftFrom(x.since)}</span>}</small></span></Link></li>)}</ol>
      <p className="border-t border-line px-6 py-4 text-[14.5px] leading-[21px] text-mute">{!stops.length ? (day?.rest ? "A rest day. " : "Nothing is planned for today. ") : `${h.finishedToday ? `${h.finishedToday} done, about` : "About"} ${fmtMin(day!.minutes)} in all. `}{left > 0 && (plan.coverage >= 0.995 ? `${left} days to go, and everything fits.` : <>{left} days to go. At {paceWords(h.settings)} you’ll cover {Math.round(plan.coverage * 100)}% of what’s left, the most important first. <Link href="/roadmap" className="font-medium text-accent hover:underline">Change the pace</Link></>)}</p>
    </Panel>
  );
}

export const Num = ({ name, value, pic, children }: { name: string; value: ReactNode; pic?: ReactNode; children: ReactNode }) => <div className="hm-num"><dt>{name}</dt><dd className="v">{value}</dd><dd className="pic">{pic}</dd><dd className="s">{children}</dd></div>;
export const Share = ({ of }: { of: number }) => <div className="hm-bar mb-3"><i style={{ width: `${Math.max(of > 0 ? 2 : 0, Math.min(1, of) * 100)}%` }} /></div>;
/** how it is going, in numbers that each say what they are measured against */
export function Numbers({ h, only }: { h: HomeData; /** leaves the job hunt out */ only?: "learn" }) {
  const { week: w, streak: r, core: c, fresh: f, hunt } = h, more = w.min - w.before.min, top = Math.max(h.target, ...w.days.map((d) => d.min)), date = (iso: string) => dayName(iso, { day: "numeric", month: "long", ...(iso.slice(0, 4) !== h.today.slice(0, 4) ? { year: "numeric" } : {}) });
  return (
    <section className="card overflow-hidden" aria-label="How it is going">
      <dl className="hm-nums">
        <Num name="Studied this week" value={fmtMin(w.min)} pic={<div className="hm-days" role="img" aria-label={w.days.filter((d) => !d.ahead).map((d) => `${dayName(d.date, { weekday: "long" })} ${d.min} minutes`).join(", ")}>{w.days.map((d) => <i key={d.date} title={d.ahead ? undefined : `${dayName(d.date, { weekday: "long" })}: ${fmtMin(d.min)}`} className={d.date === h.today ? "now" : ""}><u className={d.min ? "on" : ""} style={{ height: `${(d.min / top) * 100}%` }} /></i>)}</div>}>{!w.before.min ? `${w.done} thing${s(w.done)} finished since Monday` : more === 0 ? "The same as by this point last week" : `${fmtMin(Math.abs(more))} ${more > 0 ? "more" : "less"} than by this point last week`}</Num>
        <Num name="Days in a row" value={r.cur} pic={<Share of={r.best ? r.cur / r.best : 0} />}>{!r.cur ? (r.best ? `Your longest was ${r.best}. Ten minutes starts a new one` : "Ten minutes, or one finished stop, counts as a day") : r.cur === r.best ? "Your longest run yet" : `Your longest was ${r.best}`}{r.cur > 0 && !r.doneToday && ". Today isn’t in it yet"}{r.bridged && ". One missed day a week doesn’t end it"}</Num>
        <Num name="Must-know covered" value={`${Math.round(c.share * 100)}%`} pic={<Share of={c.share} />}>{c.by && (c.late ?? 0) <= 60 ? `At this pace, all of it by ${date(c.by)}` : c.by ? "A little every day, and your plan covers the rest" : c.share >= 1 ? "All of what matters most" : "The pages and problems that matter most"}</Num>
        {f.total > 0 && <Num name="Still fresh in your memory" value={`${Math.round((f.fresh / f.total) * 100)}%`} pic={<Share of={f.fresh / f.total} />}>{f.total === f.fresh ? "Nothing you’ve finished is due for review" : "A short review a day brings the rest back"}</Num>}
        {!only && hunt.sent > 0 && <Num name="Applications sent" value={hunt.sent} pic={hunt.target > 0 && <Share of={hunt.week / hunt.target} />}>{[hunt.target > 0 && `${hunt.week} of ${hunt.target} this week`, hunt.live > 0 && `${hunt.live} in interviews`, hunt.waiting > 0 && `${hunt.waiting} waiting to hear`].filter(Boolean).join(", ")}</Num>}
      </dl>
    </section>
  );
}

/** what is within reach: chapters nearly finished, then the next marks to pass */
export function Within({ h, max = 5 }: { h: HomeData; max?: number }) {
  if (!h.nearly.length && !h.goals.length) return null;
  const rows = [...h.nearly.map((x) => ({ id: x.chapter, href: x.next.href, title: x.title, sub: `${x.total - x.done} to go. Next: ${x.next.title}`, n: x.done, of: x.total })), ...h.goals.map((b) => ({ id: b.id, href: "/progress", title: b.desc, sub: `Earns you “${b.name}”`, n: b.n, of: b.of }))].slice(0, max);
  return <Panel id="within" title="Within reach" aside={<Link href="/progress">All your progress</Link>}><ul>{rows.map((r) => <li key={r.id}><Link href={r.href} className="hm-row"><span className="t"><b>{r.title}</b><small>{r.sub}</small></span><span className="w-[92px] flex-none"><span className="mb-1.5 block text-right text-[14.5px] text-mute">{r.n} of {r.of}</span><span className="hm-bar block"><i style={{ width: `${(r.n / r.of) * 100}%` }} /></span></span></Link></li>)}</ul></Panel>;
}

const WORK: Record<Side, { name: string; href: string }> = { jobs: { name: "Jobs", href: "/career/applications" }, resumes: { name: "Resumes", href: "/career/resumes" }, portfolio: { name: "Portfolio", href: "/career/portfolio" }, details: { name: "Your details", href: "/career" } };
/** every part of both mountains, each with what is going on there now */
export function Places({ h, big }: { h: HomeData; big?: boolean }) {
  const reached = useLandscape((x) => x.reached), hunt = h.hunt, day = (n: number) => `${n} day${s(n)}`;
  const next = (x: Side) => { const i = reached?.[x].indexOf(false) ?? -1; return !reached ? "" : i < 0 ? "All done" : `Next: ${CAREER[x].camps[i].todo.replace(/^./, (c) => c.toLowerCase())}`; };
  const groups = [
    { id: "learn", name: "Learn", href: "/learn", rows: [...AREAS.filter((a) => h.settings.areas[a.id]).map((a) => { const l = h.mine.filter((i) => i.area === a.id), n = l.filter((i) => stageOf(h.progress[i.id], h.today) === "revised").length, d = l.filter((i) => h.progress[i.id]?.status === "done").length; return { name: SIDE_NAME[a.id], href: `/learn#${a.id}`, say: n ? `${pct(n / l.length)} completed and revised` : d ? `${pct(d / l.length)} completed, ready to revise` : "New ground" }; }), { name: "Plan", href: "/roadmap", say: h.left > 0 ? `${day(h.left)} to go` : "Past its last day" }] },
    { id: "practice", name: "Practise", href: "/practice", rows: [{ name: "Review cards", href: "/review", say: h.due ? `${h.due} due${h.due > REVIEW_SESSION ? `, ${REVIEW_SESSION} at a time` : ""}` : "Nothing due" }, { name: "Mock interviews", href: "/mock", say: aiReady(h.settings) ? "By voice or in writing" : "Needs an AI key" }, { name: "Quick play", href: "/play", say: h.round ? `Today’s round: ${h.round.score} of ${h.round.total}` : "Today’s round is waiting" }, { name: "Questions", href: "/practice/questions", say: "Every question, to search and sort" }, { name: "By company", href: "/practice/companies", say: "What each company asks" }, { name: "Strengths and mistakes", href: "/profile", say: "What your answers say about you" }] },
    { id: "career", name: "Get hired", href: "/career/journey", rows: [...(["jobs", "resumes", "portfolio", "details"] as const).map((x) => ({ ...WORK[x], say: x === "jobs" && (hunt.sent || hunt.saved) ? [hunt.live && `${hunt.live} in interviews`, hunt.waiting && `${hunt.waiting} waiting to hear`, hunt.saved && `${hunt.saved} saved`].filter(Boolean).join(", ") || `${hunt.sent} sent` : next(x) })), { name: "Find jobs", href: "/career/find", say: h.lead ? h.lead.title : "Openings at companies you follow" }, { name: "Online profiles", href: "/career/profiles", say: "Check your LinkedIn and GitHub" }] },
  ];
  return <div className={cn("card hm-places overflow-hidden", big && "is-big")}>{groups.map((g) => <section key={g.id} aria-labelledby={`pl-${g.id}`}><div className="hm-h"><h2 id={`pl-${g.id}`}>{g.name}</h2><Link href={g.href}>See all</Link></div><ul>{g.rows.map((x) => <li key={x.href}><Link href={x.href} className="hm-place"><b>{x.name}</b><span>{x.say}</span></Link></li>)}</ul></section>)}</div>;
}

/** quiz text marks code with backticks */
const Words = ({ of }: { of: string }) => <>{of.split("`").map((x, i) => (i % 2 ? <code key={i} className="rounded-md bg-code px-1.5 py-0.5 font-mono text-[.9em]">{x}</code> : x))}</>;
/** one quiz question, from what you've finished if there is any. `turn` picks another */
export function Ask({ turn = 0, title = "One question", fresh }: { turn?: number; title?: string; /** from anywhere, not only what you've finished */ fresh?: boolean }) {
  const progress = useStore((x) => x.progress), areas = useStore((x) => x.settings.areas), addXp = useStore((x) => x.addXp), blind = useStore((x) => x.settings.blind), [seed] = useState(() => Math.random()), [pick, setPick] = useState<{ q: Quiz; i: number } | null>(null);
  const at = useMemo(() => {
    const quiz = TOPICS.filter((t) => areas[t.area] && t.quiz.length), done = quiz.filter((t) => progress[`t-${t.id}`]?.status === "done"), pool = (!fresh && done.length ? done : quiz).flatMap((t) => t.quiz.map((q) => ({ q, t })));
    return pool[Math.floor(((seed + turn * 0.618034) % 1) * pool.length)];
  }, [seed, turn, fresh]); // eslint-disable-line react-hooks/exhaustive-deps -- answering must not change the question
  if (!at) return null; const { q, t } = at, i = pick?.q === q ? pick.i : null, right = i === q.answer;
  return (
    <Panel id="ask" title={title} aside={!blind && <span className="max-w-[45%] truncate">{t.title}</span>}>
      <div className="border-t border-line px-6 pb-6 pt-5">
        <p className="text-[17px] font-medium leading-[25px]"><Words of={q.q} /></p>
        <div className="mt-4 grid gap-2">{q.options.map((o, k) => <button key={o} disabled={i !== null} onClick={() => { setPick({ q, i: k }); if (k === q.answer) addXp(XP.quiz); }} className={cn("tile min-h-[46px] px-4 py-2.5 text-left text-[15.5px] leading-[22px]", i === null ? "" : k === q.answer ? "is-ok" : k === i ? "is-bad" : "opacity-55")}><Words of={o} />{i !== null && k === q.answer && <span className="sr-only"> (the right answer)</span>}</button>)}</div>
        <div aria-live="polite">{i !== null && <p className="animate-rise mt-4 text-[15.5px] leading-[24px] text-mute"><b className={right ? "text-ok" : "text-bad"}>{right ? "That’s right." : "Not this one."}</b> <Words of={q.why} /> <Link href={`/learn/${t.id}`} className="font-medium text-accent hover:underline">Open the lesson</Link></p>}</div>
      </div>
    </Panel>
  );
}

/** the few things that make Ascent yours. Shown until there is enough done for the numbers to mean something */
export function Setup({ h }: { h: HomeData }) {
  const set = useStore((x) => x.prefStamps), reached = useLandscape((x) => x.reached), steps = [
    { id: "plan", ok: !!(set.weeks || set.hoursPerDay || set.startDate), t: "Set your dates", d: `The plan runs ${h.settings.weeks} weeks at ${paceWords(h.settings)} until you change it`, href: "/roadmap" },
    { id: "first", ok: h.finished > 0, t: "Finish your first lesson", d: h.next ? `${h.next.title}, ${fmtMin(h.next.item.est)}` : "Pick any lesson you like", href: h.next?.href ?? "/learn" },
    { id: "me", ok: !!reached && SIDES.some((x) => x === "resumes" ? reached[x][0] : x === "details" && (reached[x][1] || reached[x][3])), t: "Bring in your resume", d: "Your resumes, applications and site are filled in from it", href: "/career" },
    { id: "ai", ok: aiReady(h.settings), t: "Connect an AI", d: "For mock interviews and reviews of your answers, with a key of your own. Everything else works without it", href: "/settings#ai" },
    { id: "me2", ok: !!h.user, t: "Create an account", d: "Keeps your work, and lets you carry on from another device", href: "/login?new" },
  ], n = steps.filter((x) => x.ok).length;
  return <Panel id="setup" title="Getting set up" aside={<span>{n} of {steps.length} done</span>}><ul>{steps.map((x) => <li key={x.id}>{x.ok ? <div className="hm-row is-done"><span className="hm-tick is-done"><Check size={15} strokeWidth={3} aria-label="Done" /></span><span className="t"><b>{x.t}</b></span></div> : <Link href={x.href} className="hm-row"><span className="hm-tick" /><span className="t"><b>{x.t}</b><small>{x.d}</small></span></Link>}</li>)}</ul></Panel>;
}
