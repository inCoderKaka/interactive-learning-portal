"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, Check, CircleDashed, Lock, Mic, PencilLine } from "lucide-react";
import { useStore } from "@/lib/store";
import { topicById } from "@/content";
import { CHECKPOINTS, INTERVIEWS, INTERVIEW_AREAS, checkpointByPage, coverage, coursePos, isSolved, isUnlocked, missing, mockHref, questionsAt, unlockPage } from "@/lib/interviews";
import { MockWays } from "@/components/interview/MockWays";
import { PageHead, Pill, Tabs, btnClass } from "@/components/ui";
import { useDesign } from "@/lib/designs";
import type { DesignHead } from "@/content/designs/head";
import type { Area } from "@/lib/types";

const titleOf = (page: string) => topicById.get(page)?.title ?? page;
/** The chapter whose checkpoint offers a question. */
const CHAPTER_OF_Q = new Map(CHECKPOINTS.flatMap((c) => c.opens.map((id) => [id, c.chapter] as const)));

/** how much of its interview tree your mocks have been through; needs the question's text, so only after a first mock */
function Explored({ id }: { id: string }) {
  const progress = useStore((s) => s.progress), d = useDesign(id); if (!d) return null;
  const cov = coverage(d, progress); return <Pill className="border-line text-mute">{cov.complete} of {cov.chains} directions explored</Pill>;
}

function QuestionCard({ d, from, ck }: { d: DesignHead; from?: string; ck?: string }) {
  const progress = useStore((s) => s.progress);
  const solved = isSolved(d, progress), open = isUnlocked(d, progress);
  const miss = missing(d, progress);
  const practise = `/design/${d.id}${from ? `?from=${encodeURIComponent(from)}` : ""}`;
  return (
    <li className="card flex flex-col gap-2 p-4">
      <div className="flex items-start gap-2">
        {solved ? <Check size={16} className="mt-0.5 shrink-0 text-ok" /> : open ? <CircleDashed size={16} className="mt-0.5 shrink-0 text-accent" /> : <Lock size={15} className="mt-0.5 shrink-0 text-faint" />}
        <div className="min-w-0 flex-1">
          <div className="text-[14.5px] font-semibold leading-snug">{d.title}</div>
          <div className="mt-0.5 text-[12px] text-faint">{solved ? "Done" : open ? "Ready: you've finished every page it needs" : `Needs ${miss.length} more page${miss.length === 1 ? "" : "s"}`}</div>
        </div>
        {(progress[d.id]?.mocks ?? 0) > 0 && <Explored id={d.id} />}
      </div>
      <p className="line-clamp-2 text-[13px] text-mute">{d.prompt}</p>
      {!open && <p className="text-[12px] text-faint">Still to finish: {miss.slice(0, 3).map(titleOf).join(", ")}{miss.length > 3 ? ` and ${miss.length - 3} more` : ""}. You can still try it now.</p>}
      <div className="mt-auto flex flex-wrap gap-2 pt-1">
        <Link href={mockHref(d, from, ck)} className={btnClass(open ? "primary" : "soft", "sm")}><Mic size={14} />{solved ? "Another mock" : "Mock interview"}</Link>
        <Link href={practise} className={btnClass("ghost", "sm")}><PencilLine size={14} />Practise stage by stage</Link>
      </div>
    </li>
  );
}

function Grid({ list, from, ck }: { list: DesignHead[]; from?: string; ck?: string }) {
  return <ul className="grid gap-3 md:grid-cols-2">{list.map((d) => <QuestionCard key={d.id} d={d} from={from} ck={ck} />)}</ul>;
}
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="display mb-3 text-[20px] font-semibold">{children}</h2>;

