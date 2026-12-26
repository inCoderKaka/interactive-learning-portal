/**
 * Round builders over the play bank (req4 #20): which questions a hub round, a boss fight or a warm-up asks.
 * Pure functions; `seen` is PlayState.seen.
 */
import { subsOf, topicById } from "@/content";
import { autoGraded, chapterOf, type Q } from "./bank";
import { hash, rng, shuffle } from "./drills";
import { addDays, todayISO } from "./srs";
import { revisedOn } from "./stage";
import type { PlayState } from "./play";
import type { Progress } from "./types";

type Seen = PlayState["seen"];
/** How much a question needs asking: unseen first, then ones you miss more than you hit, then the longest unasked. */
export function need(id: string, seen: Seen, today = todayISO()): number {
  const s = seen[id];
  if (!s) return 3;
  const [r, w, last] = s;
  const age = Math.min(30, Math.max(0, (Date.parse(today) - Date.parse(last)) / 86400000));
  return (w > r ? 2 : w > 0 ? 1.2 : 0.4) + age / 30;
}

/**
 * A round of `n` from a pool, weighted by need, with a mix of formats: self-graded recall prompts make up at most
 * `recallShare` of it, and no single page takes more than half.
 */
export function pickRound(qs: Q[], seen: Seen, n = 10, recallShare = 0.4, r: () => number = Math.random): Q[] {
  const ranked = shuffle(qs, r).map((q) => ({ q, w: need(q.id, seen) + r() * 0.8 })).sort((a, b) => b.w - a.w).map((x) => x.q);
  const out: Q[] = [], perPage = new Map<string, number>();
  const maxRecall = Math.max(1, Math.floor(n * recallShare)), maxPage = Math.max(2, Math.ceil(n / 2));
  let recall = 0;
  for (const q of ranked) {
    if (out.length >= n) break;
    const isRecall = q.d.kind === "recall";
    if (isRecall && recall >= maxRecall) continue;
    if ((perPage.get(q.topic) ?? 0) >= maxPage) continue;
    out.push(q); perPage.set(q.topic, (perPage.get(q.topic) ?? 0) + 1); if (isRecall) recall++;
  }
  for (const q of ranked) { if (out.length >= n) break; if (!out.includes(q)) out.push(q); } // top up if the caps left gaps
  return shuffle(out, r);
}

/** Pages of a chapter (its written subpages, or the chapter itself when it has none), minus hidden ones. */
export const pagesOf = (ch: string, hidden?: Set<string>) => { const s = subsOf(ch).filter((x) => !hidden?.has(x.id)); return s.length ? s.map((x) => x.id) : [ch]; };
/** A chapter is finished when every page of it is marked done. */
export function chapterDone(ch: string, progress: Record<string, Progress>, hidden?: Set<string>) {
  const ps = pagesOf(ch, hidden);
  const done = ps.filter((p) => progress[`t-${p}`]?.status === "done").length;
  return { done, total: ps.length, finished: done === ps.length };
}

export const BOSS_SIZE = 12;
/**
 * A chapter's boss fight: 12 auto-graded questions dealt round-robin across its pages (so every page shows up),
 * leaning on the ones you have missed or not seen. Fixed for the day, so a retry is the same fight.
 */
export function bossRound(qs: Q[], seen: Seen, ch: string, today = todayISO()): Q[] {
  const r = rng(hash(`boss:${ch}:${today}`));
  const byPage = new Map<string, Q[]>();
  for (const q of qs.filter(autoGraded)) byPage.set(q.topic, [...(byPage.get(q.topic) ?? []), q]);
  const lanes = shuffle([...byPage.values()], r).map((l) => shuffle(l, r).sort((a, b) => need(b.id, seen, today) - need(a.id, seen, today)));
  const out: Q[] = [];
  for (let i = 0; out.length < BOSS_SIZE && lanes.some((l) => l.length > i); i++) for (const l of lanes) if (l[i] && out.length < BOSS_SIZE) out.push(l[i]);
  return out;
}

/** Pages marked done in the last `days` days (newest first). */
export function recentPages(progress: Record<string, Progress>, days = 3, today = todayISO()): string[] {
  const from = Date.parse(addDays(today, -days) + "T00:00:00");
  return Object.entries(progress)
    .filter(([k, v]) => k.startsWith("t-") && v.status === "done" && v.updated >= from && !!revisedOn(v) && // what came in with your notes wasn't just finished
      topicById.has(k.slice(2)))
    .sort((a, b) => b[1].updated - a[1].updated).map(([k]) => k.slice(2));
}
/** The chapters to load for a warm-up over these pages. */
export const chaptersOfPages = (pages: string[]) => [...new Set(pages.map(chapterOf))];

export const WARM_SIZE = 5;
/** Five quick questions from recently finished pages: unseen first, at most two recall prompts, fixed for the day. */
export function warmupRound(qs: Q[], pages: string[], seen: Seen, today = todayISO()): Q[] {
  const set = new Set(pages);
  const pool = qs.filter((q) => set.has(q.topic) || (set.has(q.chapter) && q.topic === q.chapter));
  return pickRound(pool, seen, WARM_SIZE, 0.4, rng(hash(`warm:${today}:${pages.join(",")}`)));
}
