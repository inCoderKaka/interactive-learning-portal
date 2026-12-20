"use client";
// After a mock interview: back to the question, to the lesson behind it, or wherever you came from.
import Link from "next/link";
import { ArrowLeft, BookOpen, Code2, Layers } from "lucide-react";
import { designById, problemById, topicById } from "@/content";
import { btnClass } from "@/components/ui";

export function AfterMock({ id, from }: { id: string; from?: string }) {
  const p = problemById.get(id), d = designById.get(id), lesson = topicById.get(p?.sub ?? p?.topic ?? d?.topic ?? ""); if (!p && !d && !from) return null;
  return (
    <section className="card p-5">
      <h2 className="display text-[20px] font-semibold">Where next</h2>
      <div className="mt-3 flex flex-wrap gap-2">
        {from && <Link href={from} className={btnClass("primary")}><ArrowLeft size={16} />Back to where you were</Link>}
        {lesson && <Link href={`/learn/${lesson.id}`} className={btnClass()}><BookOpen size={16} />Read {lesson.title}</Link>}
        {(p || d) && <Link href={p ? `/problem/${p.id}` : `/design/${d!.id}`} className={btnClass()}><Code2 size={16} />Open the question</Link>}
        <Link href="/practice" className={btnClass()}><Layers size={16} />More practice</Link>
      </div>
    </section>
  );
}
