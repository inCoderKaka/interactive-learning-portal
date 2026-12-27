"use client";
import { sharedKey } from "./tabs.ts";
import { useSyncExternalStore } from "react";
import type { Area, Drill, Progress } from "./types";
import { addDays, daysBetween, todayISO } from "./srs";
import { chapterOf, qid, type Src } from "./bank";
import { hash, rng, shuffle } from "./drills";
import { DRILLS } from "@/content/drills";
import { TOPICS, topicById } from "@/content";

/**
 * Quick-play records, kept in this browser only (they are a per-device convenience, not progress):
 * best scores per arcade mode, the daily round's results and best percentage per topic. (The sound toggle is a preference: settings.play.sound.)
 */
export interface PlayState {
  best: Record<string, number>; // "lightning" | "survival" | "game:<id>" → best score
  daily: Record<string, { score: number; total: number; ms?: number }>; // ISO date → result
  topics: Record<string, number>; // topic id → best % in its quick-play round
  played: number; // drills answered, all time
  // ---- #20 play package ----
  seen: Record<string, [right: number, wrong: number, last: string]>; // question id → tallies and last ISO day
  miss: Record<string, Miss>; // the mistakes deck
  mast: Record<string, Record<string, [correct: number, answered: number]>>; // chapter → ISO day → tallies (last 20 days)
  boss: Record<string, { at: string; score: number; total: number }>; // chapter → cleared boss fight
  ghost: Record<string, number[]>; // best-key → ms since start of each correct answer in the best run
  week: Week; // this week's quest counters
  badges: string[]; // ISO weeks whose three quests were all finished
  warm: Record<string, boolean>; // ISO day → fresh warm-up done
}
/** A missed question waiting in the mistakes deck: right twice in a row (on separate days' schedule) and it leaves. */
export interface Miss { e: { d: Drill; topic: string; chapter: string; src?: Src }; n: number; ok: number; due: string; at: number }
export interface Week { id: string; days: string[]; answered: number; cleared: number; good: string[]; daily: number; bosses: number; warmups: number; claimed: string[] }
export const weekId = (iso = todayISO()) => { const d = new Date(iso + "T12:00:00"); const k = (d.getDay() + 6) % 7; return addDays(iso, -k); }; // the week's Monday
const emptyWeek = (id = weekId()): Week => ({ id, days: [], answered: 0, cleared: 0, good: [], daily: 0, bosses: 0, warmups: 0, claimed: [] });
const KEY = "ascent:play:v1";
const empty = (): PlayState => ({ best: {}, daily: {}, topics: {}, played: 0, seen: {}, miss: {}, mast: {}, boss: {}, ghost: {}, week: emptyWeek(), badges: [], warm: {} });

let state: PlayState = empty();
let loaded = false;
let file: ReturnType<typeof sharedKey> | undefined;
const subs = new Set<() => void>();
function load() {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const read = (raw: string | null) => { try { if (raw) state = { ...empty(), ...JSON.parse(raw) }; } catch { /* unreadable: keep ours */ } };
  try { read(localStorage.getItem(KEY)); } catch { /* private mode: in-memory only */ }
  file = sharedKey(KEY, (raw) => { read(raw); subs.forEach((s) => s()); });
}
export function updatePlay(f: (s: PlayState) => PlayState) {
  load();
  state = f(state);
  try { file?.save(JSON.stringify(state)); } catch { /* quota or private mode */ }
  subs.forEach((s) => s());
}
const subscribe = (cb: () => void) => { subs.add(cb); return () => subs.delete(cb); };
const snap = () => { load(); return state; };
const serverSnap = () => state;
export const usePlay = () => useSyncExternalStore(subscribe, snap, serverSnap);
/** The current play state, outside React (always fresh, unlike a render's snapshot). */
export const getPlay = () => snap();

/** Consecutive days (ending today, or yesterday if today isn't played yet) with a finished daily round. */
export function dailyStreak(daily: PlayState["daily"], today = todayISO()) {
  let d = daily[today] ? today : addDays(today, -1), n = 0;
  while (daily[d]) { n++; d = addDays(d, -1); }
  return n;
}

/** A playable question. Bank questions (lib/bank.ts) carry their id, chapter and source; plain drills get them derived. */
export interface Entry { d: Drill; topic: string; id?: string; chapter?: string; src?: Src }
export const idOf = (e: Entry) => e.id ?? qid(e.topic, e.d);
/** This week's counters, starting a fresh week when the stored one is stale. */
export const thisWeek = (s: PlayState, today = todayISO()): Week => (s.week?.id === weekId(today) ? s.week : emptyWeek(weekId(today)));

const MISS_CAP = 400;
/**
 * Record one answer everywhere it matters: the "seen" tallies, the chapter's mastery day, the week's counters and the
 * mistakes deck. A wrong answer puts the question in the deck (due tomorrow); in the deck, right once moves it three
 * days out, right twice in a row clears it, wrong again resets it.
 */
/** Listeners told about every answer (the profile records them as evidence: lib/profile/store.ts). */
export const answerListeners = new Set<(e: Entry, qid: string, ok: boolean, picked?: number) => void>();

