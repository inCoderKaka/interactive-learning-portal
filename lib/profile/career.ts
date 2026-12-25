// Career facets (req6 U16, U17): worked out from My details (profile_facts) and your plan, not from learning evidence.
// Pure functions over facts, so the Profile page, the portfolio and AI prompts read the same answers.
import type { Fact, FieldData, SectionData } from "../career/types.ts";
import { normDate, normText } from "../career/identity.ts";
import { weekHours } from "../schedule.ts";
import type { Origin } from "./types.ts";

const active = (fs: Fact[]) => fs.filter((f) => f.status === "active");
const of = <S extends keyof SectionData>(fs: Fact[], s: S) => active(fs).filter((f) => f.section === s).map((f) => f.data as SectionData[S]);
export const field = (fs: Fact[], s: "basics" | "apply", n: string) => (active(fs).find((f) => f.section === s && (f.data as FieldData).field === n)?.data as FieldData | undefined)?.value ?? "";

/** "YYYY-MM" | "YYYY" | "present" → months since year 0 (present = now). */
export function monthOf(s: string, end: boolean, now = new Date()): number | null {
  const n = normDate(s);
  if (n === "present" || (!n && end)) return now.getFullYear() * 12 + now.getMonth();
  const m = n.match(/^(\d{4})(?:-(\d{2}))?$/);
  return m ? Number(m[1]) * 12 + (m[2] ? Number(m[2]) - 1 : end ? 11 : 0) : null;
}

export interface Role { org: string; role: string; start: string; end: string; months: number; current: boolean; tech: string[]; bullets: string[] }
export interface Seniority { level: string; origin: Origin; why: string }
export interface CareerSummary {
  roles: Role[];
  years: number;                      // total, overlaps counted once
  tenure: { org: string; months: number }[];
  seniority: Seniority | null;
  peopleLed: { n: number; why: string } | null;
  domains: { name: string; why: string }[]; // guessed
  gaps: { from: string; to: string; months: number }[];
  education: SectionData["education"][];
  certifications: SectionData["certification"][];
}

const SENIOR_WORDS: [RegExp, string][] = [
  [/\b(principal|distinguished)\b/i, "Principal"], [/\bstaff\b/i, "Staff"], [/\b(lead|tech lead|architect)\b/i, "Lead"],
  [/\b(senior|sr\.?|sde[- ]?(iii|3)|l5|e5)\b/i, "Senior"], [/\b(sde[- ]?(ii|2)|l4|e4|mid)\b/i, "Mid-level"],
  [/\b(junior|jr\.?|sde[- ]?(i|1)|graduate|intern|associate|trainee|l3|e3)\b/i, "Entry"],
];
export const guessLevel = (years: number) => (years < 2 ? "Entry" : years < 5 ? "Mid-level" : years < 9 ? "Senior" : "Staff or above");

const DOMAINS: [string, RegExp][] = [
  ["Payments & fintech", /\b(payments?|upi|fintech|banking|lending|wallet|ledger|kyc)\b/i],
  ["E-commerce", /\b(e-?commerce|checkout|catalog|cart|marketplace|orders?)\b/i],
  ["Ads", /\b(ads?|advertis\w*|bidding|campaigns?)\b/i],
  ["Search & recommendations", /\b(search|ranking|recommend\w*|relevance)\b/i],
  ["Machine learning", /\b(machine learning|ml|model training|llm|deep learning|nlp|computer vision)\b/i],
  ["Infrastructure & platform", /\b(infra\w*|platform|kubernetes|k8s|devops|sre|observability|ci\/cd)\b/i],
  ["Data engineering", /\b(data pipelines?|etl|spark|kafka|warehouse|airflow|analytics)\b/i],
  ["Mobile", /\b(android|ios|mobile|react native|flutter)\b/i],
  ["Security", /\b(security|auth\w*|iam|encryption|fraud)\b/i],
  ["Healthcare", /\b(health\w*|clinical|medical|patients?)\b/i],
  ["Gaming", /\b(gam(e|ing)|unity|unreal)\b/i],
  ["Logistics & mobility", /\b(logistics|delivery|supply chain|rides?|fleet)\b/i],
];

