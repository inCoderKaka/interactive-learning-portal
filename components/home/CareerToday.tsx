"use client";
// Career's own day: what is waiting on you, what is coming up, how the job hunt is going, and the next step on each side.
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useHunt } from "@/lib/home/hunt";
import { inOrder } from "@/lib/home/attention";
import { CAREER, type Side } from "@/lib/landscape/career";
import { useLandscape, useStage, type Flag, type Scene } from "@/lib/landscape/store";
import { useToday } from "@/lib/hooks";
import { daysBetween } from "@/lib/srs";
import { PageHead, btnClass } from "@/components/ui";
import HuntFeed from "./HuntFeed";
import { NeedsYou, Num, Panel, Share, dayName, s } from "./parts";
import "./home.css";

const ORDER: Side[] = ["details", "resumes", "jobs", "portfolio"]; // the order it makes sense to start in
const low = (t: string) => t.replace(/^./, (c) => c.toLowerCase());

export default function CareerToday() {
  const hunt = useHunt(), reached = useLandscape((x) => x.reached), today = useToday(), { ready, coming, leads, numbers: n } = hunt, needs = useMemo(() => inOrder(hunt.needs), [hunt.needs]);
  const sides = useMemo(() => ORDER.map((id) => { const l = CAREER[id].camps, got = reached?.[id] ?? [], i = l.findIndex((_, k) => !got[k]); return { id, name: CAREER[id].name, n: got.filter(Boolean).length, of: l.length, next: reached ? l[i] : undefined, /** the last thing done on the way there */ at: reached && i > 0 ? l[i - 1] : undefined }; }), [reached]);
  const begun = n.sent > 0 || n.saved > 0, on = sides.find((x) => x.next && (!begun || x.id === "jobs")) ?? sides.find((x) => x.next), first = needs[0];
  const flags = useMemo<Flag[]>(() => sides.flatMap((x): Flag[] => (x.next ? [...(x === on && x.at ? [{ key: x.at.id, trail: x.id, t: x.at.t, label: x.at.label, here: true, state: "done", href: x.at.href, pri: 15 } satisfies Flag] : []), { key: x.id, trail: x.id, t: x.next.t, label: x.next.todo, sub: x.name, here: x === on && !x.at, state: x === on ? "next" : "todo", href: x.next.href, pri: x === on ? 20 : 10 }] : [])), [sides, on]);
  const scene = useMemo<Scene>(() => (on?.next ? { kind: "trail", trail: on.id, t: on.next.t, span: 0.14 } : { kind: "whole" }), [on]);
  useStage(flags, scene);
  const line = !ready ? " " : first ? <>{needs.length === 1 ? "One thing needs you: " : `${needs.length} things need you. First: `}<b className="font-semibold">{first.title}</b>.</> : begun ? `Nothing needs you today.${n.waiting ? ` ${n.waiting} application${s(n.waiting)} waiting to hear.` : ""}` : on?.next ? <>A good first step: <b className="font-semibold">{low(on.next.todo)}</b>.</> : "Nothing needs you today.";
  const when = (d: string) => { const k = daysBetween(today, d); return k === 1 ? "Tomorrow" : k < 7 ? dayName(d, { weekday: "long" }) : dayName(d, { day: "numeric", month: "short" }); };
  const go = first ? { href: first.href, label: first.go } : !begun && on?.next ? { href: on.next.href, label: "Start" } : null;
  return (
    <div className="hm">
      <PageHead tall={52} title={<>Your job hunt<br />today</>} sub={line} right={ready && <>{go && <Link href={go.href} className={btnClass("primary")}>{go.label}<ArrowRight size={16} /></Link>}<Link href={begun ? "/career/applications" : "/career/find"} className={btnClass()}>{begun ? "All your jobs" : "Find jobs"}</Link></>} />
      <div className="hm-two is-even">
        {ready ? <NeedsYou needs={needs} /> : <section className="card min-h-[200px]" aria-hidden />}
        <Panel id="coming" title="Coming up" aside={<Link href="/career/applications">All your jobs</Link>}>
          {coming.length ? <ul>{coming.slice(0, 6).map((c) => <li key={c.id}><Link href={c.href} className="hm-row"><span className="w-[88px] flex-none text-[14.5px] text-mute">{when(c.on)}</span><span className="t"><b>{c.title}</b>{c.sub && <small>{c.sub}</small>}</span></Link></li>)}</ul> : <p className="border-t border-line px-6 py-6 text-[15.5px] leading-[23px] text-mute">{begun ? "Nothing has a date in the next few days." : "Interviews and next steps show here once you’ve saved a job."}</p>}
        </Panel>
      </div>
      {begun && (
        <section className="card overflow-hidden" aria-label="How it is going">
          <dl className="hm-nums">
            <Num name="Sent this week" value={n.week} pic={n.target > 0 && <Share of={n.week / n.target} />}>{n.target > 0 ? (n.week >= n.target ? `Your target of ${n.target} is met` : `Your target is ${n.target}`) : `${n.sent} in all`}</Num>
            <Num name="In interviews" value={n.live}>{n.live ? "Assessments count too" : "None at the moment"}</Num>
            <Num name="Waiting to hear" value={n.waiting}>{`Of ${n.sent} application${s(n.sent)} sent in all`}</Num>
            <Num name="Saved" value={n.saved}>{n.saved ? "Jobs you haven’t applied to yet" : "No saved jobs left to apply to"}</Num>
          </dl>
        </section>
      )}
      <div className="hm-two is-even">
        <Panel id="steps" title="Your next steps" aside={<Link href="/career/journey">Your journey</Link>}>
          <ul>{sides.map((x) => <li key={x.id}><Link href={x.next?.href ?? CAREER[x.id].lodges[0].href} className="hm-row"><span className="t"><b>{x.next?.todo ?? (reached ? "All done" : " ")}</b><small>{x.name}</small></span><span className="w-[92px] flex-none"><span className="mb-1.5 block text-right text-[14.5px] text-mute">{x.n} of {x.of}</span><span className="hm-bar block"><i style={{ width: `${(x.n / x.of) * 100}%` }} /></span></span></Link></li>)}</ul>
        </Panel>
        <Panel id="found" title="Found for you" aside={<Link href="/career/find">Find jobs</Link>}>
          {leads.length ? <ul>{leads.map((l) => <li key={l.id}><Link href="/career/find" className="hm-row"><span className="t"><b>{l.title}</b><small>{l.sub}</small></span></Link></li>)}</ul> : <p className="border-t border-line px-6 py-6 text-[15.5px] leading-[23px] text-mute">Follow a few companies and choose your roles, and new openings show here.</p>}
        </Panel>
      </div>
      <HuntFeed />
    </div>
  );
}
