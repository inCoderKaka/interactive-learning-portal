"use client";
// Jobs (req5 C18, req7) and online-profile snapshots (C15/C16), local-first like everything in Career.
// A job is one you want, are applying to, or have applied to. With its description it gets its own keywords
// (lib/career/keywords/job.ts); with an interview lined up it counts as a target role. Rows in the `applications`
// table: logged applications from before req7 are simply jobs with `appliedOn` set.

import { createSynced } from "../synced";
import { newId } from "../types";
import type { JobKw } from "../keywords/job";
import type { LinkedInSnapshot, NaukriSnapshot, GithubSnapshot, Platform } from "../profiles/checks";

export interface Application {
  id: string;
  company: string;
  role: string;
  link?: string;
  jd?: string;
  appliedOn?: string;         // ISO date; unset = not applied yet
  stage: string;              // careerConfig().stages id once applied; "" before
  kw?: JobKw;                 // your keyword edits and the AI's list (only jobs with a description have keywords)
  docId?: string;             // the resume sent
  versionId?: string;         // the exact (frozen) version sent
  versionN?: number;
  portfolioLink?: string;
  interviewAt?: string;       // ISO date of the next interview
  notes?: string;
  created: number;
  updated: number;
  deleted?: number;
}

export interface OnlineProfile {
  id: Platform;
  linkedin?: LinkedInSnapshot;
  naukri?: NaukriSnapshot;
  github?: GithubSnapshot;
  portfolioUrl?: string;
  updated: number;
}

export const useApplications = createSynced<Application>({ db: "ascent-apply", store: "applications", stores: ["applications", "profiles"], table: "applications", toRow: () => ({}) });
export const useProfiles = createSynced<OnlineProfile>({ db: "ascent-apply", store: "profiles", stores: ["applications", "profiles"], table: "online_profiles", toRow: () => ({}) });

export type Job = Application;

export function addJob(a: Omit<Application, "id" | "created" | "updated" | "stage"> & { stage?: string }): Application {
  const now = Date.now();
  const row: Application = { stage: "", ...a, id: newId(), created: now, updated: now };
  useApplications.getState().write([row]);
  return row;
}

export const jobTitle = (j: Pick<Application, "company" | "role">) => [j.role, j.company].filter(Boolean).join(" · ") || "Untitled job";
export const saveJob = (a: Application) => useApplications.getState().write([{ ...a, updated: Date.now() }]);
export const saveApplication = (a: Application) => useApplications.getState().write([{ ...a, updated: Date.now() }]);
export const saveProfile = (p: OnlineProfile) => useProfiles.getState().write([{ ...p, updated: Date.now() }]);
