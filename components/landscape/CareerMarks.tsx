"use client";
// Reads what is saved in Career (details, resumes, portfolio, jobs) and marks the camps you have reached on its mountain.
// Loaded only when you are in Career, so Learn doesn't carry the career code.
import { useEffect, useMemo } from "react";
import { useFacts } from "@/lib/career/store";
import { initDocs, useDocs } from "@/lib/career/docs";
import { useApplications, useProfiles } from "@/lib/career/apply/store";
import { currentState, reached } from "@/lib/career/apply/states";
import { useCareerConfig } from "@/lib/career/useConfig";
import { reachedIn } from "@/lib/landscape/career";
import { useLandscape } from "@/lib/landscape/store";

export default function CareerMarks() {
  const facts = useFacts((s) => s.facts), docs = useDocs((s) => s.rows), jobs = useApplications((s) => s.rows), profiles = useProfiles((s) => s.rows), cfg = useCareerConfig(), set = useLandscape((s) => s.set);
  useEffect(() => { useFacts.getState().init(); initDocs(); useApplications.getState().init(); useProfiles.getState().init(); }, []);
  const got = useMemo(() => reachedIn({
    facts: Object.values(facts), docs: Object.values(docs), find: cfg.find, profiles: { linkedin: !!profiles.linkedin?.linkedin, github: !!profiles.github?.github },
    jobs: Object.values(jobs).filter((j) => !j.deleted).map((j) => ({ stages: [...reached(j), currentState(j, cfg.states)], docId: j.docId, portfolioLink: j.portfolioLink })),
  }), [facts, docs, jobs, profiles, cfg]);
  useEffect(() => { set({ reached: got }); }, [got, set]);
  return null;
}
