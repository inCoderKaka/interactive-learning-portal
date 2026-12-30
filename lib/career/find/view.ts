"use client";
// How you look at the open jobs: the order, and the filters that aren't part of your settings (level, city and company are:
// lib/career/config.ts). Discover and the whole list share it. Kept in this browser, except "Show only", which would
// leave an empty page the next day.
import { useEffect, useMemo } from "react";
import { create } from "zustand";
import { dayOf } from "../apply/states";
import { useCareerConfig } from "../useConfig";
import { filtering, MATCH, POSTED, sorted, sortFor, SORTS, wanted, type Ctx, type Only, type Sort, type Wants } from "./list";
import { setFind, useHaves, useOpenJobs, useYears } from "./open";

const KEY = "ascent:career:list";
interface View { sort: Sort; posted: number; match: number; only: Only[] }
const useView = create<View>(() => ({ sort: "fit", posted: 0, match: 0, only: [] }));
let read = false;
function load() {
  if (read) return; read = true;
  try { const v = JSON.parse(localStorage.getItem(KEY) ?? "{}") as Partial<View>, p: Partial<View> = {}; if (SORTS.some((s) => s.id === v.sort)) p.sort = v.sort; if (POSTED.some((x) => x.id === v.posted)) p.posted = v.posted; if (MATCH.some((x) => x.id === v.match)) p.match = v.match; useView.setState(p); } catch { /* unreadable or blocked: start with everything */ }
}
export function setView(p: Partial<View>) { useView.setState(p); const { sort, posted, match } = useView.getState(); try { localStorage.setItem(KEY, JSON.stringify({ sort, posted, match })); } catch { /* storage full or blocked: it holds for this visit */ } }
export function clearFilters() { setFind({ levels: [], cities: [] }); setView({ posted: 0, match: 0, only: [] }); }

/** the open jobs as you asked to see them */
export function useJobList(last: number) {
  const { all, ready, first } = useOpenJobs(), { sort, posted, match, only } = useView(), { levels, cities } = useCareerConfig().find, years = useYears(), fits = !!useHaves().from, today = dayOf(Date.now());
  useEffect(load, []);
  const wants = useMemo<Wants>(() => ({ levels, cities, posted, match, only }), [levels, cities, posted, match, only]), ctx = useMemo<Ctx>(() => ({ today, years, last, fits }), [today, years, last, fits]), by = sortFor(sort, fits);
  const items = useMemo(() => sorted(all.filter((i) => wanted(i, wants, ctx)), by, ctx), [all, wants, ctx, by]);
  return { all, items, ready, first, wants, ctx, sort: by, filtered: filtering(wants, ctx) };
}
