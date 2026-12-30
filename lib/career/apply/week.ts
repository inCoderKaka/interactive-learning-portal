// The week, day by day: what you sent, what is booked or due, and how many applications to send on each day still to come so
// the week's number is met without a rush at the end. Pure module.
import { addDaysISO, dayOf, currentState, groupOf } from "./states.ts";
import type { RuleDef, StateDef } from "./statedefs.ts";
import type { Application } from "./types.ts";
import { nextStep, type Step } from "./next.ts";
import { weekOf, type WeekStart } from "./pace.ts";

export interface DayThing { kind: "interview" | "offer" | "step"; job: Application; step?: Step }
export interface Day { iso: string; sent: Application[]; things: DayThing[]; /** still to send; for a day gone by, what the plan was */ plan: number; when: "past" | "today" | "ahead"; /** not a day you apply on */ rest: boolean }

/** n shared over the days, the earlier ones taking what doesn't divide */
export const share = (n: number, days: number): number[] => Array.from({ length: days }, (_, i) => Math.floor(n / days) + (i < n % days ? 1 : 0));

export interface WeekOpts { target: number; /** 0 is Sunday */ days: number[]; weekStart: WeekStart; states: StateDef[]; rules: RuleDef[]; now: number }
export function weekPlan(jobs: Application[], o: WeekOpts): Day[] {
  const today = dayOf(o.now), first = weekOf(today, o.weekStart), isos = Array.from({ length: 7 }, (_, i) => addDaysISO(first, i)), live = jobs.filter((j) => !j.deleted), on = (iso: string) => o.days.includes(new Date(`${iso}T12:00:00Z`).getUTCDay());
  const sent = (iso: string) => live.filter((j) => j.appliedOn === iso), before = isos.filter((d) => d < today).reduce((n, d) => n + sent(d).length, 0), work = isos.filter(on), even = share(o.target, work.length || 1);
  // what is left goes over the days left; on a rest day at the end of the week there is nowhere left to put it
  const left = work.filter((d) => d >= today), rest = left.length ? share(Math.max(0, o.target - before), left.length) : [];
  const steps = live.flatMap((job) => { const step = nextStep(job, o.states, o.rules, o.now); return step ? [{ job, step }] : []; });
  return isos.map((iso): Day => {
    const s = sent(iso), when = iso < today ? "past" : iso === today ? "today" : "ahead";
    const things: DayThing[] = live.filter((j) => j.interviewAt === iso).map((job) => ({ kind: "interview" as const, job }));
    for (const job of live) if (job.offerDeadline === iso && groupOf(currentState(job, o.states), o.states) === "won" && currentState(job, o.states) !== "accepted") things.push({ kind: "offer", job });
    // late ones wait on today; an interview says "prepare" by itself
    for (const { job, step } of steps) if ((step.due === iso && when !== "past") || (when === "today" && step.due < iso)) if (!things.some((t) => t.job.id === job.id) && step.kind !== "apply" && step.kind !== "tailor") things.push({ kind: "step", job, step });
    const plan = !o.target || !on(iso) ? 0 : when === "past" ? even[work.indexOf(iso)] : Math.max(0, rest[left.indexOf(iso)] - (when === "today" ? s.length : 0));
    return { iso, sent: s, things, plan, when, rest: !on(iso) };
  });
}
