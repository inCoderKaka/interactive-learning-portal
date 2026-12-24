// Writing a portfolio with AI: a writer chooses and words, plain rules check it, a judge reads it as a hiring manager would,
// and the writer gets one or two chances to fix what they found. The best version wins, and if none beats the one made
// without AI (curate.ts), that one is used. Every number must be in the person's own details.
// Pure module (the AI call is passed in) so `node --test` can run it.
import type { Fact, SectionData } from "../career/types.ts";
import { normDate, normText } from "../career/identity.ts";
import { sameStory } from "../career/consolidate.ts";
import { clip, LIMITS, seedFromFacts, workYears } from "./curate.ts";
import { active, pid, sec, type PItem, type PortfolioContent, type PSection } from "./model.ts";

export type AskAs = (task: "portfolio.curate" | "portfolio.judge", system: string, user: string) => Promise<string>;
export interface Verdict { score: number; fixes: string[] }
export interface Curated { content: PortfolioContent; by: "ai" | "rules"; score?: number; rounds: number; fixes: string[] }

export const CURATE_SYSTEM = `You are the editor of a software engineer's personal website. From their full record you choose the little that matters and word it so that a hiring manager understands it in one minute. The record is long on purpose; the page must not be.
CHOOSING
- Lead with scale, results and ownership. One accomplishment appears once on the whole page.
- jobs: at most ${LIMITS.jobs}, newest first. Leave out volunteering, college clubs and very short stays unless there is little else. Current job: at most ${LIMITS.bulletsNow} points; others: at most ${LIMITS.bullets}.
- projects: at most ${LIMITS.projects}, the most substantial first. Leave out course work, forks and first experiments.
- skills: at most ${LIMITS.skills} in at most ${LIMITS.groups} groups, only tools and technologies the chosen jobs and projects really use. No practices ("testing", "system design"), no near-duplicates.
- wins: at most ${LIMITS.wins}, only awards, rankings or publications an outsider would recognise. None is fine.
- stats: 3 or 4 numbers that impress without explanation ("3.5B", "records a day"). Not percentages, not commit counts.
WORDING
- role: job title only, at most 5 words. pitch: one sentence under 20 words, first person, saying what they build and at what scale. about: 2 or 3 short sentences that add something the pitch does not: how they work, what they care about, what they do outside work.
- line (a job's or project's first line): what it is and for whom, under 20 words. points: one result each, under 24 words, a verb first, the number near the front.
- Plain words. No "passionate", "leveraging", "cutting-edge", "robust", "thrived". No internal names or jargon an outsider can't follow.
- Use only facts and numbers in the record. Never round up, combine or invent.
Return ONLY JSON: {"role":"","pitch":"","about":"","stats":[{"value":"","label":""}],"jobs":[{"id":"e1","line":"","points":[""],"tech":[""]}],"projects":[{"id":"p1","name":"","line":"","points":[""],"tech":[""]}],"skills":[{"group":"","names":[""]}],"wins":[{"id":"a1","text":""}],"certs":["c1"]}`;

export const JUDGE_SYSTEM = `You are a hiring manager with one minute, and a strict editor. Read this portfolio page and score it out of 100.
Take off points for: the same thing said twice (15 each), anything trivial or that an outsider can't follow (8 each), vague or boastful wording (8 each), a pitch that doesn't say what the person builds (15), too much to read (up to 25), weak items placed before strong ones (10).
Return ONLY JSON: {"score":0,"fixes":["<at most 6 specific instructions, quoting the words to change>"]}`;

