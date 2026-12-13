"use client";
// req7 moved keywords into Apply: a keyword "target" (a role, with job descriptions pasted under it) becomes one job per
// description, carrying the target's keyword edits. Job ids come from the description ids, so running this on two
// devices makes the same rows. The old target is then tombstoned.

import { useTargets } from "../keywords/store";
import { useApplications, type Job } from "./store";

export function migrateTargets() {
  const T = useTargets.getState(), A = useApplications.getState();
  if (!T.ready || !A.ready) return;
  const old = Object.values(T.rows).filter((t) => !t.deleted);
  if (!old.length) return;
  const now = Date.now();
  const jobs: Job[] = [];
  for (const t of old) for (const jd of t.jds) {
    const id = `kt-${jd.id}`.slice(0, 64);
    if (A.rows[id]) continue;
    jobs.push({
      id, company: jd.company, role: jd.title && jd.title !== "Job description" ? jd.title : t.name, jd: jd.text, stage: "",
      kw: { ai: t.ai, added: t.added, removed: t.removed, importance: t.importance },
      notes: `From your keyword target “${t.name}”.`, created: jd.at, updated: now,
    });
  }
  if (jobs.length) A.write(jobs);
  T.write(old.map((t) => ({ ...t, deleted: now, updated: now })));
}

/** Run once both stores have loaded, and again if signing in brings older targets down from the cloud. */
export function watchTargetMigration(): () => void {
  useTargets.getState().init();
  useApplications.getState().init();
  migrateTargets();
  const a = useTargets.subscribe(migrateTargets), b = useApplications.subscribe((s, p) => { if (s.ready !== p.ready) migrateTargets(); });
  return () => { a(); b(); };
}
