"use client";
// The frame all three settings pages share: the sections on the left, an index that follows you on the right, and the way to
// the other two. The list of sections is in lib/sitemap.ts, so search finds them too.
import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { SETTINGS, type Place } from "@/lib/sitemap";
import { PageHead, cn } from "@/components/ui";

export const input = "h-10 w-full rounded-xl border border-line bg-bg px-3 text-sm outline-none focus:border-accent/60";

export function Section({ id, title, sub, children }: { id: string; title: string; sub?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} data-set className="card scroll-mt-24 p-6">
      <h2 className="display text-[21px] font-semibold">{title}</h2>
      {sub && <p className="mt-1 max-w-2xl text-[14.5px] leading-relaxed text-mute">{sub}</p>}
      <div className="mt-5">{children}</div>
    </section>
  );
}
export function Tick({ on, onChange, title, children }: { on: boolean; onChange: (v: boolean) => void; title: string; children: ReactNode }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-panel2 p-4">
      <input type="checkbox" checked={on} onChange={(e) => onChange(e.target.checked)} className="mt-1 accent-accent" />
      <span><span className="block text-[15px] font-semibold">{title}</span><span className="block text-[14px] leading-relaxed text-mute">{children}</span></span>
    </label>
  );
}

const OTHERS = { common: ["learn", "career"], learn: ["common", "career"], career: ["common", "learn"] } as const;
const ABOUT = { common: "You, the look, AI key, privacy, account", learn: "Lessons, practice, mock interviews", career: "Applications, resumes, imports" };

export function SettingsFrame({ which, children }: { which: Place | "common"; children: ReactNode }) {
  const page = SETTINGS[which], [on, setOn] = useState(page.sections[0].id);
  // sections appear as their data loads, so a link to one is followed once it is there
  useEffect(() => { const go = () => { const id = location.hash.slice(1); if (id) document.getElementById(id)?.scrollIntoView({ block: "start" }); }; const t = setTimeout(go, 60); addEventListener("hashchange", go); return () => { clearTimeout(t); removeEventListener("hashchange", go); }; }, []);
  useEffect(() => { const f = () => { const l = [...document.querySelectorAll<HTMLElement>("[data-set]")], end = innerHeight + scrollY > document.documentElement.scrollHeight - 40; setOn((end ? l.at(-1) : l.filter((x) => x.getBoundingClientRect().top < innerHeight * 0.38).at(-1))?.id ?? page.sections[0].id); }; f(); addEventListener("scroll", f, { passive: true }); return () => removeEventListener("scroll", f); }, [page]);
  return (
    <div>
      <PageHead tall={42} title={page.label} sub={page.sub} />
      <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 lg:grid-cols-[minmax(0,780px)_minmax(0,230px)]">
        <nav aria-label="Sections" className="card order-first flex gap-1 overflow-x-auto p-1.5 [scrollbar-width:none] lg:sticky lg:top-24 lg:order-last lg:grid lg:p-2.5">
          {page.sections.map((s) => <a key={s.id} href={"#" + s.id} aria-current={on === s.id ? "true" : undefined} className={cn("whitespace-nowrap rounded-xl px-3 py-2 text-[14.5px] transition-colors", on === s.id ? "bg-text/10 font-semibold" : "text-mute hover:text-text")}>{s.label}</a>)}
        </nav>
        <div className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4">
          {children}
          <div className="grid gap-3 sm:grid-cols-2">{OTHERS[which].map((o) => <Link key={o} href={SETTINGS[o].href} className="card card-hover group flex items-center gap-3 p-5"><span><span className="block text-[16px] font-semibold group-hover:text-accent">{SETTINGS[o].label}</span><span className="text-[14px] text-mute">{ABOUT[o]}</span></span><ArrowRight size={17} className="ml-auto shrink-0 text-mute" /></Link>)}</div>
        </div>
      </div>
    </div>
  );
}
