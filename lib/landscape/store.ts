"use client";
// What a page tells the landscape: the flags to plant and, if it wants, where to stand. Pages that say nothing get the
// view and the flags of their own place (components/landscape/Stage.tsx).
import { create } from "zustand";
import { useEffect } from "react";
import type { Place } from "@/lib/sitemap";
import type { Reached } from "./career";
import type { Ground, Landscape, TrailId } from "./scene";

export interface Flag { key: string; trail: TrailId; t: number; /** a place that isn't on a trail, as a map position; then trail and t only say what it belongs to */ at?: [number, number]; label: string; sub?: string; /** the place you are at: the red dot on the map in the menu goes here. On the mountain itself it looks like any other flag */ here?: boolean; state: "done" | "now" | "next" | "todo"; href?: string; onClick?: () => void; /** higher is labelled first when space is short */ pri?: number; pressed?: boolean; dotOnly?: boolean }
/** free: a map you can move around in (components/landscape/MountainMap.tsx); n changes to fly there again */
export type Scene = ({ kind: "auto" } | { kind: "whole"; from?: number } | { kind: "face"; trail: TrailId } | { kind: "trail"; trail: TrailId; t: number; span?: number }) & { free?: boolean; n?: number; /** a page that tells its story down the mountain (the landing page): scrolling moves nothing by itself, and flags may show the whole way down */ story?: boolean; /** the mountain to stand on, when it isn't the page's own */ on?: Place };
/** a page inside a section (one job) that brings its own title to the section's opening */
export interface Head { title: string; sub?: string }
interface S {
  L: Landscape | null; /** the mountains fetched so far, for the map in the menu */ grounds: Partial<Record<Place, Ground>>;
  /** which of the two you are in. Pages that belong to neither (settings, feedback) keep the last one */ place: Place;
  flags: Flag[] | null; scene: Scene | null; /** on one job's page: how far up the Jobs side that job is */ upTo: number | null; head: Head | null; /** camps reached on the career mountain */ reached: Reached | null; /** the flag or the row of the contents being pointed at: each lights the other */ hot: string | null;
  set: (p: Partial<Omit<S, "set">>) => void;
}
export const useLandscape = create<S>((set) => ({ L: null, grounds: {}, place: "learn", flags: null, scene: null, upTo: null, head: null, reached: null, hot: null, set: (p) => set(p) }));

/** plant this page's own flags (and pick its viewpoint) while it is open */
export function useStage(flags: Flag[] | null, scene: Scene | null = null, upTo: number | null = null) {
  const set = useLandscape((s) => s.set), key = JSON.stringify([flags?.map((f) => [f.key, f.t, f.label, f.sub, f.state, f.here, f.pressed]), scene, upTo]);
  useEffect(() => { set({ flags, scene, upTo }); }, [key]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => set({ flags: null, scene: null, upTo: null }), [set]);
}

export function useHead(head: Head | null) {
  const set = useLandscape((s) => s.set), key = JSON.stringify(head);
  useEffect(() => { set({ head: JSON.parse(key) }); }, [key, set]);
  useEffect(() => () => set({ head: null }), [set]);
}

