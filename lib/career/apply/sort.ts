// The order of the Applications list, and finding one in it. Pure module.
import type { Application } from "./types.ts";

export type AppSort = "new" | "old" | "step" | "company";
export const APP_SORTS: { id: AppSort; label: string; what: string }[] = [
  { id: "new", label: "Newest", what: "Applied most recently first" },
  { id: "old", label: "Oldest", what: "Waiting the longest first" },
  { id: "step", label: "Next step", what: "What is due soonest first" },
  { id: "company", label: "Company, A to Z", what: "Each company’s jobs together" },
];
const name = (j: Application) => j.company || j.role, applied = (a: Application, b: Application) => (b.appliedOn ?? "").localeCompare(a.appliedOn ?? "") || b.created - a.created;
/** `due` is the date of a job's next step, if it has one */
export function sortJobs(l: Application[], by: AppSort, due: (j: Application) => string | undefined): Application[] {
  const r = [...l].sort(applied);
  // no date is not the oldest date: those stay at the end
  if (by === "old") return r.sort((a, b) => Number(!a.appliedOn) - Number(!b.appliedOn) || applied(b, a));
  if (by === "company") return r.sort((a, b) => name(a).localeCompare(name(b), "en", { sensitivity: "base" }));
  if (by === "step") { const d = new Map(r.map((j) => [j.id, due(j) ?? "9999"])); return r.sort((a, b) => d.get(a.id)!.localeCompare(d.get(b.id)!)); }
  return r;
}
const words = (x: string) => x.toLowerCase().match(/[\p{L}\p{N}+#]+/gu) ?? [];
export function findJob(q: string): (j: Application) => boolean {
  const w = words(q); return (j) => { if (!w.length) return true; const has = words(`${j.company} ${j.role} ${j.location ?? ""}`); return w.every((x) => has.some((h) => h.startsWith(x))); };
}
