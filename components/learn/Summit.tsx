"use client";
// The end of a page, once it's marked as read: the trail behind you, and what's left of the chapter.
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight } from "lucide-react";
import { clock, useWalk } from "@/lib/learn/walk";
import { btnClass } from "@/components/ui";

const ridge = (x: number) => 96 - 74 * x ** 1.35 - 5 * Math.sin(x * 17) * (1 - x), X = (x: number) => 14 + x * 262;

export function Summit({ page, title, right, of, chapter, done, total, next }: { page: string; title: string; right?: number; of?: number; chapter?: string; done: number; total: number; next?: { href: string; title: string } }) {
  const box = useRef<HTMLElement>(null), n = Math.max(3, useWalk((s) => s.camps.length)), far = useWalk((s) => s.far), [min] = useState(() => (clock.page === page ? Math.round(clock.sec / 60) : 0));
  useEffect(() => { const calm = matchMedia("(prefers-reduced-motion: reduce)").matches; box.current?.scrollIntoView({ block: "center", behavior: calm ? "auto" : "smooth" }); }, []);
  const pts = Array.from({ length: 61 }, (_, i) => `${i ? "L" : "M"}${X(i / 60).toFixed(1)} ${ridge(i / 60).toFixed(1)}`).join(""), top = [X(1), ridge(1)];
  const facts = [min > 0 && `${min} min on this page`, far >= 0 && `${Math.min(n, far + 1)} of ${n} sections`, !!of && right !== undefined && `${right} of ${of} questions right`].filter(Boolean) as string[];
  return (
    <section ref={box} data-read-skip role="status" className="card grid items-center gap-x-8 gap-y-5 overflow-hidden p-5 sm:grid-cols-[minmax(0,1fr)_300px] sm:p-6">
      <div className="min-w-0">
        <h2 className="display text-[22px] font-semibold leading-tight">You reached the top of {title}</h2>
        {facts.length > 0 && <p className="mt-2 text-[14.5px] text-mute">{facts.join(", ")}.</p>}
        {chapter && <p className="mt-1 text-[14.5px] text-mute">{done >= total ? `That was the last page of ${chapter}.` : `${done} of ${total} pages done in ${chapter}.`}</p>}
        {next && <Link href={next.href} className={btnClass("primary", "md", "mt-4 max-w-full")}><span className="truncate">Next: {next.title}</span><ArrowRight size={15} className="shrink-0" /></Link>}
      </div>
      <svg viewBox="0 0 300 112" aria-hidden className="summit w-full max-w-[340px]">
        <path d={`${pts}L300 60V112H14Z`} fill="var(--color-text)" opacity=".07" />
        <path d={`M${top[0]} ${top[1]}L300 60`} fill="none" stroke="var(--color-line2)" strokeWidth="2" strokeLinecap="round" />
        <path d={pts} pathLength={1} className="summit-way" fill="none" stroke="var(--color-accent)" strokeWidth="3" strokeLinecap="round" />
        {Array.from({ length: n - 1 }, (_, i) => { const x = (i + 0.4) / (n - 0.4); return <path key={i} d={`M${X(x) - 5} ${ridge(x) - 0.5}l5 -8.5l5 8.5z`} fill="var(--color-panel)" stroke="var(--color-accent)" strokeWidth="1.6" strokeLinejoin="round" />; })}
        <g className="summit-flag" style={{ transformOrigin: `${top[0]}px ${top[1]}px` }}><path d={`M${top[0]} ${top[1]}v-17`} stroke="var(--color-text)" strokeWidth="2" strokeLinecap="round" /><path d={`M${top[0]} ${top[1] - 17}l15 4.5l-15 5z`} fill="var(--color-accent)" /></g>
      </svg>
    </section>
  );
}
