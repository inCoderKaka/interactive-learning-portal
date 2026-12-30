"use client";
// The jobs to look at, as Discover, Today and Home show them: every open posting that you haven't acted on, each with how
// well your best resume fits. And what you can do with one: save it, skip it, hide its company, apply.
import { useEffect, useMemo } from "react";
import { COMPANIES } from "@/content/career/sources";
import { toast } from "@/lib/toast";
import { useStore } from "@/lib/store";
import { useContacts } from "../contactsStore";
import { contactsAt } from "../referrals";
import type { CareerPrefs, FindPrefs } from "../config";
import { docText, initDocs, resumeLabel, resumesOf, useDocs } from "../docs";
import { emptyKw } from "../keywords/job";
import { useFacts } from "../store";
import { useCareerConfig } from "../useConfig";
import { yearsOfExperience } from "../apply/rank";
import { activeFacts, factLines } from "../resume/facts";
import { addJob, saveJob, useApplications, type Application } from "../apply/store";
import { currentState, dayOf, groupOf } from "../apply/states";
import { normaliseLink } from "../apply/posting";
import { applyTo, type Applied } from "../apply/send";
import { levelOf, type Level } from "./feeds";
import { leadId, saveLead, useLeads } from "./leads";
import { bankOf, bestMatch, haveOf, type Have, type Match } from "./match";
import { ageOf, type Candidate } from "./picks";
import { FED, initPosts, postKey, readBoards, usePosts, type Post } from "./posts";
import type { Lead } from "./types";

export interface Item extends Candidate { post?: Post; lead?: Lead; companyId?: string; link: string; links: { place: string; url: string }[]; location: string; jd?: string; match?: Match; level: Level; seenAt: number; contactName?: string }

/** changes a Discover setting */
export function setFind(p: Partial<FindPrefs>) { const { settings, setSettings } = useStore.getState(), prefs = settings.career ?? {}; setSettings({ career: { ...prefs, find: { ...prefs.find, ...p } } as CareerPrefs }); }

/** loads everything the lists are made of, and reads the boards that are due */
export function useDiscover(read = true) {
  const off = useCareerConfig().find.off.join();
  useEffect(() => { useLeads.getState().init(); useApplications.getState().init(); useContacts.getState().init(); initDocs(); useFacts.getState().init(); void initPosts(); }, []);
  useEffect(() => { if (read) void readBoards(); }, [read, off]);
}

/** what your resumes say, or your details when there is no resume yet */
export function useHaves(): { list: Have[]; from: "resume" | "details" | null } {
  const docs = useDocs((s) => s.rows), facts = useFacts((s) => s.facts);
  return useMemo(() => {
    const rs = resumesOf(docs); if (rs.length) return { list: rs.map((d) => haveOf(d.id, resumeLabel(d, rs), docText(d))), from: "resume" as const };
    const text = factLines(activeFacts(facts)).join("\n"); return text ? { list: [haveOf("", "your details", text)], from: "details" as const } : { list: [], from: null };
  }, [docs, facts]);
}
export function useYears(): number | undefined {
  const facts = useFacts((s) => s.facts), set = useCareerConfig().find.years;
  return useMemo(() => { if (set !== undefined) return set; const l = Object.values(facts).filter((f) => f.status === "active"); return l.length ? yearsOfExperience(l) : undefined; }, [facts, set]);
}

