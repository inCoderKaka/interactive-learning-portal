"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import { Award, BookA, Building2, CalendarCheck, Crown, Flame, Gauge, Ghost, Heart, Lock, Play, Puzzle, Repeat, Sparkles, Swords, Target, Timer, Trophy } from "lucide-react";
import { GAMES, type GameId } from "@/lib/games";
import { useCommonMistakes } from "@/lib/profile/useProfile";
import { tagDrill } from "@/lib/profile/mistakes";
import { useStore } from "@/lib/store";
import { coveredPages, dailyRound, dailyStreak, deckOf, inScope, missEntries, pool, usePlay, type Entry, type Scope } from "@/lib/play";
import { masteryOf, LEVELS } from "@/lib/mastery";
import { claimQuests, questView, BONUS_XP } from "@/lib/quests";
import BANK_COUNTS from "@/content/games/bank-counts.json";
import { useFocus, useHidden } from "@/lib/focus";
import { todayISO } from "@/lib/srs";
import { AREAS, TOPICS, areaOf } from "@/content";
import type { Area } from "@/lib/types";
import { Bar, Button, PageHead, cn } from "@/components/ui";
import { type Mode, type Result } from "@/components/play/QuickPlay";
import { Leaderboard, MyChallenges, SendChallenge, postDailyIfJoined } from "@/components/play/Social";
import { autoGraded, eagerBank } from "@/lib/bank";
import { pickRound } from "@/lib/rounds";
import { Medal, Stage } from "@/components/play/Stage";
import { Warmup } from "@/components/play/Warmup";

type Game = { mode: Mode; entries: Entry[]; color: string; topicId?: string; bestKey?: string; title: string; again?: boolean; onDone?: (r: Result) => void; extra?: (r: Result) => React.ReactNode };
const COUNTS = BANK_COUNTS as Record<string, number>;
const GAME_ICON: Record<GameId, typeof Timer> = { bigo: Gauge, pattern: Puzzle, numbers: Timer, terms: BookA, trivia: Building2 };

