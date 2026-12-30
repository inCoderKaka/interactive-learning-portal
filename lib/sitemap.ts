// The site's structure in one place: the menu, the section tabs, the breadcrumbs and the landscape all read it.
export type Place = "learn" | "career";
export interface NavPage { href: string; label: string; /** on a phone, where the full name doesn't fit */ short?: string; icon: "home" | "today" | "mountain" | "dumbbell" | "route" | "briefcase" | "file" | "globe" | "user" | "notes" | "compass"; match: string[]; tabs?: { href: string; label: string; match?: string[] }[] }

/** on its own, above both places and in neither: the Ascent name opens it, and so does its line at the top of the menu */
export const HOME: NavPage = { href: "/", label: "Home", icon: "home", match: ["/"] };
export const SITE: Record<Place, NavPage[]> = {
  learn: [
    { href: "/learn/today", label: "Today", icon: "today", match: ["/learn/today"] },
    { href: "/learn", label: "Journey", icon: "mountain", match: ["/learn", "/problem", "/design"] },
    { href: "/practice", label: "Practice", icon: "dumbbell", match: ["/practice", "/review", "/play", "/mock", "/interviews"], tabs: [
      { href: "/practice", label: "Overview" }, { href: "/review", label: "Review cards" }, { href: "/practice/questions", label: "Questions" }, { href: "/practice/companies", label: "By company" }, { href: "/mock", label: "Mock interviews", match: ["/mock", "/interviews"] }, { href: "/play", label: "Quick play" },
    ] },
    { href: "/roadmap", label: "Plan", icon: "route", match: ["/roadmap", "/progress", "/profile"], tabs: [
      { href: "/roadmap", label: "Schedule" }, { href: "/progress", label: "Progress" }, { href: "/profile", label: "Strengths and mistakes" },
    ] },
    { href: "/notes", label: "Notes", icon: "notes", match: ["/notes"] },
  ],
  career: [
    { href: "/career/today", label: "Today", icon: "today", match: ["/career/today"] },
    // to judge: jobs you haven't applied to. A job keeps its page once you have, and the menu then marks Applications (lib/career/menu.ts)
    { href: "/career/discover", label: "Discover", icon: "compass", match: ["/career/discover", "/career/find", "/career/keywords", "/career/jobs"] },
    { href: "/career/applications", label: "Applications", short: "Applied", icon: "briefcase", match: ["/career/applications", "/career/apply"] },
    { href: "/career/resumes", label: "Resumes", icon: "file", match: ["/career/resumes"] },
    { href: "/career/portfolio", label: "Portfolio", icon: "globe", match: ["/career/portfolio", "/design/portfolio", "/design/drawings"] },
    { href: "/career", label: "Details", icon: "user", match: ["/career", "/career/profiles"], tabs: [
      { href: "/career", label: "About you" }, { href: "/career/profiles", label: "Online profiles" },
    ] },
    { href: "/career/journey", label: "Journey", icon: "mountain", match: ["/career/journey"] },
  ],
};
/** Settings live where they are used: Learn's on Learn's page, Career's on Career's, and only what both share (you, the look, the AI key, privacy, your account) on the common one */
export interface SettingsPage { href: string; label: string; sub: string; sections: { id: string; label: string }[] }
const sections = (o: Record<string, string>) => Object.entries(o).map(([id, label]) => ({ id, label }));
export const SETTINGS: Record<Place | "common", SettingsPage> = {
  common: { href: "/settings", label: "Settings", sub: "What Learn and Career share: you, the look, your AI key, privacy and your account.", sections: sections({ you: "You", look: "Look", ai: "AI", privacy: "Privacy", account: "Account and data" }) },
  learn: { href: "/learn/settings", label: "Learn settings", sub: "Lessons, practice and mock interviews.", sections: sections({ practice: "Practice", companies: "Company focus", lessons: "Lessons", chat: "Explain and Doubt", community: "Community chats", mistakes: "Common mistakes", voice: "Mock interview voice", "ai-parts": "AI in Learn", import: "Import practice notes" }) },
  career: { href: "/career/settings", label: "Career settings", sub: "Applications, resumes, imports and how the AI writes for you.", sections: sections({ region: "Region and file names", applications: "Applications", ats: "ATS checks", import: "Importing your details", writing: "Writing", "ai-parts": "AI in Career", extension: "Apply Helper" }) },
};
/** where a section of the old single settings page lives now */
export const MOVED: Record<string, string> = { companies: "/learn/settings#companies", chat: "/learn/settings#chat", community: "/learn/settings#community", voice: "/learn/settings#voice", visuals: "/learn/settings#lessons", career: "/career/settings", ats: "/career/settings#ats", profile: "/settings#privacy" };

const under = (path: string, m: string) => (m === "/" || m === "/career" ? path === m : path === m || path.startsWith(m + "/"));
/** the first page of each place: its own day */
export const TODAY: Record<Place, string> = { learn: "/learn/today", career: "/career/today" };
/** which of the two places a path is in; home, common settings, feedback and sign-in are in neither */
export const placeOf = (path: string): Place | null => navOf(path)?.place ?? (path === SETTINGS.learn.href ? "learn" : under(path, "/career/settings") ? "career" : null);
/** which menu page a path belongs to */
export function navOf(path: string): { place: Place; page: NavPage } | null {
  if (path === SETTINGS.learn.href || path === SETTINGS.career.href) return null;
  let best: { place: Place; page: NavPage } | null = null, len = 0; // the most specific match wins
  for (const place of ["learn", "career"] as const) for (const page of SITE[place]) for (const m of page.match) if (m.length > len && under(path, m)) { best = { place, page }; len = m.length; }
  return best;
}
/** the pages you can pin a note on: Learn's own, but not the Notes page itself, nor the two pages under /design that only show how the site looks */
export const takesNotes = (path: string) => { const nav = navOf(path); return nav?.place === "learn" && nav.page.href !== "/notes" && !/^\/design\/(cat|controls)$/.test(path); };
export const tabOf = (page: NavPage, path: string) => page.tabs?.reduce<NonNullable<NavPage["tabs"]>[number] | undefined>((best, t) => ((t.match ?? [t.href]).some((m) => under(path, m)) && (!best || t.href.length > best.href.length) ? t : best), undefined);
