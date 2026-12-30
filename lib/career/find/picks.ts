// What to look at next (req8 feature 3, req11): every open job ranked, and the day's three at the top, so the daily decision
// is already made. Fit with your resume counts most, then the right level and how new it is, then companies you starred and
// people who can refer you. Picks are stable for the day: the same three show on every reload, and a new one only fills a
// slot you've acted on. Pure module.
import { levelOf, levelsFor } from "./feeds.ts";

export interface Candidate {
  key: string;
  company: string;
  role: string;
  postedAt?: string;
  fitPct?: number;            // keyword coverage of your best resume; undefined = nothing to compare with
  fitOf?: number;             // how many keywords that is out of
  companyRank?: number;       // position in your starred companies (0 = first); undefined = not starred
  followed?: number;          // how many you starred
  contact?: boolean;          // someone there can refer you
}

const DAY = 86_400_000;
export const ageOf = (iso: string | undefined, today: string) => (iso ? Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${iso}T12:00:00Z`)) / DAY) : undefined);

/** 1 for postings from the last week, falling to a little at two months: a board lists only what is still open. */
export function freshness(postedAt: string | undefined, today: string): number {
  const a = ageOf(postedAt, today);
  if (a === undefined) return 0.4;
  return a <= 7 ? 1 : a >= 60 ? 0.1 : 0.1 + (0.9 * (60 - a)) / 53;
}
/** 1 for the level you're likeliest to be hired at, less for the next ones, 0 for the rest; half when your experience isn't known */
export function levelFit(role: string, years: number | undefined): number {
  if (years === undefined) return 0.5;
  const i = levelsFor(years).indexOf(levelOf(role)); return i < 0 ? 0 : 1 - i * 0.3;
}

/** a match counts for as much as there is behind it: 100% of five words says less than 80% of twenty */
const sure = (c: Candidate) => (c.fitPct === undefined ? 50 : c.fitOf === undefined ? c.fitPct : (c.fitPct * c.fitOf + 50 * 5) / (c.fitOf + 5));
export function score(c: Candidate, today: string, years?: number): number {
  const co = c.companyRank === undefined ? 0 : 1 - (0.5 * c.companyRank) / Math.max(1, (c.followed ?? 1) - 1);
  return 0.4 * (sure(c) / 100) + 0.2 * levelFit(c.role, years) + 0.2 * freshness(c.postedAt, today) + 0.15 * co + 0.05 * (c.contact ? 1 : 0);
}

/** A small, stable hash so ties break the same way all day. */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

/** Best first. Each further job from one company counts a little less, so a company with fifty openings can't fill the page. */
export function ranked<T extends Candidate>(cs: T[], today: string, years?: number): (T & { score: number })[] {
  const order = (a: Candidate & { score: number }, b: Candidate & { score: number }) => b.score - a.score || hash(a.key + today) - hash(b.key + today), seen = new Map<string, number>();
  return cs.map((c) => ({ ...c, score: score(c, today, years) })).sort(order).map((c) => { const n = seen.get(c.company) ?? 0; seen.set(c.company, n + 1); return { ...c, score: c.score - Math.min(0.15, n * 0.03) }; }).sort(order);
}

/**
 * Today's picks: yesterday's list is forgotten, today's kept as long as each is still open; empty slots fill from the
 * top of the ranking, one company at a time. `kept` is what was picked earlier today (from storage).
 */
export function dailyPicks(cs: Candidate[], today: string, n: number, kept?: { day: string; keys: string[] }, years?: number): string[] {
  const by = new Map(cs.map((c) => [c.key, c])), keep = kept?.day === today ? kept.keys.filter((k) => by.has(k)) : [], list = ranked(cs, today, years);
  const used = new Set(keep.map((k) => by.get(k)!.company));
  for (const fresh of [true, false]) for (const c of list) { if (keep.length >= n) break; if (!keep.includes(c.key) && (!fresh || !used.has(c.company))) { keep.push(c.key); used.add(c.company); } }
  return keep.slice(0, n);
}

export const agoLabel = (postedAt: string | undefined, today: string) => {
  const a = ageOf(postedAt, today);
  return a === undefined ? "" : a <= 0 ? "today" : a === 1 ? "yesterday" : a < 45 ? `${a} days ago` : `${Math.round(a / 30)} months ago`;
};
export const postedLabel = (postedAt: string | undefined, today: string) => { const a = agoLabel(postedAt, today); return a && `Posted ${a}`; };
