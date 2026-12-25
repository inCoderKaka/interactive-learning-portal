"use client";
// Around a question: what you handed in before, and the next question like this one.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpen, Check, Copy, History, PencilLine } from "lucide-react";
import { topicById } from "@/content";
import { FeedbackView } from "@/components/Work";
import { pageOfProblem } from "@/components/tree/model";
import { Button, cn, fmtMin } from "@/components/ui";
import { useItems } from "@/lib/hooks";
import { nextQuestion } from "@/lib/next-question";
import { CODE_KINDS, codeOf, verdictOf } from "@/lib/solve";
import { useStore } from "@/lib/store";
import type { Attempt, Item } from "@/lib/types";

const COLOR = { correct: "var(--color-ok)", partial: "var(--color-warn)", incorrect: "var(--color-bad)" };
const when = (at: number) => new Date(at).toLocaleString("en-GB", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });

function Past({ a, open, toggle, load }: { a: Attempt; open: boolean; toggle: () => void; load: (code: string) => void }) {
  const { code, explanation } = codeOf(a.input), f = a.feedback, [copied, setCopied] = useState(false), mock = a.kind === "mock-code";
  return (
    <li>
      <button onClick={toggle} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-3 text-left hover:bg-text/[0.035]">
        <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: f ? COLOR[f.verdict] : "var(--color-faint)" }} />
        <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{mock ? "Written in a mock interview" : f ? verdictOf(f).label : "Not reviewed"}</span><span className="block text-[12.5px] text-mute">{when(a.at)}{f?.complexity && `, ${f.complexity.time} time, ${f.complexity.space} space`}</span></span>
        {f && <span className="num text-[15px] font-semibold">{f.score}</span>}
      </button>
      {open && (
        <div className="space-y-3 px-5 pb-5">
          <pre className="code max-h-[420px] overflow-auto text-[12.5px]">{code}</pre>
          {explanation && <p className="rounded-xl border border-line bg-bg/60 p-3 text-[13.5px] leading-relaxed"><span className="text-mute">Your explanation: </span>{explanation}</p>}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" onClick={() => load(code)}><PencilLine size={14} />Open in the editor</Button>
            <Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard?.writeText(code).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy"}</Button>
          </div>
          {f && <FeedbackView f={f} />}
        </div>
      )}
    </li>
  );
}

/** Every solution you handed in for this problem, newest first, with its code and its review. */
export function PastSolutions({ id, load, className }: { id: string; load: (code: string) => void; className?: string }) {
  const attempts = useStore((s) => s.attempts), user = useStore((s) => s.user?.id), fetchAttempts = useStore((s) => s.fetchAttempts), [open, setOpen] = useState<string | null>(null);
  useEffect(() => { void fetchAttempts(id); }, [id, user, fetchAttempts]); // older ones than this device keeps
  const mine = useMemo(() => attempts.filter((a) => a.item === id && CODE_KINDS.includes(a.kind)).sort((a, b) => b.at - a.at), [attempts, id]);
  if (!mine.length) return null;
  return (
    <section className={cn("card overflow-hidden", className)} aria-labelledby="past">
      <div className="flex items-center justify-between px-5 py-4"><h2 id="past" className="display flex items-center gap-2 text-[17px] font-semibold"><History size={16} className="text-mute" />Your solutions</h2><span className="num text-[13px] text-mute">{mine.length}</span></div>
      <ul className="divide-y divide-line border-t border-line">{mine.map((a) => <Past key={a.id} a={a} open={open === a.id} toggle={() => setOpen(open === a.id ? null : a.id)} load={load} />)}</ul>
    </section>
  );
}

const pageOf = (i: Item) => (i.kind === "problem" ? pageOfProblem(i.id) : i.topic);
/** The next open question of the same lesson or chapter, so practising a chapter doesn't mean going back to its list each time. */
export function NextInChapter({ id, blind }: { id: string; blind?: boolean }) {
  const items = useItems(), progress = useStore((s) => s.progress), n = useMemo(() => nextQuestion(items, progress, id, pageOf), [items, progress, id]);
  if (!n) return null;
  const me = items.find((i) => i.id === id)!, page = topicById.get(pageOf(me) ?? me.topic) ?? topicById.get(me.topic), place = n.where === "lesson" ? page : topicById.get(me.topic);
  const more = n.left > 1 ? `${n.left} left here` : n.left === 1 ? "the last one here" : "";
  return (
    <section data-read-skip className="card p-5">
      <div className="flex items-baseline justify-between gap-3"><h2 className="display text-[17px] font-semibold">{n.item ? (blind ? "Next question in this chapter" : `Next in ${place?.title ?? "this chapter"}`) : "Every question here is done"}</h2>{more && <span className="num shrink-0 text-[13px] text-mute">{more}</span>}</div>
      {n.item && (
        <Link href={n.item.href} className="group mt-3 flex items-center gap-4 rounded-xl border border-line bg-panel2 p-4 transition hover:border-accent/50">
          <span className="min-w-0 flex-1"><span className="block truncate text-[15.5px] font-semibold">{n.item.title}</span><span className="mt-0.5 block text-[13px] text-mute">{fmtMin(n.item.est)}{n.item.tier === 1 && ", must know"}</span></span>
          <ArrowRight size={18} className="shrink-0 text-accent transition group-hover:translate-x-1" />
        </Link>
      )}
      {page && !blind && <Link href={`/learn/${page.id}`} className="mt-3 inline-flex items-center gap-1.5 text-[13.5px] text-mute hover:text-text"><BookOpen size={14} />Back to {page.title}</Link>}
    </section>
  );
}
