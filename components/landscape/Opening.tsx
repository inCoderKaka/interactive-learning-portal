"use client";
// How a lesson, a question or an exercise opens: its title over its own place on the mountain, the way up the site, and
// the things you can do with it.
import Link from "next/link";
import type { ReactNode } from "react";
import { ChevronRight } from "lucide-react";

export function Opening({ trail, title, sub, meta, actions, tall = 62, read }: { trail: { href: string; label: string }[]; title: ReactNode; sub?: ReactNode; meta?: ReactNode; actions?: ReactNode; tall?: number; /** mark the title and summary for the read-aloud narrator */ read?: boolean }) {
  const r = read ? { "data-read-block": true } : {};
  return (
    <header data-head className="pointer-events-none flex flex-col pb-8 pt-4 animate-rise [&_a]:pointer-events-auto [&_button]:pointer-events-auto" style={{ minHeight: `${tall}vh` }}>
      <div className="head-sheet max-w-[640px]">
        <nav data-read-skip data-sky aria-label="Where this is" className="sky-sub mb-4 flex flex-wrap items-center gap-x-1 gap-y-0.5 text-[14.5px] text-mute">{trail.map((t, i) => <span key={t.href} className="flex items-center gap-1">{i > 0 && <ChevronRight size={14} className="text-faint" />}<Link href={t.href} className="hover:text-text">{t.label}</Link></span>)}</nav>
        <h1 {...r} {...(read ? { "data-read-kind": "heading", "data-read-title": true } : {})} data-sky className="sky inline-block text-[clamp(32px,4.1vw,56px)]">{title}</h1>
        {sub && <p {...r} data-sky className="sky-sub mt-4 max-w-[560px] text-[17px] leading-[27px]">{sub}</p>}
        {meta && <div data-read-skip data-sky className="mt-4 flex max-w-max flex-wrap items-center gap-2">{meta}</div>}
        {actions && <div data-read-skip data-sky className="mt-5 flex max-w-max flex-wrap items-center gap-2">{actions}</div>}
      </div>
    </header>
  );
}
