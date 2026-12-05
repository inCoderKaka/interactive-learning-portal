/**
 * Topic mastery (req4 #20): bronze, silver or gold per chapter, earned from scores over several days rather than one
 * lucky round, and dropping a level when a chapter goes unplayed for weeks.
 *
 * A "good day" on a chapter is a day with at least 5 answers on it at or above the level's accuracy.
 *   bronze  one good day at 60%
 *   silver  two good days at 75%
 *   gold    three good days at 85%, the first and the last at least 4 days apart
 * Unplayed for 21+ days drops one level; 42+ days drops two.
 */
import { daysBetween, todayISO } from "./srs.ts";
import type { PlayState } from "./play";

export type Level = 0 | 1 | 2 | 3;
export const LEVELS = [
  { name: "New", color: "var(--color-faint)" },
  { name: "Bronze", color: "#d08b5b" },
  { name: "Silver", color: "#c3cbd9" },
  { name: "Gold", color: "#f5c84b" },
] as const;
const MIN = 5;
const RULES: { th: number; days: number; span: number }[] = [
  { th: 0.6, days: 1, span: 0 },
  { th: 0.75, days: 2, span: 0 },
  { th: 0.85, days: 3, span: 4 },
];

/** The level earned from a chapter's day tallies, before any decay. */
export function earned(days: Record<string, [number, number]> = {}): Level {
  let lvl: Level = 0;
  RULES.forEach((r, i) => {
    const good = Object.entries(days).filter(([, [c, n]]) => n >= MIN && c / n >= r.th).map(([d]) => d).sort();
    if (good.length >= r.days && (r.span === 0 || daysBetween(good[0], good[good.length - 1]) >= r.span)) lvl = (i + 1) as Level;
  });
  return lvl;
}

export interface Mastery { level: Level; earned: Level; decayed: boolean; idle: number | null; next: string | null }
/** A chapter's current level, with how far the next one is. */
export function masteryOf(s: PlayState, chapter: string, today = todayISO()): Mastery {
  const days = s.mast[chapter] ?? {};
  const e = earned(days);
  const ds = Object.keys(days).sort();
  const idle = ds.length ? daysBetween(ds[ds.length - 1], today) : null;
  const drop = idle === null ? 0 : idle >= 42 ? 2 : idle >= 21 ? 1 : 0;
  const level = Math.max(0, e - drop) as Level;
  return { level, earned: e, decayed: level < e, idle, next: nextHint(days, level) };
}

function nextHint(days: Record<string, [number, number]>, level: Level): string | null {
  if (level >= 3) return null;
  const r = RULES[level];
  const good = Object.entries(days).filter(([, [c, n]]) => n >= MIN && c / n >= r.th).length;
  const need = Math.max(1, r.days - good);
  const pct = Math.round(r.th * 100);
  return `${need} more day${need === 1 ? "" : "s"} at ${pct}%+ (5+ answers) for ${LEVELS[level + 1].name.toLowerCase()}${r.span ? `, spread over ${r.span}+ days` : ""}`;
}
