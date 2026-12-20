"use client";
// Product feedback (bugs, content problems, suggestions) about the portal itself, stored in the `feedback` table
// (supabase/migrations/20261208010000_feedback.sql). Separate from feedback on AI answers, which stays on the chat
// turns (lib/chat/types.ts `vote` + comment).
//
// Sending never fails from the learner's side: when the cloud is off or the insert fails, the report waits in a
// device outbox (localStorage) and is retried on the next start, on reconnect and on the next send.
import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { pageInfo } from "@/lib/notes/hierarchy";
import type { SelectionRef } from "@/lib/notes/selection";

export type FeedbackKind = "bug" | "content" | "suggestion" | "other";
export type Severity = "minor" | "normal" | "major" | "blocker";
export type FeedbackStatus = "reported" | "triaged" | "in_progress" | "fixed" | "deferred" | "wont_fix" | "duplicate" | "cannot_reproduce";
export type Priority = "p0" | "p1" | "p2" | "p3";

export const KINDS: { id: FeedbackKind; label: string; hint: string }[] = [
  { id: "bug", label: "Something's broken", hint: "What happened, and what did you expect?" },
  { id: "content", label: "Content issue", hint: "Wrong, unclear, outdated or missing? Say what and why." },
  { id: "suggestion", label: "Idea", hint: "What would make this better?" },
  { id: "other", label: "Other", hint: "Tell us anything." },
];
export const SEVERITIES: { id: Severity; label: string }[] = [
  { id: "minor", label: "Minor" },
  { id: "normal", label: "Normal" },
  { id: "major", label: "Major" },
  { id: "blocker", label: "Blocks me" },
];
export const STATUSES: { id: FeedbackStatus; label: string; color: string; open: boolean }[] = [
  { id: "reported", label: "Reported", color: "var(--color-mute)", open: true },
  { id: "triaged", label: "Triaged", color: "var(--color-hld)", open: true },
  { id: "in_progress", label: "In progress", color: "var(--color-warn)", open: true },
  { id: "fixed", label: "Fixed", color: "var(--color-ok)", open: false },
  { id: "deferred", label: "Deferred", color: "var(--color-faint)", open: false },
  { id: "wont_fix", label: "Won't fix", color: "var(--color-faint)", open: false },
  { id: "duplicate", label: "Duplicate", color: "var(--color-faint)", open: false },
  { id: "cannot_reproduce", label: "Can't reproduce", color: "var(--color-faint)", open: false },
];
export const statusOf = (s: FeedbackStatus) => STATUSES.find((x) => x.id === s) ?? STATUSES[0];

/** Parts of the portal a report can be about. Detected from the route; the reporter can change it. */
export const COMPONENTS = [
  "Today", "Roadmap", "Learn", "Problems", "Designs", "Review", "Play", "Mock interviews", "Notes", "Progress",
  "Settings", "Sign-in & sync", "Search", "Read aloud", "AI Explain / Doubt", "Everything / not sure",
] as const;

/** Finer places a reporter can pick or type (suggestions only). */
export const FEATURES = [
  "Article text", "Diagram / visual", "Quiz / checkpoint", "Flashcards", "Code editor", "Video", "Glossary",
  "Selected-text menu", "Sticky notes", "Document import", "Today's trail", "Drills", "Games", "Leaderboard / challenges",
  "Voice interviewer", "Scorecard", "Layout / looks", "Speed / loading", "Mobile",
];

const ROUTES: [RegExp, (typeof COMPONENTS)[number]][] = [
  [/^\/((learn|career)\/)?settings/, "Settings"], [/^\/$/, "Today"], [/^\/roadmap/, "Roadmap"], [/^\/learn/, "Learn"], [/^\/problem/, "Problems"], [/^\/design/, "Designs"],
  [/^\/review/, "Review"], [/^\/play/, "Play"], [/^\/(mock|interviews)/, "Mock interviews"], [/^\/notes/, "Notes"],
  [/^\/progress/, "Progress"], [/^\/login/, "Sign-in & sync"],
];
export function componentFor(path: string): string {
  return ROUTES.find(([re]) => re.test(path))?.[1] ?? "Everything / not sure";
}

export interface Draft {
  kind?: FeedbackKind;
  component?: string;
  feature?: string;
  selectedText?: string;
  sel?: SelectionRef | null;
  summary?: string;
}

interface FeedbackUi { open: boolean; draft: Draft; key: number }
export const useFeedbackUi = create<FeedbackUi>()(() => ({ open: false, draft: {}, key: 0 }));
/** Open the feedback sheet, optionally prefilled (e.g. with a selected passage). */
export const openFeedback = (draft: Draft = {}) => useFeedbackUi.setState((s) => ({ open: true, draft, key: s.key + 1 }));
export const closeFeedback = () => useFeedbackUi.setState({ open: false });

export interface FeedbackInput {
  kind: FeedbackKind;
  summary: string;
  details?: string;
  severity: Severity;
  component: string;
  feature?: string;
  page: string;
  selectedText?: string;
  sel?: SelectionRef | null;
  email?: string; // typed in when signed out
  contactOk: boolean;
}

