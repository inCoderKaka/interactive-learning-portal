"use client";
import Link from "next/link";
import { Check, Flag, Lock, Mic } from "lucide-react";
import { useStore } from "@/lib/store";
import { topicById } from "@/content";
import { checkpointByPage, interviewById, isSolved, isUnlocked, missing, questionsAt } from "@/lib/interviews";
import { btnClass } from "../ui";

/** End of the chapter page that completes the prerequisites of the chapter's interview questions: invite a mock. */
export function CheckpointCard({ page }: { page: string }) {
  const progress = useStore((s) => s.progress);
  const ck = checkpointByPage.get(page);
  if (!ck) return null;
  const done = progress[ck.id]?.status === "done";
  const qs = ck.opens.map((id) => interviewById.get(id)!);
  const ready = qs.filter((d) => isUnlocked(d, progress));
  const others = questionsAt(ck).filter((d) => !ck.opens.includes(d.id) && isUnlocked(d, progress) && !isSolved(d, progress));
  // pages still to finish before the first question opens (the closest one to ready)
  const left = ready.length ? 0 : Math.min(...qs.map((d) => missing(d, progress).length));
  const chapter = topicById.get(ck.chapter)?.title ?? "this chapter";
  const href = `/interviews?at=${page}&from=${encodeURIComponent(`/learn/${page}`)}`;
  const n = qs.length;
  const head = done ? `Mock interview done for ${chapter}`
    : ready.length ? `You're ready for a mock interview: ${ready.length === n ? (n === 1 ? "1 question" : `${n} questions`) : `${ready.length} of ${n} questions`}`
    : `Finish ${left} more page${left === 1 ? "" : "s"} to unlock ${n === 1 ? "this chapter's interview question" : `this chapter's ${n} interview questions`}`;
  return (
    <section className="card overflow-hidden border-accent/30" data-read-block data-read-text={`Mock interview checkpoint. ${head}: ${qs.map((d) => d.title).join(", ")}.`}>
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl border border-accent/40 text-accent">{done ? <Check size={19} /> : ready.length ? <Flag size={19} /> : <Lock size={18} />}</span>
        <div className="min-w-0 flex-1">
          <div className="eyebrow text-accent">Chapter checkpoint · mock interview</div>
          <div className="display mt-0.5 text-[17px] font-semibold">{head}</div>
          <ul className="mt-2 space-y-1 text-[13.5px]">{qs.map((d) => <li key={d.id} className="flex items-center gap-2">{isSolved(d, progress) ? <Check size={13} className="text-ok" /> : isUnlocked(d, progress) ? <span className="h-1.5 w-1.5 rounded-full bg-accent" /> : <Lock size={11} className="text-faint" />}{d.title}</li>)}</ul>
          <p className="mt-2 text-[13px] text-mute">
            {done ? "Come back any time to practise the others." : `${ready.length ? "Pick" : "Once they unlock, pick"} any one and do a full mock interview with a whiteboard and an AI interviewer, the way the real round works. One is enough to tick this off your plan.`}
            {others.length > 0 && ` ${others.length} question${others.length > 1 ? "s" : ""} from earlier chapters ${others.length > 1 ? "are" : "is"} also ready.`}
          </p>
        </div>
        <Link href={href} className={btnClass(done || !ready.length ? "soft" : "primary", "md", "shrink-0")}><Mic size={15} />{done ? "See interviews" : ready.length ? "Choose a question" : "See what they need"}</Link>
      </div>
    </section>
  );
}
