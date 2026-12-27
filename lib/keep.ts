// Quick checks: a one-minute read (or listen) and a few easy questions that make a revision last longer, so that what you revised
// in the first weeks of a plan is still revised on its last day. They only ever keep a revision, or bring back one that wore off:
// the first time over something is a refresher or a review. Pure module; the content of a check is put together in lib/keep-note.ts.
import type { Drill, Item, Progress } from "./types";
import { hash, rng, shuffle } from "./drills.ts";
import { addDays, daysBetween } from "./srs.ts";
import { HOLD_DAYS, NEVER, heldUntil, revisedOn } from "./stage.ts";

type P = Record<string, Progress>;
/** reading or listening through the note adds this many days, up to a full hold */
export const READ_DAYS = 30;
/** the longest one passed check can hold something */
export const PASS_MAX = 180;
/** things are asked about in the last month of their hold, so the checks can be spread evenly */
export const WINDOW = 30;
/** the most quick checks asked for in one day, about a quarter of an hour */
export const CHECKS_A_DAY = 12;
/** what has worn off already is caught up over a week */
const CATCH_UP = 6;

/** the last day it was gone over in any way */
export const lastOn = (p: Progress | undefined): string | null => { const r = revisedOn(p); return r && p!.checkedOn && p!.checkedOn > r ? p!.checkedOn : r; };
/** remembering after a longer time away is worth more, so the hold grows with the gap */
export const passDays = (gap: number) => Math.min(PASS_MAX, Math.max(HOLD_DAYS, Math.round(gap * 1.5)));
/** the day a passed check, or a read, would make it last to. Never shorter than it lasts now */
export function keepsTo(p: Progress | undefined, how: "pass" | "read", today: string): string {
  const on = lastOn(p), now = heldUntil(p), full = addDays(today, HOLD_DAYS); let to: string;
  if (how === "pass") to = addDays(today, passDays(on ? daysBetween(on, today) : 0));
  else { if (now && p!.checkedOn === today) return now; to = addDays(now && now > today ? now : today, READ_DAYS); if (to > full) to = full; } // once a day
  return now && now > to ? now : to;
}

/** The smallest steady number a day that gets to everything in time. `left`: how many days each one still holds (0 = today is the
 *  last). It looks at every hold, not only the ones near their end, so that a lot revised in one go is started on early enough */
export function quota(left: number[]): number {
  const by = new Array<number>(2 * PASS_MAX).fill(0); for (const d of left) by[Math.max(0, Math.min(by.length - 1, d))]++;
  let n = 0, q = 0; by.forEach((c, k) => { n += c; q = Math.max(q, Math.ceil(n / (k + 1) - 1e-9)); }); return Math.min(CHECKS_A_DAY, q);
}

export interface Keep<T> { /** today's quick checks, the soonest to fade first */ today: T[]; /** everything that can be checked, the soonest to fade first */ all: T[]; /** checked today already */ done: number }
export function toKeep<T extends Pick<Item, "id">>(items: T[], progress: P, today: string): Keep<T> {
  const all: { i: T; left: number }[] = []; let done = 0;
  for (const i of items) {
    const p = progress[i.id], to = heldUntil(p); if (!to || to === NEVER) continue;
    if (p.checkedOn === today) { done++; continue; }
    const left = daysBetween(today, to); all.push({ i, left: left < 0 ? CATCH_UP : left });
  }
  all.sort((a, b) => a.left - b.left || (a.i.id < b.i.id ? -1 : 1));
  // what was checked today still counts towards today's number, otherwise doing one would only ask for another
  const near = all.filter((x) => x.left < WINDOW), must = near.filter((x) => x.left === 0).length, n = Math.min(CHECKS_A_DAY, Math.max(must, quota([...all.map((x) => x.left), ...new Array<number>(done).fill(WINDOW - 1)]) - done));
  return { today: near.slice(0, Math.max(0, n)).map((x) => x.i), all: all.map((x) => x.i), done };
}

/** a line for the history of one item, kept short */
export const logged = (p: Progress | undefined, day: string, what: string | number) => [...(p?.log ?? []), `${day}:${what}`].slice(-40);

/* ---------- questions from facts ---------- */
/** "What it asks" and the answer, from a revise sheet */
export type Fact = [q: string, a: string];
/** options are shown as plain text */
export const plain = (s: string) => s.replace(/[`*]/g, "").replace(/\s+/g, " ").trim();
const same = (a: string, b: string) => { const n = (s: string) => plain(s).toLowerCase().replace(/[^\p{L}\p{N}+*/^<>=−-]/gu, ""), x = n(a), y = n(b); return x === y || (Math.min(x.length, y.length) > 3 && (x.includes(y) || y.includes(x))); };
/** formulas can't be drawn inside an option */
const usable = ([q, a]: Fact) => !/\$|\\/.test(q + a) && plain(a).length <= 150;
export const dice = (key: string) => rng(hash(key));

/** One fact as a question, with answers to other facts as the wrong options: the ones closest in length, so length gives nothing away */
export function factPick(f: Fact, others: Fact[], r: () => number): Drill | null {
  if (!usable(f)) return null;
  const right = plain(f[1]), wrong: string[] = [];
  for (const [, a] of others.filter(usable).sort((x, y) => Math.abs(plain(x[1]).length - right.length) - Math.abs(plain(y[1]).length - right.length))) if (wrong.length < 6 && !same(a, right) && !wrong.some((w) => same(w, a))) wrong.push(plain(a));
  if (wrong.length < 2) return null;
  const options = shuffle([right, ...shuffle(wrong, r).slice(0, 3)], r); return { kind: "pick", q: plain(f[0]), options, answer: options.indexOf(right), why: "" };
}
const line = (q: string, a: string) => { const p = plain(q); return `${p}${/[?:.!]$/.test(p) ? "" : ":"} ${plain(a)}`; };
/** Four facts, two of them with each other's answer: tick the lines that are right */
export function factMulti(facts: Fact[], r: () => number): Drill | null {
  const four: Fact[] = []; for (const f of shuffle(facts.filter((x) => usable(x) && plain(x[1]).length <= 110), r)) if (four.length < 4 && !four.some((x) => same(x[1], f[1]) || same(x[0], f[0]))) four.push(f);
  if (four.length < 4) return null;
  const [a, b, c, d] = four, rows = shuffle([{ t: line(...a), ok: true }, { t: line(...b), ok: true }, { t: line(c[0], d[1]), ok: false }, { t: line(d[0], c[1]), ok: false }], r);
  return { kind: "multi", q: "Two of these have each other’s answer. Tick the lines that are right.", options: rows.map((x) => x.t), right: rows.flatMap((x, i) => (x.ok ? [i] : [])), why: `${line(...c)} ${line(...d)}` };
}
/** all right, or all but one of three */
export const passed = (right: number, of: number) => of > 0 && right >= Math.max(1, Math.ceil((of * 2) / 3 - 1e-9));
