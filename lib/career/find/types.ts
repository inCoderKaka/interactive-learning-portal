// A lead: a posting worth a look, found by a company feed, the extension clipper or a pasted link (req8 feature 3).
// It becomes a job in Applications when you save it or apply. Table job_leads, local-first like everything in Career.

export type LeadStatus = "new" | "saved" | "applied" | "skipped" | "snoozed";
export type LeadSource = "greenhouse" | "lever" | "ashby" | "clip" | "paste";

export interface Lead {
  id: string;                 // feed leads: company id + the board's post id, so two devices make the same row
  company: string;
  companyId?: string;         // content/career/sources.ts
  role: string;
  link: string;
  jd?: string;
  location?: string;
  source: LeadSource;
  postedAt?: string;          // ISO date
  seenAt: number;
  status: LeadStatus;
  snoozeUntil?: string;
  skipReason?: string;
  applicationId?: string;     // the job it became
  updated: number;
  deleted?: number;
}

export const SKIP_REASONS = ["Wrong level", "Wrong place", "Not interested", "Applied elsewhere"] as const;