export function careerSummary(facts: Fact[], now = new Date()): CareerSummary {
  const exps = of(facts, "experience");
  const roles: Role[] = exps.map((e) => {
    const s = monthOf(e.start, false, now), en = monthOf(e.end, true, now);
    return { org: e.org, role: e.role, start: e.start, end: e.end, months: s !== null && en !== null ? Math.max(0, en - s + 1) : 0, current: normDate(e.end) === "present" || !e.end, tech: e.tech ?? [], bullets: e.bullets ?? [] };
  }).sort((a, b) => (monthOf(b.start, false, now) ?? 0) - (monthOf(a.start, false, now) ?? 0));

  const spans = exps.map((e) => [monthOf(e.start, false, now), monthOf(e.end, true, now)] as const)
    .filter((x): x is readonly [number, number] => x[0] !== null && x[1] !== null && x[1] >= x[0]).sort((a, b) => a[0] - b[0]);
  let months = 0, cs = -1, ce = -1;
  const gaps: CareerSummary["gaps"] = [];
  const ym = (m: number) => `${Math.floor(m / 12)}-${String((m % 12) + 1).padStart(2, "0")}`;
  for (const [s, e] of spans) {
    if (s > ce) {
      if (ce >= 0) { months += ce - cs + 1; if (s - ce - 1 >= 6) gaps.push({ from: ym(ce + 1), to: ym(s - 1), months: s - ce - 1 }); }
      cs = s; ce = e;
    } else ce = Math.max(ce, e);
  }
  if (ce >= 0) months += ce - cs + 1;
  const years = Math.round((months / 12) * 10) / 10;

  const tenureMap = new Map<string, { org: string; months: number }>();
  for (const r of roles) { const k = normText(r.org); const t = tenureMap.get(k) ?? { org: r.org, months: 0 }; t.months += r.months; tenureMap.set(k, t); }

  const headline = field(facts, "basics", "headline"), cur = roles.find((r) => r.current) ?? roles[0];
  let seniority: Seniority | null = null;
  for (const [re, lvl] of SENIOR_WORDS) {
    const src = re.test(headline) ? `your headline “${headline}”` : cur && re.test(cur.role) ? `your current title “${cur.role}”` : "";
    if (src) { seniority = { level: lvl, origin: "stated", why: `From ${src}.` }; break; }
  }
  if (!seniority && roles.length) seniority = { level: guessLevel(years), origin: "guessed", why: `Guessed from ${years} years of experience.` };

  let peopleLed: CareerSummary["peopleLed"] = null;
  for (const r of roles) for (const b of r.bullets) {
    const m = b.match(/\b(?:led|managed|mentored|manag(?:ing|e)|lead(?:ing)?)\b[^.\d]{0,30}?(\d{1,3})\s*(?:engineers?|people|developers?|members?|reports?|interns?|-person|person)/i);
    if (m && (!peopleLed || +m[1] > peopleLed.n)) peopleLed = { n: +m[1], why: `“${b.slice(0, 90)}${b.length > 90 ? "…" : ""}” at ${r.org}` };
  }

  const text = [...roles.map((r) => `${r.org} ${r.role} ${r.tech.join(" ")} ${r.bullets.join(" ")}`), ...of(facts, "project").map((p) => `${p.name} ${p.description} ${(p.tech ?? []).join(" ")}`)].join("\n");
  const domains = DOMAINS.filter(([, re]) => re.test(text)).map(([name, re]) => ({ name, why: `Mentions like “${text.match(re)![0]}” in your experience or projects.` })).slice(0, 5);

  return { roles, years, tenure: [...tenureMap.values()].sort((a, b) => b.months - a.months), seniority, peopleLed, domains, gaps, education: of(facts, "education"), certifications: of(facts, "certification") };
}

