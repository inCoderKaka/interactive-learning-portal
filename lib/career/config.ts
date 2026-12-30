// Career defaults (docs/design/job-hunt/plan.md §12). Every option the plan lists as "could be a setting" lives here, so
// code reads `careerConfig()` instead of hard-coding a choice. The settings the user approved on 2026-12-12
// (docs/design/settings-review.md §A) are `CareerPrefs`: the `career` key in user_prefs, merged over these defaults by
// `resolveCareer`. Everything else stays a fixed default. Per-run choices (tailoring strength) are passed per call.

import { DEFAULT_RULES, migrateStages, normaliseRules, normaliseStates, type RuleDef, type StateDef } from "./apply/statedefs.ts";
export type { RuleDef, StateDef, StepDef, StateGroup } from "./apply/statedefs.ts";
import { DEFAULT_PLACES, PLACES, type PlaceId } from "./find/search.ts";
import { DEFAULT_TITLES, LEVELS, type Level, type TitleRules } from "./find/feeds.ts";

/** Discover (req8 features 3, 9, 10; req11): what you search for, where, and the companies you follow. */
export interface FindPrefs {
  roles: string[];            // empty = picked from your experience (defaultRoles)
  places: PlaceId[];
  years?: number;             // experience for search filters; unset = worked out from My details
  days: 1 | 7 | 30;           // how fresh postings should be
  easyApply: boolean;         // LinkedIn: only Easy Apply
  follow: string[];           // favourites (content/career/sources.ts ids), in priority order: their jobs come first in Recommended and in today's jobs
  off: string[];              // companies whose jobs you don't want; every other one is on
  levels: Level[];            // Discover: only these levels; empty = all
  cities: PlaceId[];          // Discover: only these places; empty = anywhere in India
  dailyPicks: number;
  titles: TitleRules;         // which posting titles count (feeds)
}

/** The most roles kept in Discover → Other sites. The page says so when you reach it. */
export const MAX_ROLES = 20;
/** Roles as kept: trimmed, no empty ones, no role twice (however it is capitalised). */
export const cleanRoles = (l: unknown[]): string[] => { const seen = new Set<string>(); return l.filter((r): r is string => typeof r === "string").map((r) => r.trim()).filter((r) => r && !seen.has(r.toLowerCase()) && !!seen.add(r.toLowerCase())).slice(0, MAX_ROLES); };

export type Region = "india" | "us" | "uk-eu" | "global";
export type ImportSource = "resume" | "linkedin-zip" | "linkedin-pdf" | "portfolio" | "github" | "paste";
export type ImportReview = "every" | "conflicts-and-new" | "accept-all";
export type ConflictPolicy = "ask" | "newest" | "existing";
export type DupMatch = "exact" | "normal" | "loose";
/** After an AI read, check every line of the document made it in: re-read what was missed, then keep the rest as Other details. */
export type ImportCheck = "recover" | "keep" | "off";
export type DateDisplay = "mon-yyyy" | "mm/yyyy" | "yyyy-mm";
export type SalaryUnit = "lpa" | "inr-year" | "usd-year" | "custom";
export type ApplyField = "notice" | "currentCtc" | "expectedCtc" | "workAuth" | "relocate" | "locations";
export type KeywordMethod = "wordlist" | "ai" | "both";
export type CompileEngine = "browser" | "server" | "auto";