export interface FeedbackRow {
  id: string;
  created_at: string;
  updated_at: string;
  user_id: string | null;
  reporter_name: string | null;
  reporter_email: string | null;
  contact_ok: boolean;
  kind: FeedbackKind;
  summary: string;
  details: string | null;
  severity: Severity;
  component: string;
  feature: string | null;
  page_route: string;
  page_title: string | null;
  topic: string | null;
  selected_text: string | null;
  sel: SelectionRef | null;
  app_build: string | null;
  user_agent: string | null;
  viewport: string | null;
  meta: Record<string, unknown>;
  status: FeedbackStatus;
  priority: Priority | null;
  resolution: string | null;
  admin_note: string | null;
  duplicate_of: string | null;
  fixed_in: string | null;
  resolved_at: string | null;
  resolved_by: string | null;
}
export interface FeedbackEvent { id: number; feedback_id: string; at: string; actor: string | null; from_status: string | null; to_status: string; note: string | null }

const OUTBOX = "ascent-feedback-outbox";
const clip = (s: string | undefined | null, n: number) => (s ? s.slice(0, n) : null);
const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) => (+c ^ (crypto.getRandomValues(new Uint8Array(1))[0] & (15 >> (+c / 4)))).toString(16)));

/** The row to insert: what the reporter wrote plus the page and environment, captured automatically. */
function toRow(f: FeedbackInput): Record<string, unknown> {
  const { user, settings } = useStore.getState();
  const info = pageInfo(f.page);
  return {
    id: uuid(),
    user_id: user?.id ?? null,
    reporter_name: clip(settings.name?.trim() || null, 200),
    reporter_email: clip(user?.email || f.email?.trim() || null, 320),
    contact_ok: f.contactOk,
    kind: f.kind,
    summary: f.summary.trim().slice(0, 300),
    details: clip(f.details?.trim(), 8000),
    severity: f.severity,
    component: f.component.slice(0, 120),
    feature: clip(f.feature?.trim(), 200),
    page_route: f.page.slice(0, 500),
    page_title: clip(info.label, 300),
    topic: info.topic,
    selected_text: clip(f.selectedText?.trim(), 4000),
    sel: f.sel ?? null,
    app_build: process.env.NEXT_PUBLIC_APP_BUILD ?? null,
    user_agent: clip(navigator.userAgent, 1000),
    viewport: `${window.innerWidth}x${window.innerHeight}@${window.devicePixelRatio}`,
    meta: {
      signedIn: !!user,
      online: navigator.onLine,
      locale: navigator.language,
      motion: settings.visuals?.motion ?? null,
      sentAt: new Date().toISOString(),
    },
  };
}

const readBox = (): Record<string, unknown>[] => { try { return JSON.parse(localStorage.getItem(OUTBOX) ?? "[]"); } catch { return []; } };
const writeBox = (rows: Record<string, unknown>[]) => {
  try { if (rows.length) localStorage.setItem(OUTBOX, JSON.stringify(rows.slice(-50))); else localStorage.removeItem(OUTBOX); } catch { /* storage full or blocked */ }
};

async function insert(row: Record<string, unknown>): Promise<boolean> {
  const sb = supabase();
  if (!sb) return false;
  // a queued row keeps the user it was written by; if that is no longer the session's user, send it unattributed
  const uidNow = (await sb.auth.getSession()).data.session?.user.id ?? null;
  const r = row.user_id && row.user_id !== uidNow ? { ...row, user_id: null } : row;
  const { error } = await sb.from("feedback").insert(r);
  return !error || error.code === "23505"; // already sent (duplicate id) counts as sent
}

/** Send a report. Returns "sent", or "queued" when it waits on this device to be sent later. */
export async function sendFeedback(f: FeedbackInput): Promise<"sent" | "queued"> {
  const row = toRow(f);
  let ok = false;
  try { ok = await insert(row); } catch { ok = false; }
  if (!ok) { writeBox([...readBox(), row]); return "queued"; }
  void flushOutbox();
  return "sent";
}

let flushing = false;
/** Retry reports that could not be sent earlier. */
export async function flushOutbox() {
  if (flushing) return;
  const box = readBox();
  if (!box.length || !supabase()) return;
  flushing = true;
  try {
    const left: Record<string, unknown>[] = [];
    for (const r of box) { let ok = false; try { ok = await insert(r); } catch { /* keep it */ } if (!ok) left.push(r); }
    writeBox([...left, ...readBox().filter((r) => !box.some((b) => b.id === r.id))]);
  } finally { flushing = false; }
}
export const outboxCount = () => readBox().length;

/** The signed-in reporter's own reports (admins get everyone's with `all`). */
export async function listFeedback(all = false): Promise<FeedbackRow[] | null> {
  const sb = supabase(), u = useStore.getState().user;
  if (!sb || !u) return null;
  let q = sb.from("feedback").select("*").order("created_at", { ascending: false }).limit(500);
  if (!all) q = q.eq("user_id", u.id);
  const { data, error } = await q;
  return error ? null : (data as FeedbackRow[]);
}

export async function isAdmin(): Promise<boolean> {
  const sb = supabase();
  if (!sb || !useStore.getState().user) return false;
  const { data } = await sb.rpc("is_admin");
  return !!data;
}

export type TriagePatch = Partial<Pick<FeedbackRow, "status" | "priority" | "resolution" | "admin_note" | "duplicate_of" | "fixed_in" | "component" | "feature" | "kind" | "severity">>;
/** Admin triage. Returns an error message, or null. */
export async function triage(id: string, patch: TriagePatch): Promise<string | null> {
  const sb = supabase();
  if (!sb) return "Cloud is off.";
  const { error } = await sb.from("feedback").update(patch).eq("id", id);
  return error ? error.message : null;
}

export async function feedbackEvents(id: string): Promise<FeedbackEvent[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("feedback_events").select("*").eq("feedback_id", id).order("at");
  return (data as FeedbackEvent[]) ?? [];
}
