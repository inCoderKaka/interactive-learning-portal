"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, BookOpen, Brain, ChevronDown, Crown, Dices, Layers, ListChecks, Repeat, Shuffle, Skull, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFocus, useHidden } from "@/lib/focus";
import { eagerBank, loadBank, SRC_LABEL, type Q, type Src } from "@/lib/bank";
import { bumpWeek, deckOf, missEntries, updatePlay, usePlay, type Entry } from "@/lib/play";
import { masteryOf, LEVELS } from "@/lib/mastery";
import { BOSS_SIZE, bossRound, chapterDone, pagesOf, pickRound } from "@/lib/rounds";
import { KIND_LABEL } from "@/lib/drills";
import { todayISO } from "@/lib/srs";
import { areaOf, topicById } from "@/content";
import { promptOf } from "@/components/play/Drills";
import { KIND_ICON, type Mode, type Result } from "@/components/play/QuickPlay";
import { Medal, Stage, Tile } from "@/components/play/Stage";
import { Bar, Empty, cn } from "@/components/ui";

type Game = { title: string; entries: Entry[]; mode: Mode; topicId?: string; bestKey?: string; again?: boolean; onDone?: (r: Result) => void; extra?: (r: Result) => React.ReactNode };
const SRC_ICON: Record<Src, typeof Brain> = { drill: Dices, quiz: ListChecks, recall: Brain, card: Layers, game: Sparkles };
const SRC_SUB: Record<Src, string> = {
  drill: "The quick formats: true or false, order, match, spot the bug, estimate.",
  quiz: "Multiple choice from the chapter and every page of it.",
  recall: "The revise sheets' prompts: answer in your head, reveal, be honest.",
  card: "The chapter's flashcards: patterns, variations and pitfalls.",
  game: "Themed rounds that belong here: snippets, numbers, trivia, which-technique.",
};

/**
 * A topic's play hub (req4 #20): everything playable for one chapter in one place: a mixed round weighted to what you
 * need, your mistakes here, the boss fight, every format and every page as its own round, and the full question list.
 * Opened from the arcade's topic grid and from a topic page's quick-play card. A page id opens its chapter's hub with
 * that page first.
 */
