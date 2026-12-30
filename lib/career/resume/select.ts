// What goes on the page. My details holds everything the person has ever done; a resume holds what fits on one page and is
// strongest. This picks it, in order of worth, and keeps the rest as "left out" so any of it can be swapped in. Pure module.
import type { Fact, SectionData } from "../types.ts";
import type { Keyword } from "../keywords/extract.ts";
import { mentions } from "../keywords/extract.ts";
import { normDate } from "../identity.ts";
import { buildFromFacts, studyLevel, type ResumeContent, type ResumeItem, type ResumeSection } from "./model.ts";
import { hasHow, hasNumber, isBasicCert, orderFor, startsWithVerb, unshownSkills } from "./scorecard.ts";

export interface PickOpts { years: number; /** pages allowed */ limit: number; kws?: Keyword[]; /** jobs and projects that must be on it (fact ids) */ must?: string[]; /** only these jobs and projects (fact ids), when the person chose everything themselves */ only?: string[] }

const words = (t: string) => new Set(t.toLowerCase().match(/[a-z0-9]{3,}/g) ?? []);
/** two points that tell one story: most of the shorter one's words are in the other */
export const alike = (a: string, b: string) => { const x = words(a), y = words(b), [s, l] = x.size < y.size ? [x, y] : [y, x]; if (s.size < 3) return a.trim().toLowerCase() === b.trim().toLowerCase(); let n = 0; for (const w of s) if (l.has(w)) n++; return n / s.size >= 0.7; };
/** how much one point is worth on this resume */
export function worth(b: string, kws: Keyword[] = []): number {
  const n = b.trim().length, hit = kws.reduce((s, k) => s + (mentions(b, k) ? (k.importance === "must" ? 2 : 1) : 0), 0);
  return (hasNumber(b) ? 3 : 0) + (startsWithVerb(b) ? 1.5 : 0) + (hasHow(b) ? 0.5 : 0) + Math.min(5, hit) - (n > 230 ? 3 : n > 180 ? 1 : 0) - (n < 25 ? 2 : 0) - (/\b(I|my)\b/.test(b) ? 0.5 : 0);
}
/** the best `n` of a list of points, no story twice, in the order they were written */
export function best(points: string[], n: number, kws?: Keyword[], against: string[] = []): string[] {
  const keep: string[] = []; const order = points.map((t, i) => ({ t: t.trim(), i, w: worth(t, kws) - i * 0.05 })).filter((x) => x.t).sort((a, b) => b.w - a.w);
  for (const x of order) { if (keep.length >= n) break; if (![...keep, ...against].some((k) => alike(k, x.t))) keep.push(x.t); }
  return points.map((t) => t.trim()).filter((t, i, l) => keep.includes(t) && l.indexOf(t) === i);
}
const D = <T,>(i: ResumeItem) => i.data as unknown as T;
type Exp = SectionData["experience"]; type Proj = SectionData["project"];
const projectWorth = (p: Proj, kws: Keyword[] = []) => { const all = [p.description, ...p.bullets, ...p.tech].join(" "); return kws.reduce((s, k) => s + (mentions(all, k) ? (k.importance === "must" ? 2 : 1) : 0), 0) + Math.min(3, p.bullets.length) + (p.bullets.some(hasNumber) ? 2 : 0) + Math.min(3, Math.log10((p.stars ?? 0) + 1) * 1.5) + (p.url ? 1 : 0) + (p.description ? 0.5 : 0); };