export function recordAnswer(e: Entry, ok: boolean, today = todayISO(), picked?: number) {
  const id = idOf(e), ch = e.chapter ?? chapterOf(e.topic);
  for (const f of answerListeners) { try { f(e, id, ok, picked); } catch { /* a listener must never break play */ } }
  updatePlay((s) => {
    const prev = s.seen[id];
    const seen = { ...s.seen, [id]: [(prev?.[0] ?? 0) + (ok ? 1 : 0), (prev?.[1] ?? 0) + (ok ? 0 : 1), today] as [number, number, string] };
    const days = { ...(s.mast[ch] ?? {}) };
    const t = days[today] ?? [0, 0];
    days[today] = [t[0] + (ok ? 1 : 0), t[1] + 1];
    const keep = Object.keys(days).sort().slice(-20);
    const mast = { ...s.mast, [ch]: Object.fromEntries(keep.map((k) => [k, days[k]])) };
    const w = thisWeek(s, today);
    const week: Week = { ...w, answered: w.answered + 1, days: w.days.includes(today) ? w.days : [...w.days, today] };
    let miss = s.miss;
    const m = miss[id];
    if (!ok) {
      miss = { ...miss, [id]: { e: { d: e.d, topic: e.topic, chapter: ch, src: e.src }, n: (m?.n ?? 0) + 1, ok: 0, due: addDays(today, 1), at: Date.now() } };
      const ids = Object.keys(miss);
      if (ids.length > MISS_CAP) { const drop = ids.sort((a, b) => miss[a].at - miss[b].at).slice(0, ids.length - MISS_CAP); miss = { ...miss }; for (const x of drop) delete miss[x]; }
    } else if (m) {
      if (m.ok + 1 >= 2) { miss = { ...miss }; delete miss[id]; week.cleared++; }
      else miss = { ...miss, [id]: { ...m, ok: m.ok + 1, due: addDays(today, 3) } };
    }
    return { ...s, seen, mast, week, miss };
  });
}
/** Bump a weekly counter (daily rounds, bosses, warm-ups) or note a good topic round. */
export function bumpWeek(f: (w: Week) => Week) { updatePlay((s) => ({ ...s, week: f(thisWeek(s)) })); }

/** The mistakes deck: every entry, and those due today. */
export function deckOf(miss: PlayState["miss"], today = todayISO(), first?: (id: string, m: Miss) => boolean) {
  const all = Object.entries(miss).map(([id, m]) => ({ id, ...m }));
  // questions that test one of your common mistakes (lib/profile) come first, then the oldest due
  const pri = (x: Miss & { id: string }) => (first?.(x.id, x) ? 0 : 1);
  const due = all.filter((m) => m.due <= today).sort((a, b) => pri(a) - pri(b) || a.due.localeCompare(b.due) || b.n - a.n);
  return { all, due };
}
export const missEntries = (ms: (Miss & { id: string })[]): Entry[] => ms.map((m) => ({ ...m.e, id: m.id }));

/** Days since a chapter was last played, or null if never. */
export function lastPlayed(s: PlayState, ch: string, today = todayISO()): number | null {
  const ds = Object.keys(s.mast[ch] ?? {}).sort();
  return ds.length ? daysBetween(ds[ds.length - 1], today) : null;
}

/**
 * What a round may ask about (req4): the selected areas, and in "covered" mode only pages you've covered (marked done
 * or in progress). Drills are keyed by chapter, so a chapter counts as covered once any of its pages is.
 */
export interface Scope { areas: Set<Area>; covered: Set<string> | null; hidden?: Set<string> } // hidden: company focus (lib/focus.ts)
/** Page and chapter ids that count as covered, from progress. */
export function coveredPages(progress: Record<string, Progress>): Set<string> {
  const out = new Set<string>();
  for (const [k, v] of Object.entries(progress)) {
    if (!k.startsWith("t-") || (v.status !== "done" && v.status !== "doing")) continue;
    const id = k.slice(2);
    out.add(id);
    const ch = topicById.get(id)?.chapter;
    if (ch) out.add(ch);
  }
  return out;
}
/** Whether an entry's page (or chapter) is in scope. */
export function inScope(topic: string, sc: Scope): boolean {
  const t = topicById.get(topic);
  if (!t || !sc.areas.has(t.area) || sc.hidden?.has(topic) || (t.chapter && sc.hidden?.has(t.chapter))) return false;
  return !sc.covered || sc.covered.has(topic);
}

/** Every drill in scope, tagged with its topic. */
export function pool(sc: Scope): Entry[] {
  return TOPICS.filter((t) => inScope(t.id, sc)).flatMap((t) => (DRILLS[t.id] ?? []).map((d) => ({ d, topic: t.id })));
}
export const topicEntries = (id: string): Entry[] => (DRILLS[id] ?? []).map((d) => ({ d, topic: id }));

/** Today's round: 7 drills from your scope, fixed for the day (it changes only if you change the filters). */
export function dailyRound(sc: Scope, date = todayISO()): Entry[] {
  const key = [...sc.areas].sort().join(",") + (sc.covered ? `|${[...sc.covered].sort().join(",")}` : "|all");
  const r = rng(hash(`daily:${date}:${key}`));
  const byArea = new Map<Area, Entry[]>();
  for (const e of shuffle(pool(sc), r)) {
    const a = topicById.get(e.topic)!.area;
    byArea.set(a, [...(byArea.get(a) ?? []), e]);
  }
  const lanes = shuffle([...byArea.values()], r), out: Entry[] = [];
  for (let i = 0; out.length < 7 && lanes.some((l) => l.length > i); i++) for (const l of lanes) if (l[i] && out.length < 7) out.push(l[i]);
  return out;
}
