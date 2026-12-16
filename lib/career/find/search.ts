// Job-search links for India (req8 feature 10): ready-made searches on LinkedIn, Naukri, Indeed, Google and startup
// boards, built from your roles, places, experience and how fresh you want postings. Each opens the real site in a new
// tab; Ascent never reads those sites (LinkedIn and Naukri forbid scraping). URL shapes checked 2026-12-17. Pure module.

export type PlaceId = "bengaluru" | "hyderabad" | "remote" | "pune" | "gurugram" | "noida" | "chennai" | "mumbai" | "delhi";
export interface Place { id: PlaceId; label: string; linkedin: string; naukri: string; indeed: string; wellfound: string; foundit: string }

export const PLACES: Place[] = [
  { id: "bengaluru", label: "Bengaluru", linkedin: "Bengaluru, Karnataka, India", naukri: "bangalore", indeed: "Bengaluru, Karnataka", wellfound: "bangalore", foundit: "Bengaluru" },
  { id: "hyderabad", label: "Hyderabad", linkedin: "Hyderabad, Telangana, India", naukri: "hyderabad", indeed: "Hyderabad, Telangana", wellfound: "hyderabad", foundit: "Hyderabad" },
  { id: "remote", label: "Remote (India)", linkedin: "India", naukri: "", indeed: "Remote", wellfound: "", foundit: "Remote" },
  { id: "pune", label: "Pune", linkedin: "Pune, Maharashtra, India", naukri: "pune", indeed: "Pune, Maharashtra", wellfound: "pune", foundit: "Pune" },
  { id: "gurugram", label: "Gurugram", linkedin: "Gurugram, Haryana, India", naukri: "gurgaon", indeed: "Gurugram, Haryana", wellfound: "gurgaon", foundit: "Gurgaon" },
  { id: "noida", label: "Noida", linkedin: "Noida, Uttar Pradesh, India", naukri: "noida", indeed: "Noida, Uttar Pradesh", wellfound: "noida", foundit: "Noida" },
  { id: "chennai", label: "Chennai", linkedin: "Chennai, Tamil Nadu, India", naukri: "chennai", indeed: "Chennai, Tamil Nadu", wellfound: "", foundit: "Chennai" },
  { id: "mumbai", label: "Mumbai", linkedin: "Mumbai, Maharashtra, India", naukri: "mumbai", indeed: "Mumbai, Maharashtra", wellfound: "mumbai", foundit: "Mumbai" },
  { id: "delhi", label: "Delhi", linkedin: "New Delhi, Delhi, India", naukri: "delhi-ncr", indeed: "Delhi", wellfound: "new-delhi", foundit: "Delhi" },
];
export const placeById = new Map(PLACES.map((p) => [p.id, p]));
/** The user's default places (2026-12-17): Bengaluru, Hyderabad, Remote India, Pune, NCR (Gurugram, Noida, Delhi), Chennai. */
export const DEFAULT_PLACES: PlaceId[] = ["bengaluru", "hyderabad", "remote", "pune", "gurugram", "noida", "delhi", "chennai"];

export interface SearchQuery { role: string; place: PlaceId; years: number; days: 1 | 7 | 30; easyApply?: boolean }

const INDIA_GEO = "102713980"; // LinkedIn's geoId for India
const enc = encodeURIComponent;
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

/** LinkedIn's experience filter: 2 entry, 3 associate, 4 mid-senior, 5 director. */
export function linkedinLevels(years: number): string {
  if (years < 2) return "2,3";
  if (years < 8) return "3,4";
  return "4,5";
}

export function linkedinUrl(q: SearchQuery): string {
  const p = placeById.get(q.place)!;
  const params = new URLSearchParams({ keywords: q.role, location: p.linkedin });
  if (q.place === "remote") { params.set("geoId", INDIA_GEO); params.set("f_WT", "2"); }
  params.set("f_TPR", `r${q.days * 86400}`);
  params.set("f_E", linkedinLevels(q.years));
  if (q.easyApply) params.set("f_AL", "true");
  params.set("sortBy", "DD");
  return `https://www.linkedin.com/jobs/search/?${params.toString()}`;
}

/** LinkedIn jobs at one company in India (by name: LinkedIn has no stable public company ids to rely on). */
export const linkedinCompanyUrl = (company: string, role: string, days: number) =>
  `https://www.linkedin.com/jobs/search/?${new URLSearchParams({ keywords: `${role} ${company}`, location: "India", geoId: INDIA_GEO, f_TPR: `r${days * 86400}`, sortBy: "DD" }).toString()}`;