/** The first page: the strongest things, a little more than fits, for fit() to trim. */
export function pick(facts: Fact[], o: PickOpts, look: Parameters<typeof buildFromFacts>[1] = {}): ResumeContent {
  const kws = o.kws ?? [], c = buildFromFacts(facts, look), must = new Set(o.must ?? []), only = o.only && new Set(o.only), roomy = o.limit > 1, said: string[] = [];
  const keep = (i: ResumeItem) => !only || only.has(i.factId ?? "");
  const out: ResumeSection[] = [];
  for (const s of c.sections) {
    if (s.kind === "summary") continue; // a page is better spent on work; the summary stays in My details
    let items = s.items;
    if (s.kind === "experience") {
      const seen = new Set<string>(); items = items.filter(keep).filter((i) => { const d = D<Exp>(i), k = `${d.org}|${d.role}|${normDate(d.start)}`.toLowerCase(); return !seen.has(k) && !!seen.add(k); });
      items = items.map((i, n) => { const d = D<Exp>(i), most = (n === 0 ? 5 : n === 1 ? 4 : n === 2 ? 3 : 2) + (roomy ? 2 : 0), fresh = best(d.bullets ?? [], most, kws, said), bullets = fresh.length ? fresh : best(d.bullets ?? [], 1, kws); said.push(...bullets); return { ...i, data: { ...d, bullets, description: undefined, tech: [] } } as unknown as ResumeItem; });
    } else if (s.kind === "project") {
      items = items.filter(keep).map((i) => ({ i, w: projectWorth(D<Proj>(i), kws) + (must.has(i.factId ?? "") ? 100 : 0) })).sort((a, b) => b.w - a.w).slice(0, only ? 99 : roomy ? 5 : 3).map(({ i }) => {
        const d = D<Proj>(i), bullets = best(d.bullets ?? [], 2, kws, said); said.push(...bullets);
        const line = (d.description ?? "").split(/(?<=[.!?])\s/)[0].trim(); // one sentence at most, and none when it would wrap
        return { ...i, data: { ...d, bullets: bullets.length ? bullets : line ? [line] : [], description: "", tech: (d.tech ?? []).slice(0, 6) } } as unknown as ResumeItem;
      });
    } else if (s.kind === "certification") items = items.filter((i) => !isBasicCert(D<SectionData["certification"]>(i).name)).slice(0, 3);
    else if (s.kind === "achievement") items = items.filter((i) => D<{ text: string }>(i).text.length <= 220).sort((a, b) => worth(D<{ text: string }>(b).text) - worth(D<{ text: string }>(a).text)).slice(0, 3);
    else if (s.kind === "education") { const deg = items.filter((i) => studyLevel(D<SectionData["education"]>(i)) > 0); items = (o.years >= 1 && deg.length ? deg : items).slice(0, 2); } // with a degree and a job behind you, school marks only take room
    if (items.length) out.push({ ...s, items, hidden: false });
  }
  const res: ResumeContent = { ...c, sections: out };
  const sk = res.sections.find((s) => s.kind === "skill"); if (sk) sk.items = chooseSkills(res, sk.items, kws, roomy ? 28 : 20);
  const want = orderFor(o.years); res.sections.sort((a, b) => want.indexOf(a.kind) - want.indexOf(b.kind));
  res.header = { ...res.header, links: headerLinks(res.header.links) };
  return res;
}
/** the one skill that answers each word the job asks for: the closest name, so "LLM" doesn't bring five skills with LLM in them */
function askedFor(items: ResumeItem[], kws: Keyword[]): Set<string> {
  const out = new Set<string>(), name = (i: ResumeItem) => D<SectionData["skill"]>(i).name;
  for (const k of kws) { const l = items.filter((i) => mentions(name(i), k)).sort((a, b) => name(a).length - name(b).length)[0]; if (l) out.add(l.id); }
  return out;
}
/** how much each skill is worth on this page: asked for by the job, then shown by the work above it */
export function skillWorth(c: ResumeContent, items: ResumeItem[], kws: Keyword[] = []): (i: ResumeItem) => number {
  const probe = { ...c, sections: [...c.sections.filter((s) => s.kind !== "skill"), { id: "probe", kind: "skill" as const, title: "", items, hidden: false }] }, bare = new Set(unshownSkills(probe).map((u) => u.item.id)), asked = askedFor(items, kws);
  return (i) => { const d = D<SectionData["skill"]>(i); return (asked.has(i.id) ? 4 : 0) + (bare.has(i.id) ? 0 : 3) + (/^(expert|advanced|proficient|strong)/i.test(d.level ?? "") ? 1 : 0) - (d.name.length > 28 ? 1.5 : 0); };
}
/** the skills for a page: what the job asks for and what the work shows; a few others only when there is little of either */
export function chooseSkills(c: ResumeContent, items: ResumeItem[], kws: Keyword[] = [], most = 20): ResumeItem[] {
  const said = new Set<string>(), one = items.filter((i) => { const n = D<SectionData["skill"]>(i).name.toLowerCase(); return !said.has(n) && !!said.add(n); }), w = skillWorth(c, one, kws);
  const top = one.map((i, n) => ({ i, n, w: w(i) })).sort((a, b) => b.w - a.w || a.n - b.n).slice(0, most), seen = top.filter((x) => x.w >= 3), rest = top.filter((x) => x.w < 3).slice(0, Math.max(0, Math.min(seen.length || 12, (seen.length ? 8 : 12) - seen.length)));
  return tidyGroups([...seen, ...rest].sort((a, b) => a.n - b.n).map((x) => x.i));
}
/** the page with its skills chosen again from everything the person has, now that the work on it is settled */
export function withSkills(c: ResumeContent, facts: Fact[], kws: Keyword[] = [], most = 20): ResumeContent {
  const n = structuredClone(c), all = buildFromFacts(facts.filter((f) => f.section === "skill")).sections.find((s) => s.kind === "skill"), sk = n.sections.find((s) => s.kind === "skill"); if (!all || !sk) return n;
  sk.items = chooseSkills(n, all.items, kws, most); return n;
}
/** groups of one skill join the biggest group's neighbours under "Other", so the section isn't a column of single words */
function tidyGroups(items: ResumeItem[]): ResumeItem[] {
  const n = new Map<string, number>(); for (const i of items) { const g = D<SectionData["skill"]>(i).category ?? ""; n.set(g, (n.get(g) ?? 0) + 1); }
  const lone = [...n].filter(([, k]) => k < 2).map(([g]) => g); if (n.size < 3 || lone.length < 2) return items;
  return items.map((i) => (lone.includes(D<SectionData["skill"]>(i).category ?? "") ? ({ ...i, data: { ...D<SectionData["skill"]>(i), category: "Other" } } as unknown as ResumeItem) : i)).sort((a, b) => Number(D<SectionData["skill"]>(a).category === "Other") - Number(D<SectionData["skill"]>(b).category === "Other"));
}
/** the links a recruiter opens: LinkedIn, GitHub, then one site */
export function headerLinks<T extends { url: string }>(links: T[]): T[] {
  const seen = new Set<string>(), one = links.filter((l) => { const k = l.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "").toLowerCase(); return k && !seen.has(k) && !!seen.add(k); }), li = one.find((l) => /linkedin\.com/i.test(l.url)), gh = one.find((l) => /github\.com\/[^/]+\/?$/i.test(l.url)), site = one.find((l) => l !== li && l !== gh && !/github\.com|linkedin\.com/i.test(l.url));
  return [li, gh, site].filter((l): l is T => !!l);
}

