"use client";
// Which mountain you are on, and where on it.
import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { placeOf, type Place } from "@/lib/sitemap";
import { BASECAMP, whereIs, type Where } from "./places";
import { mountainOf } from "./scene";
import { useLandscape } from "./store";

/** the page's own mountain; pages that belong to neither keep the last one */
export function usePlace(path: string): Place {
  const own = placeOf(path), kept = useLandscape((s) => s.place), set = useLandscape((s) => s.set);
  useEffect(() => { if (own) { set({ place: own }); sessionStorage.setItem("ascent:place", own); } else if (sessionStorage.getItem("ascent:place") === "career") set({ place: "career" }); }, [own, set]);
  return own ?? kept;
}
interface Here extends Where { href: string }
const KEY = (p: Place) => `ascent:here:${p}`;
/** the last place you stood on a mountain, for its Journey page */
export function lastHere(p: Place): Here | null { try { return JSON.parse(localStorage.getItem(KEY(p)) ?? "null") as Here | null; } catch { return null; } }

/** the red dot on the map in the menu: the flag this page marked as its own, else the page's fixed place, else (on Home and the Journey pages) where you last were */
export function useHere(place: Place): Where | null {
  const path = usePathname(), flags = useLandscape((s) => s.flags), [last, setLast] = useState<Here | null>(null);
  useEffect(() => setLast(lastHere(place)), [place, path]);
  const at = useMemo<Where | null>(() => { const f = flags?.find((x) => x.here && mountainOf(x.trail) === place); /* for a moment after crossing over, the flags are still the other mountain's */ return f ? { name: f.label, trail: f.trail, t: f.t, at: f.at } : whereIs(path, place); }, [flags, path, place]);
  const hut = BASECAMP[place].some((b) => b.href === path);
  useEffect(() => { if (at && !hut && placeOf(path) === place && !/^\/(learn|career\/journey|(learn|career)\/today)$/.test(path)) localStorage.setItem(KEY(place), JSON.stringify({ ...at, href: path + location.search })); }, [at, hut, path, place]);
  return at ?? last ?? { name: "At the foot", trail: place === "learn" ? "dsa" : "details", t: 0 }; // before the first step
}