export interface CareerConfig {
  // 12.1 whole area
  region: Region;
  storage: "synced" | "device";
  // 12.2 my details and import
  importSources: ImportSource[];
  importReview: ImportReview;
  conflict: ConflictPolicy;
  duplicateMatch: DupMatch;
  noKeySplit: "rules" | "wait";
  importCheck: ImportCheck;
  /** the user's own instructions, added to the AI read */
  importNotes: string;
  /** long documents are read in parts of about this many characters */
  importPartChars: number;
  github: { include: "pinned" | "all" | "starred"; minStars: number; forks: boolean; max: number };
  dateDisplay: DateDisplay;
  salaryUnit: SalaryUnit;
  applyFields: ApplyField[];
  sourceTags: boolean;
  // 12.3 keywords (Phase 3; per job in Apply since req7)
  keywordMethod: KeywordMethod;
  synonyms: boolean;
  mustHavePct: number;
  keywordsShown: number;
  evidence: "work" | "work+education" | "work+education+learning";
  // 12.4 resumes (Phase 2)
  compileEngine: CompileEngine;
  compileDelayMs: number;
  pageSize: "a4" | "letter";
  pageWarning: 1 | 2 | 0;
  versionIdleMin: number;
  freezeOnLog: "auto" | "ask";
  baseMerge: "ask" | "auto-non-clashing";
  pdfName: string;
  // 12.5 AI tailoring (Phase 3)
  tailoring: "light" | "medium" | "heavy";
  truthGuard: "strict" | "warn" | "off";
  costCheckUsd: number;
  // 12.6 online profiles (Phase 4)
  platforms: ("linkedin" | "naukri" | "github" | "portfolio")[];
  profileTone: "formal" | "friendly" | "concise";
  profileVoice: "first" | "third";
  headlineFormula: "role-specialty-proof" | "role-at-company" | "custom";
  // 12.7 apply and the log (Phase 4)
  profilePronoun: "they" | "she" | "he";
  bestVariant: "keywords" | "last-for-company" | "ask";
  copyFormat: "value" | "label-value";
  /** req8: the states a job moves through, and the time rules that move it or add steps (Career settings). */
  states: StateDef[];
  rules: RuleDef[];
  weeklyTarget: number;       // applications a week (the user confirmed 10 on 2026-12-13)
  weekStart: "mon" | "sun";
  applyDays: number[];        // days of the week you apply on, 0 is Sunday; the week's number is shared over them
  find: FindPrefs;
  prepOnInterview: "auto" | "ask" | "off";
  countdownDays: number;
  // 12.8 extension
  extRemember: "ask" | "never";
  // ATS checks (settings review #13): each rule on/off with its threshold
  ats: AtsRules;
}

export interface AtsRules {
  text: { on: boolean };
  email: { on: boolean };
  phone: { on: boolean };
  headings: { on: boolean };
  ligatures: { on: boolean };
  junk: { on: boolean };
  pages: { on: boolean; max: 1 | 2 };
  numbers: { on: boolean; pct: number };
  words: { on: boolean; min: number; max: number };
}
export type AtsRuleId = keyof AtsRules;

export const DEFAULT_ATS: AtsRules = {
  text: { on: true }, email: { on: true }, phone: { on: true }, headings: { on: true }, ligatures: { on: true }, junk: { on: true },
  pages: { on: true, max: 1 }, numbers: { on: true, pct: 50 }, words: { on: true, min: 250, max: 900 },
};

/** The approved user settings (settings review §A, career rows). Stored as the `career` pref; every field optional. */
export interface CareerPrefs {
  region?: Region;
  importReview?: ImportReview;
  duplicateMatch?: DupMatch;
  conflict?: ConflictPolicy;
  importCheck?: ImportCheck;
  importNotes?: string;
  truthGuard?: CareerConfig["truthGuard"];
  profileTone?: CareerConfig["profileTone"];
  profileVoice?: CareerConfig["profileVoice"];
  profilePronoun?: CareerConfig["profilePronoun"];
  pdfName?: string;
  /** Before req8: four fixed stages with the user's labels and colours. Read once into `states`. */
  stages?: { id: string; label: string; color: string }[];
  states?: StateDef[];
  rules?: RuleDef[];
  weeklyTarget?: number;
  weekStart?: "mon" | "sun";
  applyDays?: number[];
  find?: Partial<FindPrefs>;
  extRemember?: CareerConfig["extRemember"];
  ats?: Partial<{ [K in AtsRuleId]: Partial<AtsRules[K]> }>;
}


