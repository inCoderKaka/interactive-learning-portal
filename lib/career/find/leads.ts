"use client";
// Up next leads (req8 feature 3): stored like every Career table (IndexedDB first, mirrored to job_leads), plus the
// company-feed runner: when Find jobs opens, each followed company with a public board is read at most every 12 hours
// (through /api/career/feed) and new postings that pass your filters become leads.

import { answer, reach } from "@/lib/net";
import { create } from "zustand";
import { createSynced } from "../synced";
import { careerConfig } from "../config";
import { useApplications } from "../apply/store";
import { normaliseLink } from "../apply/posting";
import { filterPosts, type FeedPost } from "./feeds";
import type { Lead } from "./types";
import { companySourceById, type CompanySource } from "@/content/career/sources";

export const useLeads = createSynced<Lead>({ db: "ascent-leads", store: "leads", stores: ["leads"], table: "job_leads", toRow: () => ({}) });
export const saveLead = (l: Lead) => useLeads.getState().write([{ ...l, updated: Date.now() }]);

const STATE_KEY = "ascent:career:feeds";
const EVERY = 12 * 3_600_000;

export interface FeedState { at: number; ok: boolean; n: number; added: number; error?: string }
export const useFeeds = create<{ runs: Record<string, FeedState>; running: boolean }>(() => ({ runs: {}, running: false }));
const loadRuns = (): Record<string, FeedState> => { try { return JSON.parse(localStorage.getItem(STATE_KEY) ?? "{}"); } catch { return {}; } };

/** Lead id from the company and the board's post id: the same posting gets the same row on every device. */
export const leadId = (companyId: string, postId: string) => `${companyId}-${postId}`.replace(/[^\w-]/g, "").slice(0, 64).padEnd(8, "0");

async function readFeed(c: CompanySource): Promise<FeedPost[]> {
  const res = await reach(`/api/career/feed?source=${c.board!.source}&token=${encodeURIComponent(c.board!.token)}`);
  const j = await answer<{ posts?: FeedPost[]; error?: string }>(res);
  if (!res.ok || !j.posts) throw new Error(j.error ?? "Couldn't read the board.");
  return j.posts;
}

/** Read the followed companies' boards that are due (or all of them with `force`). Returns how many leads were added. */
let again = false;
export async function runFeeds(force = false): Promise<number> {
  // a call while a run is going (you followed another company) is not lost: the run goes round once more
  if (useFeeds.getState().running) { again = true; return 0; }
  const cfg = careerConfig();
  const runs = { ...loadRuns() };
  const due = cfg.find.follow.map((id) => companySourceById.get(id)).filter((c): c is CompanySource => !!c?.board && (force || !runs[c.id] || Date.now() - runs[c.id].at > EVERY));
  if (!due.length) { useFeeds.setState({ runs }); again = false; return 0; }
  useFeeds.setState({ runs, running: true });
  useLeads.getState().init(); useApplications.getState().init();
  let added = 0;
  const queue = [...due];
  const worker = async () => {
    for (let c = queue.shift(); c; c = queue.shift()) {
      try {
        // newest first, from the last 45 days, at most 15 per company per run: following a big company mustn't flood Up next
        const since = new Date(Date.now() - 45 * 86_400_000).toISOString().slice(0, 10);
        const posts = filterPosts(await readFeed(c), { titles: cfg.find.titles, places: cfg.find.places })
          .filter((p) => !p.postedAt || p.postedAt >= since).sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? "")).slice(0, 15);
        const have = useLeads.getState().rows;
        const links = new Set(Object.values(useApplications.getState().rows).filter((a) => a.link && !a.deleted).map((a) => normaliseLink(a.link!)));
        const fresh: Lead[] = [];
        for (const p of posts) {
          const id = leadId(c.id, p.id);
          if (have[id] || links.has(normaliseLink(p.url))) continue;
          fresh.push({ id, company: c.name, companyId: c.id, role: p.title, link: p.url, jd: p.jd, location: p.location, source: c.board!.source, postedAt: p.postedAt, seenAt: Date.now(), status: "new", updated: Date.now() });
        }
        if (fresh.length) useLeads.getState().write(fresh);
        added += fresh.length;
        runs[c.id] = { at: Date.now(), ok: true, n: posts.length, added: fresh.length };
      } catch (e) {
        runs[c.id] = { at: Date.now(), ok: false, n: 0, added: 0, error: e instanceof Error ? e.message : String(e) };
      }
      localStorage.setItem(STATE_KEY, JSON.stringify(runs));
      useFeeds.setState({ runs: { ...runs } });
    }
  };
  await Promise.all([worker(), worker(), worker(), worker()]);
  useFeeds.setState({ running: false });
  if (again) { again = false; return added + await runFeeds(); }
  return added;
}

export const initFeeds = () => useFeeds.setState({ runs: loadRuns() });
