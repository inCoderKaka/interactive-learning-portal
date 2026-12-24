"use client";
// How long you've got: two sliders, and the plan they would make. Used on the landing page and on the first day.
import { useEffect, useMemo, useState } from "react";
import { ITEMS } from "@/content";
import { buildPlan } from "@/lib/schedule";
import { todayISO } from "@/lib/srs";
import { defaultSettings } from "@/lib/store";

export interface Pace { weeks: number; hours: number }
export const day = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", o);
/** the plan the app would make for someone starting today. Dates depend on the visitor's clock, so only once the page is running */
export function usePace(p: Pace) {
  const [today, setToday] = useState<string | null>(null); useEffect(() => setToday(todayISO()), []);
  return useMemo(() => {
    if (!today) return null;
    const plan = buildPlan(ITEMS, {}, { ...defaultSettings(), startDate: today, weeks: p.weeks, hoursPerDay: p.hours }, today), all = plan.days.flatMap((d) => d.items), n = (k: string[]) => all.filter((i) => k.includes(i.kind)).length;
    const core = ITEMS.filter((i) => !i.optional && i.tier === 1), inPlan = new Set(all.map((i) => i.id));
    return { end: day(plan.endDate, { day: "numeric", month: "long", year: "numeric" }), week: plan.days.slice(0, 5), lessons: n(["topic"]), practice: n(["problem", "design", "checkpoint"]), mocks: n(["mock"]), core: core.filter((i) => inPlan.has(i.id)).length / core.length };
  }, [today, p.weeks, p.hours]);
}
export type PacePlan = NonNullable<ReturnType<typeof usePace>>;
export const PaceWeeks = ({ pace, set }: { pace: Pace; set: (p: Pace) => void }) => <label className="block"><span className="flex items-baseline justify-between"><span className="text-[16px] font-medium">Weeks until you’re ready</span><b className="text-[24px] font-semibold">{pace.weeks}</b></span><input type="range" min={2} max={24} value={pace.weeks} onChange={(e) => set({ ...pace, weeks: +e.target.value })} className="mt-3 h-6 w-full" /></label>;
export const PaceHours = ({ pace, set }: { pace: Pace; set: (p: Pace) => void }) => <label className="block"><span className="flex items-baseline justify-between"><span className="text-[16px] font-medium">Hours a day</span><b className="text-[24px] font-semibold">{pace.hours}</b></span><input type="range" min={0.5} max={8} step={0.5} value={pace.hours} onChange={(e) => set({ ...pace, hours: +e.target.value })} className="mt-3 h-6 w-full" /></label>;
export const PaceSays = ({ plan }: { plan: PacePlan | null }) => <div className="min-h-[104px] text-[16.5px] leading-[26px]">{plan && <p>By <b className="font-semibold">{plan.end}</b> you’d have worked through <b className="font-semibold">{plan.lessons}</b> lessons and <b className="font-semibold">{plan.practice}</b> exercises, and sat <b className="font-semibold">{plan.mocks}</b> mock interviews. That covers <b className="font-semibold">{Math.round(plan.core * 100)}%</b> of the must-know material.</p>}</div>;
