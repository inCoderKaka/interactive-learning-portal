// The order and the filters of a list of open jobs, the same on Discover and on the whole list. What a row shows is what it
// is sorted by: Best match goes by the percentage beside each job, Newest by its date. The mix of match, level, freshness
// and favourites that chooses today's jobs is its own order, Recommended. Pure module.
import type { Level } from "./feeds.ts";
import { ageOf, ranked, type Candidate } from "./picks.ts";

export type Sort = "fit" | "new" | "top" | "company";
export type Only = "new" | "starred" | "referral";
export const SORTS: { id: Sort; label: string; what: string }[] = [
  { id: "fit", label: "Best match", what: "Highest match with your resume first" },
  { id: "new", label: "Newest", what: "Latest posted first" },
  { id: "top", label: "Recommended", what: "Match, level, date and your favourites together" },
  { id: "company", label: "Company, A to Z", what: "Each company’s jobs together" },
];
export const POSTED: { id: number; label: string }[] = [{ id: 1, label: "Since yesterday" }, { id: 3, label: "Last 3 days" }, { id: 7, label: "Last week" }, { id: 30, label: "Last month" }];
export const MATCH: { id: number; label: string }[] = [{ id: 75, label: "75% or more" }, { id: 60, label: "60% or more" }, { id: 40, label: "40% or more" }];
export const ONLY: { id: Only; label: string }[] = [{ id: "new", label: "New since your last visit" }, { id: "starred", label: "Favourite companies" }, { id: "referral", label: "Someone can refer you" }];

export interface Listed extends Candidate { location: string; level: Level; seenAt: number; post?: { remote?: boolean; bank: [string, 0 | 1][] }; match?: { has: string[]; missing: string[] } }
/** 0 days and 0% mean any */
export interface Wants { levels: Level[]; cities: string[]; posted: number; match: number; only: Only[] }
export interface Ctx { today: string; years?: number; /** when your last visit ended */ last: number; /** there is a resume to compare with */ fits: boolean }

export const CITY: Record<string, RegExp> = { bengaluru: /bengaluru|bangalore/i, hyderabad: /hyderabad/i, pune: /pune/i, gurugram: /gurugram|gurgaon/i, noida: /noida/i, chennai: /chennai/i, mumbai: /mumbai/i, delhi: /delhi|ncr/i, remote: /remote/i };
/** in one of these cities; a job that names no city fits them all */
export const inCities = (i: Pick<Listed, "location" | "post">, cities: string[]) => !cities.length || (!!i.post?.remote && cities.includes("remote")) || cities.some((c) => CITY[c]?.test(i.location)) || !Object.values(CITY).some((r) => r.test(i.location));
export const isNewSince = (i: Pick<Listed, "seenAt">, last: number) => last > 0 && i.seenAt > last;

const is: Record<Only, (i: Listed, c: Ctx) => boolean> = { new: (i, c) => isNewSince(i, c.last), starred: (i) => i.companyRank !== undefined, referral: (i) => !!i.contact };
export function wanted(i: Listed, w: Wants, c: Ctx): boolean {
  if (w.levels.length && !w.levels.includes(i.level)) return false;
  if (!inCities(i, w.cities)) return false;
  if (w.posted) { const a = ageOf(i.postedAt, c.today); if (a === undefined || a > w.posted) return false; }
  // with no resume nothing has a match, and a filter nobody can see would empty the list
  if (w.match && c.fits && (i.fitPct ?? -1) < w.match) return false;
  return w.only.every((o) => is[o](i, c));
}
/** how many jobs an option would leave, with the other filters as they are */
export const countIf = (all: Listed[], w: Wants, c: Ctx, p: Partial<Wants>) => { const x = { ...w, ...p }; let n = 0; for (const i of all) if (wanted(i, x, c)) n++; return n; };
export const filtering = (w: Wants, c: Pick<Ctx, "fits">) => w.levels.length + w.cities.length + w.only.length + (w.posted ? 1 : 0) + (w.match && c.fits ? 1 : 0) > 0;

/** nothing to compare with: there is no best match, so the list is the recommended one and says so */
export const sortFor = (s: Sort, fits: boolean): Sort => (s === "fit" && !fits ? "top" : s);
export function sorted<T extends Listed>(l: T[], by: Sort, c: Ctx): (T & { score: number })[] {
  const r = ranked(l, c.today, c.years); // between equals, the recommended one leads: these sorts keep the order they are given
  if (by === "fit") return r.sort((a, b) => (b.fitPct ?? -1) - (a.fitPct ?? -1));
  if (by === "new") return r.sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? ""));
  if (by === "company") return r.sort((a, b) => a.company.localeCompare(b.company, "en", { sensitivity: "base" }));
  return r;
}

const OLD: Record<string, string> = { bangalore: "bengaluru", gurgaon: "gurugram", bombay: "mumbai" };
const words = (x: string) => (x.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) ?? []).map((w) => OLD[w] ?? w);
/** Every word you typed starts a word of the job: its role, company or city, or a skill it asks for. */
export function finder(q: string): (i: Listed) => boolean {
  const w = words(q); if (!w.length) return () => true;
  return (i) => { const has = words([i.role, i.company, i.location, ...(i.post?.bank.map(([t]) => t) ?? []), ...(i.match ? [...i.match.has, ...i.match.missing] : [])].join(" ")); return w.every((x) => has.some((h) => h.startsWith(x))); };
}
