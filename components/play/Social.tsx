"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Check, Copy, Crown, Link2, LogIn, Medal, Swords, Trophy, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { cloudEnabled } from "@/lib/supabase";
import { usePlay, type Entry } from "@/lib/play";
import { todayISO } from "@/lib/srs";
import { ANON, challengeUrl, createChallenge, displayName, fmtMs, leaveBoard, loadBoard, myChallenges, postDaily, type BoardRow, type Challenge } from "@/lib/social";
import type { Result } from "./QuickPlay";
import { Button, cn } from "@/components/ui";
import { Some } from "@/components/notes/Some";

export const BOARD_EVENT = "ascent:board";
/** Post a finished daily round if the player joined the board. Call from the daily round's onDone. */
export async function postDailyIfJoined(r: Result) {
  const s = useStore.getState();
  const mode = s.settings.play?.board;
  if (!mode || !s.user) return;
  await postDaily(todayISO(), { score: r.correct, total: r.answered, ms: r.ms }, mode === "anon");
  window.dispatchEvent(new Event(BOARD_EVENT));
}

/** Today's daily-round leaderboard: opt-in, signed-in players only, under a name or anonymously. */
export function Leaderboard() {
  const user = useStore((s) => s.user);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const play = usePlay();
  const today = todayISO();
  const mode = settings.play?.board;
  const [rows, setRows] = useState<BoardRow[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const refresh = useCallback(() => { if (user && mode) loadBoard(today).then(setRows); }, [user, mode, today]);
  useEffect(() => {
    refresh();
    window.addEventListener(BOARD_EVENT, refresh);
    return () => window.removeEventListener(BOARD_EVENT, refresh);
  }, [refresh]);

  const join = async (m: "name" | "anon") => {
    setSettings({ play: { ...settings.play, board: m } });
    const d = play.daily[today];
    if (d) setErr(await postDaily(today, { score: d.score, total: d.total, ms: d.ms ?? 600000 }, m === "anon"));
    loadBoard(today).then(setRows);
  };
  const leave = async () => { await leaveBoard(today); setSettings({ play: { ...settings.play, board: undefined } }); setRows(null); };

  const head = <div className="flex items-center justify-between"><div className="eyebrow flex items-center gap-1.5 text-warn"><Trophy size={13} />Today&apos;s leaderboard</div>{mode && user && <button onClick={leave} className="text-[11px] text-faint hover:text-text">Leave</button>}</div>;
  if (!cloudEnabled) return null;
  if (!user) return (
    <section className="card p-5">{head}
      <p className="mt-2 text-[13px] text-mute">See how your daily round stacks up against other learners. Sign in to join; it&apos;s opt-in, and you can play anonymously.</p>
      <Link href="/login" className="mt-3 inline-block"><Button><LogIn size={14} />Sign in</Button></Link>
    </section>
  );
  if (!mode) return (
    <section className="card p-5">{head}
      <p className="mt-2 text-[13px] text-mute">Post your daily-round score to a board for the day. More correct wins; ties go to the faster finish. Each player&apos;s round follows their own areas, so it&apos;s for fun, not a ranking of anyone.</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => join("name")}><Users size={14} />Join as “{displayName()}”</Button>
        <Button onClick={() => join("anon")}>Join anonymously</Button>
      </div>
      {!settings.name?.trim() && <p className="mt-2 text-[11.5px] text-faint">Set your name in <Link href="/settings" className="text-accent">Settings</Link> to show it instead of “A learner”.</p>}
    </section>
  );
  const mine = rows?.findIndex((r) => r.user_id === user.id) ?? -1;
  return (
    <section className="card p-5">{head}
      {err && <p className="mt-2 text-[12px] text-bad">{err}</p>}
      {!rows ? <p className="mt-3 text-[13px] text-faint">Loading…</p> : !rows.length ? <p className="mt-3 text-[13px] text-mute">Nobody has posted today yet. Finish the daily round to be first.</p> : (
        <ol className="mt-3 space-y-1">
          {rows.slice(0, 10).map((r, i) => (
            <li key={r.user_id} className={cn("flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-[13px]", r.user_id === user.id && "bg-accent/10")}>
              <span className="num w-5 text-center text-[12px] text-faint">{i < 3 ? <Medal size={14} style={{ color: ["var(--color-warn)", "var(--color-text)", "#d08b5b"][i] }} /> : i + 1}</span>
              <span className="min-w-0 flex-1 truncate">{r.display_name ?? ANON}{r.user_id === user.id && <span className="text-faint"> (you)</span>}</span>
              <span className="num font-semibold">{r.score}/{r.total}</span><span className="num w-12 text-right text-[11.5px] text-faint">{fmtMs(r.ms)}</span>
            </li>
          ))}
        </ol>
      )}
      {mine >= 10 && <p className="mt-2 text-[12px] text-mute">You&apos;re #{mine + 1} of {rows!.length} today.</p>}
      {mine < 0 && rows && <p className="mt-2 text-[12px] text-faint">{play.daily[today] ? "Your score is posting…" : "Finish today's daily round to get on the board."}</p>}
    </section>
  );
}

/** Shown under a finished challenge round you built: turn it into a link for a friend. */
export function SendChallenge({ title, entries, r }: { title: string; entries: Entry[]; r: Result }) {
  const user = useStore((s) => s.user);
  const [state, setState] = useState<{ id?: string; error?: string; busy?: boolean; copied?: boolean }>({});
  if (!cloudEnabled) return null;
  if (!user) return <p className="mt-3 text-[13px] text-mute"><Link href="/login" className="text-accent">Sign in</Link> to send this exact round to a friend and see their score.</p>;
  const send = async () => {
    setState({ busy: true });
    const out = await createChallenge(title, entries, { score: r.correct, total: r.answered, ms: r.ms });
    if (out.id) { try { await navigator.clipboard.writeText(challengeUrl(out.id)); setState({ id: out.id, copied: true }); } catch { setState({ id: out.id }); } }
    else setState({ error: out.error });
  };
  return (
    <div className="plate mx-auto mt-4 max-w-md p-4 text-left">
      {state.id ? (
        <>
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ok"><Check size={15} />{state.copied ? "Link copied. Send it to a friend." : "Challenge ready. Copy the link:"}</div>
          <div className="mt-2 flex gap-2"><input readOnly value={challengeUrl(state.id)} onFocus={(e) => e.currentTarget.select()} className="field min-w-0 flex-1 px-2 py-1.5 font-mono text-[12px]" />
            <Button size="sm" onClick={() => navigator.clipboard.writeText(challengeUrl(state.id!)).then(() => setState((s) => ({ ...s, copied: true })))}><Copy size={13} /></Button></div>
          <Link href={`/play/c/${state.id}`} className="mt-2 inline-block text-[12px] text-accent">Open the challenge page to watch the scores</Link>
        </>
      ) : (
        <>
          <div className="flex items-center gap-1.5 text-[13px] font-semibold"><Swords size={15} className="text-lld" />Challenge a friend with this round</div>
          <p className="mt-1 text-[12.5px] text-mute">They get the same {entries.length} questions in the same order. You both see each other&apos;s score and time.</p>
          <Button variant="primary" className="mt-3" disabled={state.busy} onClick={send}><Link2 size={14} />{state.busy ? "Creating…" : "Create the link"}</Button>
          {state.error && <p className="mt-2 text-[12px] text-bad">{state.error}</p>}
        </>
      )}
    </div>
  );
}

/** The challenges you've sent, with how many people played each. */
export function MyChallenges() {
  const user = useStore((s) => s.user);
  const [list, setList] = useState<(Challenge & { plays: number })[] | null>(null);
  useEffect(() => { if (user) myChallenges().then(setList); }, [user]);
  if (!user || !list?.length) return null;
  return (
    <div className="mt-3 space-y-1">
      <div className="text-[11.5px] font-semibold text-faint">Challenges you sent</div>
      <Some n={5} step={10} className="space-y-1">{list.map((c) => (
        <Link key={c.id} href={`/play/c/${c.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-[12.5px] hover:bg-text/[0.04]">
          <Crown size={13} className="text-faint" /><span className="min-w-0 flex-1 truncate">{c.title}</span><span className="num text-faint">{Math.max(0, c.plays - 1)} {c.plays - 1 === 1 ? "friend" : "friends"} played</span>
        </Link>
      ))}</Some>
    </div>
  );
}
