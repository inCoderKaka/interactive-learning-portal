// Writing a portfolio with AI: a writer chooses and words, plain rules check it, a judge reads it as a hiring manager would,
// and the writer gets one or two chances to fix what they found. The best version wins, and if none beats the one made
// without AI (curate.ts), that one is used. Every number must be in the person's own details.
// Pure module (the AI call is passed in) so `node --test` can run it.
import type { Fact, SectionData } from "../career/types.ts";
import { normDate, normText, skillKey } from "../career/identity.ts";
import { sameStory } from "../career/consolidate.ts";
import { LIMITS, clip, paragraph, plainLine, seedFromFacts, strength, tidied, workYears } from "./curate.ts";
import { shortName } from "./names.ts";
import { active, itemFromFact, pid, sec, type PItem, type PortfolioContent, type PSection } from "./model.ts";

export type AskAs = (task: "portfolio.curate" | "portfolio.judge", system: string, user: string) => Promise<string>;
export interface Verdict { score: number; fixes: string[] }
export interface Curated { content: PortfolioContent; by: "ai" | "rules"; score?: number; rounds: number; fixes: string[] }

export const CURATE_SYSTEM = `You are the editor of a software engineer's personal website. From their full record you choose what shows them at their best and word it so that anyone can follow it. The page folds long lists, so breadth is welcome: a visitor sees the first points of each job and project and opens the rest. A page that shows less than their resume has failed.
CHOOSING
- Show the range of what they have done. Every result with a real number that is not a repeat belongs on the page. Strongest first in every list.
- One accomplishment appears once on the whole page. When the record tells one story several times, merge it into the best single line, with the figures of the newest telling.
- jobs: every real job and internship, newest first, up to ${LIMITS.jobs}. Current job: ${LIMITS.bulletsNow - 2} to ${LIMITS.bulletsNow} points that differ in kind (scale, speed, reliability, products built, cost and time saved, AI work, leading and teaching). Other jobs: 2 to ${LIMITS.bullets} points, as many as the record supports.
- projects: up to ${LIMITS.projects}, the most substantial first. Big ones get 3 to ${LIMITS.projectBullets} points about what they do, how they are built and what was measured. Small ones get a line and no points. Leave out only empty repos, copies and duplicates.
- skills: 30 to ${LIMITS.skills} when the record has them, in 5 to ${LIMITS.groups} groups with short names, best first. Names of languages, tools, platforms and technical fields (RAG, LoRA). No practices ("testing", "code review"), no near-duplicates.
- wins: up to ${LIMITS.wins} awards, places, rankings, scholarships, records and things led outside work. Not work numbers that belong to a job.
- papers and certs: every one that is real, up to ${LIMITS.papers} and ${LIMITS.certs}, best first. Leave out duplicates and certificates with no issuer.
- stats: 4 numbers that impress without explanation ("3.5B", "records a day"). Labels of 2 to 4 words. Not percentages, not commit counts, no two about the same thing.
WORDING
- role: job title only, at most 5 words. pitch: one sentence under 22 words, first person, saying what they build and at what scale. about: 3 or 4 sentences that add what the pitch does not: the kind of problems they take on, how they work, what they care about, what they do outside work.
- line (a job's or project's first line): what the product is and who it is for, under 25 words. Not a result; results are points.
- points: one result each, 12 to 30 words, a verb first, the number near the front, then how it was done in plain words. Name the technology when it matters.
- wins: title is what was reached and where, at most 9 words ("5th of 95 teams, Acme Cup 2020"). org: with whom. year. text: one sentence on what it was for, or "".
- Plain words. No "passionate", "leveraging", "cutting-edge", "robust", "thrived". Explain or leave out internal names an outsider can't follow.
- Use only facts and numbers in the record. Never round up, combine or invent.
Return ONLY JSON: {"role":"","pitch":"","about":"","stats":[{"value":"","label":""}],"jobs":[{"id":"e1","line":"","points":[""],"tech":[""]}],"projects":[{"id":"p1","name":"","line":"","points":[""],"tech":[""]}],"skills":[{"group":"","names":[""]}],"wins":[{"id":"a1","title":"","org":"","year":"","text":""}],"papers":["b1"],"certs":["c1"]}`;

