// Company feeds (req8 feature 9, req11): the open jobs on companies' public Greenhouse, Lever and Ashby boards, read into
// one shape and kept to software roles in India, at every level. The server route (app/api/career/feed) fetches a board;
// this module turns its JSON into posts, with the description as plain text that keeps its headings and lists. Pure module
// with recorded fixtures.

export type FeedSource = "greenhouse" | "lever" | "ashby";
export interface FeedPost { id: string; title: string; location: string; url: string; postedAt?: string; jd?: string; remote?: boolean; country?: string }

/** Board API addresses. Only these hosts are ever fetched. */
export function feedUrl(source: FeedSource, token: string): string {
  if (!/^[a-z0-9][a-z0-9_.-]{0,60}$/i.test(token)) throw new Error("That board name isn't valid.");
  if (source === "greenhouse") return `https://boards-api.greenhouse.io/v1/boards/${token}/jobs?content=true`;
  if (source === "lever") return `https://api.lever.co/v0/postings/${token}?mode=json`;
  return `https://api.ashbyhq.com/posting-api/job-board/${token}`;
}

const s = (v: unknown) => (typeof v === "string" ? v : "");
const day = (v: unknown) => { const t = typeof v === "number" ? v : Date.parse(s(v)); return Number.isFinite(t) && t > 0 ? new Date(t).toISOString().slice(0, 10) : undefined; };
type J = Record<string, unknown>;

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", ldquo: "“", rdquo: "”", bull: "•", hellip: "…", middot: "·" };
const unescape = (x: string) => x.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi, (m, e: string) => { if (e[0] !== "#") return ENT[e.toLowerCase()] ?? m; const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1)); return n > 0 && n < 0x110000 ? String.fromCodePoint(n) : ""; });
/** the most of one description that is kept: enough for every real one, so a page that isn't one can't fill the browser */
const LONGEST = 9000;
/** A description's HTML as text: "**Heading**" on its own line, "- " for list items, a blank line between paragraphs. */
export function textOf(html: string): string {
  // tags first and entities after, so a "<" someone typed stays a character
  return unescape(html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "")
    .replace(/<h[1-6][^>]*>([\s\S]*?)<\/h[1-6]>/gi, (_, x: string) => { const w = x.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim(); return w ? `\n\n**${w}**\n\n` : ""; })
    .replace(/<(p|div)[^>]*>\s*<(strong|b)[^>]*>([^<]{2,80})<\/\2>\s*:?\s*(<br\s*\/?>)?\s*<\/\1>/gi, (_, _t, _b, x: string) => `\n\n**${x.trim()}**\n\n`)
    .replace(/<li[^>]*>\s*(<p[^>]*>)?/gi, "\n- ").replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|ul|ol|tr|section)>/gi, "\n\n").replace(/<[^>]+>/g, ""))
    .replace(/[^\S\n]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{2,}(?=- )/g, "\n").replace(/\n- *(?=\n|$)/g, "").replace(/\n{3,}/g, "\n\n").trim();
}
const jdOf = (...parts: string[]) => parts.filter((x) => x.trim()).join("\n\n").slice(0, LONGEST) || undefined;

export function normalise(source: FeedSource, json: unknown): FeedPost[] {
  if (source === "greenhouse") {
    const jobs = ((json as J)?.jobs ?? []) as J[];
    return jobs.map((j) => ({ id: `gh-${j.id}`, title: s(j.title), location: s((j.location as J)?.name), url: s(j.absolute_url), postedAt: day(j.first_published ?? j.updated_at), jd: jdOf(textOf(unescape(s(j.content)))) })); // its HTML arrives escaped once more
  }
  if (source === "lever") {
    const jobs = (Array.isArray(json) ? json : []) as J[];
    return jobs.map((j) => {
      const c = (j.categories ?? {}) as J;
      return { id: `lv-${j.id}`, title: s(j.text), location: [s(c.location), ...((c.allLocations as string[]) ?? [])].filter((x, i, a) => x && a.indexOf(x) === i).join("; "), url: s(j.hostedUrl), postedAt: day(j.createdAt), jd: jdOf(textOf(s(j.description)) || s(j.descriptionPlain), ...((j.lists as J[]) ?? []).map((l) => `**${s(l.text).trim()}**\n\n${textOf(s(l.content))}`), s(j.additionalPlain)), remote: s(j.workplaceType) === "remote", country: s(j.country) || undefined };
    });
  }
  const jobs = (((json as J)?.jobs ?? []) as J[]).filter((j) => j.isListed !== false);
  return jobs.map((j) => {
    const addr = ((j.address as J)?.postalAddress ?? {}) as J;
    const more = ((j.secondaryLocations as J[]) ?? []).map((x) => s(x.location));
    return { id: `ab-${j.id}`, title: s(j.title), location: [s(j.location), ...more].filter(Boolean).join("; "), url: s(j.jobUrl), postedAt: day(j.publishedAt), jd: jdOf(textOf(s(j.descriptionHtml)) || s(j.descriptionPlain)), remote: j.isRemote === true, country: s(addr.addressCountry) || undefined };
  });
}