export default function Arcade() {
  const settings = useStore((s) => s.settings);
  const addXp = useStore((s) => s.addXp);
  const setSettings = useStore((s) => s.setSettings);
  const progress = useStore((s) => s.progress);
  const focus = useFocus();
  const hidden = useHidden();
  const play = usePlay();
  const [game, setGame] = useState<Game | null>(null);
  const today = todayISO();
  // req4 filters: several areas at once, and only what you've covered (default) or everything
  const studied = AREAS.filter((a) => settings.areas[a.id]).map((a) => a.id);
  const selList = settings.play?.areas?.length ? settings.play.areas : studied.length ? studied : AREAS.map((a) => a.id);
  const selKey = selList.join(",");
  const sel = useMemo(() => new Set(selKey.split(",") as Area[]), [selKey]);
  const scopeMode = settings.play?.scope ?? "covered";
  const covered = useMemo(() => coveredPages(progress), [progress]);
  const { sc, fallback } = useMemo(() => {
    const c: Scope = { areas: sel, covered, hidden };
    if (scopeMode === "all") return { sc: { areas: sel, covered: null, hidden } as Scope, fallback: false };
    return pool(c).length ? { sc: c, fallback: false } : { sc: { areas: sel, covered: null, hidden } as Scope, fallback: true };
  }, [sel, covered, scopeMode, hidden]);
  const setPlay = (p: NonNullable<typeof settings.play>) => setSettings({ play: { ...settings.play, ...p } });
  const toggleArea = (a: Area) => { const n = new Set(sel); if (n.has(a)) n.delete(a); else n.add(a); if (n.size) setPlay({ areas: AREAS.map((x) => x.id).filter((x) => n.has(x)) }); };
  const allOn = sel.size === AREAS.length;
  const label = allOn ? "everything" : AREAS.filter((a) => sel.has(a.id)).map((a) => a.short).join(" + ");
  const daily = useMemo(() => dailyRound(sc, today), [sc, today]);
  const doneToday = play.daily[today];
  const streak = dailyStreak(play.daily, today);
  const total = useMemo(() => Object.values(COUNTS).reduce((n, d) => n + d, 0), []);
  const common = useCommonMistakes();
  const deck = deckOf(play.miss, today, (id, m) => common.has(tagDrill(m.e.topic, id, m.e.d) ?? ""));
  const deckShown = deck.all.filter((m) => !hidden.has(m.e.topic) && !hidden.has(m.e.chapter));
  const deckDue = deck.due.filter((m) => !hidden.has(m.e.topic) && !hidden.has(m.e.chapter));
  // pay out finished weekly quests as soon as they are done
  useEffect(() => { claimQuests(addXp); }, [play, addXp]);
  const color = sel.size === 1 ? areaOf([...sel][0]).color : "var(--color-accent)";
  const mixed = () => pool(sc);
  const games = GAMES.filter((g) => !g.areas.length || g.areas.some((a) => sel.has(a))).map((g) => ({ g, entries: g.build(sc, focus) }));
  const topicsOf = (a: Area) => TOPICS.filter((t) => t.area === a && !hidden.has(t.id) && COUNTS[t.id]);
  const start = (g: Game) => { setGame(g); window.scrollTo({ top: 0, behavior: "smooth" }); };
  /** A friend challenge: ten auto-graded questions from your filters (drills, chapter quizzes, games), you play first. */
  const challenge = () => {
    const qs = TOPICS.filter((t) => inScope(t.id, sc)).flatMap((t) => eagerBank(t.id)).filter((x) => autoGraded(x) && inScope(x.topic, sc));
    const entries = pickRound(qs, {}, 10, 0);
    const title = `Ten from ${label}`;
    start({ mode: "challenge", entries, color: "var(--color-lld)", title: "Challenge round", again: false, extra: (r) => <SendChallenge title={title} entries={entries} r={r} /> });
  };

  if (game) return <Stage key={game.title} {...game} onExit={() => setGame(null)} />;
  const q = questView(play);
  const crowns = Object.keys(play.boss).filter((c) => !hidden.has(c)).length;

  return (
    <div className="space-y-8">
      <PageHead eyebrow="Arcade" title="Quick play" sub={`${total} questions across every area: quick drills, quizzes, recall prompts from the revise sheets, flashcards and themed games. Each takes seconds; misses come back until they stick.`}
        right={<div className="flex gap-2">
          <Stat icon={Flame} label="Daily-round streak" v={`${streak}d`} hot={streak > 0} />
          <Stat icon={Trophy} label="Lightning best" v={String(play.best.lightning ?? 0)} />
          <Stat icon={Sparkles} label="Answered" v={String(play.played)} />
          <Stat icon={Award} label="Weekly badges" v={String(play.badges.length)} hot={q.badge} />
        </div>} />

      <div className="grid gap-4 xl:grid-cols-[1fr_360px]">
      {/* daily round */}
      <section className="card relative overflow-clip p-6 sm:p-8">
        <div className="pointer-events-none absolute inset-0 opacity-60" style={{ background: "radial-gradient(600px 240px at 90% 0%, color-mix(in srgb, var(--color-accent) 12%, transparent), transparent 70%), radial-gradient(500px 260px at 0% 100%, rgb(183 148 244 / 0.1), transparent 70%)" }} />
        <div className="relative flex flex-wrap items-center gap-6">
          <div className="min-w-0 flex-1">
            <div className="eyebrow flex items-center gap-1.5 text-accent"><CalendarCheck size={13} />Daily round · {new Date().toLocaleDateString(undefined, { weekday: "long", month: "short", day: "numeric" })}</div>
            <h2 className="display mt-2 text-2xl font-semibold sm:text-3xl">{doneToday ? `Today: ${doneToday.score}/${doneToday.total}` : "Seven questions. One shot a day."}</h2>
            <p className="mt-2 max-w-xl text-[14px] leading-relaxed text-mute">{doneToday ? `Done for today${streak > 1 ? `, and that's ${streak} days in a row` : ""}. A new mix unlocks at midnight. Keep the streak alive tomorrow.` : `A fresh mix from ${allOn ? "every area" : label}${sc.covered ? ", only from pages you've covered" : ""}. It stays the same all day. Finish it to grow your daily streak.`}</p>
            <div className="mt-4 flex gap-1.5">{Array.from({ length: 7 }, (_, k) => { const d = new Date(Date.now() - (6 - k) * 86400000); const iso = todayISO(d); const r = play.daily[iso]; return <div key={k} title={iso} className={cn("grid h-9 w-9 place-items-center rounded-xl border text-[11px] font-semibold", r ? "border-accent/50 bg-accent/15 text-accent" : iso === today ? "border-dashed border-accent/50 text-mute" : "border-line text-faint")}>{r ? <Flame size={14} /> : d.toLocaleDateString(undefined, { weekday: "narrow" })}</div>; })}</div>
          </div>
          {!doneToday && daily.length > 0 && <Button variant="primary" className="h-12 px-6 text-[15px]" onClick={() => start({ mode: "daily", entries: daily, color: "var(--color-accent)", title: "Daily round", onDone: postDailyIfJoined })}><Play size={17} fill="currentColor" />Play today&apos;s round</Button>}
        </div>
      </section>

      {/* weekly quests */}
      <section className="card relative overflow-clip p-5">
        <div className="flex items-center justify-between"><div className="eyebrow flex items-center gap-1.5 text-hld"><Target size={13} />Weekly quests</div><span className="text-[11px] text-faint">Resets Monday</span></div>
        <ul className="mt-3 space-y-3">
          {q.list.map((x) => (
            <li key={x.id}>
              <div className="flex items-baseline justify-between gap-2 text-[13px]"><span className={cn("font-medium", x.done && "text-ok")}>{x.done && "✓ "}{x.title}</span><span className="num shrink-0 text-[11.5px] text-faint">{x.n}/{x.target} · +{x.xp} XP</span></div>
              <Bar value={x.n / x.target} color={x.done ? "var(--color-ok)" : "var(--color-hld)"} className="mt-1.5" />
            </li>
          ))}
        </ul>
        <div className={cn("mt-4 flex items-center gap-2 rounded-xl border px-3 py-2 text-[12px]", q.badge ? "border-warn/40 bg-warn/10 text-warn" : "border-line text-faint")}><Award size={15} />{q.badge ? "This week's badge is yours." : `Finish all three for the week's badge and +${BONUS_XP} XP.`}</div>
      </section>
      </div>

      {/* warm-up and mistakes deck */}
      <div className="grid gap-4 lg:grid-cols-2">
        <Warmup compact />
        <section className="card relative flex flex-wrap items-center gap-4 overflow-clip p-4 sm:p-5" style={{ borderColor: deckDue.length ? "color-mix(in srgb, var(--color-bad) 30%, var(--color-line))" : undefined }}>
          <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-bad/15 text-bad"><Repeat size={20} /></span>
          <div className="min-w-0 flex-1">
            <div className="eyebrow text-bad">Mistakes deck</div>
            <div className="display text-[16px] font-semibold">{deckShown.length ? `${deckShown.length} in the deck · ${deckDue.length} due` : "Empty, for now"}</div>
            <p className="mt-0.5 text-[12.5px] text-mute">{deckShown.length ? "Anything you miss comes back here on a schedule. Right twice in a row and it leaves." : "Whatever you get wrong anywhere in Play lands here and comes back until you've got it."}</p>
          </div>
          {deckShown.length > 0 && <Button variant={deckDue.length ? "primary" : "soft"} onClick={() => start({ mode: "mistakes", entries: missEntries((deckDue.length ? deckDue : deckShown).slice(0, 15)), color: "var(--color-bad)", title: "Mistakes deck" })}><Play size={15} fill="currentColor" />{deckDue.length ? `Clear ${Math.min(15, deckDue.length)}` : "Practise early"}</Button>}
        </section>
      </div>

      {/* arcade modes */}
      <section>
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <h2 className="display text-xl font-semibold">Arcade modes</h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button aria-pressed={allOn} onClick={() => setPlay({ areas: AREAS.map((a) => a.id) })} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-medium transition", allOn ? "border-accent bg-fill text-onfill" : "border-line text-mute hover:text-text")}>Everything</button>
            {AREAS.map((a) => {
              const on = sel.has(a.id);
              return <button key={a.id} aria-pressed={on} onClick={() => toggleArea(a.id)} title={on && sel.size === 1 ? "At least one area stays selected" : undefined} className={cn("rounded-full border px-3 py-1 text-[12.5px] font-medium transition", on ? "text-ink" : "border-line text-mute hover:text-text")} style={on ? { background: a.color, borderColor: a.color } : undefined}>{a.short}</button>;
            })}
          </div>
        </div>
        <div className="mb-4 flex flex-wrap items-center gap-3 text-[13px]">
          <span className="text-faint">Ask me about</span>
          <div className="inline-flex rounded-xl border border-line p-1" role="radiogroup" aria-label="Which pages questions come from">
            {([["covered", "What I've covered"], ["all", "Everything"]] as const).map(([id, t]) => (
              <button key={id} role="radio" aria-checked={scopeMode === id} onClick={() => setPlay({ scope: id })} className={cn("rounded-lg px-3 py-1 font-medium transition", scopeMode === id ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{t}</button>
            ))}
          </div>
          <span className="text-[12px] text-faint">{fallback ? "You haven't covered anything in these areas yet, so questions come from everything for now." : scopeMode === "covered" ? "Pages you've finished or started." : "Every page, covered or not."}</span>
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          <ModeCard icon={Timer} color={color} title="Lightning" sub={`60 seconds. As many as you can. Combos earn bonus XP.${play.ghost?.lightning?.length ? " Your ghost races you." : ""}`} best={play.best.lightning} ghost={!!play.ghost?.lightning?.length} onPlay={() => start({ mode: "lightning", entries: mixed(), color, title: `Lightning · ${label}` })} />
          <ModeCard icon={Heart} color={color} title="Survival" sub={`Three lives. No clock. How long can you last?${play.ghost?.survival?.length ? " Your ghost races you." : ""}`} best={play.best.survival} ghost={!!play.ghost?.survival?.length} onPlay={() => start({ mode: "survival", entries: mixed(), color, title: `Survival · ${label}` })} />
        </div>
      </section>

      {/* with friends: daily leaderboard and challenges */}
      <section>
        <h2 className="display mb-1 text-xl font-semibold">With friends</h2>
        <p className="mb-4 text-[13px] text-mute">Put today&apos;s daily round on a board, or send a friend the exact round you just played.</p>
        <div className="grid gap-4 md:grid-cols-2">
          <Leaderboard />
          <div>
            <ModeCard icon={Swords} color="var(--color-lld)" title="Challenge a friend" sub={`Play ten questions from ${allOn ? "every area" : label}, then send the same round as a link. You both see each other's score and time.`} onPlay={challenge} />
            <MyChallenges />
          </div>
        </div>
      </section>

      {/* themed games (session 11) */}
      <section>
        <h2 className="display mb-1 text-xl font-semibold">Games</h2>
        <p className="mb-4 text-[13px] text-mute">Short themed rounds for the quick, easy-to-forget topics. They follow the filters above.</p>
        {games.length ? <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {games.map(({ g, entries }) => {
            const key = `game:${g.id}`;
            const best = g.mode === "topic" ? play.topics[key] : play.best[key];
            const locked = entries.length === 0 ? (sc.covered ? `Cover ${g.needs} to unlock` : "No questions for your company focus") : undefined;
            return <ModeCard key={g.id} icon={GAME_ICON[g.id]} color={g.color} title={g.title} sub={g.blurb} best={best} bestLabel={g.mode === "topic" ? "%" : ""} locked={locked} ghost={g.mode !== "topic" && !!play.ghost?.[key]?.length}
              onPlay={() => start({ mode: g.mode, entries: g.build(sc, focus), color: g.color, topicId: g.mode === "topic" ? key : undefined, bestKey: key, title: g.title })} />;
          })}
        </div> : <p className="text-[13px] text-faint">No games for the selected areas yet.</p>}
      </section>

      {/* mastery map: every topic, its medal, and its hub */}
      <section>
        <div className="mb-1 flex flex-wrap items-end justify-between gap-3">
          <h2 className="display text-xl font-semibold">Mastery map</h2>
          <div className="flex items-center gap-3 text-[12px] text-faint">{[3, 2, 1].map((l) => <span key={l} className="inline-flex items-center gap-1"><Medal level={l as 1 | 2 | 3} size={13} />{LEVELS[l].name}</span>)}<span className="inline-flex items-center gap-1"><Crown size={13} className="text-warn" />{crowns} boss{crowns === 1 ? "" : "es"} beaten</span></div>
        </div>
        <p className="mb-4 text-[13px] text-mute">Open a topic for every question and game it has. Medals come from good scores on several different days, and fade if a topic sits unplayed for weeks.</p>
        <div className="space-y-6">
          {AREAS.filter((a) => sel.has(a.id)).map((a) => {
            const all = topicsOf(a.id), shown = all.filter((t) => inScope(t.id, sc)), later = all.length - shown.length;
            return (
            <div key={a.id}>
              <div className="mb-2 flex items-baseline gap-2"><span className="text-[12px] font-semibold " style={{ color: a.color }}>{a.name}</span>{later > 0 && <span className="text-[11.5px] text-faint">{shown.length ? `${later} more appear as you cover them` : `Cover a page in ${a.short} to unlock its ${all.length} topics`}</span>}</div>
              <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
                {shown.map((t) => {
                  const m = masteryOf(play, t.id, today);
                  const best = play.topics[`hub:${t.id}`] ?? play.topics[t.id];
                  return (
                    <Link key={t.id} href={`/play/${t.id}`} className="card card-hover group flex items-center gap-3 p-3 text-left">
                      <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full border" style={{ borderColor: m.level ? `color-mix(in srgb, ${LEVELS[m.level].color} 50%, transparent)` : "var(--color-line)" }}><Medal level={m.level} boss={!!play.boss[t.id]} size={17} faded={m.decayed} /></span>
                      <span className="min-w-0 flex-1"><span className="block truncate text-[14px] font-medium">{t.title}</span><span className="text-[11.5px] text-faint">{COUNTS[t.id]} questions{best !== undefined ? ` · best ${best}%` : ""}</span></span>
                      <Play size={13} className="shrink-0 text-faint transition group-hover:text-text" />
                    </Link>
                  );
                })}
              </div>
            </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Stat({ icon: Icon, label, v, hot }: { icon: typeof Flame; label: string; v: string; hot?: boolean }) {
  return <div className={cn("rounded-xl border px-3 py-2 text-center", hot ? "border-lld/40 bg-lld/10 text-lld" : "border-line bg-panel")}><div className="num flex items-center justify-center gap-1 text-lg font-semibold"><Icon size={15} />{v}</div><div className="text-[10.5px] text-faint">{label}</div></div>;
}

function ModeCard({ icon: Icon, color, title, sub, best, bestLabel = "", locked, ghost, onPlay }: { icon: typeof Timer; color: string; title: string; sub: string; best?: number; bestLabel?: string; locked?: string; ghost?: boolean; onPlay: () => void }) {
  return (
    <motion.button whileHover={locked ? undefined : { y: -3 }} whileTap={locked ? undefined : { scale: 0.98 }} onClick={locked ? undefined : onPlay} aria-disabled={!!locked} className={cn("card group relative overflow-clip p-5 text-left", locked && "cursor-default opacity-60")}>
      <div className="pointer-events-none absolute -bottom-16 -right-10 h-40 w-40 rounded-full blur-3xl transition-opacity group-hover:opacity-100" style={{ background: `color-mix(in srgb, ${color} 18%, transparent)`, opacity: 0.6 }} />
      <div className="relative flex items-start gap-4">
        <span className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl" style={{ background: `color-mix(in srgb, ${color} 15%, transparent)`, color }}><Icon size={22} /></span>
        <div className="min-w-0 flex-1">
          <div className="display text-lg font-semibold">{title}</div>
          <p className="mt-1 text-[13px] leading-relaxed text-mute">{sub}</p>
          <div className="mt-3 flex items-center gap-3 text-[12.5px]">{locked ? <span className="inline-flex items-center gap-1 text-faint"><Lock size={12} />{locked}</span> : <span className="inline-flex items-center gap-1 font-semibold" style={{ color }}><Play size={13} fill="currentColor" />Play</span>}{best ? <span className="num text-faint"><Trophy size={12} className="mr-1 inline text-warn" />Best {best}{bestLabel}</span> : null}{ghost && <span className="inline-flex items-center gap-1 text-faint"><Ghost size={12} />Ghost on</span>}</div>
        </div>
      </div>
    </motion.button>
  );
}
