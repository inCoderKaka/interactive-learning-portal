"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Gamepad2, Play, Trophy } from "lucide-react";
import { usePlay } from "@/lib/play";
import { eagerBank } from "@/lib/bank";
import { pickRound } from "@/lib/rounds";
import { masteryOf, LEVELS } from "@/lib/mastery";
import BANK_COUNTS from "@/content/games/bank-counts.json";
import { Medal } from "./Stage";
import { KIND_LABEL } from "@/lib/drills";
import type { DrillKind } from "@/lib/types";
import { Button } from "@/components/ui";
import { KIND_ICON, QuickPlay } from "./QuickPlay";

/**
 * The topic page's quick-play block: a compact launch card that opens a ten-question round in place (drills, quiz,
 * flashcards and games of this chapter, weighted to what you need), and links to the chapter's full play hub.
 */
export function TopicPlay({ topicId, color }: { topicId: string; color: string }) {
  const bank = useMemo(() => eagerBank(topicId), [topicId]);
  const play = usePlay();
  const [on, setOn] = useState(false);
  const [entries, setEntries] = useState(() => bank.slice(0, 10));
  if (!bank.length) return null;
  const total = (BANK_COUNTS as Record<string, number>)[topicId] ?? bank.length;
  const m = masteryOf(play, topicId);
  const kinds = [...new Set(bank.map((e) => e.d.kind))] as DrillKind[];
  const best = play.topics[topicId];
  return (
    <section data-read-block data-read-text={`Time to play: a ten-question round on this topic, about four minutes. Press start when you're ready.`}
      className="card relative overflow-clip p-5 sm:p-6" style={{ borderColor: `color-mix(in srgb, ${color} 30%, var(--color-line))` }}>
      <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)` }} />
      <AnimatePresence mode="wait" initial={false}>
        {on ? (
          <motion.div key="play" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="relative">
            <QuickPlay entries={entries} mode="topic" topicId={topicId} color={color} onExit={() => setOn(false)} />
          </motion.div>
        ) : (
          <motion.div key="card" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0, y: -8 }} className="relative flex flex-wrap items-center gap-4">
            <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)`, color }}><Gamepad2 size={22} /></span>
            <div className="min-w-0 flex-1">
              <div className="eyebrow" style={{ color }}>Quick play</div>
              <div className="display text-[17px] font-semibold">A 10-question round · about 4 min</div>
              <div className="mt-1.5 flex flex-wrap gap-1.5">
                {kinds.map((k) => { const I = KIND_ICON[k]; return <span key={k} className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-[11px] text-mute"><I size={11} />{KIND_LABEL[k]}</span>; })}
              </div>
              <Link href={`/play/${topicId}`} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] font-medium hover:underline" style={{ color }}>
                <Medal level={m.level} boss={!!play.boss[topicId]} size={14} />{m.level ? `${LEVELS[m.level].name} · ` : ""}All {total} questions, your mistakes and the boss fight<ArrowRight size={13} />
              </Link>
            </div>
            <div className="flex items-center gap-3">
              {best !== undefined && <span className="num inline-flex items-center gap-1 text-[12.5px] text-mute" title="Your best score on this round"><Trophy size={13} className="text-warn" />{best}%</span>}
              <Button variant="primary" onClick={() => { setEntries(pickRound(bank, play.seen, 10)); setOn(true); }}><Play size={15} fill="currentColor" />{best === undefined ? "Start" : "Play again"}</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
