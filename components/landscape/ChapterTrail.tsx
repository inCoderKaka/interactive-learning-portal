"use client";
// The pages of this chapter as a stretch of trail, beside the lesson. "Every page" opens the whole contents.
import Link from "next/link";
import { ListTree } from "lucide-react";
import { useStore } from "@/lib/store";
import { subsOf, topicById } from "@/content";
import { stageOf } from "@/lib/stage";
import { cn } from "@/components/ui";
import { PageTrail } from "@/components/learn/PageTrail";
import { useWalk } from "@/lib/learn/walk";

export function ChapterTrail({ current, onAll }: { current?: string; onAll: () => void }) {
  const progress = useStore((s) => s.progress), walking = useWalk((s) => s.page), t = current ? topicById.get(current) : undefined, ch = t?.chapter ? topicById.get(t.chapter) : t, subs = ch ? subsOf(ch.id) : [];
  if (!ch) return null;
  return (
    <nav aria-label="This chapter" className="rounded-2xl bg-bg/70 p-3 text-[14.5px] leading-[20px] backdrop-blur-md">
      <Link href={`/learn/${ch.id}`} className={cn("mb-2 block pl-8 text-[16px] font-semibold hover:text-accent", current === ch.id && "text-accent")}>{ch.title}</Link>
      {current === ch.id && walking === ch.id && <PageTrail />}
      <ol>{subs.map((s, i) => { const st = stageOf(progress[`t-${s.id}`]), d = st === "completed" || st === "revised", on = s.id === current; return (
        <li key={s.id} className="relative">
          {i < subs.length - 1 && !(on && walking === s.id) && <span className={cn("absolute left-[7px] top-[22px] h-[calc(100%-12px)] w-0.5", d ? (st === "revised" ? "bg-accent" : "bg-accent/50") : "bg-line2/70")} />}
          <span className={cn("absolute left-px top-[11px] h-[14px] w-[14px] rounded-full border-[3px]", st === "revised" ? "border-accent bg-accent" : d ? "border-accent/60 bg-accent/40" : on ? "border-accent bg-bg" : "border-line2 bg-bg")} style={on ? { boxShadow: "0 0 0 5px color-mix(in srgb, var(--color-accent) 24%, transparent)" } : undefined} />
          <Link href={`/learn/${s.id}`} aria-current={on ? "page" : undefined} className={cn("block py-2 pl-8 pr-1", on ? "font-semibold text-text" : "text-mute hover:text-text")}>{s.title}</Link>
          {on && walking === s.id && <PageTrail />}
        </li>); })}</ol>
      <button onClick={onAll} className="mt-2 flex items-center gap-2 pl-8 text-mute hover:text-text"><ListTree size={15} />Every page</button>
    </nav>
  );
}