const INDIA = /\b(india|bengaluru|bangalore|hyderabad|pune|gurugram|gurgaon|noida|chennai|mumbai|new delhi|delhi|ncr|kolkata|ahmedabad|mohali|kochi|jaipur|coimbatore|thiruvananthapuram)\b|\bIND\b|-\s*IN\b|^IN-/i;
/** In India: a city or "India" in the location (whole words: "Indiana" isn't India), or the board's country code. */
export const isIndia = (p: Pick<FeedPost, "location" | "country">) => p.country === "IN" || p.country === "India" || INDIA.test(p.location);

export interface TitleRules { include: string[]; exclude: string[] }
/** Your own extra words, on top of what counts as a software role. */
export const DEFAULT_TITLES: TitleRules = { include: [], exclude: [] };
const word = (t: string) => new RegExp(`(^|[^a-z])${t.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z]|$)`, "i");

// plainly a person who writes software, whatever team the title names ("Software Engineer - Support Tools")
const SURE = /\bsoftware\s+(backend\s+|dev\w*\s+(test\s+)?|test\s+)?(engineer|architect)|\bsoftware (engineering|development) intern|\b(sde|swe|sdet|mts)\b|\bsite reliab\w+ engineer|\b(staff|principal) engineer\b|full[ -]?stack|members? of technical staff|\b(web|java|backend|front ?end|ios|android|mobile|salesforce|golang|python)\s+(software )?(engineer|developer)/i;
const MAYBE = /\bengineer\b|\bdeveloper\b|\bprogrammer\b|\b(java|platform|data|software|backend|full ?stack) architect\b|\bengineering intern\b|\bdev(sec)?ops\b|\bsre\b/i;
// managing, hiring and selling are other jobs, and so are these kinds of engineer
const NEVER = /\b(manager|director|head of|vice president|vp|recruiter|recruiting|talent|program|product management)\b/i;
const OTHER = /\b(sales|pre-?sales|solutions?|support|customer|field|account|marketing|partners?(hips)?|consult(ing|ant)|technical services|technician|escalation|assigned|demo|devrel|deployment|delivery|documentation|network|hardware|mechanical|electrical|civil|it|dba|sme)\b/i;
/** A software engineering job, at any level: not managing, selling or supporting it. */
export function isSoftware(title: string): boolean {
  if (NEVER.test(title)) return false;
  return SURE.test(title) || (MAYBE.test(title) && !OTHER.test(title.replace(/forward[- ]deployed/i, "")));
}
export function titleOk(title: string, r: TitleRules = DEFAULT_TITLES): boolean {
  if (r.exclude.some((x) => word(x).test(title))) return false;
  return isSoftware(title) && (!r.include.length || r.include.some((x) => title.toLowerCase().includes(x.toLowerCase())));
}

