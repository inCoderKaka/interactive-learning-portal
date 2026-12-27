"use client";
// The whole text of the design questions, loaded when something needs it. Their names are always there: DESIGNS in @/content.
import { designById } from "@/content";
import { onDemand, useOnDemand } from "./on-demand";
import type { Design } from "./types";

const one = new Map<string, () => Promise<Design>>();
/** always the same function for the same question, so that a page asks once */
function getter(id: string) {
  if (!one.has(id)) one.set(id, onDemand(async () => { const r = await fetch(`/design/${encodeURIComponent(id)}/text`); if (!r.ok) throw new Error(`design ${id}: ${r.status}`); return r.json() as Promise<Design>; }));
  return one.get(id)!;
}
export const loadDesign = async (id: string): Promise<Design | undefined> => (designById.has(id) ? getter(id)() : undefined);
/** every question at once, for the few things that compare them */
export const loadDesigns = onDemand(() => import("@/content/designs/all").then((m) => m.ALL_DESIGNS));

/** One design with its text: undefined when there is no such question, null while it loads. */
export function useDesign(id: string | undefined): Design | undefined | null {
  const real = !!id && designById.has(id), d = useOnDemand(real ? getter(id) : null);
  return real ? d : undefined;
}