export const JUDGE_SYSTEM = `You are a hiring manager and a strict editor. You see a portfolio PAGE and the strongest things in the person's record that are LEFT OUT of it. The page folds long lists, so length alone is not a fault. Score it out of 100.
Take off points for: a strong result, project, award or paper left out while weaker ones are shown (10 each), the same thing said twice (15 each), a job or big project described in general words when the record has numbers (10 each), anything trivial or that an outsider can't follow (6 each), vague or boastful wording (6 each), a pitch that doesn't say what the person builds (15), weak items placed before strong ones (8).
Return ONLY JSON: {"score":0,"fixes":["<at most 8 specific instructions; quote the words to change, or name what to add and its id>"]}`;

const LETTER = { experience: "e", project: "p", achievement: "a", certification: "c", publication: "b" } as const;
export function record(facts: Fact[]): { text: string; ids: Map<string, Fact> } {
  const ids = new Map<string, Fact>(), out: string[] = [], act = active(facts);
  for (const f of act) if (f.section === "basics") { const d = f.data as SectionData["basics"]; if (["headline", "summary", "interests", "openTo", "location"].includes(d.field)) out.push(`${d.field}: ${d.value}`); }
  for (const [s, l] of Object.entries(LETTER)) act.filter((f) => f.section === s).forEach((f, i) => {
    const id = `${l}${i + 1}`, d = f.data as unknown as Record<string, string> & { bullets?: string[]; tech?: string[] }; ids.set(id, f);
    out.push(`\n${id} [${s}] ${[d.org ?? d.name ?? d.title ?? d.text, d.role ?? d.issuer ?? d.venue, d.grade, [d.start ?? d.date, d.end].filter(Boolean).join(" to ")].filter(Boolean).join(" | ")}${d.description ? `\n${d.description}` : ""}${d.bullets?.length ? `\n${d.bullets.map((b) => `- ${b}`).join("\n")}` : ""}${d.tech?.length ? `\ntech: ${d.tech.join(", ")}` : ""}`);
  });
  out.push(`\nskills: ${act.filter((f) => f.section === "skill").map((f) => (f.data as SectionData["skill"]).name).join(", ")}`);
  return { text: out.join("\n"), ids };
}

const parse = <T,>(t: string): T => { const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b < 0) throw new Error("The AI did not return JSON."); return JSON.parse(t.slice(a, b + 1)) as T; };
export const figures = (s: string) => (s.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => n > 5);
/** "Next.js 16" and "Next.js", or "Javascript" and "JavaScript", are one tag: the first way of writing it stays. */
export const oneEach = (tags: string[]) => {
  const seen = new Set<string>(), short = (k: string) => (k.includes(" ") ? k.split(" ").map((w) => w[0]).join("") : k); // "Internet of Things" is IoT
  return tags.filter((t) => { const k = skillKey(t.replace(/\s+v?\d+(\.\d+)*$/, "").replace(/\s+css$/i, "").replace(/(?<=[a-z])\.?js$/i, "")); if (seen.has(k) || (short(k).length > 2 && seen.has(short(k)))) return false; seen.add(k); if (short(k).length > 2) seen.add(short(k)); return true; });
};
/** A number's label: whole words, up to 30 letters, small letters except in names like API. */
export const shortLabel = (s: string) => { const words = s.trim().split(/\s+/).map((w) => (/^[A-Z][a-z]*$/.test(w) ? w.toLowerCase() : w)); while (words.length > 1 && (words.join(" ").length > 30 || /^(and|or|of|in|a|an|the|with|for|by|to|across|per)$/i.test(words[words.length - 1]))) words.pop(); return words.join(" "); };
type Draft = { role?: string; pitch?: string; about?: string; stats?: { value?: string; label?: string }[]; jobs?: { id?: string; line?: string; points?: string[]; tech?: string[] }[]; projects?: { id?: string; name?: string; line?: string; points?: string[]; tech?: string[] }[]; skills?: { group?: string; names?: string[] }[]; wins?: { id?: string; title?: string; org?: string; year?: string | number; text?: string }[]; papers?: string[]; certs?: string[] };

