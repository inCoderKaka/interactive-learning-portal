"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, Play, Sunrise } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFocus, useHidden } from "@/lib/focus";
import { loadBanks, type Q } from "@/lib/bank";
import { chaptersOfPages, recentPages, warmupRound, WARM_SIZE } from "@/lib/rounds";
import { bumpWeek, updatePlay, usePlay } from "@/lib/play";
import { todayISO } from "@/lib/srs";
import { topicById } from "@/content";
import { Button, cn } from "@/components/ui";
import { QuickPlay } from "./QuickPlay";

/**
 * Fresh warm-up (req4 #20): five quick questions from the pages you finished in the last three days, to lock in what
 * you just learned. Once a day; shown on Home and on Play. Hidden when nothing was finished recently.
 */
export function Warmup({ compact }: { compact?: boolean }) {
  const progress = useStore((s) => s.progress);
  const focus = useFocus();
  const hidden = useHidden();
  const play = usePlay();
  const today = todayISO();
  const pages = useMemo(() => recentPages(progress, 3, today).filter((p) => !hidden.has(p)), [progress, today, hidden]);
  const key = pages.join(",");
  const [qs, setQs] = useState<{ key: string; qs: Q[] } | null>(null);
  const [on, setOn] = useState(false);
  useEffect(() => {
    if (!key) return;
    let live = true;
    const ps = key.split(",");
    loadBanks(chaptersOfPages(ps), focus).then((b) => live && setQs({ key, qs: b }));
    return () => { live = false; };
  }, [key, focus]);
  // the round is fixed when it starts, so answering doesn't reshuffle it
  const [round, setRound] = useState<Q[] | null>(null);
  const ready = qs?.key === key ? qs.qs : null;
  const preview = useMemo(() => (ready ? warmupRound(ready, pages, play.seen, today) : []), [ready, pages, today]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!pages.length) return null;
  const done = !!play.warm[today];
  const names = pages.slice(0, 3).map((p) => topicById.get(p)?.title).filter(Boolean) as string[];

  return (
    <section className={cn("card relative overflow-clip", compact ? "p-4 sm:p-5" : "p-5 sm:p-6", on && "lg:col-span-2")} style={{ borderColor: "color-mix(in srgb, var(--color-warn) 28%, var(--color-line))" }}>
      <div className="pointer-events-none absolute -left-16 -top-20 h-56 w-56 rounded-full blur-3xl" style={{ background: "color-mix(in srgb, var(--color-warn) 12%, transparent)" }} />
      <AnimatePresence mode="wait" initial={false}>
        {on && round ? (
          <motion.div key="play" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative">
            <QuickPlay entries={round} mode="warmup" color="var(--color-warn)" again={false} onExit={() => setOn(false)}
              onDone={() => { if (!done) { updatePlay((s) => ({ ...s, warm: { ...s.warm, [today]: true } })); bumpWeek((w) => ({ ...w, warmups: w.warmups + 1 })); } }} />
          </motion.div>
        ) : (
          <motion.div key="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="relative flex flex-wrap items-center gap-4">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-warn/15 text-warn"><Sunrise size={20} /></span>
            <div className="min-w-0 flex-1">
              <div className="eyebrow text-warn">Fresh warm-up</div>
              <div className="display text-[16px] font-semibold">{done ? "Warmed up for today" : `${WARM_SIZE} quick questions on what you just finished`}</div>
              <p className="mt-0.5 truncate text-[12.5px] text-mute">From {names.join(", ")}{pages.length > 3 ? ` and ${pages.length - 3} more` : ""}</p>
            </div>
            <Button variant={done ? "soft" : "primary"} disabled={!preview.length} onClick={() => { setRound(preview); setOn(true); }}>
              {done ? <><Check size={15} />Again</> : <><Play size={15} fill="currentColor" />{preview.length ? "Warm up" : "Loading…"}</>}
            </Button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
