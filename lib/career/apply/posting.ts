// Reading a job posting from its page (req8 feature 2, one-tap logging): company, role, location, description and the
// posted date. Order: the schema.org JobPosting data most job sites embed for Google, then the page's title tags, then
// known address shapes (Greenhouse, Lever, Ashby, Workday, LinkedIn, big-company careers sites). Also link clean-up and
// duplicate checks. Pure module (no DOM), so `node --test` can run it.

export interface Posting { company: string; role: string; location: string; jd: string; postedAt?: string; source: "jsonld" | "meta" | "url" | "none" }

const ENT: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "–", mdash: "—", rsquo: "’", lsquo: "‘", hellip: "…", bull: "•" };
export const decode = (s: string) => s.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (m, e: string) => e[0] === "#" ? String.fromCodePoint(e[1] === "x" || e[1] === "X" ? parseInt(e.slice(2), 16) : Number(e.slice(1))) : ENT[e.toLowerCase()] ?? m);

/** HTML to readable text: block tags become line breaks, list items become bullets. */
export function htmlToText(html: string): string {
  const s = html.replace(/<(script|style|noscript)[\s\S]*?<\/\1>/gi, "")
    .replace(/<li[^>]*>/gi, "\n- ").replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|h[1-6]|ul|ol|section|tr)>/gi, "\n").replace(/<\/li>/gi, "").replace(/<h[1-6][^>]*>/gi, "\n\n").replace(/<[^>]+>/g, "");
  return decode(decode(s)).replace(/[ \t\u00a0]+/g, " ").replace(/ *\n */g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}

const clean = (s: unknown) => (typeof s === "string" ? decode(s).replace(/\s+/g, " ").trim() : "");
const titleCase = (slug: string) => slug.replace(/[-_]+/g, " ").replace(/\b\w/g, (c) => c.toUpperCase()).trim();

type Json = Record<string, unknown>;
function jobPostings(html: string): Json[] {
  const out: Json[] = [];
  for (const m of html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)) {
    let data: unknown;
    try { data = JSON.parse(m[1].trim()); } catch { continue; }
    const walk = (x: unknown) => {
      if (Array.isArray(x)) return x.forEach(walk);
      if (!x || typeof x !== "object") return;
      const o = x as Json, t = o["@type"];
      if (t === "JobPosting" || (Array.isArray(t) && t.includes("JobPosting"))) out.push(o);
      if (o["@graph"]) walk(o["@graph"]);
    };
    walk(data);
  }
  return out;
}

function locationOf(jp: Json): string {
  if (jp.jobLocationType === "TELECOMMUTE") return "Remote";
  const locs = Array.isArray(jp.jobLocation) ? jp.jobLocation : jp.jobLocation ? [jp.jobLocation] : [];
  const names = locs.map((l) => {
    const a = (l as Json)?.address as Json | string | undefined;
    if (typeof a === "string") return a;
    if (!a) return clean((l as Json)?.name);
    const country = a.addressCountry && typeof a.addressCountry === "object" ? clean((a.addressCountry as Json).name) : clean(a.addressCountry);
    return [clean(a.addressLocality), clean(a.addressRegion), country].filter(Boolean).filter((v, i, arr) => arr.indexOf(v) === i).join(", ");
  }).filter(Boolean);
  return [...new Set(names)].slice(0, 3).join(" · ");
}

const meta = (html: string, name: string) => clean(html.match(new RegExp(`<meta[^>]+(?:property|name)=["']${name}["'][^>]*content=["']([^"']*)["']`, "i"))?.[1] ?? html.match(new RegExp(`<meta[^>]+content=["']([^"']*)["'][^>]*(?:property|name)=["']${name}["']`, "i"))?.[1]);

const ROLE_WORD = /engineer|developer|sde|swe|manager|scientist|analyst|architect|lead|intern|designer|specialist|consultant|director|associate|accountant|officer|executive|programmer|administrator/i;

