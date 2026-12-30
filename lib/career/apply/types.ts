// The shapes of a job and its history (req5 C18, req7, req8). Pure types so the engines (states, next steps, pace,
// insights) can be tested with `node --test`; lib/career/apply/store.ts keeps them in IndexedDB and Supabase.

import type { JobKw } from "../keywords/job.ts";

/** Kinds of next step. Each state offers some (StateDef.steps); time rules add others. */
export type StepKind = "apply" | "tailor" | "referral" | "follow_up" | "thank_you" | "prep" | "debrief" | "decide" | "custom";

/** Who made a move: you, a time rule, your inbox, the extension, or the backfill of an old row. */
export type MoveBy = "you" | "rule" | "inbox" | "extension" | "import";

/** One move between states. A job's current state is simply its latest event's `to`. */
export interface StateEvent {
  id: string;
  at: number;                 // ms
  from: string;               // state id ("saved" for a job you hadn't applied to)
  to: string;
  by: MoveBy;
  ruleId?: string;
  key?: string;               // rule trigger key: the same trigger never moves a job twice
  evidence?: { kind: "gmail"; messageId: string; subject: string; date: string };
  note?: string;
}

/** A step you set yourself (it wins over the suggested ones until done). */
export interface NextStep { kind: StepKind; label?: string; due: string; note?: string; done?: number }

/** What happened to a suggested step: done, skipped or snoozed. Keyed by stepKey(). */
export interface StepMark { done?: number; skipped?: number; snoozedTo?: string }

export type RoundKind = "recruiter" | "oa" | "coding" | "system_design" | "lld" | "behavioral" | "hiring_manager" | "other";

/** One real interview round and its debrief (req8 feature 6). */
export interface Round {
  id: string; at: string; kind: RoundKind;
  questions: string[]; topics: string[];         // facet ids, e.g. skill:dsa.graphs
  selfRating?: 1 | 2 | 3 | 4; outcome: "pending" | "passed" | "rejected";
  wentWell?: string; toImprove?: string; interviewer?: string;
}

export type JobSource = "manual" | "link" | "extension" | "lead" | "inbox" | "referral" | "clip";

/** What went out with an application, once per time you sent something. Only ever added to. */
export interface Sent { id: string; at: number; docId?: string; versionId?: string; versionN?: number; title?: string; siteId?: string; siteVersionId?: string; siteTitle?: string; link?: string }

export interface Application {
  id: string;
  company: string;
  role: string;
  link?: string;
  jd?: string;
  location?: string;
  appliedOn?: string;         // ISO date; unset = not applied yet
  stage: string;              // cache of the current state id ("" = saved), so older code keeps working
  kw?: JobKw;                 // your keyword edits and the AI's list (only jobs with a description have keywords)
  docId?: string;             // the resume sent
  versionId?: string;         // the exact (frozen) version sent
  versionN?: number;
  portfolioLink?: string;
  sent?: Sent[];              // everything sent, oldest first; docId, versionId, versionN and portfolioLink above are the latest
  wanted?: number;            // when you last said you still want it (a saved job is asked about after a week)
  interviewAt?: string;       // ISO date of the next interview
  offerDeadline?: string;     // ISO date
  notes?: string;
  // req8
  events?: StateEvent[];      // its state history, oldest first
  next?: NextStep;            // a step you set yourself
  steps?: Record<string, StepMark>;
  dismissed?: string[];       // suggested moves you dismissed (rule trigger keys)
  rounds?: Round[];
  source?: JobSource;
  leadId?: string;
  postedAt?: string;
  fit?: { pct: number; missing: string[] };
  referral?: { contactId: string; status: "to_ask" | "asked" | "referred" | "declined"; askedOn?: string };
  created: number;
  updated: number;
  deleted?: number;
}