export function naukriUrl(q: SearchQuery): string {
  const p = placeById.get(q.place)!;
  const base = p.naukri ? `https://www.naukri.com/${slug(q.role)}-jobs-in-${p.naukri}` : `https://www.naukri.com/${slug(q.role)}-jobs`;
  const params = new URLSearchParams({ experience: String(Math.max(0, Math.round(q.years))), jobAge: String(q.days) });
  if (q.place === "remote") params.set("wfhType", "2");
  return `${base}?${params.toString()}`;
}

export function indeedUrl(q: SearchQuery): string {
  return `https://in.indeed.com/jobs?${new URLSearchParams({ q: q.role, l: placeById.get(q.place)!.indeed, fromage: String(q.days), sort: "date" }).toString()}`;
}

/** Google's jobs search (it gathers postings from careers pages and boards). */
export const googleJobsUrl = (q: SearchQuery) => `https://www.google.com/search?q=${enc(`${q.role} jobs ${q.place === "remote" ? "remote India" : `in ${placeById.get(q.place)!.label}`}`)}&udm=8`;

/** Wellfound only knows its own role names: the closest one to yours. */
export function wellfoundRole(role: string): string {
  const r = role.toLowerCase();
  if (/front ?end|react|ui\b/.test(r)) return "frontend-engineer";
  if (/back ?end|server|api/.test(r)) return "backend-engineer";
  if (/full ?stack/.test(r)) return "full-stack-engineer";
  if (/machine learning|\bml\b|\bai\b/.test(r)) return "machine-learning-engineer";
  if (/mobile|android|ios/.test(r)) return "mobile-engineer";
  if (/devops|sre|reliability|platform/.test(r)) return "devops-engineer";
  if (/data/.test(r)) return "data-engineer";
  return "software-engineer";
}
export function wellfoundUrl(q: SearchQuery): string {
  const p = placeById.get(q.place)!;
  if (q.place === "remote") return `https://wellfound.com/role/r/${wellfoundRole(q.role)}`;
  return p.wellfound ? `https://wellfound.com/role/l/${wellfoundRole(q.role)}/${p.wellfound}` : ""; // "" = Wellfound has no page for this city
}

export const founditUrl = (q: SearchQuery) => `https://www.foundit.in/srp/results?${new URLSearchParams({ query: q.role, locations: placeById.get(q.place)!.foundit }).toString()}`;

export interface Board { id: string; name: string; what: string; url: (q: SearchQuery) => string; perPlace: boolean }

/** Boards in the order most useful for India software roles. */
export const BOARDS: Board[] = [
  { id: "linkedin", name: "LinkedIn Jobs", what: "The biggest pool, and recruiters search it. Newest first, your experience level.", url: linkedinUrl, perPlace: true },
  { id: "naukri", name: "Naukri", what: "India's largest job site; many product companies and recruiters post here.", url: naukriUrl, perPlace: true },
  { id: "google", name: "Google Jobs", what: "Gathers postings from careers pages and boards in one search.", url: googleJobsUrl, perPlace: true },
  { id: "indeed", name: "Indeed India", what: "Wide reach, including company sites; newest first.", url: indeedUrl, perPlace: true },
  { id: "wellfound", name: "Wellfound", what: "Startups (formerly AngelList Talent); salary and equity shown up front.", url: wellfoundUrl, perPlace: true },
  { id: "foundit", name: "foundit", what: "Formerly Monster India.", url: founditUrl, perPlace: true },
  { id: "instahyre", name: "Instahyre", what: "Companies reach out to you: set your preferences once.", url: () => "https://www.instahyre.com/", perPlace: false },
  { id: "cutshort", name: "Cutshort", what: "Tech jobs at Indian startups, matched to your profile.", url: () => "https://cutshort.io/jobs", perPlace: false },
  { id: "hirist", name: "Hirist", what: "Tech-only job board for India.", url: () => "https://www.hirist.com/", perPlace: false },
  { id: "yc", name: "Y Combinator jobs", what: "Roles at YC startups hiring in India.", url: () => "https://www.ycombinator.com/jobs/location/india", perPlace: false },
];

/** Search roles from your target: the role names you use, else a sensible default for a mid-level engineer. */
export function defaultRoles(years: number): string[] {
  if (years >= 7) return ["Senior Software Engineer", "Staff Software Engineer"];
  if (years >= 3) return ["Software Engineer", "Senior Software Engineer", "SDE 2"];
  return ["Software Engineer", "SDE 1", "Backend Engineer"];
}