/** The writer's choices as a page. Dates, places, links and names come from the facts, never from the model. */
export function fromDraft(d: Draft, base: PortfolioContent, ids: Map<string, Fact>, known: string, extra: Fact[] = []): { content: PortfolioContent; problems: string[] } {
  const problems: string[] = [], have = new Set(figures(known)), arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []), str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
  const true_ = (t: string, where: string) => { const bad = figures(t).filter((n) => !have.has(n)); if (bad.length) problems.push(`${where}: ${bad.join(", ")} is not in the record. Use only numbers from it.`); return !bad.length; };
  const text = (t: unknown, max: number, where: string) => { const s = str(t); return s && true_(s, where) ? clip(s, max) : ""; }, places = new Map(base.sections.flatMap((s) => s.items).filter((i) => i.factId).map((i) => [i.factId!, i]));
  const make = (id: string | undefined, kind: Fact["section"], x: { line?: string; points?: string[]; tech?: string[]; name?: string }, most: number): PItem | null => {
    const f = ids.get(String(id)); if (!f || f.section !== kind) return null; const one = places.get(f.id) ?? seedFromFacts([f]).sections.flatMap((s) => s.items).find((i) => i.factId === f.id); if (!one) return null;
    const points: string[] = []; for (const p of arr(x.points)) { const t = text(p, LIMITS.bullet, one.title); if (t && !points.some((q) => sameStory(q, t))) points.push(t); }
    const line = text(x.line, LIMITS.line, one.title) || one.description, few = Math.min(one.bullets.length, kind !== "experience" ? 3 : one.end === "present" || points.length < 2 ? most : 2); // an older job the AI has written up needs no raw lines beside it
    if (points.length < few) for (const b of one.bullets) { if (points.length >= few) break; if (![line ?? "", ...points].some((q) => sameStory(q, b))) points.push(b); } // never thinner than the page made without AI
    return { ...one, id: pid("i"), title: str(x.name) && normText(known).includes(normText(x.name)) ? shortName(str(x.name)) : one.title, description: line, bullets: points.slice(0, most), tags: oneEach([...arr(x.tech).map(str).filter((t) => t && t.length <= 22 && normText(known).includes(normText(t))), ...one.tags]).slice(0, 8) };
  };
  const when = (i: PItem) => (i.end === "present" ? "9999" : normDate(i.end)) + normDate(i.start), jobs = arr(d.jobs).map((j) => make(j.id, "experience", j, LIMITS.bulletsNow)).filter((x): x is PItem => !!x).sort((a, b) => when(b).localeCompare(when(a))), projects = arr(d.projects).map((p) => make(p.id, "project", p, LIMITS.projectBullets)).filter((x): x is PItem => !!x);
  // what the rules would show and the writer dropped without a word comes back at the end of its list
  const rest = (kind: PSection["kind"], got: PItem[]) => (base.sections.find((s) => s.kind === kind)?.items ?? []).filter((i) => !got.some((g) => g.factId === i.factId)), allJobs = [...jobs, ...rest("experience", jobs)].sort((a, b) => when(b).localeCompare(when(a))).slice(0, LIMITS.jobs).map((j, i) => (i ? { ...j, bullets: j.bullets.slice(0, LIMITS.bullets) } : j)), allProjects = [...projects, ...rest("projects", projects)].slice(0, LIMITS.projects);
  const about = text(d.about, LIMITS.about, "About"), facts = [...ids.values(), ...extra];
  let left: number = LIMITS.skills; const seen = new Set<string>(), factOf = (n: string) => [...facts].find((f) => f.section === "skill" && normText((f.data as { name: string }).name.replace(/\(.*?\)/g, "")) === normText(n.replace(/\(.*?\)/g, "")))?.id;
  const groups = arr(d.skills).slice(0, LIMITS.groups).map((g) => { const items = arr(g.names).map(str).filter((n) => { const k = normText(n); return k && normText(known).includes(k) && !seen.has(k) && seen.add(k); }).slice(0, Math.min(LIMITS.perGroup + 3, left)).map((n): PItem => ({ id: pid("i"), kind: "skill", title: n, tags: [], bullets: [], factId: factOf(n) })); left -= items.length; return { ...sec("custom", items, str(g.group) || "Tools") }; }).filter((g) => g.items.length);
  const plain = base.sections.find((s) => s.kind === "skills"), total = groups.reduce((n, g) => n + g.items.length, 0), many = plain ? plain.items.length + plain.subsections.reduce((n, g) => n + g.items.length, 0) : 0, skill = groups.length && total >= Math.min(20, many * 0.6) ? { ...sec("skills", []), subsections: groups } : plain; // a page with ten skills when the record proves forty undersells them
  const byId = (kind: Fact["section"], id: unknown) => { const f = ids.get(String(id)); return f?.section === kind ? f : null; }, year = (x: unknown) => String(x ?? "").match(/\b(19|20)\d{2}\b/)?.[0];
  const wins = arr(d.wins).map((w): PItem | null => { const f = byId("achievement", w.id) ?? ids.get(String(w.id)), title = text(w.title, 90, "Achievements").replace(/\.$/, ""); if (!f || !(title || str(w.text))) return null; const own = f.section === "achievement" ? itemFromFact(f)! : null; return { id: pid("i"), kind: "achievement", title: title || own?.title || clip(str(w.text), 90), subtitle: str(w.org).slice(0, 80) || own?.subtitle, end: year(w.year) ?? own?.end, description: text(w.text, LIMITS.line, "Achievements") || undefined, tags: [], bullets: [], factId: f.id }; }).filter((x): x is PItem => !!x);
  const oldWins = base.sections.find((s) => s.kind === "achievements"), allWins = [...wins, ...(oldWins?.items ?? []).filter((i) => !wins.some((w) => w.factId === i.factId || sameStory(`${w.title} ${w.subtitle ?? ""} ${w.description ?? ""}`, `${i.title} ${i.subtitle ?? ""} ${i.description ?? ""}`) || figures(i.title).some((n) => figures(w.title).includes(n))))].slice(0, LIMITS.wins);
  const pickBy = (kind: "publications" | "certifications", want: string[] | undefined, most: number) => { const old = base.sections.find((s) => s.kind === kind); if (!old) return null; const order = arr(want).map((x) => ids.get(String(x))?.id), at = (i: PItem) => { const k = order.indexOf(i.factId); return k < 0 ? 99 : k; }; return { ...old, items: [...old.items].sort((a, b) => at(a) - at(b)).slice(0, most) }; };
  const sections = [about ? sec("about", [{ id: pid("i"), kind: "text", title: "", description: about, tags: [], bullets: [] }]) : base.sections.find((s) => s.kind === "about"), allJobs.length ? sec("experience", allJobs) : null, allProjects.length ? sec("projects", allProjects) : null, skill, allWins.length ? sec("achievements", allWins) : null, pickBy("publications", d.papers, LIMITS.papers), pickBy("certifications", d.certs, LIMITS.certs), base.sections.find((s) => s.kind === "education")].filter((s): s is PSection => !!s);
  const stats = arr(d.stats).map((s) => ({ value: str(s.value).slice(0, 8), label: shortLabel(str(s.label)) })).filter((s) => s.value && s.label && true_(s.value, "stats")).slice(0, 4);
  return { content: { ...base, headline: text(d.role, LIMITS.headline, "role").replace(/\.$/, "") || base.headline, pitch: text(d.pitch, LIMITS.pitch, "pitch") || base.pitch, stats: stats.length >= 2 ? stats : base.stats, sections }, problems };
}

