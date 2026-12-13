"use client";
// Keyword targets (req5 C12): a role or team you aim at, built from JDs you paste (later also clipped by the extension).
// The keyword bank is computed from the JDs each time (so better extraction improves old targets), plus your edits.

import { createSynced } from "../synced";
import { newId } from "../types";
import type { Importance, Keyword } from "./extract";

export interface Jd { id: string; title: string; company: string; text: string; at: number }
export interface Target {
  id: string;
  name: string;
  jds: Jd[];
  /** keywords the AI found (your key), merged with the free list */
  ai?: Keyword[];
  added: Keyword[];           // keywords you added yourself
  removed: string[];          // terms you removed
  importance: Record<string, Importance>; // your overrides
  created: number;
  updated: number;
  deleted?: number;
}

export const useTargets = createSynced<Target>({ db: "ascent-keywords", store: "targets", stores: ["targets"], table: "keyword_targets", toRow: () => ({}) });

export function newTarget(name: string): Target {
  const now = Date.now();
  const t: Target = { id: newId(), name, jds: [], added: [], removed: [], importance: {}, created: now, updated: now };
  useTargets.getState().write([t]);
  return t;
}

export const saveTarget = (t: Target) => useTargets.getState().write([{ ...t, updated: Date.now() }]);
