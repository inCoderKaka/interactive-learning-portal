// Company feeds (req8 feature 9): new postings from the public Greenhouse, Lever and Ashby boards of companies you
// follow, read into one shape, kept to India and to software roles at your level. The server route
// (app/api/career/feed) fetches the board; this module turns its JSON into posts. Pure module with recorded fixtures.

export type FeedSource = "greenhouse" | "lever" | "ashby";
export interface FeedPost { id: string; title: string; location: string; url: string; postedAt?: string; jd?: string; remote?: boolean; country?: string }

/** Board API addresses. Only these hosts are ever fetched. */
export function feedUrl(source: FeedSource, token: string): string {
  if (!/^[a-z0-9][a-z0-9_.-]{0,60}$/i.test(token)) throw new Error("That board name isn't valid.");
  if (source === "greenhouse") return `https://boards-api.greenhouse.io/v1/boards/${token}/jobs`;
  if (source === "lever") return `https://api.lever.co/v0/postings/${token}?mode=json`;
  return `https://api.ashbyhq.com/posting-api/job-board/${token}`;
}

const s = (v: unknown) => (typeof v === "string" ? v : "");
const day = (v: unknown) => { const t = typeof v === "number" ? v : Date.parse(s(v)); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString().slice(0, 10) : undefined; };
type J = Record<string, unknown>;

export function normalise(source: FeedSource, json: unknown): FeedPost[] {
  if (source === "greenhouse") {
    const jobs = ((json as J)?.jobs ?? []) as J[];
    return jobs.map((j) => ({ id: `gh-${j.id}`, title: s(j.title), location: s((j.location as J)?.name), url: s(j.absolute_url), postedAt: day(j.first_published ?? j.updated_at) }));
  }
  if (source === "lever") {
    const jobs = (Array.isArray(json) ? json : []) as J[];
    return jobs.map((j) => {
      const c = (j.categories ?? {}) as J;
      return { id: `lv-${j.id}`, title: s(j.text), location: [s(c.location), ...((c.allLocations as string[]) ?? [])].filter((x, i, a) => x && a.indexOf(x) === i).join("; "), url: s(j.hostedUrl), postedAt: day(j.createdAt), jd: s(j.descriptionPlain).slice(0, 6000) || undefined, remote: s(j.workplaceType) === "remote", country: s(j.country) || undefined };
    });
  }
  const jobs = (((json as J)?.jobs ?? []) as J[]).filter((j) => j.isListed !== false);
  return jobs.map((j) => {
    const addr = ((j.address as J)?.postalAddress ?? {}) as J;
    const more = ((j.secondaryLocations as J[]) ?? []).map((x) => s(x.location));
    return { id: `ab-${j.id}`, title: s(j.title), location: [s(j.location), ...more].filter(Boolean).join("; "), url: s(j.jobUrl), postedAt: day(j.publishedAt), jd: s(j.descriptionPlain).slice(0, 6000) || undefined, remote: j.isRemote === true, country: s(addr.addressCountry) || undefined };
  });
}

const INDIA = /\b(india|bengaluru|bangalore|hyderabad|pune|gurugram|gurgaon|noida|chennai|mumbai|new delhi|delhi|ncr|kolkata|ahmedabad|mohali|kochi|jaipur|coimbatore|thiruvananthapuram)\b|\bIND\b|-\s*IN\b|^IN-/i;
/** In India: a city or "India" in the location (whole words: "Indiana" isn't India), or the board's country code. */
export const isIndia = (p: Pick<FeedPost, "location" | "country">) => p.country === "IN" || p.country === "India" || INDIA.test(p.location);

export interface TitleRules { include: string[]; exclude: string[] }
/** Software roles at a mid level by default: engineers and developers, not managers, interns, sales or support. */
export const DEFAULT_TITLES: TitleRules = {
  include: ["engineer", "developer", "sde", "swe", "programmer", "architect"],
  exclude: ["intern", "internship", "new grad", "staff", "principal", "distinguished", "director", "manager", "head of", "vp", "vice president", "sales", "solutions", "support", "customer", "pre-sales", "presales", "field", "account", "recruit", "marketing", "partner", "consultant", "technician", "apprentice"],
};
const word = (t: string) => new RegExp(`(^|[^a-z])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i");
export function titleOk(title: string, r: TitleRules = DEFAULT_TITLES): boolean {
  const t = title.toLowerCase();
  if (r.exclude.some((x) => word(x).test(t))) return false;
  return !r.include.length || r.include.some((x) => word(x).test(t) || t.includes(x.toLowerCase()));
}

/** City names in a location, matched to place ids (for "only my places"). Remote India counts for "remote". */
export function placesOf(p: Pick<FeedPost, "location" | "remote">): string[] {
  const l = p.location.toLowerCase(), out: string[] = [];
  const add = (id: string, re: RegExp) => { if (re.test(l)) out.push(id); };
  add("bengaluru", /bengaluru|bangalore/); add("hyderabad", /hyderabad/); add("pune", /pune/); add("gurugram", /gurugram|gurgaon/);
  add("noida", /noida/); add("chennai", /chennai/); add("mumbai", /mumbai/); add("delhi", /delhi|ncr/);
  if (p.remote || /remote/.test(l)) out.push("remote");
  return out;
}

/** The posts worth a look: in India, a software role at your level, in one of your places (or anywhere in India if a post names no city). */
export function filterPosts(posts: FeedPost[], o: { titles?: TitleRules; places?: string[] } = {}): FeedPost[] {
  return posts.filter((p) => {
    if (!isIndia(p) || !titleOk(p.title, o.titles)) return false;
    if (!o.places?.length) return true;
    const at = placesOf(p);
    return !at.length || at.some((x) => o.places!.includes(x));
  });
}
