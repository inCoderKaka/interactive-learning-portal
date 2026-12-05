"use client";
import { motion } from "motion/react";
import { Crown, Gamepad2, Lock, Medal as MedalIcon, Play, Trophy } from "lucide-react";
import { LEVELS, type Level } from "@/lib/mastery";
import { cn } from "@/components/ui";
import { QuickPlay } from "./QuickPlay";

type QP = Parameters<typeof QuickPlay>[0];
/** A running round in a glowing card, with its title above (the arcade and the topic hub both use it). */
export function Stage({ title, ...p }: QP & { title: string }) {
  const color = p.color ?? "var(--color-accent)";
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center gap-2 text-[13px] text-mute"><Gamepad2 size={15} />{title}</div>
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-clip p-5 sm:p-7" style={{ borderColor: `color-mix(in srgb, ${color} 30%, var(--color-line))` }}>
        <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full blur-3xl" style={{ background: `color-mix(in srgb, ${color} 14%, transparent)` }} />
        <div className="relative"><QuickPlay {...p} /></div>
      </motion.div>
    </div>
  );
}

/** A mastery medal: bronze, silver, gold, or an empty ring for "new"; a crown when the chapter's boss is beaten. */
export function Medal({ level, boss, size = 16, faded }: { level: Level; boss?: boolean; size?: number; faded?: boolean }) {
  const l = LEVELS[level];
  const Icon = boss ? Crown : MedalIcon;
  return <span title={`${l.name}${boss ? " · boss beaten" : ""}${faded ? " (fading: play it again to keep it)" : ""}`} className={cn("inline-grid place-items-center", faded && "opacity-60")} style={{ color: level ? l.color : "var(--color-faint)" }}><Icon size={size} strokeWidth={level ? 2.2 : 1.6} /></span>;
}

/** A launch tile: icon, title, line of detail, and a play / locked footer. */
export function Tile({ icon: Icon, color, title, sub, meta, locked, done, onPlay, big }: { icon: typeof Play; color: string; title: string; sub: string; meta?: React.ReactNode; locked?: string; done?: boolean; onPlay: () => void; big?: boolean }) {
  return (
    <motion.button whileHover={locked ? undefined : { y: -3 }} whileTap={locked ? undefined : { scale: 0.98 }} onClick={locked ? undefined : onPlay} aria-disabled={!!locked}
      className={cn("card group relative overflow-clip text-left", big ? "p-5" : "p-4", locked && "cursor-default opacity-60")}>
      <div className="pointer-events-none absolute -bottom-16 -right-10 h-40 w-40 rounded-full opacity-60 blur-3xl transition-opacity group-hover:opacity-100" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)` }} />
      <div className="relative flex items-start gap-3.5">
        <span className={cn("grid shrink-0 place-items-center rounded-2xl", big ? "h-12 w-12" : "h-10 w-10")} style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}><Icon size={big ? 22 : 18} /></span>
        <div className="min-w-0 flex-1">
          <div className={cn("display font-semibold", big ? "text-lg" : "text-[15px]")}>{title}</div>
          <p className="mt-0.5 text-[12.5px] leading-relaxed text-mute">{sub}</p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12px]">
            {locked ? <span className="inline-flex items-center gap-1 text-faint"><Lock size={12} />{locked}</span>
              : done ? <span className="inline-flex items-center gap-1 font-semibold text-ok"><Trophy size={12} />Done · play again</span>
              : <span className="inline-flex items-center gap-1 font-semibold" style={{ color }}><Play size={12} fill="currentColor" />Play</span>}
            {meta}
          </div>
        </div>
      </div>
    </motion.button>
  );
}
