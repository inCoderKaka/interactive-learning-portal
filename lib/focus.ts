"use client";
/**
 * Company focus (req4): the learner picks the companies they prepare for; everything specific to other companies
 * drops out of the tree, roadmap, plan totals, play, mocks and company question lists.
 *
 *   settings.companies undefined → every company is in focus (the default)
 *   settings.companies [...ids]  → only these
 *
 * A Craft page belongs to companies when it is a company chapter's page (Google, Amazon…) or a page the registry names
 * as a company's guide, questions or experiences page. Pages covering a group (e.g. Broadcom, VMware, CrowdStrike and
 * Cisco) stay while any of the group is in focus. General pages, and passing mentions inside them, always stay.
 * Lesson lines that start with a `{co:a,b}` marker (the cross-company trends page) are dropped when none of a, b is in
 * focus. A question asked only at companies out of focus stays as ordinary practice, without company tags.
 */
import { useMemo } from "react";
import { useStore } from "./store";
import { TOPICS, subsOf } from "@/content";
import { COMPANY_LIST } from "@/content/companies/registry";

/** Craft chapters that belong to one company (every page in them is that company's). */
const OWN_CHAPTER = new Map<string, string>();
for (const c of COMPANY_LIST) if (c.xpage) OWN_CHAPTER.set(c.chapter, c.id);

/** page or chapter id → the companies it belongs to. */
export const PAGE_COS: Map<string, string[]> = (() => {
  const m = new Map<string, Set<string>>();
  const add = (p: string, co: string) => m.set(p, (m.get(p) ?? new Set()).add(co));
  for (const c of COMPANY_LIST) for (const p of [c.guide, c.qpage, c.xpage]) if (p) add(p, c.id);
  for (const [ch, co] of OWN_CHAPTER) { add(ch, co); for (const s of subsOf(ch)) add(s.id, co); }
  // a group chapter's general pages (e.g. trading-loops) and the chapter itself belong to all of its companies
  const groups = new Set(COMPANY_LIST.filter((c) => !c.xpage).map((c) => c.chapter));
  for (const ch of groups) {
    const cos = COMPANY_LIST.filter((c) => c.chapter === ch).map((c) => c.id);
    for (const co of cos) add(ch, co);
    for (const s of subsOf(ch)) if (!m.has(s.id)) for (const co of cos) add(s.id, co);
  }
  return new Map([...m].map(([k, v]) => [k, [...v]]));
})();

/** The companies in focus, or null when all are. */
export type Focus = Set<string> | null;
export const focusOf = (companies?: string[]): Focus => (companies ? new Set(companies) : null);
export const inFocus = (co: string, f: Focus) => !f || f.has(co);
/** Keep only the companies in focus. */
export const focusCos = <T extends string | { co: string }>(xs: T[], f: Focus): T[] => (f ? xs.filter((x) => f.has(typeof x === "string" ? x : x.co)) : xs);

/** Whether a page or chapter is hidden: it belongs to companies and none of them is in focus. */
export function pageHidden(id: string, f: Focus): boolean {
  if (!f) return false;
  const cos = PAGE_COS.get(id);
  return !!cos && !cos.some((c) => f.has(c));
}

/** Every hidden page and chapter id, for filtering lists. */
export function hiddenPages(f: Focus): Set<string> {
  const out = new Set<string>();
  if (!f) return out;
  for (const id of PAGE_COS.keys()) if (pageHidden(id, f)) out.add(id);
  // a chapter whose pages are all hidden goes too
  for (const t of TOPICS) { const s = subsOf(t.id); if (s.length && s.every((x) => out.has(x.id))) out.add(t.id); }
  return out;
}

/** Drop `{co:a,b}`-marked lines whose companies are all out of focus, and strip the markers from the rest. */
export function focusText(text: string, f: Focus): string {
  if (!text.includes("{co:")) return text;
  return text.split("\n").flatMap((line) => {
    const m = /^(\s*(?:[-*]\s+|\d+\.\s+)?)\{co:([a-z0-9,-]+)\}\s?/.exec(line);
    if (!m) return [line];
    return !f || m[2].split(",").some((c) => f.has(c)) ? [m[1] + line.slice(m[0].length)] : [];
  }).join("\n");
}

export function useFocus(): Focus {
  const companies = useStore((s) => s.settings.companies);
  return useMemo(() => focusOf(companies), [companies]);
}
export function useHidden(): Set<string> {
  const f = useFocus();
  return useMemo(() => hiddenPages(f), [f]);
}