const LETTER = { experience: "e", project: "p", achievement: "a", certification: "c", publication: "b" } as const;
export function record(facts: Fact[]): { text: string; ids: Map<string, Fact> } {
  const ids = new Map<string, Fact>(), out: string[] = [], act = active(facts);
  for (const f of act) if (f.section === "basics") { const d = f.data as SectionData["basics"]; if (["headline", "summary", "interests", "openTo", "location"].includes(d.field)) out.push(`${d.field}: ${d.value}`); }
  for (const [s, l] of Object.entries(LETTER)) act.filter((f) => f.section === s).forEach((f, i) => {
    const id = `${l}${i + 1}`, d = f.data as unknown as Record<string, string> & { bullets?: string[]; tech?: string[] }; ids.set(id, f);
    out.push(`\n${id} [${s}] ${[d.org ?? d.name ?? d.title ?? d.text, d.role ?? d.issuer ?? d.venue, [d.start ?? d.date, d.end].filter(Boolean).join(" to ")].filter(Boolean).join(" | ")}${d.description ? `\n${d.description}` : ""}${d.bullets?.length ? `\n${d.bullets.map((b) => `- ${b}`).join("\n")}` : ""}${d.tech?.length ? `\ntech: ${d.tech.join(", ")}` : ""}`);
  });
  out.push(`\nskills: ${act.filter((f) => f.section === "skill").map((f) => (f.data as SectionData["skill"]).name).join(", ")}`);
  return { text: out.join("\n"), ids };
}

const parse = <T,>(t: string): T => { const a = t.indexOf("{"), b = t.lastIndexOf("}"); if (a < 0 || b < 0) throw new Error("The AI did not return JSON."); return JSON.parse(t.slice(a, b + 1)) as T; };
const figures = (s: string) => (s.replace(/(\d),(?=\d{3})/g, "$1").match(/\d+(?:\.\d+)?/g) ?? []).map(Number).filter((n) => n > 5);
type Draft = { role?: string; pitch?: string; about?: string; stats?: { value?: string; label?: string }[]; jobs?: { id?: string; line?: string; points?: string[]; tech?: string[] }[]; projects?: { id?: string; name?: string; line?: string; points?: string[]; tech?: string[] }[]; skills?: { group?: string; names?: string[] }[]; wins?: { id?: string; text?: string }[]; certs?: string[] };