/** Company and role from a page or tab title, in the common shapes job sites use. */
export function splitTitle(t: string, hint?: string): { company?: string; role?: string; location?: string } {
  const s = clean(t).replace(/\s*[|·]\s*(LinkedIn|Glassdoor|Indeed.*|Wellfound|Instahyre|Naukri\.com|Lever|Greenhouse|Ashby|Workday|Careers?)\s*$/i, "");
  let m = s.match(/^(.+?) hiring (.+?)(?: in (.+?))?$/i); // LinkedIn: "Acme hiring Backend Engineer in Bengaluru"
  if (m) return { company: m[1], role: m[2], location: m[3] };
  m = s.match(/^Job Application for (.+?) at (.+)$/i); // Greenhouse
  if (m) return { role: m[1], company: m[2] };
  m = s.match(/^(.+?) (?:at|@) (.+)$/); // "Backend Engineer at Acme"
  if (m) return { role: m[1], company: m[2].replace(/\s*[|–-].*$/, "") };
  m = s.match(/^(.+?) [-–—|] (.+?)(?: [-–—|] .+)?$/); // Lever "Acme - Backend Engineer" or "Backend Engineer - Acme"
  if (m) {
    const [a, b] = [m[1], m[2].replace(/\s+Careers?$/i, "")];
    if (hint && normCompany(b) === normCompany(hint)) return { role: a, company: b };
    if (hint && normCompany(a) === normCompany(hint)) return { company: a, role: b };
    return ROLE_WORD.test(a) && !ROLE_WORD.test(b) ? { role: a, company: b } : !ROLE_WORD.test(a) && ROLE_WORD.test(b) ? { company: a, role: b } : b.split(" ").length <= 3 ? { role: a, company: b } : { company: a, role: b };
  }
  return { role: s };
}

const HOSTS: [RegExp, string][] = [
  [/(^|\.)google\.com$/, "Google"], [/(^|\.)amazon\.jobs$/, "Amazon"], [/careers\.microsoft\.com$/, "Microsoft"],
  [/metacareers\.com$/, "Meta"], [/jobs\.apple\.com$/, "Apple"], [/(^|\.)uber\.com$/, "Uber"], [/careers\.atlassian\.com$/, "Atlassian"],
];

/** Company (and sometimes role) from the address alone. */
export function fromUrl(url: string): { company?: string; ats?: "greenhouse" | "lever" | "ashby" | "workday" | "linkedin" } {
  let u: URL;
  try { u = new URL(url); } catch { return {}; }
  const h = u.hostname.replace(/^www\./, ""), p = u.pathname.split("/").filter(Boolean);
  if (/(^|\.)greenhouse\.io$/.test(h)) return { company: p[0] && p[0] !== "embed" ? titleCase(p[0]) : u.searchParams.get("for") ? titleCase(u.searchParams.get("for")!) : undefined, ats: "greenhouse" };
  if (h === "jobs.lever.co" || h === "jobs.eu.lever.co") return { company: p[0] ? titleCase(p[0]) : undefined, ats: "lever" };
  if (h === "jobs.ashbyhq.com") return { company: p[0] ? titleCase(decodeURIComponent(p[0])) : undefined, ats: "ashby" };
  if (/\.myworkdayjobs\.com$/.test(h)) return { company: titleCase(h.split(".")[0]), ats: "workday" };
  if (/(^|\.)linkedin\.com$/.test(h)) return { ats: "linkedin" };
  for (const [re, name] of HOSTS) if (re.test(h)) return { company: name };
  return {};
}

