"use client";
// The page you're reading as a stretch of trail: a camp for every section, and a walker who moves as you read.
import { motion, useTransform } from "motion/react";
import { goTo, useWalk, useWalking, walked } from "@/lib/learn/walk";
import { cn } from "@/components/ui";

const ROW = 27, TOP = 15, sway = (y: number) => 14 + 4.5 * Math.sin(y / 15.5), yOf = (f: number) => TOP + f * ROW;
const path = (h: number) => Array.from({ length: Math.ceil(h / 4) + 1 }, (_, i) => { const y = Math.min(h, i * 4); return `${i ? "L" : "M"}${sway(y).toFixed(1)} ${y}`; }).join("");

/** Beside the lesson, under the name of the page you're on. */
export function PageTrail() {
  const camps = useWalk((s) => s.camps), at = useWalk((s) => s.at), n = camps.length, h = yOf(n - 1);
  const y = useTransform(walked, (f) => yOf(Math.min(f, n - 1))), x = useTransform(y, sway), cut = useTransform(y, (v) => `inset(0 0 ${Math.max(0, h - v)}px 0)`);
  if (n < 2) return null;
  return (
    <div className="relative mb-2 ml-[-6px]" style={{ height: n * ROW + 4 }}>
      <svg aria-hidden width="28" height={h} className="absolute left-0 top-0 overflow-visible"><path d={path(h)} fill="none" stroke="var(--color-line2)" strokeWidth="2" strokeLinecap="round" strokeDasharray=".1 5" /></svg>
      <motion.svg aria-hidden width="28" height={h} className="absolute left-0 top-0" style={{ clipPath: cut }}><path d={path(h)} fill="none" stroke="var(--color-accent)" strokeWidth="2.5" strokeLinecap="round" /></motion.svg>
      <ol>{camps.map((c, i) => { const past = i <= at, last = i === n - 1, cx = sway(yOf(i)); return (
        <li key={i} className="absolute inset-x-0" style={{ top: i * ROW, height: ROW }}>
          <svg aria-hidden width="13" height="12" viewBox="0 0 13 12" className="absolute" style={{ left: cx - 6.5, top: TOP - 8 }}>{last
            ? <path d="M3 11.5V1.2L10.5 3.8L3 6.6" fill={past ? "var(--color-accent)" : "var(--color-bg)"} stroke={past ? "var(--color-accent)" : "var(--color-line2)"} strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round" />
            : <path d="M1.2 10.8L6.5 1.6L11.8 10.8ZM6.5 5.6L4.7 10.8H8.3Z" fill={past ? "var(--color-accent)" : "var(--color-bg)"} stroke={past ? "var(--color-accent)" : "var(--color-line2)"} fillRule="evenodd" strokeWidth="1.4" strokeLinejoin="round" />}</svg>
          <button onClick={() => goTo(c)} title={c.title} aria-current={i === at ? "location" : undefined} className={cn("absolute inset-y-0 left-[38px] right-0 truncate text-left text-[13px] leading-[29px] transition-colors", i === at ? "text-text" : "text-faint hover:text-text")}>{c.title}</button>
        </li>); })}</ol>
      <motion.span aria-hidden className="absolute left-0 top-0" style={{ x, y }}><svg width="14" height="20" viewBox="0 0 14 20" className="absolute -left-[7px] -top-[19px]" style={{ filter: "drop-shadow(0 0 1.5px var(--color-bg)) drop-shadow(0 0 1.5px var(--color-bg))" }}><circle cx="7.6" cy="3.4" r="2.5" fill="var(--color-text)" /><path d="M7.4 7.2L6.8 12.4L4.4 18.6M6.8 12.4L9.8 18.6M7.6 8L11.4 11.6" fill="none" stroke="var(--color-text)" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" /><rect x="2.4" y="6.4" width="3.9" height="5.8" rx="1.5" fill="var(--color-accent)" /><path d="M11.8 9.4L12.6 19" stroke="var(--color-mute)" strokeWidth="1.1" strokeLinecap="round" /></svg></motion.span>
    </div>
  );
}

/** Keeps the walk going, and draws it across the top of the window: the only place phones have room for it. */
export function PageWalk({ page, color }: { page: string; color: string }) {
  useWalking(page, true);
  const n = useWalk((s) => s.camps.length), at = useWalk((s) => s.at), scaleX = useTransform(walked, (f) => (n ? Math.min(1, f / n) : 0));
  return (
    <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[60] h-[3px]">
      <motion.div className="h-full origin-left" style={{ scaleX, background: `linear-gradient(90deg, color-mix(in srgb, ${color} 55%, transparent), ${color})`, boxShadow: `0 0 12px ${color}` }} />
      {Array.from({ length: Math.max(0, n - 1) }, (_, i) => <i key={i} className="absolute top-0 h-[6px] w-[2px] rounded-b-full transition-colors xl:hidden" style={{ left: `${((i + 1) / n) * 100}%`, background: i < at ? color : "var(--color-line2)" }} />)}
    </div>
  );
}
