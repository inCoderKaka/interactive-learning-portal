"use client";
// From any lesson or chapter to every way of practising it: quick questions, the chapter's full questions, a mock interview.
import Link from "next/link";
import { ArrowRight, Code2, Mic, Zap } from "lucide-react";
import { topicById } from "@/content";
import { useItems } from "@/lib/hooks";
import { COMPANY_LIST } from "@/content/companies/registry";
import type { Area } from "@/lib/types";

const MOCK: Record<Area, [string, string]> = { dsa: ["coding", "Coding round on this chapter"], hld: ["hld", "System design round"], lld: ["lld", "Object-oriented design round"], ai: ["ml", "ML system design round"], craft: ["behavioral", "Behavioural round"] };
export function KeepPractising({ page }: { page: string }) {
  const items = useItems(), t = topicById.get(page); if (!t) return null;
  const chapter = t.chapter ?? t.id, n = items.filter((i) => (i.kind === "problem" || i.kind === "design") && i.topic === chapter).length, [kind, mock] = MOCK[t.area], from = encodeURIComponent(`/learn/${page}`);
  // a page about one company practises that company; a page shared by several stays general
  const asks = COMPANY_LIST.filter((c) => c.qpage === page), same = COMPANY_LIST.filter((c) => c.chapter === chapter), co = asks.length === 1 ? asks[0] : same.length === 1 ? same[0] : undefined;
  const ways = [
    { href: `/play/${page}`, icon: Zap, title: "Quick play", sub: "Short questions on this page" },
    ...(n ? [{ href: `/practice/questions?topic=${chapter}`, icon: Code2, title: `${n} full question${n === 1 ? "" : "s"}`, sub: `Everything in ${topicById.get(chapter)?.title}` }] : []),
    ...(co ? [{ href: `/practice/questions?company=${co.id}`, icon: Code2, title: `Questions asked at ${co.name}`, sub: "With filters for topic and difficulty" }] : []),
    co ? { href: `/mock?kind=coding&company=${co.id}&from=${from}`, icon: Mic, title: "Mock interview", sub: `A round in ${co.name}'s style` } : { href: `/mock?kind=${kind}${t.area === "dsa" ? `&topics=${chapter}` : ""}&from=${from}`, icon: Mic, title: "Mock interview", sub: mock },
  ];
  return (
    <nav data-read-skip aria-label="Ways to practise this" className="grid gap-2 sm:grid-cols-3">
      {ways.map((w) => <Link key={w.href} href={w.href} className="card card-hover group flex items-center gap-3 p-4"><w.icon size={18} className="shrink-0 text-accent" /><span className="min-w-0 flex-1"><span className="block text-[15px] font-semibold">{w.title}</span><span className="block truncate text-[13px] text-mute">{w.sub}</span></span><ArrowRight size={16} className="shrink-0 text-faint transition-transform group-hover:translate-x-0.5" /></Link>)}
    </nav>
  );
}