// ---- skills: four kinds for one skill ----
export interface SkillRow {
  name: string;
  claimed: boolean;                   // listed by you
  proven: string[];                   // jobs / projects that show it
  lastUsed: string | null;            // "present" or "YYYY"
  fresh: "current" | "recent" | "old" | null; // current role · within 3 years · older
  practised?: { label: string; key: string } | null; // filled by the caller from learning facets
  level?: string;
}

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const mentionRe = (name: string) => new RegExp(`(^|[^a-z0-9+#])${esc(name.toLowerCase())}($|[^a-z0-9+#])`, "i");

export function skillRows(facts: Fact[], now = new Date()): SkillRow[] {
  const claimed = of(facts, "skill");
  const names = new Map<string, { name: string; level?: string }>();
  for (const s of claimed) names.set(normText(s.name), { name: s.name, level: s.level });
  const exps = of(facts, "experience"), projs = of(facts, "project");
  for (const t of [...exps.flatMap((e) => e.tech ?? []), ...projs.flatMap((p) => p.tech ?? [])]) if (t && !names.has(normText(t))) names.set(normText(t), { name: t });
  const year = now.getFullYear();
  return [...names.entries()].map(([k, { name, level }]) => {
    const re = mentionRe(name);
    const proven: string[] = [];
    let last: number | null = null, current = false;
    for (const e of exps) if ((e.tech ?? []).some((t) => normText(t) === k) || re.test(e.bullets.join(" "))) {
      proven.push(`${e.role} at ${e.org}`);
      const end = normDate(e.end);
      if (end === "present" || !e.end) current = true; else { const y = Number(end.slice(0, 4)); if (y) last = Math.max(last ?? 0, y); }
    }
    for (const p of projs) if ((p.tech ?? []).some((t) => normText(t) === k) || re.test(`${p.description} ${p.bullets.join(" ")}`)) {
      proven.push(`Project: ${p.name}`);
      const y = Number(normDate(p.end ?? p.start ?? "").slice(0, 4)); if (y) last = Math.max(last ?? 0, y);
    }
    const lastUsed = current ? "present" : last ? String(last) : null;
    const fresh = current ? "current" : last ? (year - last <= 3 ? "recent" : "old") : null;
    return { name, claimed: claimed.some((s) => normText(s.name) === k), proven, lastUsed, fresh, level } as SkillRow;
  }).sort((a, b) => Number(b.claimed) - Number(a.claimed) || b.proven.length - a.proven.length || a.name.localeCompare(b.name));
}

// ---- goals and job preferences (U17) ----
export interface Goals {
  targets: string[];                  // target roles (Career → Keywords)
  companies: string[];                // company focus
  locations: string; relocate: string; // job preferences from apply facts
  notice: string; expectedCtc: string; workAuth: string; // private
  planEnd: string | null;             // the plan's target date
  hoursPerWeek: number;
}

export function goalsOf(facts: Fact[], o: { targets: string[]; companies?: string[]; startDate: string; weeks: number; hoursPerDay: number; weekendHours?: number; daysPerWeek: number }): Goals {
  const start = new Date(`${o.startDate}T12:00:00`);
  const end = Number.isNaN(start.getTime()) ? null : new Date(start.getTime() + o.weeks * 7 * 86_400_000).toISOString().slice(0, 10);
  return {
    targets: o.targets, companies: o.companies ?? [],
    locations: field(facts, "apply", "locations"), relocate: field(facts, "apply", "relocate"),
    notice: field(facts, "apply", "notice"), expectedCtc: field(facts, "apply", "expectedCtc"), workAuth: field(facts, "apply", "workAuth"),
    planEnd: end, hoursPerWeek: Math.round(weekHours(o) * 10) / 10,
  };
}
