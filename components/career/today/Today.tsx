"use client";
// Career → Today (req11): the day in the job hunt. Three ways to open it, one for everybody, set on the admin page
// (lib/looks/catalogue.ts, kind "career-day"): one next step, the week first, or everything since last time.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, Bookmark, Check, SlidersHorizontal } from "lucide-react";
import { useDefault } from "@/lib/looks";
import { dayOf } from "@/lib/career/apply/states";
import type { Day, DayThing } from "@/lib/career/apply/week";
import { saveItem, type Item } from "@/lib/career/find/open";
import { sinceLabel } from "@/lib/career/find/visit";
import { useCareerConfig } from "@/lib/career/useConfig";
import { CAREER, type Side } from "@/lib/landscape/career";
import { useLandscape, useStage, type Flag, type Scene } from "@/lib/landscape/store";
import { Button, PageHead, btnClass, cn } from "@/components/ui";
import { NumberField } from "@/components/NumberField";
import HuntFeed from "@/components/home/HuntFeed";
import { openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { ExtensionInbox } from "../apply/ExtensionCard";
import { Mono } from "../apply/Moves";
import { openStep } from "../apply/Steps";
import { Pct, jobHref } from "../discover/parts";
import { setWeek, useCareerDay, type CareerDay, type Todo } from "./day";
import "./today.css";

const ORDER: Side[] = ["details", "resumes", "jobs", "portfolio"]; // the order it makes sense to start in
/** the next camp on each side of the mountain, the nearest to you marked */
function useDayStage(fresh: boolean) {
  const reached = useLandscape((x) => x.reached), sides = useMemo(() => ORDER.map((id) => { const l = CAREER[id].camps, got = reached?.[id] ?? [], i = l.findIndex((_, k) => !got[k]); return { id, name: CAREER[id].name, next: reached ? l[i] : undefined, at: reached && i > 0 ? l[i - 1] : undefined }; }), [reached]);
  const on = sides.find((x) => x.next && (fresh || x.id === "jobs")) ?? sides.find((x) => x.next);
  const flags = useMemo<Flag[]>(() => sides.flatMap((x): Flag[] => (x.next ? [...(x === on && x.at ? [{ key: x.at.id, trail: x.id, t: x.at.t, label: x.at.label, here: true, state: "done", href: x.at.href, pri: 15 } satisfies Flag] : []), { key: x.id, trail: x.id, t: x.next.t, label: x.next.todo, sub: x.name, here: x === on && !x.at, state: x === on ? "next" : "todo", href: x.next.href, pri: x === on ? 20 : 10 }] : [])), [sides, on]);
  useStage(flags, useMemo<Scene>(() => (on?.next ? { kind: "trail", trail: on.id, t: on.next.t, span: 0.14 } : { kind: "whole" }), [on]));
}

export function CareerToday() {
  const d = useCareerDay(), set = useDefault("career-day"), as = useSearchParams().get("as"), view = as && ["step", "week", "since"].includes(as) ? as : set;
  useDayStage(d.fresh);
  return <div className="grid grid-cols-1 gap-[18px]">{!d.ready ? <PageHead tall={78} title="Today" sub=" " /> : d.fresh ? <Start d={d} /> : view === "week" ? <WeekFirst d={d} /> : view === "since" ? <Since d={d} /> : <OneStep d={d} />}<HuntFeed /></div>;
}

// ---------------------------------------------------------------- pieces

const Go = ({ t, primary, short }: { t: Todo; primary?: boolean; short?: boolean }) => { const v = primary ? "primary" : "soft", l = short ? SHORT[t.go] ?? t.go : t.go; return t.href ? <Link href={t.href} className={btnClass(v)}>{l}</Link> : <Button variant={v} onClick={t.run}>{l}</Button>; };
const SHORT: Record<string, string> = { "Write the follow-up": "Follow up", "Write the note": "Write it", "Write it down": "Write it" };
const Panel = ({ title, aside, children }: { title: string; aside?: React.ReactNode; children: React.ReactNode }) => <section className="card min-w-0 overflow-hidden" aria-label={title}><div className="flex items-baseline justify-between gap-4 px-6 pb-3.5 pt-5 max-sm:px-5"><h2 className="display text-[20px] font-semibold leading-[26px]">{title}</h2><span className="text-[14.5px] text-mute">{aside}</span></div>{children}</section>;
const line = "flex items-center gap-3.5 border-t border-line px-6 py-3 max-sm:px-5";
const TodoLine = ({ t }: { t: Todo }) => <li className={line}><Mono text={t.who} /><span className="min-w-0 flex-1"><b className="block truncate text-[16px] font-semibold leading-[22px]">{t.who}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{t.line}</span></span><Go t={t} short /></li>;
function NewLine({ i, save, isNew }: { i: Item; save?: boolean; isNew?: boolean }) { return <li className={line}><Mono text={i.company} /><Link href={jobHref(i)} className="min-w-0 flex-1 hover:text-accent"><b className="block truncate text-[16px] font-semibold leading-[22px]">{i.company}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{isNew ? "New: " : ""}{i.role}</span></Link><Pct pct={i.fitPct} className="text-[15px]" />{save && <Button onClick={() => saveItem(i)}><Bookmark size={14} />Save</Button>}</li>; }
const None = ({ children }: { children: React.ReactNode }) => <p className="border-t border-line px-6 py-5 text-[15px] leading-[22px] text-mute max-sm:px-5">{children}</p>;

function News({ d, n = 4 }: { d: CareerDay; n?: number }) {
  const fresh = d.news.length > 0, l = (fresh ? d.news : d.best).slice(0, n);
  return <Panel title={fresh ? `New since ${sinceLabel(d.last)}` : "Worth a look"} aside={<Link href="/career/discover" className="font-medium text-accent hover:underline">{fresh ? `All ${d.news.length}` : "Discover"}</Link>}>{l.length ? <ul>{l.map((i) => <NewLine key={i.key} i={i} />)}</ul> : <None>{d.first ? "Reading company job pages. New ones show here in a moment." : "No new jobs since last time. They come in twice a day."}</None>}</Panel>;
}
const dow = (iso: string, f: "short" | "long" = "short") => new Date(`${iso}T12:00`).toLocaleDateString("en-IN", { weekday: f });
const thing = (t: DayThing) => (t.kind === "interview" ? "Interview" : t.kind === "offer" ? "Offer to answer" : t.step!.label), of = (t: DayThing) => t.job.company || t.job.role || "A job";
/** a day in two or three words */
function sayDay(d: Day): [string, string] {
  if (d.when === "past") return d.plan ? [`${d.sent.length} of ${d.plan}`, "sent"] : d.sent.length ? [`${d.sent.length}`, "sent"] : ["Rest", ""];
  const t = d.things.find((x) => x.kind !== "step") ?? (d.when === "ahead" ? d.things[0] : undefined); if (t) return [of(t), t.kind === "interview" ? "interview" : thing(t).toLowerCase()];
  if (d.plan) return [`${d.plan} to send`, d.when === "today" ? "today" : ""];
  return d.sent.length ? [`${d.sent.length} sent`, "Done for today"] : [d.rest ? "Rest" : "Nothing due", ""];
}
const openDay = (d: Day) => openDrawer(new Date(`${d.iso}T12:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }), <OneDay d={d} />);
function OneDay({ d }: { d: Day }) {
  return (
    <div className="grid gap-4">
      {d.sent.length > 0 && <section><h3 className="font-semibold">Sent</h3><ul className="mt-1">{d.sent.map((j) => <li key={j.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0"><Mono text={j.company || j.role} /><Link href={`/career/jobs/${j.id}`} className="min-w-0 hover:text-accent"><b className="block truncate font-semibold">{j.company || j.role}</b><span className="block truncate text-[14.5px] text-mute">{j.company ? j.role : ""}</span></Link></li>)}</ul></section>}
      {d.things.length > 0 && <section><h3 className="font-semibold">{d.when === "past" ? "Was due" : "Booked and due"}</h3><ul className="mt-1">{d.things.map((t) => <li key={t.job.id} className="flex items-center gap-3 border-t border-line py-2.5 first:border-0"><Mono text={of(t)} /><Link href={`/career/jobs/${t.job.id}`} className="min-w-0 flex-1 hover:text-accent"><b className="block truncate font-semibold">{of(t)}</b><span className="block truncate text-[14.5px] text-mute">{thing(t)}</span></Link></li>)}</ul></section>}
      {d.when !== "past" && d.plan > 0 && <section className="grid justify-items-start gap-2.5"><h3 className="font-semibold">{d.plan} application{d.plan === 1 ? "" : "s"} to send</h3><p className="text-[14.5px] leading-[21px] text-mute">Shared out so your week&apos;s number is met without a rush at the end.</p><Link href="/career/discover" className={btnClass("primary")}>Choose jobs</Link></section>}
      {!d.sent.length && !d.things.length && !d.plan && <p className="text-[15px] text-mute">{d.rest ? "A day off from applying." : "Nothing on this day."}</p>}
    </div>
  );
}
const openPlan = () => openDrawer("Your week", <Plan />);
function Plan() {
  const { weeklyTarget: n, applyDays: on, weekStart } = useCareerConfig(), days = weekStart === "mon" ? [1, 2, 3, 4, 5, 6, 0] : [0, 1, 2, 3, 4, 5, 6];
  return (
    <div className="grid gap-6">
      <label className="grid gap-1.5 text-[15px] font-medium">Applications a week<span className="flex items-center gap-3"><NumberField min={0} max={100} className={cn(inputClass, "w-24 text-center")} value={n} onChange={(x) => setWeek({ weeklyTarget: x })} /><span className="text-[14.5px] font-normal text-mute">{n ? "A few good ones beat many quick ones." : "0 switches the plan off."}</span></span></label>
      <div className="grid gap-2"><span className="text-[15px] font-medium">Days you apply on</span><div className="flex flex-wrap gap-2" role="group" aria-label="Days you apply on">{days.map((x) => { const is = on.includes(x), name = new Date(Date.UTC(2026, 1, 1 + x)).toLocaleDateString("en-IN", { weekday: "short", timeZone: "UTC" }); return <button key={x} aria-pressed={is} disabled={is && on.length === 1} onClick={() => setWeek({ applyDays: is ? on.filter((y) => y !== x) : [...on, x] })} className="chip h-10 px-3.5 text-[14.5px] font-medium">{name}</button>; })}</div></div>
    </div>
  );
}
const PlanButton = () => <button onClick={openPlan} className="inline-flex items-center gap-1.5 text-[14.5px] font-medium hover:underline"><SlidersHorizontal size={14} />Change the plan</button>;
const weekLine = (d: CareerDay) => [d.target ? `${d.sent} of ${d.target} sent` : `${d.sent} sent`, d.interviews && `${d.interviews} interview${d.interviews === 1 ? "" : "s"}`].filter(Boolean).join(", ");

// ---------------------------------------------------------------- the three ways

/** one thing to do on the mountain, then the week, then the rest */
function OneStep({ d }: { d: CareerDay }) {
  const [t, ...rest] = d.todo, more = rest.slice(0, 5), today = d.week.find((x) => x.when === "today");
  // on a phone the week is wider than the screen: start at today, with a bit of yesterday showing
  const strip = useRef<HTMLOListElement>(null); useEffect(() => { const s = strip.current, t = s?.querySelector<HTMLElement>('[aria-current="date"]')?.closest("li"); if (s && t && s.scrollWidth > s.clientWidth) s.scrollLeft = t.offsetLeft - s.offsetLeft - 56; }, []);
  return (
    <>
      <PageHead tall={76} title={t?.title ?? (today?.plan ? `${today.plan} to send today` : "Nothing is waiting on you")} sub={t?.sub ?? (today?.plan ? `${d.open} jobs are open that you haven’t looked at.` : "The week is on track. New jobs are below.")}
        right={t ? <><Go t={t} primary />{t.later && <Button onClick={t.later}>Tomorrow</Button>}</> : <Link href="/career/discover" className={btnClass("primary")}>Discover jobs<ArrowRight size={16} /></Link>}>
        <section aria-label="Your week" className="mt-auto pt-20 max-sm:pt-12 [&_button]:pointer-events-auto">
          <div data-sky className="sky-sub mb-2.5 flex flex-wrap items-baseline gap-x-4 gap-y-1"><h2 className="text-[17px] font-semibold">Your week</h2><span className="text-[14.5px]">{weekLine(d)}</span><span className="ml-auto"><PlanButton /></span></div>
          <ol ref={strip} data-sky className="td-strip pointer-events-auto">{d.week.map((x) => { const [a, b] = sayDay(x); return <li key={x.iso}><button onClick={() => openDay(x)} aria-current={x.when === "today" ? "date" : undefined} className={cn("card td-day", x.when === "today" && "is-today", x.when === "past" && "is-past")}><span>{dow(x.iso)}</span><b>{a}</b><small>{b || " "}</small></button></li>; })}</ol>
        </section>
      </PageHead>
      <ExtensionInbox />
      <div className={cn("grid grid-cols-1 items-start gap-[18px]", more.length > 0 && "lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)]")}>
        {more.length > 0 && <Panel title="Also needs you" aside={rest.length > 5 ? `${rest.length} things` : undefined}><ul>{more.map((x) => <TodoLine key={x.id} t={x} />)}</ul></Panel>}
        <News d={d} />
      </div>
      <Moved d={d} />
    </>
  );
}
function Moved({ d }: { d: CareerDay }) { return d.moved.length ? <Panel title="Moved while you were away"><ul>{d.moved.slice(0, 6).map((m) => <li key={m.job.id + m.at} className={line}><Mono text={m.job.company || m.job.role} /><Link href={`/career/jobs/${m.job.id}`} className="min-w-0 flex-1 hover:text-accent"><b className="block truncate text-[16px] font-semibold leading-[22px]">{m.job.company || m.job.role}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{m.say}</span></Link></li>)}</ul></Panel> : null; }

/** seven columns, with everything in its day */
function WeekFirst({ d }: { d: CareerDay }) {
  return (
    <>
      <PageHead tall={30} title="Your week" sub={weekLine(d)} right={<><Link href="/career/discover" className={btnClass("primary")}>Discover jobs</Link><Button onClick={openPlan}><SlidersHorizontal size={14} />Change the plan</Button></>} />
      <ol className="td-cols">{d.week.map((x) => <li key={x.iso} aria-current={x.when === "today" ? "date" : undefined} className={cn("card", x.when === "today" && "is-today")}>
        <h2>{dow(x.iso)}<span className="num">{Number(x.iso.slice(8))}</span></h2>
        <div className="td-items">
          {x.sent.map((j) => <Link key={j.id} href={`/career/jobs/${j.id}`} className="tile td-it is-done"><Check size={14} className="text-ok" />{j.company || j.role} sent</Link>)}
          {x.things.map((t) => (t.step ? <button key={t.job.id} onClick={() => openStep(t.job)} className="tile td-it">{thing(t)}: {of(t)}</button> : <Link key={t.job.id} href={`/career/jobs/${t.job.id}`} className="tile td-it is-on">{of(t)} {thing(t).toLowerCase()}</Link>))}
          {x.when === "today" && d.todo.filter((t) => t.id.startsWith("a-")).slice(0, Math.max(1, x.plan)).map((t) => <Link key={t.id} href={t.href!} className="tile td-it">Apply: {t.who}</Link>)}
          {x.when !== "past" && x.plan > 0 && <Link href="/career/discover" className="td-it td-plan">{x.plan} to send</Link>}
          {!x.sent.length && !x.things.length && !(x.when !== "past" && x.plan) && <span className="td-none">{x.when === "past" ? (x.rest ? "Rest" : "None sent") : x.rest ? "Rest" : "Nothing due"}</span>}
        </div>
      </li>)}</ol>
      <ExtensionInbox />
      <News d={d} n={5} />
      <Moved d={d} />
    </>
  );
}

/** one list, newest first: what needs you, what came in, what moved */
function Since({ d }: { d: CareerDay }) {
  const today = dayOf(Date.now()), [n, setN] = useState(12), due = d.todo.filter((t) => t.id.startsWith("s-")).length;
  const rows = useMemo(() => [
    ...d.todo.map((t, i) => ({ key: t.id, at: Date.parse(`${t.at > today ? today : t.at}T09:00`) + 1000 - i, el: <TodoLine t={t} /> })),
    ...(d.news.length ? d.news : d.best.slice(0, 6)).slice(0, 40).map((i, k) => ({ key: i.key, at: (i.seenAt || 0) - k, el: <NewLine i={i} save isNew={d.news.length > 0} /> })),
    ...d.moved.map((m) => ({ key: m.job.id + m.at, at: m.at, el: <li className={line}><Mono text={m.job.company || m.job.role} /><Link href={`/career/jobs/${m.job.id}`} className="min-w-0 flex-1 hover:text-accent"><b className="block truncate text-[16px] font-semibold leading-[22px]">{m.job.company || m.job.role}</b><span className="block truncate text-[14.5px] leading-5 text-mute">{m.say}</span></Link></li> })),
  ].sort((a, b) => b.at - a.at), [d, today]);
  return (
    <>
      <PageHead tall={46} title={d.last ? `Since ${sinceLabel(d.last)}` : "Today"} sub={[d.news.length ? `${d.news.length} new job${d.news.length === 1 ? "" : "s"}` : d.first ? `${d.open} open jobs` : "No new jobs", due && `${due} thing${due === 1 ? "" : "s"} due`, weekLine(d) + " this week"].filter(Boolean).join(", ")} right={<Button onClick={openPlan}><SlidersHorizontal size={14} />Your week</Button>} />
      <ExtensionInbox />
      <section aria-label="Since last time" className="card overflow-hidden"><ul className="[&>li:first-child]:border-0">{rows.slice(0, n).map((r) => <div key={r.key} className="contents">{r.el}</div>)}</ul>{rows.length > n && <button onClick={() => setN(n + 20)} className="w-full border-t border-line py-4 text-[15px] font-semibold text-accent hover:bg-text/[0.03]">Show {Math.min(20, rows.length - n)} more</button>}{!rows.length && <None>Nothing has happened since. New jobs come in twice a day.</None>}</section>
    </>
  );
}

/** the first day: what to do, in order, and real jobs beside it */
function Start({ d }: { d: CareerDay }) {
  const steps = [
    { t: "Save a job you like", s: d.open ? `${d.open} software jobs are open in India now` : "Ascent reads company job pages for you", href: "/career/discover", ok: false },
    { t: "Bring in your resume", s: "Each job then shows how well you fit, and forms and resumes are filled in from it", href: d.hasResume ? "/career/resumes" : "/career", ok: d.hasResume },
    { t: "Make a resume for that job", s: "It is checked against a recruiter’s scorecard before you send it", href: "/career/resumes/new", ok: false },
    { t: "Apply, and tell Ascent", s: "It keeps what you sent, and says when to follow up", href: "/career/applications", ok: false },
  ];
  return (
    <>
      <PageHead tall={62} title={<>Find a job<br />worth applying to</>} sub={d.open ? `${d.open} software jobs at companies in India are open now. Start with today’s three.` : "Ascent reads the job pages of companies that hire in India. The first ones are on their way."} right={<><Link href="/career/discover" className={btnClass("primary")}>See today&apos;s jobs<ArrowRight size={16} /></Link>{!d.hasResume && <Link href="/career" className={btnClass()}>Add my resume</Link>}</>} />
      <ExtensionInbox />
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-2">
        <Panel title="How it goes"><ol>{steps.map((x, i) => <li key={x.t}><Link href={x.href} className={cn(line, "hover:bg-text/[0.03]")}><span className={cn("num grid h-8 w-8 flex-none place-items-center rounded-full text-[14px] font-bold", x.ok ? "bg-ok/15 text-ok" : "bg-text/[0.07]")}>{x.ok ? <Check size={16} aria-label="Done" /> : i + 1}</span><span className="min-w-0 flex-1"><b className="block text-[16px] font-semibold leading-[22px]">{x.t}</b><span className="block text-[14.5px] leading-5 text-mute">{x.s}</span></span></Link></li>)}</ol></Panel>
        <News d={d} />
      </div>
    </>
  );
}
