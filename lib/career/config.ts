// Career defaults (docs/design/job-hunt/plan.md §12). Every option the plan lists as "could be a setting" lives here, so
// code reads `careerConfig()` instead of hard-coding a choice. None of these is a user setting yet: the user approves
// which ones become settings later. Turning one on = a `career` key in user_prefs merged over these defaults, plus
// (for the rows marked "per resume" in §12) a per-document override. Nothing else should change.

export type Region = "india" | "us" | "uk-eu" | "global";
export type ImportSource = "resume" | "linkedin-zip" | "linkedin-pdf" | "portfolio" | "github" | "paste";
export type ImportReview = "every" | "conflicts-and-new" | "accept-all";
export type ConflictPolicy = "ask" | "newest" | "existing";
export type DupMatch = "exact" | "normal" | "loose";
export type DateDisplay = "mon-yyyy" | "mm/yyyy" | "yyyy-mm";
export type SalaryUnit = "lpa" | "inr-year" | "usd-year" | "custom";
export type ApplyField = "notice" | "currentCtc" | "expectedCtc" | "workAuth" | "relocate" | "locations";
export type KeywordMethod = "wordlist" | "ai" | "both";
export type CompileEngine = "browser" | "server" | "auto";

export interface CareerConfig {
  // 12.1 whole area
  region: Region;
  visibleTabs: CareerTab[];
  checklist: boolean;
  storage: "synced" | "device";
  // 12.2 my details and import
  importSources: ImportSource[];
  importReview: ImportReview;
  conflict: ConflictPolicy;
  duplicateMatch: DupMatch;
  noKeySplit: "rules" | "wait";
  github: { include: "pinned" | "all" | "starred"; minStars: number; forks: boolean; max: number };
  dateDisplay: DateDisplay;
  salaryUnit: SalaryUnit;
  applyFields: ApplyField[];
  sourceTags: boolean;
  // 12.3 keywords (Phase 3)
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
  bestVariant: "keywords" | "last-for-company" | "ask";
  copyFormat: "value" | "label-value";
  stages: { id: string; label: string; color: string }[];
  prepOnInterview: "auto" | "ask" | "off";
  countdownDays: number;
}

export type CareerTab = "details" | "keywords" | "resumes" | "profiles" | "apply";

const REGION: Record<Region, Pick<CareerConfig, "salaryUnit" | "pageSize" | "applyFields">> = {
  india: { salaryUnit: "lpa", pageSize: "a4", applyFields: ["notice", "currentCtc", "expectedCtc", "workAuth", "relocate", "locations"] },
  us: { salaryUnit: "usd-year", pageSize: "letter", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
  "uk-eu": { salaryUnit: "custom", pageSize: "a4", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
  global: { salaryUnit: "custom", pageSize: "a4", applyFields: ["notice", "expectedCtc", "workAuth", "relocate", "locations"] },
};

export function defaultsFor(region: Region = "india"): CareerConfig {
  return {
    region,
    visibleTabs: ["details", "keywords", "resumes", "profiles", "apply"],
    checklist: true,
    storage: "synced",
    importSources: ["resume", "linkedin-zip", "linkedin-pdf", "portfolio", "github", "paste"],
    importReview: "every",
    conflict: "ask",
    duplicateMatch: "normal",
    noKeySplit: "rules",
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
    platforms: ["linkedin", "naukri", "github", "portfolio"],
    profileTone: "friendly",
    profileVoice: "first",
    headlineFormula: "role-specialty-proof",
    bestVariant: "keywords",
    copyFormat: "value",
    stages: [
      { id: "applied", label: "Applied", color: "var(--color-hld)" },
      { id: "interview", label: "Interview", color: "var(--color-warn)" },
      { id: "offer", label: "Offer", color: "var(--color-ok)" },
      { id: "closed", label: "Closed", color: "var(--color-faint)" },
    ],
    prepOnInterview: "ask",
    countdownDays: 7,
    ...REGION[region],
  };
}

/** The config the app uses. Today: the defaults. Later: defaults ← user's `career` prefs ← per-document overrides. */
export function careerConfig(): CareerConfig {
  return defaultsFor("india");
}

export const SALARY_LABEL: Record<SalaryUnit, string> = { lpa: "LPA", "inr-year": "₹ / year", "usd-year": "$ / year", custom: "" };