const REGION: Record<Region, Pick<CareerConfig, "salaryUnit" | "pageSize" | "applyFields">> = {
  india: { salaryUnit: "lpa", pageSize: "a4", applyFields: ["notice", "currentCtc", "expectedCtc", "workAuth", "relocate", "locations"] },
  us: { salaryUnit: "usd-year", pageSize: "letter", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
  "uk-eu": { salaryUnit: "custom", pageSize: "a4", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
  global: { salaryUnit: "custom", pageSize: "a4", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
};

export function defaultsFor(region: Region = "india"): CareerConfig {
  return {
    region,
    storage: "synced",
    importSources: ["resume", "linkedin-zip", "linkedin-pdf", "portfolio", "github", "paste"],
    importReview: "every",
    conflict: "ask",
    duplicateMatch: "normal",
    noKeySplit: "rules",
    importCheck: "recover",
    importNotes: "",
    importPartChars: 8000,
    github: { include: "starred", minStars: 1, forks: false, max: 30 },
    dateDisplay: "mon-yyyy",
    sourceTags: true,
    keywordMethod: "both",
    synonyms: true,
    mustHavePct: 50,
    keywordsShown: 40,
    evidence: "work+education+learning",
    compileEngine: "browser", // Typst in the browser (docs/design/job-hunt/pdf-engines.md)
    compileDelayMs: 300, // Typst recompiles in milliseconds, so a short pause is enough
    pageWarning: 1,
    versionIdleMin: 5,
    freezeOnLog: "auto",
    baseMerge: "ask",
    pdfName: "{name}_Resume_{company}",
    tailoring: "medium",
    truthGuard: "warn",
    costCheckUsd: 0.05,
    profileTone: "friendly",
    profileVoice: "first",
    headlineFormula: "role-specialty-proof",
    profilePronoun: "they",
    bestVariant: "keywords",
    copyFormat: "value",
    states: migrateStages(undefined),
    rules: structuredClone(DEFAULT_RULES),
    weeklyTarget: 10,
    applyDays: [1, 2, 3, 4, 5, 6],
    weekStart: "mon",
    find: { roles: [], places: [...DEFAULT_PLACES], days: 7, easyApply: false, follow: [], off: [], levels: [], cities: [], dailyPicks: 3, titles: structuredClone(DEFAULT_TITLES) },
    prepOnInterview: "ask",
    countdownDays: 7,
    extRemember: "ask",
    ats: DEFAULT_ATS,
    ...REGION[region],
    // Naukri is an Indian job site: only India shows it
    platforms: region === "india" ? ["linkedin", "naukri", "github", "portfolio"] : ["linkedin", "github", "portfolio"],
  };
}

/** Merged ATS rules: defaults with the user's per-rule changes on top (unknown or bad values fall back). */
export function resolveAts(p?: CareerPrefs["ats"]): AtsRules {
  const out = structuredClone(DEFAULT_ATS) as AtsRules;
  if (!p) return out;
  for (const k of Object.keys(out) as AtsRuleId[]) Object.assign(out[k], p[k] ?? {});
  if (out.pages.max !== 1 && out.pages.max !== 2) out.pages.max = 1;
  out.numbers.pct = clamp(out.numbers.pct, 0, 100, DEFAULT_ATS.numbers.pct);
  out.words.min = clamp(out.words.min, 0, 5000, DEFAULT_ATS.words.min);
  out.words.max = clamp(out.words.max, out.words.min, 10000, DEFAULT_ATS.words.max);
  return out;
}
const clamp = (n: unknown, lo: number, hi: number, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d);

/** defaults (for the chosen region) ← the user's `career` prefs. */
export function resolveCareer(p?: CareerPrefs): CareerConfig {
  const c = defaultsFor(p?.region ?? "india");
  if (!p) return c;
  if (p.importReview) c.importReview = p.importReview;
  if (p.duplicateMatch === "exact" || p.duplicateMatch === "normal" || p.duplicateMatch === "loose") c.duplicateMatch = p.duplicateMatch;
  if (p.conflict === "ask" || p.conflict === "newest" || p.conflict === "existing") c.conflict = p.conflict;
  if (p.importCheck === "recover" || p.importCheck === "keep" || p.importCheck === "off") c.importCheck = p.importCheck;
  if (typeof p.importNotes === "string") c.importNotes = p.importNotes.slice(0, 2000);
  if (p.truthGuard) c.truthGuard = p.truthGuard;
  if (p.profileTone) c.profileTone = p.profileTone;
  if (p.profileVoice) c.profileVoice = p.profileVoice;
  if (p.profilePronoun) c.profilePronoun = p.profilePronoun;
  if (p.pdfName?.trim()) c.pdfName = p.pdfName.trim();
  // states: the user's own list, else their old stages read into the defaults (labels and colours kept)
  c.states = p.states?.length ? normaliseStates(p.states) : migrateStages(p.stages?.filter((s) => s && s.id));
  c.rules = normaliseRules(p.rules, c.states);
  if (Array.isArray(p.applyDays)) c.applyDays = [...new Set(p.applyDays.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6))].sort();
  if (typeof p.weeklyTarget === "number" && Number.isFinite(p.weeklyTarget)) c.weeklyTarget = Math.max(0, Math.min(100, Math.round(p.weeklyTarget)));
  if (p.weekStart === "sun" || p.weekStart === "mon") c.weekStart = p.weekStart;
  if (p.find) {
    const f = p.find, ids = new Set(PLACES.map((x) => x.id));
    if (Array.isArray(f.roles)) c.find.roles = cleanRoles(f.roles);
    if (Array.isArray(f.places)) c.find.places = f.places.filter((x) => ids.has(x));
    if (typeof f.years === "number" && Number.isFinite(f.years)) c.find.years = Math.max(0, Math.min(40, f.years));
    if (f.days === 1 || f.days === 7 || f.days === 30) c.find.days = f.days;
    if (typeof f.easyApply === "boolean") c.find.easyApply = f.easyApply;
    if (Array.isArray(f.follow)) c.find.follow = [...new Set(f.follow.filter((x) => typeof x === "string"))];
    if (Array.isArray(f.off)) c.find.off = [...new Set(f.off.filter((x) => typeof x === "string"))];
    if (Array.isArray(f.levels)) c.find.levels = LEVELS.map((l) => l.id).filter((x) => f.levels!.includes(x));
    if (Array.isArray(f.cities)) c.find.cities = f.cities.filter((x) => ids.has(x));
    if (typeof f.dailyPicks === "number") c.find.dailyPicks = Math.max(1, Math.min(10, Math.round(f.dailyPicks)));
    if (f.titles && Array.isArray(f.titles.include) && Array.isArray(f.titles.exclude)) c.find.titles = { include: f.titles.include.filter(Boolean), exclude: f.titles.exclude.filter(Boolean) };
  }
  if (p.extRemember) c.extRemember = p.extRemember;
  c.ats = resolveAts(p.ats);
  c.pageWarning = c.ats.pages.on ? c.ats.pages.max : 0;
  return c;
}

// The store registers where the user's prefs come from (lib/store.ts), so this module stays free of React and the store.
let source: () => CareerPrefs | undefined = () => undefined;
export const bindCareerPrefs = (f: () => CareerPrefs | undefined) => { source = f; };

/** The config the app uses: defaults ← the user's `career` prefs. Per-run choices are passed per call. */
export function careerConfig(): CareerConfig {
  return resolveCareer(source());
}

/** Fill a PDF file-name pattern. Unknown tokens are kept as typed; the result is a safe file name ending in .pdf. */
export function pdfFileName(pattern: string, v: { name?: string; company?: string; role?: string; variant?: string; date?: string }): string {
  const raw = pattern
    .replace(/\{name\}/g, v.name || "Resume").replace(/\{company\}/g, v.company ?? "").replace(/\{role\}/g, v.role ?? "")
    .replace(/\{date\}/g, v.date ?? new Date().toISOString().slice(0, 10)).replace(/\{variant\}/g, v.variant ?? "");
  return `${raw.replace(/[^\w\-. ]+/g, "").replace(/\s+/g, "_").replace(/_+/g, "_").replace(/^[_.-]+|[_.-]+$/g, "") || "Resume"}.pdf`;
}

export const REGION_LABEL: Record<Region, string> = { india: "India", us: "United States", "uk-eu": "UK / Europe", global: "Global" };
export const STAGE_COLORS = ["var(--color-hld)", "var(--color-warn)", "var(--color-ok)", "var(--color-faint)", "var(--color-dsa)", "var(--color-lld)", "var(--color-craft)", "var(--color-ai)", "var(--color-bad)"];

export const SALARY_LABEL: Record<SalaryUnit, string> = { lpa: "LPA", "inr-year": "₹ / year", "usd-year": "$ / year", custom: "" };
