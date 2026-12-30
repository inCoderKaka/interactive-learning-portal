// The career mountain: four sides, one per part of the job hunt, each with its camps in a fixed order. A camp counts as
// reached because of what is already saved (your details, resumes, portfolio, jobs); there is nothing extra to tick.
// Pure module with no imports at run time, so tests and scripts/landscape can read it.
import type { Fact } from "../career/types";
import type { Doc } from "../career/docs";

export type Side = "jobs" | "details" | "resumes" | "portfolio";
/** one thing to get done, at a fixed point on its side's trail */
export interface Camp { id: string; label: string; /** what to do to reach it */ todo: string; href: string; t: number }
/** a page that lives on this side, at the foot of the stretch it covers */
export interface Lodge { href: string; label: string; t: number }
export interface CareerSide { name: string; what: string; lodges: Lodge[]; camps: Camp[] }

const row = (l: [string, string, string, string][], top = false): Camp[] => l.map(([id, label, todo, href], i) => ({ id, label, todo, href, t: top && i === l.length - 1 ? 1 : (i + 0.8) / l.length }));
export const CAREER: Record<Side, CareerSide> = {
  jobs: { name: "Jobs", what: "From choosing roles to an offer", lodges: [{ href: "/career/discover", label: "Discover", t: 0.02 }, { href: "/career/applications", label: "Applications", t: 0.285 }], camps: row([
    ["roles", "Kind of job chosen", "Choose your level and cities", "/career/discover"], ["follow", "Favourites starred", "Star a company you want", "/career/discover"], ["saved", "Saved", "Save a job you like", "/career/discover"], ["applied", "Applied", "Apply to a job", "/career/discover"],
    ["screen", "Screen", "Get a first call", "/career/applications"], ["oa", "Assessment", "Take an assessment", "/career/applications"], ["interviewing", "Interviewing", "Get to interviews", "/career/applications"], ["offer", "Offer", "Get an offer", "/career/applications"],
  ], true) },
  details: { name: "Details", what: "The facts everything else is filled from", lodges: [{ href: "/career", label: "About you", t: 0.02 }, { href: "/career/profiles", label: "Online profiles", t: 0.755 }], camps: row([
    ["contact", "Contact details", "Add your name and email", "/career"], ["experience", "Experience", "Add a job you've had", "/career"], ["education", "Education", "Add your education", "/career"], ["skills", "Skills", "Add at least five skills", "/career"], ["projects", "Projects", "Add a project", "/career"],
    ["linkedin", "LinkedIn", "Check your LinkedIn profile", "/career/profiles"], ["github", "GitHub", "Check your GitHub profile", "/career/profiles"],
  ]) },
  resumes: { name: "Resumes", what: "One base resume, and a version for each job", lodges: [{ href: "/career/resumes", label: "Resumes", t: 0.02 }], camps: row([["base", "Base resume", "Make or upload a resume", "/career/resumes"], ["tailored", "Made for a job", "Make a version for one job", "/career/resumes"], ["sent", "Sent", "Apply with a resume from here", "/career/applications"]]) },
  portfolio: { name: "Portfolio", what: "Your public site", lodges: [{ href: "/career/portfolio", label: "Portfolio", t: 0.02 }], camps: row([["site", "Site built", "Build a site from your details", "/career/portfolio"], ["version", "Version saved", "Save a version to share", "/career/portfolio"], ["shared", "Sent", "Send its link with an application", "/career/applications"]]) },
};
export const SIDES = Object.keys(CAREER) as Side[];
export const CAMP_COUNT = SIDES.reduce((n, s) => n + CAREER[s].camps.length, 0);
export const campOf = (side: Side, id: string) => CAREER[side].camps.find((c) => c.id === id);
/** the job stages, where each has its camp; "accepted" shares the top with "offer" */
export const STAGE_AT: Record<string, number> = { ...Object.fromEntries(CAREER.jobs.camps.slice(2).map((c) => [c.id, c.t])), accepted: 1 };

export interface CareerData { facts: Pick<Fact, "section" | "status" | "source" | "data">[]; docs: Pick<Doc, "kind" | "role" | "jobId" | "deleted" | "activeVersion">[]; /** every stage a job has been in */ jobs: { stages: string[]; docId?: string; portfolioLink?: string }[]; profiles: { linkedin: boolean; github: boolean }; find: { roles: string[]; follow: string[]; levels?: string[]; cities?: string[] } }
export type Reached = Record<Side, boolean[]>;
/** which camps are reached. On the Jobs side a later stage means the ones below it were passed, even when a company skipped one */
export function reachedIn(d: CareerData): Reached {
  const on = d.facts.filter((f) => f.status === "active"), n = (s: string) => on.filter((f) => f.section === s).length, basics = new Set(on.filter((f) => f.section === "basics").map((f) => (f.data as { field?: string }).field)), from = (s: string) => on.some((f) => f.source.startsWith(s));
  const docs = d.docs.filter((x) => !x.deleted), resumes = docs.filter((x) => x.kind === "resume"), sites = docs.filter((x) => x.kind === "portfolio"), applied = d.jobs.filter((j) => j.stages.some((x) => x !== "saved"));
  const ids = CAREER.jobs.camps.map((c) => c.id), far = Math.max(d.find.follow.length ? 1 : d.find.roles.length || d.find.levels?.length || d.find.cities?.length ? 0 : -1, ...d.jobs.flatMap((j) => j.stages.map((x) => (x === "accepted" ? "offer" : x))).map((s) => ids.indexOf(s)));
  return {
    jobs: ids.map((_, i) => i <= far),
    details: [basics.has("name") && basics.has("email"), n("experience") > 0, n("education") > 0, n("skill") >= 5, n("project") > 0, d.profiles.linkedin || from("linkedin"), d.profiles.github || from("github")],
    resumes: [resumes.length > 0, resumes.some((x) => x.role === "variant" || x.jobId), applied.some((j) => j.docId)],
    portfolio: [sites.length > 0, sites.some((x) => x.activeVersion), applied.some((j) => j.portfolioLink)],
  };
}
/** reached camps as walked stretches of trail: each camp lights the way up to it */
export function walkedOf(side: Side, reached: boolean[] | undefined): [number, number, number][] {
  const l = CAREER[side].camps; return (reached ?? []).flatMap((x, i): [number, number, number][] => (x ? [[i ? l[i - 1].t : 0, l[i].t, 1]] : []));
}