export type Level = "intern" | "junior" | "mid" | "senior" | "staff";
export const LEVELS: { id: Level; label: string; what: string }[] = [
  { id: "intern", label: "Internship", what: "While you study" }, { id: "junior", label: "Junior", what: "New graduates and the first years" }, { id: "mid", label: "Engineer", what: "No level in the title, or level 2" },
  { id: "senior", label: "Senior", what: "Senior, or level 3" }, { id: "staff", label: "Staff and above", what: "Lead, staff, principal, architect" },
];
/** The level a title asks for. Most say it; a title that doesn't is a plain engineer's job. */
export function levelOf(title: string): Level {
  const t = title.replace(/members? of technical staff|\bmts\b/gi, " "); // everyone there is on the "staff"
  if (/\bintern(ship)?\b|\btrainee\b|\bapprentice\b/i.test(t)) return "intern";
  if (/\b(staff|principal|distinguished|lead|architect|fellow)\b/i.test(t)) return "staff";
  if (/\b(senior|sr)\b/i.test(t) || /\b(iii|iv|[34]|l[56])\b/i.test(t)) return "senior";
  if (/\b(new grad(uate)?|graduate|junior|jr|associate|entry|fresher|campus|early career)\b/i.test(t) || /\b(engineer|developer|sde|swe)[ -]*(i|1)\b/i.test(t)) return "junior";
  return "mid";
}
/** The levels someone with this much experience is usually hired at, the likeliest first. */
export const levelsFor = (years: number): Level[] => (years < 1 ? ["junior", "intern", "mid"] : years < 3 ? ["mid", "junior"] : years < 5 ? ["mid", "senior"] : years < 9 ? ["senior", "mid"] : ["staff", "senior"]);

/** City names in a location, matched to place ids (for "only my places"). Remote India counts for "remote". */
export function placesOf(p: Pick<FeedPost, "location" | "remote">): string[] {
  const l = p.location.toLowerCase(), out: string[] = [];
  const add = (id: string, re: RegExp) => { if (re.test(l)) out.push(id); };
  add("bengaluru", /bengaluru|bangalore/); add("hyderabad", /hyderabad/); add("pune", /pune/); add("gurugram", /gurugram|gurgaon/);
  add("noida", /noida/); add("chennai", /chennai/); add("mumbai", /mumbai/); add("delhi", /delhi|ncr/);
  if (p.remote || /remote/.test(l)) out.push("remote");
  return out;
}

/** The posts worth a look: software roles in India, in one of these places if any are named (a post naming no city always fits). */
export function filterPosts(posts: FeedPost[], o: { titles?: TitleRules; places?: string[] } = {}): FeedPost[] {
  return posts.filter((p) => isIndia(p) && titleOk(p.title, o.titles) && inPlaces(p, o.places));
}
export function inPlaces(p: Pick<FeedPost, "location" | "remote">, places?: string[]): boolean {
  if (!places?.length) return true;
  const at = placesOf(p); return !at.length || at.some((x) => places.includes(x));
}

/** One job, wherever it is offered: the same role is often posted once per city. */
export interface Role extends FeedPost { /** every posting this stands for, its own first */ ids: string[]; links: { place: string; url: string }[] }
const words = (x: string) => new Set(x.toLowerCase().match(/[a-z]{4,}/g) ?? []);
/** two descriptions that say the same thing, apart from a city or a line */
function sameText(a: string | undefined, b: string | undefined): boolean {
  if (!a || !b) return a === b; const x = words(a), y = words(b); let n = 0; for (const w of x) if (y.has(w)) n++; return n / Math.max(1, x.size + y.size - n) > 0.85;
}
const place = (x: string) => x.replace(/\bIN-([A-Z][a-z]+)(-[A-Z]{2,4}\b)?/g, "$1").replace(/,?\s*(India|IND|APAC|Karnataka|Telangana|Maharashtra|Haryana|Uttar Pradesh|Tamil Nadu)\b/gi, "").replace(/\bBangalore\b/g, "Bengaluru").replace(/\bGurgaon\b/g, "Gurugram").replace(/[\s,]+$/, "").trim() || x;
export function mergeRoles(posts: FeedPost[]): Role[] {
  const out: Role[] = [];
  // the newest posting speaks for the rest; between equals the id decides, so the same one does on every visit
  for (const p of [...posts].sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? "") || a.id.localeCompare(b.id))) {
    const name = p.title.trim().replace(/\s+/g, " "), have = out.find((r) => r.title.toLowerCase() === name.toLowerCase() && sameText(r.jd, p.jd)), at = place(p.location);
    if (!have) { out.push({ ...p, title: name, location: at, ids: [p.id], links: [{ place: at, url: p.url }] }); continue; }
    have.ids.push(p.id); have.links.push({ place: at, url: p.url }); have.remote ||= p.remote;
    if (!have.location.split("; ").includes(at)) have.location += `; ${at}`;
  }
  return out;
}
