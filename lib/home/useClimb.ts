"use client";
// How far up the climb you are, for pages that don't load the whole of Home.
import { useMemo } from "react";
import { counts } from "@/content";
import { REVIEW_SESSION, useItems, usePlan, useToday } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { campOf, climbOf, gainOf } from "./stats";

export function useClimb() {
  const items = useItems(), plan = usePlan(), today = useToday(), progress = useStore((s) => s.progress), areas = useStore((s) => s.settings.areas);
  return useMemo(() => { const climb = climbOf(items.filter((i) => areas[i.area] && counts(i)), progress, plan, today, REVIEW_SESSION); return { climb, climbed: climb.past[climb.past.length - 1].rev, done: climb.past[climb.past.length - 1].done, gain: gainOf(climb), camp: campOf(climb) }; }, [items, plan, today, progress, areas]);
}
