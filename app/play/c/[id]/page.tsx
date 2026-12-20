"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { ArrowLeft, Medal, Play, Swords } from "lucide-react";
import { useStore } from "@/lib/store";
import { cloudEnabled } from "@/lib/supabase";
import { ANON, fmtMs, loadChallenge, postResult, type Challenge, type ChallengeResult } from "@/lib/social";
import { Stage } from "@/components/play/Stage";
import type { Result } from "@/components/play/QuickPlay";
import { Button, Empty, cn } from "@/components/ui";

/**
 * A friend's challenge (req4 #20): the same questions in the same order, timed. Anyone with the link can play;
 * a signed-in player's first attempt is posted so everyone who opens the link sees the scores.
 */
export default function ChallengePage() {
  const { id } = useParams<{ id: string }>();
  const user = useStore((s) => s.user);
  const [data, setData] = useState<{ c: Challenge; results: ChallengeResult[] } | null | undefined>(undefined);
  const [playing, setPlaying] = useState(false);
  const [mine, setMine] = useState<Result | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const reload = useCallback(() => loadChallenge(id).then(setData), [id]);
  useEffect(() => { reload(); }, [reload, user]);

  if (!cloudEnabled) return <Empty title="Challenges need the cloud">This copy of Ascent runs without an account backend.</Empty>;
  if (data === undefined) return <p className="text-[13px] text-faint">Loading the challenge…</p>;
  if (data === null) return <Empty title="Challenge not found">The link may be mistyped, or the sender deleted it. <Link href="/play" className="text-accent">Go to the arcade</Link>.</Empty>;
  const { c, results } = data;
  const from = c.display_name ?? "A learner";
  const sender = results.find((r) => c.owner && r.user_id === c.owner) ?? results.find((r) => r.display_name === c.display_name);
  const mineRow = user ? results.find((r) => r.user_id === user.id) : undefined;

  if (playing) return (
    <Stage title={`${from}'s challenge`} entries={c.entries} mode="challenge" color="var(--color-lld)" again={false} onExit={() => setPlaying(false)}
      onDone={async (r) => {
        setMine(r);
        if (user && !mineRow) { setNote(await postResult(c.id, { score: r.correct, total: r.answered, ms: r.ms })); reload(); }
      }}
      extra={(r) => (
        <div className="mt-3 text-[13.5px]">
          {sender && <p className="text-mute">{from} scored <b className="text-text">{sender.score}/{sender.total}</b> in {fmtMs(sender.ms)}. You: <b className="text-text">{r.correct}/{r.answered}</b> in {fmtMs(r.ms)}. {verdict(r, sender)}</p>}
          {!user && <p className="mt-1 text-faint"><Link href="/login" className="text-accent">Sign in</Link> to post your score so {from} sees it.</p>}
          {user && mineRow && <p className="mt-1 text-faint">Only your first attempt counts on the board.</p>}
          {note && <p className="mt-1 text-bad">{note}</p>}
        </div>
      )} />
  );

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <Link href="/play" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} />Arcade</Link>
      <motion.section initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="card relative overflow-clip p-6 sm:p-8" style={{ borderColor: "color-mix(in srgb, var(--color-lld) 35%, var(--color-line))" }}>
        <div className="pointer-events-none absolute -right-20 -top-24 h-64 w-64 rounded-full blur-3xl" style={{ background: "color-mix(in srgb, var(--color-lld) 16%, transparent)" }} />
        <div className="relative">
          <div className="eyebrow flex items-center gap-1.5 text-lld"><Swords size={13} />Challenge</div>
          <h1 className="display mt-2 text-2xl font-semibold sm:text-3xl">{from} challenges you</h1>
          <p className="mt-2 text-[14px] text-mute">{c.title} · {c.entries.length} questions, same order for everyone, timed.{sender ? ` Their score: ${sender.score}/${sender.total} in ${fmtMs(sender.ms)}.` : ""}</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <Button variant="primary" className="h-11 px-5" onClick={() => setPlaying(true)}><Play size={16} fill="currentColor" />{mineRow || mine ? "Play again" : "Accept the challenge"}</Button>
            {mineRow && <span className="text-[12.5px] text-faint">Your posted score: {mineRow.score}/{mineRow.total} in {fmtMs(mineRow.ms)}</span>}
          </div>
        </div>
      </motion.section>

      <section className="card p-5">
        <div className="eyebrow mb-3">Scores</div>
        {!results.length ? <p className="text-[13px] text-faint">No scores yet.</p> : (
          <ol className="space-y-1">
            {results.map((r, i) => (
              <li key={`${r.user_id ?? r.display_name}-${r.created_at}`} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px]", user && r.user_id === user.id && "bg-accent/10")}>
                <span className="num w-5 text-center text-[12px] text-faint">{i < 3 ? <Medal size={14} style={{ color: ["var(--color-warn)", "var(--color-text)", "#d08b5b"][i] }} /> : i + 1}</span>
                <span className="min-w-0 flex-1 truncate">{r.display_name ?? ANON}{sender === r && <span className="text-faint"> (sender)</span>}{user && r.user_id === user.id && <span className="text-faint"> (you)</span>}</span>
                <span className="num font-semibold">{r.score}/{r.total}</span><span className="num w-12 text-right text-[11.5px] text-faint">{fmtMs(r.ms)}</span>
              </li>
            ))}
          </ol>
        )}
        {!user && <p className="mt-3 text-[12px] text-faint">Guests can play; <Link href="/login" className="text-accent">sign in</Link> to put your score here.</p>}
      </section>
    </div>
  );
}

function verdict(r: Result, s: ChallengeResult) {
  if (r.correct > s.score || (r.correct === s.score && r.ms < s.ms)) return "You win this one.";
  if (r.correct === s.score && r.ms === s.ms) return "A dead heat.";
  return "They take it this time.";
}