/** Take the least valuable thing off the page. Null when there is nothing left that may go. */
export function trim(c: ResumeContent, kws: Keyword[] = [], must: string[] = [], held: string[] = []): ResumeContent | null {
  const n = structuredClone(c), kept = (b: string) => held.includes(b), cands: { w: number; go: () => void }[] = [], jobs = n.sections.filter((s) => s.kind === "experience").flatMap((s) => s.items);
  for (const s of n.sections) {
    if (s.kind === "experience") s.items.forEach((i) => { const at = jobs.indexOf(i), d = D<Exp>(i), least = at === 0 ? 3 : at === 1 ? 2 : 1; if (d.bullets.length > least) d.bullets.forEach((b, k) => !kept(b) && cands.push({ w: worth(b, kws) + (at === 0 ? 2.5 : at === 1 ? 1.5 : 0), go: () => d.bullets.splice(k, 1) })); else if (at >= 3 && !must.includes(i.factId ?? "") && jobs.length > 4 && at === jobs.length - 1) cands.push({ w: 5, go: () => s.items.splice(s.items.indexOf(i), 1) }); });
    if (s.kind === "project") s.items.forEach((i, at) => { const d = D<Proj>(i), here = must.includes(i.factId ?? ""); if (d.bullets.length > 1) d.bullets.forEach((b, k) => !kept(b) && cands.push({ w: worth(b, kws) + (here ? 1 : -0.5), go: () => d.bullets.splice(k, 1) })); else if (!here && at === s.items.length - 1) cands.push({ w: s.items.length > 2 ? 2.5 : s.items.length > 1 ? 4.5 : 7, go: () => s.items.splice(at, 1) }); });
    if (s.kind === "achievement") s.items.forEach((i, k) => !kept(D<{ text: string }>(i).text) && cands.push({ w: 1.5 + worth(D<{ text: string }>(i).text, kws) / 3, go: () => s.items.splice(k, 1) }));
    if (s.kind === "certification") cands.push({ w: s.items.length > 1 ? 2 : 3, go: () => s.items.pop() });
    if (s.kind === "skill" && s.items.length > 12) cands.push({ w: 2.2, go: () => { const w = skillWorth(n, s.items, kws), out = [...s.items].reverse().sort((a, b) => w(a) - w(b)).slice(0, 3); s.items = s.items.filter((i) => !out.includes(i)); } });
    if (s.kind === "education" && s.items.length > 1) cands.push({ w: 3.5, go: () => s.items.pop() });
  }
  if (!cands.length) { // everything is at its least: now a job may keep one point, and must-haves one line
    const fat = jobs.map((i) => D<Exp>(i)).filter((d) => d.bullets.length > 1).sort((a, b) => b.bullets.length - a.bullets.length)[0]; if (!fat) return null;
    fat.bullets.pop(); return n;
  }
  cands.sort((a, b) => a.w - b.w)[0].go(); n.sections = n.sections.filter((s) => s.items.length); return n;
}

