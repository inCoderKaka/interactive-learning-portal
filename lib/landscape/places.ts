// Where everything is. Learn and Career are two mountains, and every page has one place on its own. A page's place comes
// only from the order of the curriculum and of the job hunt, so it is the same on every visit. On Learn's mountain each area
// has a ridge, practice lives around the lake, and the plan is the lookout hill across the water; on Career's, each part of
// the job hunt has a side. Settings, notes and feedback are huts at base camp, by the lake of whichever mountain you're on.
import { AREAS, TOPICS, designById, problemById, subsOf, topicById } from "@/content";
import type { Area, Progress } from "@/lib/types";
import { SHADE, stageOf } from "@/lib/stage";
import { todayISO } from "@/lib/srs";
import type { Place } from "@/lib/sitemap";
import type { TrailId } from "./scene";
import { CAREER, SIDES, campOf, type Side } from "./career";
import { CAREER_LAKE, LEARN_LAKE } from "./trails.gen";

/** what each side of Learn's mountain is called, in plain words */
export const SIDE_NAME: Record<Area, string> = { dsa: "Data structures and algorithms", hld: "System design", lld: "Object-oriented design", craft: "Interview craft", ai: "AI and language models" };
export interface Step { id: string; title: string; chapter: string }
/** every page you can finish, in trail order: a chapter's pages, or the chapter itself when it has none */
export const STEPS: Record<Area, Step[]> = Object.fromEntries(AREAS.map((a) => [a.id, TOPICS.filter((t) => t.area === a.id).flatMap((ch) => { const s = subsOf(ch.id); return s.length ? s.map((p) => ({ id: p.id, title: p.title, chapter: ch.id })) : [{ id: ch.id, title: ch.title, chapter: ch.id }]; })])) as Record<Area, Step[]>;
export const PAGE_COUNT = AREAS.reduce((n, a) => n + STEPS[a.id].length, 0);
const SPOT = new Map<string, { area: Area; i: number; n: number }>();
for (const a of AREAS) { const l = STEPS[a.id]; l.forEach((s, i) => { SPOT.set(s.id, { area: a.id, i, n: 1 }); const c = SPOT.get(s.chapter); if (s.chapter !== s.id) { if (c) c.n++; else SPOT.set(s.chapter, { area: a.id, i, n: 1 }); } }); }

export interface Spot { area: Area; trail: TrailId; t: number; from: number; to: number; step: number; of: number }
/** a page's or chapter's place: t is its point on the trail, from–to the stretch it covers */
export function spotOf(id: string): Spot | null {
  const s = SPOT.get(id) ?? (topicById.get(id)?.chapter ? SPOT.get(topicById.get(id)!.chapter!) : undefined); if (!s) return null;
  const n = STEPS[s.area].length; return { area: s.area, trail: s.area, t: (s.i + 0.5) / n, from: s.i / n, to: (s.i + s.n) / n, step: s.i + 1, of: n };
}
export const spotOfProblem = (id: string) => { const p = problemById.get(id); return p ? spotOf(p.sub && SPOT.has(p.sub) ? p.sub : p.topic) : null; };
export const spotOfDesign = (id: string) => { const d = designById.get(id); return d ? spotOf(d.topic) : null; };
/** the place of a lesson, question or exercise, from its address */
export function spotOfPath(path: string): Spot | null {
  const [, kind, id] = path.split("/"); if (!id) return null; const x = decodeURIComponent(id);
  return kind === "learn" ? spotOf(x) : kind === "problem" ? spotOfProblem(x) : kind === "design" ? spotOfDesign(x) : null;
}
type Rows = Record<string, Progress | undefined>;
/** the pages whose problems you've done something with, from the progress itself */
const touched = (progress: Rows) => { const s = new Set<string>(); for (const id in progress) if (id.startsWith("p-") && progress[id]!.status !== "todo") { const p = problemById.get(id); if (p) s.add(p.sub ?? p.topic); } return s; };
/** what you've walked on an area's trail, page by page: strongest where it is completed and revised, lighter where it is only
 *  completed, faint where you've started, with the lesson or with a problem on its page */
export function walkedSteps(area: Area, progress: Rows, today = todayISO()): [number, number, number][] {
  const l = STEPS[area], n = l.length, near = touched(progress); return l.flatMap((s, i): [number, number, number][] => { let st = stageOf(progress[`t-${s.id}`], today); if (st === "new" && near.has(s.id)) st = "started"; return st === "new" ? [] : [[i / n, (i + 1) / n, SHADE[st]]]; });
}
const titleOf = (path: string) => { const [, kind, raw] = path.split("/"), id = decodeURIComponent(raw ?? ""); return (kind === "learn" ? topicById.get(id)?.title : kind === "problem" ? problemById.get(id)?.title : designById.get(id)?.title) ?? ""; };