/** What plain rules can see: the same thing twice, and buzzwords. */
export function faults(c: PortfolioContent): string[] {
  const lines = c.sections.flatMap((s) => s.items.flatMap((i) => [i.description ?? "", ...i.bullets])).filter((l) => l.length > 30), out: string[] = [];
  lines.forEach((l, i) => { const twin = lines.slice(0, i).find((o) => sameStory(o, l)); if (twin) out.push(`Said twice: “${clip(l, 90)}” and “${clip(twin, 90)}”. Keep one.`); });
  for (const l of [c.pitch, ...lines]) { const m = l.match(/\b(passionate|passion for|leverag\w+|utili[sz]\w+|cutting-edge|robust|thrived|seamless\w*|synerg\w+|state-of-the-art)\b/i); if (m) out.push(`Replace “${m[0]}” with a plain word in “${clip(l, 70)}”.`); }
  return out.slice(0, 6);
}

/** The page as a reader sees it, for the judge. */
export const asText = (c: PortfolioContent) => [`${c.name}\n${c.headline}\n${c.pitch}`, c.stats.map((s) => `${s.value} ${s.label}`).join(" · "), ...c.sections.map((s) => `## ${s.title}\n${[...s.items.map((i) => `${[i.title, i.subtitle].filter(Boolean).join(", ")}\n${i.description ?? ""}${i.bullets.map((b) => `\n- ${b}`).join("")}`), ...s.subsections.map((g) => `${g.title}: ${g.items.map((i) => i.title).join(", ")}`)].join("\n")}`)].join("\n\n");
export const GOOD = 88;