export interface Spare { id: string; kind: "bullet" | "project" | "job" | "skill" | "certification" | "achievement"; text: string; under: string; factId: string; w: number }
/** what the person has done that isn't on this resume, strongest first */
export function leftOut(facts: Fact[], c: ResumeContent, kws: Keyword[] = []): Spare[] {
  const out: Spare[] = [], on = c.sections.filter((s) => !s.hidden).flatMap((s) => s.items.filter((i) => !i.hidden)), has = new Set(on.map((i) => i.factId)), said = on.flatMap((i) => (D<{ bullets?: string[] }>(i).bullets ?? [])), skills = new Set(on.map((i) => D<{ name?: string }>(i).name?.toLowerCase()));
  for (const f of facts) {
    if (f.status !== "active") continue;
    if (f.section === "experience" || f.section === "project") {
      const d = f.data as Exp & Proj, under = f.section === "experience" ? [d.role, d.org].filter(Boolean).join(", ") : d.name;
      if (!has.has(f.id)) out.push({ id: `${f.id}`, kind: f.section === "experience" ? "job" : "project", text: under, under: f.section === "experience" ? "Job" : "Project", factId: f.id, w: f.section === "project" ? projectWorth(d, kws) : 6 });
      else (d.bullets ?? []).forEach((b, i) => { if (b.trim() && !said.some((x) => alike(x, b))) out.push({ id: `${f.id}-${i}`, kind: "bullet", text: b.trim(), under, factId: f.id, w: worth(b, kws) }); });
    } else if (f.section === "skill") { const n = (f.data as SectionData["skill"]).name; if (!skills.has(n.toLowerCase())) out.push({ id: f.id, kind: "skill", text: n, under: "Skill", factId: f.id, w: kws.some((k) => mentions(n, k)) ? 3 : 0.5 }); }
    else if ((f.section === "certification" || f.section === "achievement") && !has.has(f.id)) { const t = f.section === "certification" ? (f.data as SectionData["certification"]).name : (f.data as SectionData["achievement"]).text; out.push({ id: f.id, kind: f.section, text: t, under: f.section === "certification" ? "Certificate" : "Achievement", factId: f.id, w: isBasicCert(t) ? -1 : 1.5 }); }
  }
  return out.sort((a, b) => b.w - a.w);
}
/** put one left-out thing on the page */
export function bringIn(c: ResumeContent, facts: Fact[], x: Spare, years: number): ResumeContent {
  const n = structuredClone(c), f = facts.find((y) => y.id === x.factId); if (!f) return n;
  if (x.kind === "bullet") { const it = n.sections.flatMap((s) => s.items).find((i) => i.factId === x.factId); if (it) (D<{ bullets: string[] }>(it).bullets ??= []).push(x.text); return n; }
  const full = buildFromFacts([f]).sections[0]; if (!full) return n; const it = full.items[0];
  if (x.kind === "project" || x.kind === "job") { const d = D<Exp & Proj>(it), b = best(d.bullets ?? [], 2); d.bullets = b.length ? b : d.description ? [d.description.split(/(?<=[.!?])\s/)[0]] : []; d.description = ""; if (x.kind === "job") d.tech = []; else d.tech = (d.tech ?? []).slice(0, 6); }
  const kind = full.kind; let s = n.sections.find((y) => y.kind === kind);
  if (!s) { s = { ...full, items: [] }; n.sections.push(s); const want = orderFor(years); n.sections.sort((a, b) => want.indexOf(a.kind) - want.indexOf(b.kind)); }
  s.hidden = false; s.items.push(it);
  if (kind === "experience") s.items.sort((a, b) => { const e = (i: ResumeItem) => { const v = normDate(D<Exp>(i).end); return !v || v === "present" ? "9999" : v; }; return e(b).localeCompare(e(a)) || normDate(D<Exp>(b).start).localeCompare(normDate(D<Exp>(a).start)); });
  return n;
}

/** what one line of a resume's difference is called, for "… came off to make room" */
export function gone(before: ResumeContent, after: ResumeContent): string[] {
  const texts = (c: ResumeContent) => c.sections.filter((s) => !s.hidden).flatMap((s) => s.items.filter((i) => !i.hidden).flatMap((i) => { const d = D<{ bullets?: string[]; name?: string; text?: string; role?: string; org?: string; school?: string }>(i); return [d.text ?? d.name ?? d.role ?? d.school ?? "", ...(d.bullets ?? [])]; })).filter(Boolean);
  const now = texts(after); return texts(before).filter((t) => !now.includes(t));
}