/** a page with a place of its own that isn't on a ridge */
export interface Hut { href: string; label: string; at: [number, number]; /** other addresses that belong here */ match?: string[] }
const around = (o: [number, number], deg: number, r: number): [number, number] => [o[0] + Math.cos((deg * Math.PI) / 180) * r * 1.18, o[1] + Math.sin((deg * Math.PI) / 180) * r * 0.9];
/** practice: one camp per way to practise, around the lake, with the overview on the water */
export const LAKESIDE: Hut[] = [
  { href: "/practice", label: "Practice", at: LEARN_LAKE }, { href: "/review", label: "Review cards", at: around(LEARN_LAKE, 168, 0.1) }, { href: "/practice/questions", label: "Questions", at: around(LEARN_LAKE, 222, 0.1) }, { href: "/practice/companies", label: "By company", at: around(LEARN_LAKE, 276, 0.1) }, { href: "/mock", label: "Mock interviews", at: around(LEARN_LAKE, 330, 0.1), match: ["/interviews"] }, { href: "/play", label: "Quick play", at: around(LEARN_LAKE, 22, 0.1) },
];
/** the plan: three lookouts on the hill across the lake, each facing the mountain */
export const LOOKOUTS: { href: string; label: string; t: number }[] = [{ href: "/roadmap", label: "Schedule", t: 0.3 }, { href: "/progress", label: "Progress", t: 0.64 }, { href: "/profile", label: "Strengths and mistakes", t: 1 }];
/** base camp, on the near shore of each lake */
export const BASECAMP: Record<Place, Hut[]> = {
  learn: [{ href: "/settings", label: "Settings", at: around(LEARN_LAKE, 128, 0.13) }, { href: "/learn/settings", label: "Learn settings", at: around(LEARN_LAKE, 106, 0.15) }, { href: "/notes", label: "Notes", at: around(LEARN_LAKE, 84, 0.135) }, { href: "/feedback", label: "Feedback", at: around(LEARN_LAKE, 148, 0.15) }],
  career: [{ href: "/settings", label: "Settings", at: around(CAREER_LAKE, 118, 0.12) }, { href: "/career/settings", label: "Career settings", at: around(CAREER_LAKE, 90, 0.115) }, { href: "/notes", label: "Notes", at: around(CAREER_LAKE, 62, 0.12) }, { href: "/feedback", label: "Feedback", at: around(CAREER_LAKE, 150, 0.14) }],
};

export interface Where { name: string; trail?: TrailId; t?: number; at?: [number, number] }
const under = (path: string, h: string) => path === h || (h !== "/" && h !== "/career" && h !== "/practice" && path.startsWith(h + "/"));
/** the side of the career mountain a page is on */
export const sideOf = (path: string): Side | null => (/^\/design\/(portfolio|drawings)$/.test(path) ? "portfolio" : path.startsWith("/career/apply") || path.startsWith("/career/keywords") ? "jobs" : SIDES.find((s) => CAREER[s].lodges.some((l) => under(path, l.href))) ?? null);
/** where a page is. Home, the two Today pages and the two Journey pages have no place of their own: they show where you are, so they return null */
export function whereIs(path: string, place: Place): Where | null {
  const spot = spotOfPath(path); if (spot) return { name: titleOf(path), trail: spot.trail, t: path.startsWith("/learn/") && spot.to - spot.from > 1.5 / spot.of ? spot.from : spot.t }; // a chapter stands at the foot of its stretch
  const hut = [...BASECAMP[place], ...(place === "learn" ? LAKESIDE : [])].find((h) => [h.href, ...(h.match ?? [])].some((x) => under(path, x))); if (hut) return { name: hut.label, at: hut.at };
  const look = LOOKOUTS.find((l) => under(path, l.href)); if (look) return { name: look.label, trail: "plan", t: look.t };
  const side = sideOf(path); if (!side) return null;
  const l = /^\/design\/(portfolio|drawings)$/.test(path) || /^\/career\/portfolio\/./.test(path) ? { label: "Your site", t: campOf("portfolio", "site")!.t } : CAREER[side].lodges.find((x) => under(path, x.href)) ?? CAREER[side].lodges[CAREER[side].lodges.length - 1];
  return { name: l.label, trail: side, t: l.t };
}