export default function TopicHub() {
  const { topic } = useParams<{ topic: string }>();
  const page = topicById.get(topic);
  const ch = page?.chapter ?? topic;
  const chapter = topicById.get(ch);
  const focus = useFocus();
  const hidden = useHidden();
  const progress = useStore((s) => s.progress);
  const play = usePlay();
  const [bank, setBank] = useState<{ ch: string; qs: Q[] } | null>(null);
  const [game, setGame] = useState<Game | null>(null);
  const today = todayISO();

  useEffect(() => {
    let live = true;
    loadBank(ch, focus).then((qs) => live && setBank({ ch, qs }));
    return () => { live = false; };
  }, [ch, focus]);
  const eager = useMemo(() => eagerBank(ch), [ch]);
  const loading = !bank || bank.ch !== ch;
  const qs = useMemo(() => (loading ? eager : bank!.qs).filter((q) => !hidden.has(q.topic)), [loading, eager, bank, hidden]);

  if (!chapter) return <Empty title="No such topic">Pick one from the <Link href="/play" className="text-accent">arcade</Link>.</Empty>;
  const a = areaOf(chapter.area);
  if (hidden.has(ch)) return <Empty title={chapter.title}>This chapter is outside your company focus. Change it in <Link href="/learn/settings#companies" className="text-accent">Learn settings</Link>.</Empty>;

  const start = (g: Game) => { setGame(g); window.scrollTo({ top: 0, behavior: "smooth" }); };
  if (game) return <Stage key={game.title} {...game} color={a.color} onExit={() => setGame(null)} />;

  const m = masteryOf(play, ch, today);
  const seenN = qs.filter((q) => play.seen[q.id]).length;
  const deck = deckOf(play.miss, today).all.filter((x) => x.e.chapter === ch && !hidden.has(x.e.topic));
  const cd = chapterDone(ch, progress, hidden);
  const beaten = play.boss[ch];
  const pages = pagesOf(ch, hidden);
  const bySrc = (Object.keys(SRC_LABEL) as Src[]).map((s) => ({ s, qs: qs.filter((q) => q.src === s) })).filter((g) => g.qs.length);
  const byPage = pages.map((p) => ({ p, t: topicById.get(p)!, qs: qs.filter((q) => q.topic === p) }));
  const chapterOwn = qs.filter((q) => q.topic === ch && pages[0] !== ch);
  const hubKey = `hub:${ch}`;
  const mixed = () => start({ title: `${chapter.title} · mixed round`, entries: pickRound(qs, play.seen, 10), mode: "topic", topicId: hubKey });
  const boss = () => start({
    title: `${chapter.title} · boss fight`, entries: bossRound(qs, play.seen, ch, today), mode: "boss", again: true,
    onDone: (r) => { if (!r.lost) { updatePlay((s) => ({ ...s, boss: { ...s.boss, [ch]: { at: today, score: r.correct, total: r.answered } } })); if (!beaten) bumpWeek((w) => ({ ...w, bosses: w.bosses + 1 })); } },
    extra: (r) => <p className="mt-2 text-[13px] text-mute">{r.lost ? "Three misses and it's over. The fight is the same all day: read the explanations and come back." : <span className="inline-flex items-center gap-1.5 text-warn"><Crown size={14} />{chapter.title} now wears a crown.</span>}</p>,
  });

  return (
    <div className="space-y-8">
      {/* header */}
      <div>
        <Link href="/play" className="inline-flex items-center gap-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={14} />Arcade</Link>
        <div className="mt-3 flex flex-wrap items-end gap-5">
          <div className="min-w-0 flex-1">
            <div className="eyebrow" style={{ color: a.color }}>{a.name} · play hub</div>
            <h1 className="display mt-1 text-3xl font-semibold">{chapter.title}</h1>
            <p className="mt-2 max-w-2xl text-[14px] leading-relaxed text-mute">
              {loading ? `${qs.length}+ questions (loading the pages…)` : `${qs.length} questions`} across {pages.length} {pages.length === 1 ? "page" : "pages"}: drills, quizzes, recall prompts, flashcards and games. Rounds lean on what you haven&apos;t seen and what you missed.
            </p>
            <Link href={`/learn/${ch}`} className="mt-2 inline-flex items-center gap-1.5 text-[12.5px] text-faint hover:text-text"><BookOpen size={13} />Read the chapter</Link>
          </div>
          <div className="card flex items-center gap-4 px-4 py-3">
            <Medal level={m.level} boss={!!beaten} size={34} faded={m.decayed} />
            <div className="min-w-0">
              <div className="display text-[17px] font-semibold" style={{ color: m.level ? LEVELS[m.level].color : undefined }}>{LEVELS[m.level].name}{beaten ? " · crowned" : ""}</div>
              <div className="max-w-[260px] text-[11.5px] leading-snug text-faint">{m.decayed ? `Fading after ${m.idle} days away: one good round brings ${LEVELS[m.earned].name.toLowerCase()} back.` : m.next ?? "Top level. Keep playing now and then so it doesn't fade."}</div>
              <div className="mt-1.5 flex items-center gap-2 text-[11px] text-mute"><Bar value={qs.length ? seenN / qs.length : 0} color={a.color} className="w-24" /><span className="num">{seenN}/{qs.length} seen</span></div>
            </div>
          </div>
        </div>
      </div>

      {/* main rounds */}
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Tile big icon={Shuffle} color={a.color} title="Mixed round" sub="Ten questions, every format, weighted to what you need." meta={play.topics[hubKey] !== undefined ? <span className="num text-faint">Best {play.topics[hubKey]}%</span> : null} onPlay={mixed} />
        <Tile big icon={Repeat} color="var(--color-bad)" title="Your mistakes here" sub={deck.length ? "Everything you missed in this chapter. Right twice in a row clears it." : "Nothing missed here yet. Misses land here automatically."} locked={deck.length ? undefined : "Empty"} meta={deck.length ? <span className="num text-faint">{deck.length} in the deck</span> : null}
          onPlay={() => start({ title: `${chapter.title} · mistakes`, entries: missEntries(deck), mode: "mistakes" })} />
        <Tile big icon={Skull} color="var(--color-warn)" title="Boss fight" sub={`${BOSS_SIZE} harder questions across every page. Three lives. Survive to crown the chapter.`}
          locked={cd.finished ? undefined : `Finish the chapter to unlock (${cd.done}/${cd.total} pages)`} done={!!beaten} meta={loading ? <span className="text-faint">Loading…</span> : null} onPlay={() => !loading && boss()} />
        <Tile big icon={Sparkles} color="var(--color-accent)" title="Marathon" sub="Every question here, shuffled. Leave whenever you like; XP is kept." meta={<span className="num text-faint">{qs.length} questions</span>}
          onPlay={() => start({ title: `${chapter.title} · marathon`, entries: qs, mode: "topic" })} />
      </section>

      {/* by format */}
      <section>
        <h2 className="display mb-1 text-xl font-semibold">By format</h2>
        <p className="mb-4 text-[13px] text-mute">Each format trains memory differently. A round is up to 12, picked by need.</p>
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {bySrc.map(({ s, qs: g }) => {
            const seen = g.filter((q) => play.seen[q.id]).length;
            return <Tile key={s} icon={SRC_ICON[s]} color={a.color} title={SRC_LABEL[s]} sub={SRC_SUB[s]} meta={<span className="num text-faint">{g.length} · {seen} seen</span>}
              onPlay={() => start({ title: `${chapter.title} · ${SRC_LABEL[s].toLowerCase()}`, entries: pickRound(g, play.seen, 12, 1), mode: "topic" })} />;
          })}
        </div>
      </section>

      {/* by page */}
      {pages.length > 1 && (
        <section>
          <h2 className="display mb-1 text-xl font-semibold">By page</h2>
          <p className="mb-4 text-[13px] text-mute">Drill one page at a time{chapterOwn.length ? `; the chapter's own drills, cards and games are in the formats above` : ""}.</p>
          <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-3">
            {byPage.map(({ p, t, qs: g }) => {
              const seen = g.filter((q) => play.seen[q.id]).length, done = progress[`t-${p}`]?.status === "done";
              return (
                <button key={p} disabled={!g.length} onClick={() => start({ title: `${t.title}`, entries: pickRound(g, play.seen, 10, 0.5), mode: "topic", topicId: p })}
                  className={cn("card card-hover flex items-center gap-3 p-3 text-left disabled:opacity-50", p === topic && "ring-2 ring-accent/60")}>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-medium">{t.title}</span>
                    <span className="mt-1 flex items-center gap-2 text-[11px] text-faint"><Bar value={g.length ? seen / g.length : 0} color={a.color} className="w-16" />{loading && !g.length ? "loading…" : `${seen}/${g.length}`}{done && <span className="text-ok">· read</span>}{play.topics[p] !== undefined && <span>· best {play.topics[p]}%</span>}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </section>
      )}

      {/* every question */}
      <section>
        <h2 className="display mb-1 text-xl font-semibold">Every question</h2>
        <p className="mb-4 text-[13px] text-mute">The full list for this topic. Green: last answered right. Red: in your mistakes deck. Tap one to play just it.</p>
        <div className="space-y-2">
          {[...(chapterOwn.length || pages[0] === ch ? [{ p: ch, t: chapter, qs: qs.filter((q) => q.topic === ch) }] : []), ...byPage.filter((x) => x.p !== ch)].filter((x) => x.qs.length).map(({ p, t, qs: g }) => (
            <details key={p} open={p === topic} className="card overflow-clip">
              <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3 text-[13.5px] font-medium [&::-webkit-details-marker]:hidden"><ChevronDown size={14} className="text-faint" />{p === ch ? `${t.title} (chapter)` : t.title}<span className="num ml-auto text-[11.5px] text-faint">{g.length}</span></summary>
              <ul className="divide-y divide-line border-t border-line">
                {g.map((q) => {
                  const s = play.seen[q.id], miss = !!play.miss[q.id], I = KIND_ICON[q.d.kind];
                  return (
                    <li key={q.id}>
                      <button onClick={() => start({ title: t.title, entries: [q], mode: "topic", again: false })} className="flex w-full items-start gap-2.5 px-4 py-2 text-left text-[13px] hover:bg-text/[0.03]">
                        <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", miss ? "bg-bad" : s ? "bg-ok" : "bg-[#2a2f42]")} />
                        <I size={13} className="mt-0.5 shrink-0 text-faint" />
                        <span className="min-w-0 flex-1 text-mute">{(promptOf(q.d) || ("s" in q.d ? q.d.s : "text" in q.d ? q.d.text : "")).slice(0, 180)}</span>
                        <span className="shrink-0 text-[10.5px] text-faint">{KIND_LABEL[q.d.kind]}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </details>
          ))}
        </div>
      </section>
    </div>
  );
}
