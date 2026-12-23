"use client";
import clsx from "clsx";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import rehypeKatex from "rehype-katex";
import { useMemo, type ButtonHTMLAttributes, type ReactNode } from "react";
import type { Components } from "react-markdown";
import { Term, rehypeGlossary, useGlossaryArea, useGlossaryOn } from "./Glossary";
import type { Area } from "@/lib/types";
import { areaOf } from "@/content";

export const cn = clsx;

/**
 * Markdown. `math` turns on $inline$ and $$display$$ TeX (off by default so prices like "$5" stay text).
 * Glossary terms get a hover definition (see components/Glossary.tsx) unless `plain` is set or the learner turned it off.
 */
export function Md({ children, className, math, plain }: { children: string; className?: string; math?: boolean; plain?: boolean }) {
  const area = useGlossaryArea();
  const on = useGlossaryOn() && !plain;
  const gl = useMemo(() => (on ? rehypeGlossary(area) : null), [on, area]);
  const components = useMemo<Components>(() => ({
    dfn: ({ node, children: c, ...p }) => { void node; const k = (p as Record<string, unknown>)["data-k"] as string | undefined; return k ? <Term k={k} area={area}>{c}</Term> : <dfn>{c}</dfn>; },
  }), [area]);
  const rehype = [...(math ? [[rehypeKatex, { throwOnError: false, strict: "ignore" }]] : []), ...(gl ? [gl] : [])] as never[];
  return (
    <div className={cn("md", className)}>
      <ReactMarkdown remarkPlugins={math ? [remarkGfm, [remarkMath, { singleDollarTextMath: true }]] : [remarkGfm]} rehypePlugins={rehype} components={components}>{children}</ReactMarkdown>
    </div>
  );
}

type BtnVariant = "primary" | "ghost" | "soft" | "danger";
type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant; size?: "sm" | "md" };
/** Button styling, also for links that should look like buttons. */
export const btnClass = (variant: BtnVariant = "soft", size: "sm" | "md" = "md", className?: string) => cn(
  "inline-flex items-center justify-center gap-2 rounded-xl font-medium transition active:scale-[0.97] disabled:opacity-40 whitespace-nowrap",
  size === "sm" ? "h-8 px-3 text-[13px]" : "h-10 px-4 text-sm",
  variant === "primary" && "bg-fill text-onfill hover:brightness-110 shadow-[0_0_24px_-6px_var(--color-fill)]",
  variant === "soft" && "bg-panel2 border border-line hover:border-line2 text-text",
  variant === "ghost" && "text-mute hover:text-text hover:bg-text/5",
  variant === "danger" && "bg-bad/10 text-bad border border-bad/30 hover:bg-bad/20",
  className,
);
export function Button({ variant = "soft", size = "md", className, ...p }: BtnProps) {
  return <button {...p} className={btnClass(variant, size, className)} />;
}

export function Pill({ children, color, className }: { children: ReactNode; color?: string; className?: string }) {
  return (
    <span
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium", className)}
      style={color ? { color, borderColor: `color-mix(in srgb, ${color} 35%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` } : undefined}
    >
      {children}
    </span>
  );
}

export function AreaPill({ area }: { area: Area }) {
  const a = areaOf(area);
  return <Pill color={a.color}>{a.short}</Pill>;
}

export const DIFF = { E: { label: "Easy", color: "var(--color-ok)" }, M: { label: "Medium", color: "var(--color-warn)" }, H: { label: "Hard", color: "var(--color-bad)" } };

export function Ring({ value, size = 56, stroke = 5, color = "var(--color-accent)", children }: { value: number; size?: number; stroke?: number; color?: string; children?: ReactNode }) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.max(0, Math.min(1, value || 0));
  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-track)" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c * (1 - v)} style={{ transition: "stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)" }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-xs font-semibold num">{children}</div>
    </div>
  );
}

export function Bar({ value, color = "var(--color-accent)", className }: { value: number; color?: string; className?: string }) {
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-track", className)}>
      <div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${Math.max(0, Math.min(1, value || 0)) * 100}%`, background: color }} />
    </div>
  );
}

/** A page's opening: its title over the mountain, with room to see where you are. `tall` is the height of that opening. */
export function PageHead({ title, sub, right, tall = 46, children }: { eyebrow?: string; title: ReactNode; sub?: ReactNode; right?: ReactNode; tall?: number; children?: ReactNode }) {
  return (
    <header data-head className="pointer-events-none flex flex-col pb-8 pt-6 animate-rise [&_a]:pointer-events-auto [&_button]:pointer-events-auto" style={{ minHeight: `min(${tall}vh, ${tall * 10}px)` }}>
      <div className="head-sheet contents"><div className="max-w-[640px]"><h1 data-sky className="sky inline-block text-[clamp(36px,5vw,68px)]">{title}</h1>{sub && <div data-sky className="sky-sub mt-4 max-w-[520px] text-[17px] leading-[26px]">{sub}</div>}</div>
      {right && <div data-sky className="mt-5 flex max-w-max flex-wrap items-center gap-2 [&>*]:shadow-none">{right}</div>}
      {children}</div>
    </header>
  );
}

export function Empty({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <div className="card grid place-items-center px-6 py-14 text-center">
      <div className="display text-lg font-semibold">{title}</div>
      {children && <div className="mt-2 max-w-md text-sm text-mute">{children}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ tabs, value, onChange }: { tabs: { id: T; label: ReactNode }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 overflow-x-auto rounded-xl border border-line bg-panel p-1" role="tablist">
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} onClick={() => onChange(t.id)}
          className={cn("whitespace-nowrap rounded-lg px-3 py-1.5 text-[13px] font-medium transition", value === t.id ? "bg-panel2 text-text shadow-inner" : "text-mute hover:text-text")}>
          {t.label}
        </button>
      ))}
    </div>
  );
}

export const fmtMin = (m: number) => (m >= 60 ? `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}` : `${m}m`);
export const fmtClock = (sec: number) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(Math.max(0, sec) % 60).padStart(2, "0")}`;
