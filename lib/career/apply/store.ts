"use client";
// Application log (req5 C18) and online-profile snapshots (C15/C16), local-first like everything in Career.

import { createSynced } from "../synced";
import { newId } from "../types";
import type { LinkedInSnapshot, NaukriSnapshot, GithubSnapshot, Platform } from "../profiles/checks";

export interface Application {
  id: string;
  company: string;
  role: string;
  link?: string;
  jd?: string;
  appliedOn: string;          // ISO date
  stage: string;              // careerConfig().stages id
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

export function logApplication(a: Omit<Application, "id" | "created" | "updated">): Application {
  const now = Date.now();
  const row: Application = { ...a, id: newId(), created: now, updated: now };
  useApplications.getState().write([row]);
  return row;
}
export const saveApplication = (a: Application) => useApplications.getState().write([{ ...a, updated: Date.now() }]);
export const saveProfile = (p: OnlineProfile) => useProfiles.getState().write([{ ...p, updated: Date.now() }]);