/** The strongest things in the record that the page does not tell, for the judge. */
export function leftOut(c: PortfolioContent, ids: Map<string, Fact>, most = 24): string[] {
  const told = c.sections.flatMap((s) => s.items.flatMap((i) => [`${i.title} ${i.subtitle ?? ""} ${i.description ?? ""}`, ...i.bullets])), on = new Set(c.sections.flatMap((s) => s.items.map((i) => i.factId))), out: { s: number; t: string }[] = [];
  for (const [id, f] of ids) { const d = f.data as unknown as { bullets?: string[]; name?: string; title?: string; text?: string; description?: string };
    if (!on.has(f.id)) out.push({ s: f.section === "achievement" ? strength(d.text ?? "") + 2 : f.section === "certification" ? 3 : 7, t: `${id} (not on the page): ${clip(d.text ?? [d.name ?? d.title ?? (d as { role?: string }).role, paragraph(d.description ?? "")].filter(Boolean).join(": "), 160)}` });
    for (const b of (d.bullets ?? []).map(plainLine)) if (strength(b) >= 7 && !told.some((x) => sameStory(x, b)) && !out.some((x) => sameStory(x.t, b))) out.push({ s: strength(b), t: `${id}: ${clip(b, 200)}` });
  }
  return out.sort((a, b) => b.s - a.s).slice(0, most).map((x) => x.t);
}

export async function curate(facts: Fact[], ask: AskAs, o: { name?: string; now?: Date; rounds?: number; onStage?: (s: string) => void } = {}): Promise<Curated> {
  const base = seedFromFacts(facts, o), clean = tidied(facts).facts, { text, ids } = record(clean), judge = async (c: PortfolioContent): Promise<Verdict> => { const rules = faults(c), v = parse<{ score?: number; fixes?: string[] }>(await ask("portfolio.judge", JUDGE_SYSTEM, `PAGE\n${asText(c)}\n\nLEFT OUT\n${leftOut(c, ids).map((x) => `- ${x}`).join("\n") || "- nothing"}`)); return { score: Math.max(0, Math.min(100, Number(v.score) || 0) - rules.length * 10), fixes: [...rules, ...(Array.isArray(v.fixes) ? v.fixes.map(String) : [])].slice(0, 10) }; };
  const years = Math.floor(workYears(facts, o.now)); let best: Curated | null = null, user = `${years ? `Years in full-time jobs: ${years}+. Never claim more.\n\n` : ""}RECORD\n${text}`;
  for (let round = 1; round <= (o.rounds ?? 2); round++) {
    o.onStage?.(round === 1 ? "Choosing what to show" : "Improving the wording");
    const raw = await ask("portfolio.curate", CURATE_SYSTEM, user), { content, problems } = fromDraft(parse<Draft>(raw), base, ids, text, clean); o.onStage?.("Reading it as a hiring manager would");
    const v = await judge(content), fixes = [...problems, ...v.fixes]; if (!best || v.score > best.score!) best = { content, by: "ai", score: v.score, rounds: round, fixes };
    if (v.score >= GOOD && !problems.length) break;
    user = `RECORD\n${text}\n\nYOUR LAST VERSION\n${raw}\n\nWHAT TO FIX (change only this, keep the rest, and return the whole JSON again)\n${fixes.map((f) => `- ${f}`).join("\n")}`;
  }
  return best ?? { content: base, by: "rules", rounds: 0, fixes: [] };
}
