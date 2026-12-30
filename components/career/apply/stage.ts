// Where the job pages stand on the career mountain, and the flags along the Jobs side: one per stage, with how many jobs are in it.
import { useMemo } from "react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useApplications } from "@/lib/career/apply/store";
import { currentState } from "@/lib/career/apply/states";
import { CAREER, STAGE_AT } from "@/lib/landscape/career";
import { useLandscape, useStage, type Flag } from "@/lib/landscape/store";

/** every state a job can be in, at its fixed point on the career trail; a state you added sits just above the one before it */
export function campsOf(states: ReturnType<typeof useCareerConfig>["states"]) {
  return states.filter((x) => x.group !== "closed" && !x.archived && x.id !== "accepted").map((x, i, l) => { const near = l.slice(0, i).reverse().find((y) => y.id in STAGE_AT); return { x, t: STAGE_AT[x.id] ?? Math.min(0.97, (near ? STAGE_AT[near.id] : 0.35) + 0.06) }; });
}
export function useJobsStage(here: string) {
  const { states } = useCareerConfig(), rows = useApplications((s) => s.rows), passed = useLandscape((x) => x.reached?.jobs), far = passed ? CAREER.jobs.camps.filter((_, i) => passed[i]).at(-1)?.t ?? 0 : 0;
  const flags = useMemo<Flag[]>(() => { const all = Object.values(rows).filter((j) => !j.deleted); return [...CAREER.jobs.lodges.map((l): Flag => ({ key: l.href, trail: "jobs", t: l.t, label: l.label, state: "todo", here: l.href === here, href: l.href, pri: l.href === here ? 40 : 4 })),
    ...campsOf(states).map(({ x, t }, i): Flag => { const n = all.filter((j) => currentState(j, states) === x.id).length; return { key: x.id, trail: "jobs", t, label: x.label, sub: n ? `${n} job${n === 1 ? "" : "s"}` : x.id === "offer" ? "The top" : t <= far ? undefined : "None yet", state: t <= far ? "done" : "todo", pri: 10 - i + (n ? 10 : 0) }; })]; }, [states, rows, far, here]);
  useStage(flags, { kind: "face", trail: "jobs" });
}