/** Broad kinds of role and the words their postings use, so a role typed by hand can steer the choice without a posting. */
const ROLES: [RegExp, string][] = [
  [/front|ui\b|web dev/i, "React TypeScript JavaScript Next.js CSS HTML accessibility performance Redux testing"], [/full/i, "React TypeScript Node.js PostgreSQL REST Docker AWS JavaScript Next.js"],
  [/back|api|platform|server|sde|software/i, "Go Java Python Node.js PostgreSQL Redis Kafka microservices REST gRPC Docker Kubernetes AWS distributed systems"], [/data eng|analytics|etl/i, "Python SQL Spark Airflow Kafka Snowflake BigQuery dbt data pipelines"],
  [/machine|\bml\b|\bai\b|llm|genai|data scien/i, "Python PyTorch TensorFlow LLM RAG machine learning scikit-learn embeddings MLOps"], [/devops|sre|cloud|infra|reliab/i, "Kubernetes Docker Terraform AWS CI/CD Prometheus Grafana Linux observability"],
  [/mobile|android|ios|flutter|react native/i, "Kotlin Swift React Native Flutter Android iOS"], [/secur/i, "OAuth security encryption IAM"], [/test|qa|sdet/i, "Selenium Playwright Jest testing CI/CD automation"],
];
export const roleWords = (role: string) => ROLES.filter(([re]) => re.test(role)).map(([, w]) => w).join(" ");

/** The fix for one rule, when it needs no new words: null when a person or the AI has to do it. */
export function mend(c: ResumeContent, f: { id: string; refs: import("./anchor.ts").Ref[] }, years: number): ResumeContent | null {
  const n = structuredClone(c), ids = new Set(f.refs.flatMap((r) => (r.k === "item" ? [r.iid] : []))), drop = () => { for (const s of n.sections) s.items = s.items.filter((i) => !ids.has(i.id)); n.sections = n.sections.filter((s) => s.items.length); return n; };
  const last = (i: ResumeItem) => { const v = normDate(D<Exp>(i).end); return !v || v === "present" ? "9999" : v; };
  switch (f.id) {
    case "small": n.style.size = 10; return n;
    case "opening": for (const s of n.sections) if (s.kind === "summary") s.hidden = true; return n;
    case "basic-certs": case "many-certs": return drop();
    case "unshown-skills": { for (const u of unshownSkills(n)) ids.add(u.item.id); const all = n.sections.filter((s) => s.kind === "skill").flatMap((s) => s.items); let spare = all.length - 6; for (const i of all) if (ids.has(i.id) && spare-- <= 0) ids.delete(i.id); return ids.size ? drop() : null; }
    case "newest": for (const s of n.sections) if (s.kind === "experience") s.items.sort((a, b) => last(b).localeCompare(last(a)) || normDate(D<Exp>(b).start).localeCompare(normDate(D<Exp>(a).start))); return n;
    case "sections": { const w = orderFor(years); n.sections.sort((a, b) => w.indexOf(a.kind) - w.indexOf(b.kind)); return n; }
    default: return null;
  }
}

/** which things are on a page, by fact: for a job or project, the points shown */
export type Picks = Record<string, string[]>;
export const picksOf = (c: ResumeContent): Picks => Object.fromEntries(c.sections.filter((s) => !s.hidden).flatMap((s) => s.items.filter((i) => !i.hidden && i.factId).map((i) => [i.factId!, D<{ bullets?: string[] }>(i).bullets ?? []])));
/** a page of exactly what was picked */
export function fromPicks(facts: Fact[], picks: Picks, years: number, look: Parameters<typeof buildFromFacts>[1] = {}): ResumeContent {
  const c = buildFromFacts(facts.filter((f) => f.id in picks || f.section === "basics" || f.section === "link"), look), want = orderFor(years);
  c.sections = c.sections.filter((s) => s.kind !== "summary").map((s) => ({ ...s, hidden: false, items: s.kind !== "experience" && s.kind !== "project" ? s.items : s.items.map((i) => { const d = D<Exp & Proj>(i), b = picks[i.factId!]; return { ...i, data: { ...d, bullets: b.length || s.kind === "experience" ? b : d.description ? [d.description.split(/(?<=[.!?])\s/)[0]] : [], description: s.kind === "experience" ? undefined : "", tech: s.kind === "experience" ? [] : (d.tech ?? []).slice(0, 6) } } as unknown as ResumeItem; }) })).sort((a, b) => want.indexOf(a.kind) - want.indexOf(b.kind));
  c.header = { ...c.header, links: headerLinks(c.header.links) }; return c;
}