export interface Open { /** everything open, before the filters */ all: Item[]; /** after them */ items: Item[]; ready: boolean; /** still reading boards for the first time */ first: boolean }
export function useOpenJobs(): Open {
  const cfg = useCareerConfig(), by = usePosts((s) => s.by), postsReady = usePosts((s) => s.ready), running = usePosts((s) => s.running), leads = useLeads((s) => s.rows), leadsReady = useLeads((s) => s.ready), jobs = useApplications((s) => s.rows), jobsReady = useApplications((s) => s.ready), people = useContacts((s) => s.rows), haves = useHaves().list;
  const { follow, off, levels, cities } = cfg.find;
  const all = useMemo(() => {
    const today = dayOf(Date.now()), who = Object.values(people), no = new Set(off), taken = new Set(Object.values(jobs).filter((j) => j.link && !j.deleted).map((j) => normaliseLink(j.link!))), out: Item[] = [];
    const rank = (id?: string) => { const i = id ? follow.indexOf(id) : -1; return i < 0 ? undefined : i; }, names = new Map<string, string | undefined>(), friend = (c: string) => { if (!names.has(c)) names.set(c, contactsAt(c, who)[0]?.name); return names.get(c); };
    const done = (l: Lead | undefined) => !!l && !l.deleted && l.status !== "new" && !(l.status === "snoozed" && (l.snoozeUntil ?? "") <= today);
    for (const b of Object.values(by)) for (const p of no.has(b.id) ? [] : b.posts) {
      const mine = p.ids.map((i) => leads[leadId(p.companyId, i)]).filter(Boolean); if (mine.some(done) || p.links.some((l) => taken.has(normaliseLink(l.url)))) continue;
      const m = bestMatch(p.bank, haves), name = friend(p.company);
      out.push({ key: postKey(p), post: p, lead: mine[0], companyId: p.companyId, company: p.company, role: p.title, postedAt: p.postedAt, link: p.url, links: p.links, location: p.location, jd: p.jd, match: m, fitPct: m?.pct, fitOf: m && m.has.length + m.missing.length, level: levelOf(p.title), seenAt: p.seenAt, companyRank: rank(p.companyId), followed: follow.length, contactName: name, contact: !!name });
    }
    // what the extension clipped, and old rows for companies without a board
    const fed = new Set(FED.map((c) => c.id));
    for (const l of Object.values(leads)) {
      if (l.deleted || done(l) || (l.companyId && fed.has(l.companyId)) || taken.has(normaliseLink(l.link))) continue;
      const m = bestMatch(bankOf(l.jd), haves), id = l.companyId ?? COMPANIES.find((c) => c.name.toLowerCase() === l.company.trim().toLowerCase())?.id, name = friend(l.company);
      out.push({ key: l.id, lead: l, companyId: id, company: l.company, role: l.role, postedAt: l.postedAt, link: l.link, links: [{ place: l.location ?? "", url: l.link }], location: l.location ?? "", jd: l.jd, match: m, fitPct: m?.pct, fitOf: m && m.has.length + m.missing.length, level: levelOf(l.role), seenAt: l.seenAt, companyRank: rank(id), followed: follow.length, contactName: name, contact: !!name });
    }
    return out;
  }, [by, leads, jobs, people, haves, follow, off]);
  const items = useMemo(() => all.filter((i) => (!levels.length || levels.includes(i.level)) && inCities(i, cities)), [all, levels, cities]);
  const ready = postsReady && leadsReady && jobsReady;
  return { all, items, ready, first: !ready || (running && all.length < 40) };
}
export const CITY: Record<string, RegExp> = { bengaluru: /bengaluru|bangalore/i, hyderabad: /hyderabad/i, pune: /pune/i, gurugram: /gurugram|gurgaon/i, noida: /noida/i, chennai: /chennai/i, mumbai: /mumbai/i, delhi: /delhi|ncr/i, remote: /remote/i };
const inCities = (i: Item, cities: string[]) => !cities.length || (!!i.post?.remote && cities.includes("remote")) || cities.some((c) => CITY[c]?.test(i.location)) || !Object.values(CITY).some((r) => r.test(i.location));

/** saved, and not applied to yet: newest first */
export function useSaved(): Application[] {
  const rows = useApplications((s) => s.rows), { states } = useCareerConfig();
  return useMemo(() => Object.values(rows).filter((j) => !j.deleted && groupOf(currentState(j, states), states) === "saved").sort((a, b) => b.created - a.created), [rows, states]);
}
export const isNewSince = (i: Pick<Item, "seenAt">, last: number) => last > 0 && i.seenAt > last;
/** saved a week ago or more, and not asked about since */
export const stillWanted = (j: Application, now = Date.now()) => now - Math.max(j.created, j.wanted ?? 0) > 7 * 86_400_000;
export { ageOf };

// ---------------------------------------------------------------- what you can do with one

const rowOf = (i: Item): Lead => i.lead ?? { id: leadId(i.companyId!, i.post!.id), company: i.company, companyId: i.companyId, role: i.role, link: i.link, location: i.location, source: i.post!.id.startsWith("gh") ? "greenhouse" : i.post!.id.startsWith("lv") ? "lever" : "ashby", postedAt: i.postedAt, seenAt: i.seenAt || Date.now(), status: "new", updated: Date.now() };
const back = (l: Lead) => () => saveLead({ ...l, status: "new", applicationId: undefined, skipReason: undefined, snoozeUntil: undefined });

function toJob(i: Item): Application {
  const m = i.match; return addJob({ company: i.company, role: i.role, link: i.link, jd: i.jd, location: i.location || undefined, postedAt: i.postedAt, kw: emptyKw(), source: "lead", leadId: rowOf(i).id, fit: m?.id ? { pct: m.pct, missing: m.missing.slice(0, 8) } : undefined });
}
/** keep it: it waits in Ready to apply until you've applied */
export function saveItem(i: Item, quiet = false): Application {
  const l = rowOf(i), j = toJob(i); saveLead({ ...l, status: "saved", applicationId: j.id });
  if (!quiet) toast("Saved to Ready to apply", () => { saveJob({ ...j, deleted: Date.now() }); back(l)(); }, 8000, { label: "Open", href: `/career/jobs/${j.id}` });
  return j;
}
export function skipItem(i: Item) { const l = rowOf(i); saveLead({ ...l, status: "skipped" }); toast(`Skipped: ${i.role} at ${i.company}`, back(l), 8000); }
export function applyItem(i: Item, box?: Applied["box"]) { const l = rowOf(i), j = toJob(i); saveLead({ ...l, status: "applied", applicationId: j.id }); return applyTo(j, { box, undo: () => { saveJob({ ...j, deleted: Date.now() }); back(l)(); } }); }
export function removeSaved(j: Application) { saveJob({ ...j, deleted: Date.now() }); const l = j.leadId ? useLeads.getState().rows[j.leadId] : undefined; if (l) saveLead({ ...l, status: "skipped" }); toast(`Removed: ${j.company || j.role}`, () => { saveJob(j); if (l) saveLead(l); }); }
export function switchCompany(id: string, on: boolean, say?: string) {
  const { find } = useStore.getState().settings.career ?? {}, off = find?.off ?? [], next = on ? off.filter((x) => x !== id) : [...new Set([...off, id])]; setFind({ off: next });
  if (say) toast(say, () => setFind({ off }));
}
