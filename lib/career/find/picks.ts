// Up next and today's picks (req8 feature 3): what to apply to next, ranked, so the daily decision is already made.
// Score = 0.5 × resume fit + 0.2 × freshness + 0.2 × company priority + 0.1 × someone to refer you. Picks are stable for
// the day: the same three show on every reload, and a new pick only fills a slot you've acted on. Pure module.

export interface Candidate {
  key: string;                // "lead:<id>" or "job:<id>"
  kind: "lead" | "job";
  company: string;
  role: string;
  postedAt?: string;
  created: number;
  fitPct?: number;            // keyword coverage of your best resume, when the posting has a description
  companyRank?: number;       // position in the companies you follow (0 = first); undefined = not followed
  followed?: number;          // how many companies you follow
  contact?: boolean;          // someone there can refer you (referrals, later)
}

const DAY = 86_400_000;
const age = (iso: string | undefined, today: string) => (iso ? Math.round((Date.parse(`${today}T12:00:00Z`) - Date.parse(`${iso}T12:00:00Z`)) / DAY) : undefined);

/** 1 for postings from the last week, falling to 0 at a month; unknown dates count as fairly fresh. */
export function freshness(postedAt: string | undefined, today: string): number {
  const a = age(postedAt, today);
  if (a === undefined) return 0.4;
  if (a <= 7) return 1;
  if (a >= 30) return 0;
  return (30 - a) / 23;
}

export function score(c: Candidate, today: string): number {
  const fit = (c.fitPct ?? 50) / 100;
  const co = c.companyRank === undefined ? 0 : 1 - (0.5 * c.companyRank) / Math.max(1, (c.followed ?? 1) - 1);
  return 0.5 * fit + 0.2 * freshness(c.postedAt, today) + 0.2 * co + 0.1 * (c.contact ? 1 : 0);
}

/** A small, stable hash so ties break the same way all day. */
const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };

export function ranked(cs: Candidate[], today: string): (Candidate & { score: number })[] {
  return cs.map((c) => ({ ...c, score: score(c, today) })).sort((a, b) => b.score - a.score || hash(a.key + today) - hash(b.key + today));
}

/**
 * Today's picks: yesterday's list is forgotten, today's kept as long as each is still open; empty slots fill from the
 * top of the ranking. `kept` is what was picked earlier today (from storage).
 */
export function dailyPicks(cs: Candidate[], today: string, n: number, kept?: { day: string; keys: string[] }): string[] {
  const open = new Set(cs.map((c) => c.key));
  const keep = kept?.day === today ? kept.keys.filter((k) => open.has(k)) : [];
  for (const c of ranked(cs, today)) { if (keep.length >= n) break; if (!keep.includes(c.key)) keep.push(c.key); }
  return keep.slice(0, n);
}

export const postedLabel = (postedAt: string | undefined, today: string) => {
  const a = age(postedAt, today);
  return a === undefined ? "" : a <= 0 ? "posted today" : a === 1 ? "posted yesterday" : a < 30 ? `posted ${a} days ago` : `posted ${Math.round(a / 30)} month${a < 60 ? "" : "s"} ago`;
};
