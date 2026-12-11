// Profile settings (docs/design/settings-review.md §A rows 8–12; profile plan §3.4.3, §3.5). Stored as the `profile`
// pref in user_prefs and shown on Profile → Privacy. Pure: the store binds where the prefs come from.

/** When a mistake counts as "common" (plan §3.5). Changing it only re-sorts lists: the evidence stays. */
export interface MistakeRule {
  times: number;       // at least this many occurrences (after fading)…
  days: number;        // …on at least this many different days…
  questions: number;   // …on at least this many different questions…
  windowDays: number;  // …within this many days
  fadeDays: number;    // "fading": nothing for this many days (with later clean chances)
  fixedChances: number; // "fixed": this many correct chances, on 2+ days, after fading
  halfLifeDays: number; // counts halve over this many days
}
export type MistakePreset = "strict" | "medium" | "loose" | "custom";

export const MISTAKE_PRESETS: Record<Exclude<MistakePreset, "custom">, MistakeRule> = {
  strict: { times: 4, days: 3, questions: 3, windowDays: 45, fadeDays: 21, fixedChances: 3, halfLifeDays: 30 },
  medium: { times: 3, days: 2, questions: 2, windowDays: 60, fadeDays: 21, fixedChances: 3, halfLifeDays: 30 },
  loose: { times: 2, days: 2, questions: 1, windowDays: 90, fadeDays: 21, fixedChances: 3, halfLifeDays: 30 },
};

export type HistoryKept = "forever" | "2y" | "1y";

export interface ProfilePrefs {
  mistakePreset?: MistakePreset;
  mistakeCustom?: Partial<MistakeRule>;
  aiSummary?: boolean;   // a short summary of you is added to AI prompts (off by default)
  usage?: boolean;       // record how you use Ascent, as daily totals (on by default)
  sensitive?: boolean;   // wellbeing-type insights (off by default)
  historyKept?: HistoryKept;
}

export interface ProfileConfig {
  mistakePreset: MistakePreset;
  mistakeRule: MistakeRule;
  aiSummary: boolean;
  usage: boolean;
  sensitive: boolean;
  historyKept: HistoryKept;
}

const int = (n: unknown, lo: number, hi: number, d: number) => (typeof n === "number" && Number.isFinite(n) ? Math.min(hi, Math.max(lo, Math.round(n))) : d);

export function resolveMistakeRule(preset: MistakePreset = "medium", custom?: Partial<MistakeRule>): MistakeRule {
  if (preset !== "custom") return { ...MISTAKE_PRESETS[preset] };
  const m = MISTAKE_PRESETS.medium, c = custom ?? {};
  return {
    times: int(c.times, 1, 50, m.times), days: int(c.days, 1, 30, m.days), questions: int(c.questions, 1, 30, m.questions),
    windowDays: int(c.windowDays, 7, 365, m.windowDays), fadeDays: int(c.fadeDays, 3, 180, m.fadeDays),
    fixedChances: int(c.fixedChances, 1, 20, m.fixedChances), halfLifeDays: int(c.halfLifeDays, 3, 365, m.halfLifeDays),
  };
}

export function resolveProfile(p?: ProfilePrefs): ProfileConfig {
  const preset = p?.mistakePreset ?? "medium";
  return {
    mistakePreset: preset,
    mistakeRule: resolveMistakeRule(preset, p?.mistakeCustom),
    aiSummary: p?.aiSummary ?? false,
    usage: p?.usage ?? true,
    sensitive: p?.sensitive ?? false,
    historyKept: p?.historyKept ?? "forever",
  };
}

/** Raw evidence older than this (ms) is folded into totals; null = keep for ever. */
export const historyLimitMs = (h: HistoryKept): number | null => (h === "forever" ? null : (h === "2y" ? 730 : 365) * 86_400_000);

let source: () => ProfilePrefs | undefined = () => undefined;
export const bindProfilePrefs = (f: () => ProfilePrefs | undefined) => { source = f; };
export const profileConfig = (): ProfileConfig => resolveProfile(source());
