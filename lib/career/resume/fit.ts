// Makes a resume fit its page: print it, see how long it is, take the weakest thing off, and print it again. When there is
// room to spare, the strongest thing that was left out comes back. The printing is passed in, so this runs in the browser
// (render.ts) and in tests alike.
import type { Fact } from "../types.ts";
import type { Keyword } from "../keywords/extract.ts";
import type { ResumeContent } from "./model.ts";
import { bringIn, leftOut, skillWorth, trim, withSkills, worth } from "./select.ts";
import { ours, unshownSkills, type Look, type Score } from "./scorecard.ts";

export interface Printed { pages: number; filled: number }
export interface FitOpts { limit: number; years: number; facts: Fact[]; kws?: Keyword[]; must?: string[]; /** points that must not go */ held?: string[]; /** false: only ever take away */ fill?: boolean; say?: (what: string) => void }
const FULL = 0.86, SECOND = 0.45; // a second page is there for what matters, not to be filled
export async function fit<P extends Printed>(start: ResumeContent, print: (c: ResumeContent) => Promise<P>, o: FitOpts): Promise<{ content: ResumeContent; printed: P }> {
  let c = start, p = await print(c), left = 60;
  const over = () => p.pages > o.limit, full = () => (p.pages > 1 ? SECOND : FULL);
  if (over() && c.style.margins !== "tight") { // a little less white space before anything is cut
    const t = { ...c, style: { ...c.style, margins: "tight" as const } }, q = await print(t); left--; if (q.pages <= o.limit || q.pages < p.pages) { c = t; p = q; }
  }
  if (over()) o.say?.("Choosing what stays");
  while (over() && left-- > 0) { const t = trim(c, o.kws, o.must, o.held); if (!t) break; c = t; p = await print(c); }
  if (over() && c.style.size > 10) { const t = { ...c, style: { ...c.style, size: 10 } }; c = t; p = await print(c); }
  if (o.fill !== false && !over() && p.filled < full()) {
    o.say?.("Using the space that is left");
    const tried = new Set<string>();
    while (left-- > 0 && p.filled < full()) {
      const next = leftOut(o.facts, c, o.kws).find((x) => x.w > 0.9 && x.kind !== "skill" && !tried.has(x.id)); if (!next) break;
      tried.add(next.id); const t = bringIn(c, o.facts, next, o.years), q = await print(t); if (q.pages <= o.limit) { c = t; p = q; }
    }
  }
  // still airy: ordinary margins read better than tight ones
  if (!over() && c.style.margins === "tight" && p.filled < 0.8) { const t = { ...c, style: { ...c.style, margins: "normal" as const } }, q = await print(t); if (q.pages <= o.limit) { c = t; p = q; } }
  return { content: c, printed: p };
}

/** The skills, chosen again once the work on the page is settled: as many as still fit. */
export async function settleSkills(c: ResumeContent, print: (c: ResumeContent) => Promise<Printed>, o: FitOpts): Promise<ResumeContent> {
  for (const most of o.limit > 1 ? [28, 20, 16] : [20, 16, 12]) { const t = withSkills(c, o.facts, o.kws, most); if ((await print(t)).pages <= o.limit) return t; }
  return c;
}

/** Last look, with the scorecard in hand: fix what can be fixed without changing a word. Swap out points that run on or end in a
 *  lone word, drop skills nothing on the page shows, and try a slightly different size or margin. Keeps only what scores higher. */
export async function polish(start: ResumeContent, print: (c: ResumeContent) => Promise<Look>, score: (c: ResumeContent, l: Look) => Score, o: FitOpts): Promise<{ content: ResumeContent; look: Look; score: Score }> {
  let c = start, l = await print(c), s = score(c, l), left = 70;
  const rank = (x: Score) => ours(x).reduce((n, f) => n + f.points * 10 + f.refs.length, 0) + x.findings.reduce((n, f) => n + f.points, 0);
  const attempt = async (t: ResumeContent | null) => { if (!t || left-- <= 0) return false; const q = await print(t); if (q.pages > o.limit) return false; const r = score(t, q); if (rank(r) >= rank(s)) return false; c = t; l = q; s = r; return true; };
  const edit = (f: (n: ResumeContent) => void) => { const n = structuredClone(c); f(n); return n; };
  if (ours(s).some((f) => f.id === "unshown-skills")) {
    const un = unshownSkills(c), all = c.sections.filter((x) => x.kind === "skill" && !x.hidden).flatMap((x) => x.items).length, drop = Math.min(all - 6, 2 * un.length - all + 1); // enough to leave most of them shown, never fewer than six
    if (drop > 0) { const w = skillWorth(c, un.map((u) => u.item), o.kws), gone = new Set(un.map((u) => u.item).filter((i) => w(i) < 3).slice(-drop).map((i) => i.id)); /* never one the job asks for */ await attempt(edit((n) => { for (const x of n.sections) if (x.kind === "skill") x.items = x.items.filter((i) => !gone.has(i.id)); })); }
  }
  const looks = async () => { // the same words, set a little differently
    if (!ours(s).some((f) => ["short-line", "bottom", "long"].includes(f.id))) return;
    const from = c, was = c.style; for (const size of [10.5, 10.4, 10.6, 10.2, 10.8, 10, 11, 11.4]) for (const margins of ["normal", "tight", "roomy"] as const) if (size !== was.size || margins !== was.margins) { if (!ours(s).some((f) => ["short-line", "bottom", "long"].includes(f.id))) return; await attempt({ ...from, style: { ...was, size, margins } }); }
  };
  await looks();
  for (let round = 0; round < 6; round++) {
    const bad = ours(s).filter((f) => f.id === "short-line" || f.id === "long" || f.id === "me").flatMap((f) => f.refs); let better = false;
    for (const r of bad) {
      if (r.k === "item" && r.kind === "achievement") { if ((better = await attempt(edit((n) => { for (const x of n.sections) x.items = x.items.filter((i) => i.id !== r.iid); n.sections = n.sections.filter((x) => x.items.length); })))) break; continue; }
      if (r.k !== "item" || r.f !== "bullet") continue; const own = c.sections.flatMap((x) => x.items).find((i) => i.id === r.iid), pts = (own?.data as unknown as { bullets: string[] } | undefined)?.bullets; if (!own || !pts?.[r.i!]) continue;
      const cut = edit((n) => { (n.sections.flatMap((x) => x.items).find((i) => i.id === r.iid)!.data as unknown as { bullets: string[] }).bullets.splice(r.i!, 1); });
      for (const x of leftOut(o.facts, c, o.kws).filter((y) => y.kind === "bullet" && y.factId === own.factId && y.text !== pts[r.i!] && y.text.length < 210 && y.w >= worth(pts[r.i!], o.kws) - 1) /* never a weaker point just for a tidier line */.slice(0, 3)) if (await attempt(bringIn(cut, o.facts, x, o.years))) { better = true; break; }
      if (!better && pts.length > 2 && worth(pts[r.i!], o.kws) < 3) better = await attempt(cut);
      if (better) break;
    }
    if (!better) break;
  }
  await looks();
  return { content: c, look: l, score: s };
}