/** The writer's choices as a page. Dates, places, links and names come from the facts, never from the model. */
export function fromDraft(d: Draft, base: PortfolioContent, ids: Map<string, Fact>, known: string): { content: PortfolioContent; problems: string[] } {
  const problems: string[] = [], have = new Set(figures(known)), arr = <T,>(x: T[] | undefined): T[] => (Array.isArray(x) ? x : []), str = (x: unknown) => (typeof x === "string" ? x.trim() : "");
  const true_ = (t: string, where: string) => { const bad = figures(t).filter((n) => !have.has(n)); if (bad.length) problems.push(`${where}: ${bad.join(", ")} is not in the record. Use only numbers from it.`); return !bad.length; };
  const text = (t: unknown, max: number, where: string) => { const s = str(t); return s && true_(s, where) ? clip(s, max) : ""; }, places = new Map(base.sections.flatMap((s) => s.items).filter((i) => i.factId).map((i) => [i.factId!, i]));
  const make = (id: string | undefined, kind: Fact["section"], x: { line?: string; points?: string[]; tech?: string[]; name?: string }, most: number): PItem | null => {
    const f = ids.get(String(id)); if (!f || f.section !== kind) return null; const one = places.get(f.id) ?? seedFromFacts([f]).sections.flatMap((s) => s.items).find((i) => i.factId === f.id); if (!one) return null;
    const points: string[] = []; for (const p of arr(x.points)) { const t = text(p, LIMITS.bullet, one.title); if (t && !points.some((q) => sameStory(q, t))) points.push(t); }
    return { ...one, id: pid("i"), title: str(x.name) && normText(known).includes(normText(x.name)) ? str(x.name) : one.title, description: text(x.line, LIMITS.line, one.title) || one.description, bullets: points.slice(0, most), tags: arr(x.tech).map(str).filter((t) => t && normText(known).includes(normText(t))).slice(0, 5) };
  };
  const when = (i: PItem) => (i.end === "present" ? "9999" : normDate(i.end)) + normDate(i.start), jobs = arr(d.jobs).map((j) => make(j.id, "experience", j, LIMITS.bulletsNow)).filter((x): x is PItem => !!x).sort((a, b) => when(b).localeCompare(when(a))).slice(0, LIMITS.jobs).map((j, i) => (i ? { ...j, bullets: j.bullets.slice(0, LIMITS.bullets) } : j)), projects = arr(d.projects).map((p) => make(p.id, "project", p, LIMITS.projectBullets)).filter((x): x is PItem => !!x).slice(0, LIMITS.projects);
  const replace = (kind: PSection["kind"], items: PItem[]) => { const old = base.sections.find((s) => s.kind === kind); return items.length ? sec(kind, items) : old ? [old][0] : null; }, about = text(d.about, LIMITS.about, "About");
  let left: number = LIMITS.skills; const seen = new Set<string>(), groups = arr(d.skills).slice(0, LIMITS.groups).map((g) => { const items = arr(g.names).map(str).filter((n) => { const k = normText(n); return k && normText(known).includes(k) && !seen.has(k) && seen.add(k); }).slice(0, Math.min(LIMITS.perGroup + 1, left)).map((n): PItem => ({ id: pid("i"), kind: "skill", title: n, tags: [], bullets: [], factId: [...ids.values()].find((f) => f.section === "skill" && normText((f.data as { name: string }).name) === normText(n))?.id })); left -= items.length; return { ...sec("custom", items, str(g.group) || "Core") }; }).filter((g) => g.items.length);
  const wins = arr(d.wins).slice(0, LIMITS.wins).map((w): PItem | null => { const f = ids.get(String(w.id)), t = text(w.text, LIMITS.line, "Recognition"); return f && t ? { id: pid("i"), kind: "text", title: "", description: t, tags: [], bullets: [], factId: f.id } : null; }).filter((x): x is PItem => !!x);
  const chosen = new Set(arr(d.certs).map((c) => ids.get(String(c))?.id)), oldCerts = base.sections.find((s) => s.kind === "certifications"), certs = oldCerts?.items.filter((i) => chosen.has(i.factId)) ?? [], skill = groups.length ? { ...sec("skills", []), subsections: groups } : base.sections.find((s) => s.kind === "skills");
  const sections = [about ? sec("about", [{ id: pid("i"), kind: "text", title: "", description: about, tags: [], bullets: [] }]) : base.sections.find((s) => s.kind === "about"), replace("experience", jobs), replace("projects", projects), skill, base.sections.find((s) => s.kind === "education"), certs.length ? sec("certifications", certs) : oldCerts, wins.length ? sec("custom", wins, "Recognition") : null].filter((s): s is PSection => !!s);
  const stats = arr(d.stats).map((s) => ({ value: str(s.value).slice(0, 8), label: str(s.label).toLowerCase().slice(0, 32) })).filter((s) => s.value && s.label && true_(s.value, "stats")).slice(0, 4);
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
export const GOOD = 85;

export async function curate(facts: Fact[], ask: AskAs, o: { name?: string; now?: Date; rounds?: number; onStage?: (s: string) => void } = {}): Promise<Curated> {
  const base = seedFromFacts(facts, o), { text, ids } = record(facts), judge = async (c: PortfolioContent): Promise<Verdict> => { const rules = faults(c), v = parse<{ score?: number; fixes?: string[] }>(await ask("portfolio.judge", JUDGE_SYSTEM, asText(c))); return { score: Math.max(0, Math.min(100, Number(v.score) || 0) - rules.length * 10), fixes: [...rules, ...(Array.isArray(v.fixes) ? v.fixes.map(String) : [])].slice(0, 8) }; };
  const years = Math.floor(workYears(facts, o.now)); let best: Curated | null = null, user = `${years ? `Years in full-time jobs: ${years}+. Never claim more.\n\n` : ""}RECORD\n${text}`;
  for (let round = 1; round <= (o.rounds ?? 2); round++) {
    o.onStage?.(round === 1 ? "Choosing what to show" : "Fixing what the judge found");
    const raw = await ask("portfolio.curate", CURATE_SYSTEM, user), { content, problems } = fromDraft(parse<Draft>(raw), base, ids, text); o.onStage?.("Reading it as a hiring manager would");
    const v = await judge(content), fixes = [...problems, ...v.fixes]; if (!best || v.score > best.score!) best = { content, by: "ai", score: v.score, rounds: round, fixes };
    if (v.score >= GOOD && !problems.length) break;
    user = `RECORD\n${text}\n\nYOUR LAST VERSION\n${raw}\n\nWHAT TO FIX (change only this, keep the rest)\n${fixes.map((f) => `- ${f}`).join("\n")}`;
  }
  return best ?? { content: base, by: "rules", rounds: 0, fixes: [] };
}
