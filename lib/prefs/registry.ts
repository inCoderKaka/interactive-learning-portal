// Every user preference, one entry per `Settings` key. Each entry is one row of the `user_prefs` table.
//
// Adding a setting: add the field to `Settings` (lib/types.ts), its default to `defaultSettings()` if it has one, and
//   an entry here with `v: 1`. The `satisfies` below fails the build until the key is registered. No migration needed.
// Changing an existing option's shape: bump its `v` and add `migrate(value, from)` that lifts older stored values.
//   Older clients skip rows newer than they understand instead of misreading them.
import type { Settings } from "../types";
import { upgradeGeminiModel } from "../models";
import type { PrefSpec } from "./sync";

const plain: PrefSpec = { v: 1 };
const str = (v: unknown) => (typeof v === "string" ? v : undefined);

export const PREFS = {
  // you and your plan
  name: plain,
  weeks: plain,
  hoursPerDay: plain,
  weekendHours: plain,
  startDate: plain,
  daysPerWeek: plain,
  aim: plain,
  planSeen: plain,
  trail: plain,
  areas: plain,
  companies: plain,
  lang: plain,
  // AI
  provider: plain,
  geminiModel: { v: 1, normalize: (v) => (str(v) ? upgradeGeminiModel(str(v)!) : undefined) },
  claudeModel: plain,
  openaiModel: plain,
  localModel: plain,
  localUrl: plain,
  ai: plain,
  chat: plain,
  // study
  focusMin: plain,
  breakMin: plain,
  blind: plain,
  visuals: plain,
  glossary: plain,
  reader: plain,
  play: plain,
  // interviews, notes, layout
  mockBookings: plain,
  mockPresets: plain,
  importConfig: plain,
  ui: plain,
  // career and profile (settings review, 2026-12-12)
  career: plain,
  profile: plain,
} satisfies Record<keyof Settings, PrefSpec>;

export type PrefKey = keyof typeof PREFS;