/** Read a posting. Each field comes from the best source that has it. */
export function parsePosting(html: string, url: string): Posting {
  const jp = jobPostings(html)[0];
  const byUrl = fromUrl(url);
  const pageTitle = clean(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]);
  const t = splitTitle(meta(html, "og:title") || pageTitle, byUrl.company);
  const site = meta(html, "og:site_name");
  if (jp) {
    const org = jp.hiringOrganization as Json | string | undefined;
    const company = clean(typeof org === "string" ? org : org?.name) || byUrl.company || t.company || "";
    const desc = typeof jp.description === "string" ? htmlToText(jp.description) : "";
    const posted = clean(jp.datePosted).slice(0, 10);
    return { company, role: clean(jp.title) || t.role || "", location: locationOf(jp) || t.location || "", jd: desc, postedAt: /^\d{4}-\d{2}-\d{2}$/.test(posted) ? posted : undefined, source: "jsonld" };
  }
  const company = byUrl.company || t.company || (site && !/^(linkedin|indeed|glassdoor|greenhouse|lever|workday)$/i.test(site) ? site : "") || "";
  const role = t.role && t.role !== company && !/^(workday|linkedin|careers?|jobs?|job search|home)$/i.test(t.role) ? t.role : "";
  const main = html.match(/<(main|article)[^>]*>([\s\S]*?)<\/\1>/i)?.[2] ?? html.match(/<body[^>]*>([\s\S]*?)<\/body>/i)?.[1] ?? "";
  const jd = htmlToText(main).slice(0, 20000);
  if (company || role) return { company, role, location: t.location ?? "", jd, source: t.company || t.role ? "meta" : "url" };
  return { company: "", role: "", location: "", jd, source: "none" };
}

// ---------------------------------------------------------------- links and duplicates

const TRACKING = /^(utm_.*|gh_src|lever-source|lever-origin|source|src|ref|refid|referrer|trk|trackingid|tracking_id|from|fbclid|gclid|mc_.*|_hs.*|ccuid|currentjobid|eboost|origin)$/i;

/** One form of a job link, so the same posting saved twice is spotted: no tracking parameters, no www, no trailing slash. */
export function normaliseLink(link: string): string {
  let u: URL;
  try { u = new URL(/^[a-z]+:\/\//i.test(link.trim()) ? link.trim() : `https://${link.trim()}`); } catch { return link.trim().toLowerCase(); }
  const host = u.hostname.replace(/^www\./, "").toLowerCase();
  if (/(^|\.)linkedin\.com$/.test(host)) { // LinkedIn: the job id is what matters
    const id = u.pathname.match(/\/jobs\/view\/(?:[^/]*-)?(\d+)/)?.[1] ?? u.searchParams.get("currentJobId");
    if (id) return `linkedin.com/jobs/view/${id}`;
  }
  const keep = [...u.searchParams].filter(([k]) => !TRACKING.test(k)).sort(([a], [b]) => a.localeCompare(b));
  const q = keep.length ? `?${new URLSearchParams(keep).toString()}` : "";
  return `${host}${u.pathname.replace(/\/+$/, "")}${q}`.toLowerCase();
}

/** Company names compared loosely: "Google", "Google LLC" and "google india" are one company. */
export function normCompany(name: string): string {
  return name.toLowerCase().replace(/&/g, " and ").replace(/[^a-z0-9 ]+/g, " ")
    .replace(/\b(inc|llc|ltd|limited|pvt|private|corp|corporation|co|company|technologies|technology|tech|labs|india|in|software|solutions|services|global|group|the)\b/g, " ")
    .replace(/\s+/g, " ").trim();
}
const normRole = (r: string) => r.toLowerCase().replace(/\bii\b/g, "2").replace(/\biii\b/g, "3").replace(/\bsr\.?\b/g, "senior").replace(/[^a-z0-9]+/g, " ").trim();

/** An earlier job that is the same posting: same link, or the same company and role saved within 30 days. */
export function findDuplicate<T extends { id: string; link?: string; company: string; role: string; created: number; deleted?: number }>(jobs: T[], c: { link?: string; company: string; role: string }, now = Date.now()): T | undefined {
  const link = c.link?.trim() ? normaliseLink(c.link) : "";
  const co = normCompany(c.company), ro = normRole(c.role);
  return jobs.find((j) => !j.deleted && ((link && j.link && normaliseLink(j.link) === link)
    || (co && ro && normCompany(j.company) === co && normRole(j.role) === ro && now - j.created < 30 * 86_400_000)));
}
