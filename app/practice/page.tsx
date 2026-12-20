"use client";
// Practice in one place: every way to recall or rehearse what you've read, and where to pick it up.
import Link from "next/link";
import { useMemo } from "react";
import { ArrowRight, Building2, Code2, Gamepad2, Layers, Mic, Workflow } from "lucide-react";
import { useStore } from "@/lib/store";
import { REVIEW_SESSION, useDue, useItems, useMockLabels } from "@/lib/hooks";
import { counts, topicById } from "@/content";
import { CHECKPOINTS } from "@/lib/interviews";
import { isUpcoming } from "@/lib/practice";
import { COMPANY_LIST } from "@/content/companies/registry";
import { focusCos, useFocus } from "@/lib/focus";
import { PageHead, btnClass, cn, fmtMin } from "@/components/ui";

/** one way to practise, with what's waiting there */
const Way = ({ href, icon: I, title, text, note }: { href: string; icon: typeof Mic; title: string; text: string; note?: string }) => <Link href={href} className="group flex items-center gap-4 border-t border-line py-4 first:border-0"><span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-text/7 text-accent"><I size={20} /></span><span className="min-w-0 flex-1"><span className="block text-[17px] font-semibold group-hover:text-accent">{title}</span><span className="block text-[14.5px] leading-snug text-mute">{text}</span></span>{note && <span className="num hidden text-[14px] text-mute sm:block">{note}</span>}<ArrowRight size={17} className="text-faint transition group-hover:translate-x-1 group-hover:text-accent" /></Link>;

export default function PracticePage() {
  const due = useDue(), items = useItems(), progress = useStore((s) => s.progress), focus = useFocus(), mocks = useMockLabels(), n = Math.min(REVIEW_SESSION, due.length), suggested = [...mocks.values()][0];
  const open = useMemo(() => items.filter((i) => counts(i) && (i.kind === "problem" || i.kind === "design") && progress[i.id]?.status !== "done" && isUpcoming(i, progress)).slice(0, 5), [items, progress]);
  const solved = items.filter((i) => i.kind === "problem" && progress[i.id]?.status === "done").length, problems = items.filter((i) => i.kind === "problem" && counts(i)).length, cos = COMPANY_LIST.filter((c) => !focus || focusCos([c.id], focus).length);
  return (
    <div>
      <PageHead tall={58} title={n ? <>{n} card{n === 1 ? "" : "s"} are<br />ready to fade</> : <>Nothing is<br />fading today</>} sub={n ? "Review them first, then put something under pressure." : "Use the time on a question or a mock interview."} right={<>{n > 0 && <Link href="/review" className={btnClass("primary")}><Layers size={16} />Review {n}</Link>}<Link href={suggested?.href ?? "/mock"} className={btnClass(n ? "soft" : "primary")}><Mic size={16} />Mock interview</Link></>} />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)]">
        <section className="card px-6 py-3 sm:px-7">
          <Way href="/review" icon={Layers} title="Review cards" text="Pages and problems come back just before you'd forget them" note={n ? `${n} today` : "None today"} />
          <Way href="/practice/questions" icon={Code2} title="Questions" text="Every coding problem and design exercise, by topic, difficulty or company" note={`${solved} of ${problems} solved`} />
          <Way href="/practice/companies" icon={Building2} title="By company" text="What each company asks, recent experiences, and a mock in its style" note={`${cos.length} companies`} />
          <Way href="/mock" icon={Mic} title="Mock interviews" text="By voice or text: one round, a full loop, a friend, or swap seats" />
          <Way href="/interviews" icon={Workflow} title="Design questions in course order" text="Each one opens when you've read the pages it needs" note={`${CHECKPOINTS.length} checkpoints`} />
          <Way href="/play" icon={Gamepad2} title="Quick play" text="Daily round, lightning, survival, and the questions you got wrong" />
        </section>
        <section className="card p-6 sm:p-7">
          <h2 className="display text-[22px] font-semibold">Ready to solve</h2><p className="text-[14.5px] text-mute">From chapters you&apos;ve started</p>
          <div className="mt-2">{open.map((i) => <Link key={i.id} href={i.href} className="group flex items-center gap-3 border-t border-line py-3 first:border-0"><span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-semibold group-hover:text-accent">{i.title}</span><span className="block truncate text-[14px] text-mute">{topicById.get(i.topic)?.title}</span></span><span className="num text-[14px] text-mute">{fmtMin(i.est)}</span></Link>)}{!open.length && <p className="py-6 text-mute">Read a page first, and its exercises show up here.</p>}</div>
          {suggested && <Link href={suggested.href} className={cn("mt-4 block rounded-2xl border border-line bg-panel2 p-4 hover:border-accent/60")}><span className="block text-[14px] text-mute">Suggested mock</span><span className="block text-[16px] font-semibold">{suggested.title}</span><span className="mt-0.5 block text-[14px] text-mute">{suggested.reason}</span></Link>}
        </section>
      </div>
    </div>
  );
}
