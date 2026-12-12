"use client";
// Usage & habits (req6 plan §3.4.4, U19): daily totals only, never a click stream, and only while Settings → Usage
// insights is on. One row per day per device (table profile_days), so two devices never overwrite each other.
//   feat      minutes and opens per feature (Learn, Review, Play, Mock, Notes, Career…)
//   hours     active minutes in each hour of the day (0–23, local time)
//   device    minutes on phone vs desktop
//   glossary  hover-definition lookups per term (part of the confusion map)
//   dropoffs  lesson pages left before the end (page, how far, seconds)
import { createSynced } from "@/lib/career/synced";
import { profileConfig } from "./config";

export type Feature = "today" | "learn" | "review" | "play" | "mock" | "notes" | "career" | "roadmap" | "progress" | "profile" | "settings" | "other";
export interface UsageDay {
  id: string;            // YYYY-MM-DD:device
  day: string;
  updated: number;
  feat: Partial<Record<Feature, { min: number; opens: number }>>;
  hours: number[];
  device: { phone: number; desktop: number };
  glossary: Record<string, number>;
  dropoffs: { page: string; depth: number; sec: number }[];
  mood?: number;         // optional 1–5 check-in (only offered while Sensitive insights is on)
}

export const useDays = createSynced<UsageDay>({ db: "ascent-usage", store: "days", stores: ["days"], table: "profile_days", toRow: (d) => ({ day: d.day }) });

export function featureOf(path: string): Feature {
  const seg = path.split("/")[1] ?? "";
  if (!seg) return "today";
  if (["learn", "problem", "design"].includes(seg)) return "learn";
  if (["mock", "interviews"].includes(seg)) return "mock";
  if (["review", "play", "notes", "career", "roadmap", "progress", "profile", "settings"].includes(seg)) return seg as Feature;
  return "other";
}

const DEVICE_KEY = "ascent:device-id";
const deviceId = () => {
  try { let d = localStorage.getItem(DEVICE_KEY); if (!d) { d = Math.random().toString(36).slice(2, 8); localStorage.setItem(DEVICE_KEY, d); } return d; } catch { return "x"; }
};
const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
const empty = (day: string): UsageDay => ({ id: `${day}:${deviceId()}`, day, updated: Date.now(), feat: {}, hours: Array(24).fill(0), device: { phone: 0, desktop: 0 }, glossary: {}, dropoffs: [] });

let pending: UsageDay | null = null;
let flushTimer: ReturnType<typeof setTimeout> | undefined;
function edit(f: (d: UsageDay) => void, force = false) {
  if (typeof window === "undefined" || (!force && !profileConfig().usage)) return;
  const day = today();
  if (!pending || pending.day !== day) {
    if (pending) flush();
    const stored = useDays.getState().rows[`${day}:${deviceId()}`];
    pending = stored ? structuredClone(stored) : empty(day);
  }
  f(pending);
  pending.updated = Date.now();
  clearTimeout(flushTimer);
  flushTimer = setTimeout(flush, 10_000);
}
export function flush() {
  clearTimeout(flushTimer);
  if (pending) useDays.getState().write([structuredClone(pending)]);
}

export const noteOpen = (f: Feature) => edit((d) => { const x = d.feat[f] ?? { min: 0, opens: 0 }; x.opens++; d.feat[f] = x; });
export const noteMinutes = (f: Feature, min: number, phone: boolean) => edit((d) => {
  const x = d.feat[f] ?? { min: 0, opens: 0 }; x.min = Math.round((x.min + min) * 100) / 100; d.feat[f] = x;
  d.hours[new Date().getHours()] = Math.round((d.hours[new Date().getHours()] + min) * 100) / 100;
  d.device[phone ? "phone" : "desktop"] = Math.round((d.device[phone ? "phone" : "desktop"] + min) * 100) / 100;
});
export const noteGlossary = (term: string) => edit((d) => { d.glossary[term] = (d.glossary[term] ?? 0) + 1; });
export const noteDropoff = (page: string, depth: number, sec: number) => edit((d) => { d.dropoffs = [...d.dropoffs.filter((x) => x.page !== page), { page, depth: Math.round(depth * 100) / 100, sec: Math.round(sec) }].slice(-30); });

/** Delete every usage row (here and in the cloud): used when Usage insights is switched off and you choose to delete. */
export async function wipeUsage() { pending = null; await useDays.getState().remove(Object.keys(useDays.getState().rows)); }

/** Optional mood / confidence check-in (Sensitive insights only). Stored in today's row; never sent to AI. */
export const noteMood = (mood: number) => { edit((d) => { d.mood = Math.max(1, Math.min(5, Math.round(mood))); }, true); flush(); };
