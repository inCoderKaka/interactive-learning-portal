"use client";
// What you did with a posting (req8 feature 3, req11): saved, skipped, put off or applied to. Stored like every Career table
// (IndexedDB first, mirrored to job_leads). The postings themselves are in lib/career/find/posts.ts; a row here with the
// status "new" is one the browser extension or an older version left, and still counts as a posting to look at.
import { createSynced } from "../synced";
import type { Lead } from "./types";

export const useLeads = createSynced<Lead>({ db: "ascent-leads", store: "leads", stores: ["leads"], table: "job_leads", toRow: () => ({}) });
export const saveLead = (l: Lead) => useLeads.getState().write([{ ...l, updated: Date.now() }]);

/** Lead id from the company and the board's post id: the same posting gets the same row on every device. */
export const leadId = (companyId: string, postId: string) => `${companyId}-${postId}`.replace(/[^\w-]/g, "").slice(0, 64).padEnd(8, "0");