export default function Interviews() {
  const progress = useStore((s) => s.progress);
  const [at, setAt] = useState<string | null>(null);
  const [from, setFrom] = useState<string | undefined>(undefined);
  const [tab, setTab] = useState<Area>(INTERVIEW_AREAS[0].area);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    setAt(q.get("at")); setFrom(q.get("from") ?? undefined);
    const a = q.get("area");
    if (a && INTERVIEW_AREAS.some((x) => x.area === a)) setTab(a as Area);
  }, []);
  const ck = at ? checkpointByPage.get(at) : undefined;
  // Areas never mix: a checkpoint shows only its own area; the hub shows one area at a time.
  const area: Area = ck?.area ?? tab;
  const pickTab = (a: Area) => { setTab(a); window.history.replaceState(null, "", `/interviews?area=${a}`); };

  const view = useMemo(() => {
    const order = (a: DesignHead, b: DesignHead) => coursePos(unlockPage(a)) - coursePos(unlockPage(b));
    const mine = INTERVIEWS.filter((d) => d.area === area).sort(order);
    const ready = mine.filter((d) => isUnlocked(d, progress) && !isSolved(d, progress));
    const solved = mine.filter((d) => isSolved(d, progress));
    const locked = mine.filter((d) => !isUnlocked(d, progress) && !isSolved(d, progress));
    // locked questions grouped by the chapter that unlocks them, in course order
    const byChapter: [string, DesignHead[]][] = [];
    for (const d of locked) { const c = CHAPTER_OF_Q.get(d.id) ?? d.topic; const last = byChapter.at(-1); if (last?.[0] === c) last[1].push(d); else byChapter.push([c, [d]]); }
    const here = ck ? ck.opens.map((id) => mine.find((d) => d.id === id)!).filter(Boolean) : [];
    const earlier = ck ? questionsAt(ck).filter((d) => !ck.opens.includes(d.id) && isUnlocked(d, progress) && !isSolved(d, progress)) : [];
    return { ready, solved, byChapter, here, earlier };
  }, [ck, area, progress]);
  const areaName = INTERVIEW_AREAS.find((x) => x.area === area)?.name ?? area;
  const ckDone = ck && progress[ck.id]?.status === "done";
  const back = from ?? (ck ? `/learn/${ck.page}` : undefined);
  const chapterName = ck ? titleOf(ck.chapter) : "";

  return (
    <div className="space-y-6">
      {back && <Link href={back} className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} />Back to the course</Link>}
      <PageHead eyebrow="Interview practice" title={ck ? `Mock interview: ${chapterName}` : "Questions from the course"}
        sub={ck ? "Pick any one of this chapter's questions and do a full mock interview with a whiteboard and an AI interviewer. One mock ticks this off your plan; the others stay here for extra practice."
          : "Full design questions from the course. Each one is ready once you've finished the pages it needs, but you can try any of them early."}
        right={ck ? <Pill color={ckDone ? "var(--color-ok)" : "var(--color-accent)"}>{ckDone ? "Done" : "In your plan"}</Pill> : <MockWays at="/interviews" />} />

      {ck ? <p className="text-[12.5px] text-faint"><Link href={`/interviews?area=${area}`} className="text-accent hover:underline">See every {areaName} question</Link></p>
        : <Tabs tabs={INTERVIEW_AREAS.map((x) => ({ id: x.area, label: x.name }))} value={tab} onChange={pickTab} />}

      {ck ? (
        <>
          <section><H2>This chapter&apos;s questions · {view.here.length}</H2><Grid list={view.here} from={from ?? `/learn/${ck.page}`} ck={ck.id} /></section>
          {view.earlier.length > 0 && <section><H2>Also ready from earlier chapters · {view.earlier.length}</H2><Grid list={view.earlier} from={from ?? `/learn/${ck.page}`} ck={ck.id} /></section>}
        </>
      ) : (
        <>
          <section>
            <H2>Ready for you · {view.ready.length}</H2>
            {view.ready.length ? <Grid list={view.ready} /> : <p className="aside text-[13.5px] text-mute">None yet. A question becomes ready when you finish every page it needs; the locked ones below say which pages those are.</p>}
          </section>
          {view.solved.length > 0 && <section><H2>Done · {view.solved.length}</H2><Grid list={view.solved} /></section>}
          {view.byChapter.length > 0 && (
            <section className="space-y-5">
              <H2>Locked · {view.byChapter.reduce((n, [, l]) => n + l.length, 0)}</H2>
              {view.byChapter.map(([c, list]) => (
                <div key={c}>
                  <div className="aside mb-2 flex items-baseline gap-2"><Link href={`/learn/${c}`} className="font-semibold hover:text-accent">{titleOf(c)}</Link><span className="text-[12px] text-faint">{list.length} question{list.length === 1 ? "" : "s"}</span></div>
                  <Grid list={list} />
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}
