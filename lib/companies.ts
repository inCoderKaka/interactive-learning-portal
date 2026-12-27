"use client";
/**
 * Company question banks (session 11). The curated lists (content/companies/questions.ts) are small and static; the
 * LeetCode company-tag lists (content/companies/lc.json, ~100 KB) load on demand the first time a page needs them.
 */
import { useEffect, useState } from "react";
import { DESIGNS, designById, problemById } from "@/content";
import { COMPANY_LIST, companyById } from "@/content/companies/registry";
import { CO_QS, type CoQ } from "@/content/companies/questions";
import { homePage } from "./interviews";
import type { DesignHead } from "@/content/designs/head";
import type { Problem } from "./types";

/** [LeetCode number, recency bucket (0 = last 30 days, 1 = 3 months, 2 = 6 months, 3 = older), frequency 0–100]. */
export type LcRow = [lc: number, bucket: 0 | 1 | 2 | 3, freq: number];
export interface LcData { snapshot: string; co: Record<string, LcRow[]>; t: Record<string, [slug: string, title: string, diff: "E" | "M" | "H"]> }
export const BUCKETS = ["Last 30 days", "Last 3 months", "Last 6 months", "Older"] as const;
export const BUCKET_COLOR = ["var(--color-bad)", "var(--color-warn)", "var(--color-accent)", "var(--color-faint, #8a8fa3)"] as const;

let cache: LcData | null = null;
let pending: Promise<LcData> | null = null;
let index: Map<number, { co: string; bucket: number; freq: number }[]> | null = null;

export function loadLc(): Promise<LcData> {
  if (cache) return Promise.resolve(cache);
  pending ??= import("@/content/companies/lc.json").then((m) => (cache = (m.default ?? m) as unknown as LcData));
  return pending;
}

/** The LeetCode company-tag data, or null while it loads. */
export function useLc(): LcData | null {
  const [d, setD] = useState<LcData | null>(cache);
  useEffect(() => { if (!d) loadLc().then(setD); }, [d]);
  return d;
}

/** Companies whose LeetCode tags include a problem, most recent first. */
export function lcCompanies(d: LcData, lc: number) {
  if (!index) {
    index = new Map();
    for (const [co, rows] of Object.entries(d.co)) for (const [n, bucket, freq] of rows) index.set(n, [...(index.get(n) ?? []), { co, bucket, freq }]);
    for (const v of index.values()) v.sort((a, b) => a.bucket - b.bucket || b.freq - a.freq);
  }
  return index.get(lc) ?? [];
}

/** A LeetCode problem as a link target: the portal page when there is one, else LeetCode itself. */
export function lcTarget(d: LcData | null, lc: number): { title: string; diff: "E" | "M" | "H"; href: string; external: boolean; id?: string } | null {
  const p = problemById.get(`p-${lc}`);
  if (p) return { title: p.title, diff: p.diff, href: `/problem/${p.id}`, external: false, id: p.id };
  const t = d?.t[String(lc)];
  return t ? { title: t[1], diff: t[2], href: `https://leetcode.com/problems/${t[0]}/`, external: true } : null;
}

/** Curated entries that point at a reference (design id, "lc<n>" or "c-<id>"), with their company. */
export function reportsOf(ref: string): { co: string; q: CoQ }[] {
  const out: { co: string; q: CoQ }[] = [];
  for (const [co, b] of Object.entries(CO_QS)) for (const l of [b.hld, b.lld, b.ai, b.code]) for (const q of l ?? []) if (q.ref === ref) out.push({ co, q });
  return out;
}
export const companiesOfRef = (ref: string) => [...new Set(reportsOf(ref).map((r) => r.co))];

/** The reference string a problem is listed under in the curated banks. */
export const refOfProblem = (p: Problem) => (p.company && !p.lc ? p.id : p.lc ? `lc${p.lc}` : p.id);
/** Resolve a curated coding ref to a problem. */
export function problemOfRef(ref: string): Problem | undefined {
  if (ref.startsWith("lc")) return problemById.get(`p-${ref.slice(2)}`);
  return problemById.get(ref);
}

/** Design questions whose practice home is a page and that companies ask (or that were written for companies). */
export function companyDesignsOn(page: string): DesignHead[] {
  return DESIGNS.filter((d) => homePage(d) === page && (d.extra || companiesOfRef(d.id).length > 0));
}

export const companyName = (id: string) => companyById.get(id)?.name ?? id;
export const companyHref = (id: string) => { const c = companyById.get(id); return c ? `/learn/${c.qpage}` : "/learn"; };
export { COMPANY_LIST, companyById, designById };
