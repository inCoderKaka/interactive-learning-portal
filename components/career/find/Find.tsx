"use client";
// Career → Find jobs (req8 features 3, 9, 10): where your next applications come from.
//   Up next    today's picks and the queue: postings from companies you follow and jobs you saved, ranked by fit,
//              freshness and how much you want the company.
//   Searches   ready-made searches on LinkedIn, Naukri, Google, Indeed and startup boards for your roles and places.
//   Companies  careers pages of companies hiring software engineers in India; follow one to get its new postings here.
// Everything opens the real site; Ascent never reads LinkedIn or Naukri.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowRight, BookOpen, Check, Clock, ExternalLink, Loader2, MapPin, Plus, RefreshCw, Rss, Search, Star, Users, X } from "lucide-react";
import { useContacts } from "@/lib/career/contactsStore";
import { contactsAt } from "@/lib/career/referrals";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { cleanRoles, MAX_ROLES, type CareerPrefs, type FindPrefs } from "@/lib/career/config";
import { useFacts } from "@/lib/career/store";
import { initDocs, useDocs } from "@/lib/career/docs";
import { addJob, useApplications, type Application } from "@/lib/career/apply/store";
import { currentState, dayOf, groupOf } from "@/lib/career/apply/states";
import { paceStatus } from "@/lib/career/apply/pace";
import { yearsOfExperience } from "@/lib/career/apply/rank";
import { bestResume, freezeSent } from "@/lib/career/apply/kit";
import { logApplied } from "@/lib/career/apply/actions";
import { toast } from "@/lib/toast";
import { emptyKw } from "@/lib/career/keywords/job";
import { initFeeds, runFeeds, saveLead, useFeeds, useLeads } from "@/lib/career/find/leads";
import { SKIP_REASONS, type Lead } from "@/lib/career/find/types";
import { dailyPicks, postedLabel, ranked, type Candidate } from "@/lib/career/find/picks";
import { BOARDS, defaultRoles, linkedinCompanyUrl, PLACES, type PlaceId, type SearchQuery } from "@/lib/career/find/search";
import { CAT_LABEL, COMPANIES, companySourceById, type CompanyCat } from "@/content/career/sources";
import { companyById } from "@/content/companies/registry";
import { Button, cn } from "@/components/ui";
import { NumberField } from "@/components/NumberField";
import { inputClass } from "../FactForm";
import { QuickAdd } from "../apply/QuickAdd";
import { Menu, StatePill } from "../apply/State";

type View = "next" | "search" | "companies";

function useFind() {
  const prefs = useStore((s) => s.settings.career) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const cfg = useCareerConfig();
  const set = (p: Partial<FindPrefs>) => setSettings({ career: { ...prefs, find: { ...prefs.find, ...p } } as CareerPrefs });
  return { f: cfg.find, set, cfg };
}

/** both lists the queue is made of have been read from this device */
function useListsRead() { const leads = useLeads((s) => s.ready), jobs = useApplications((s) => s.ready); return leads && jobs; }

export function Find() {
  const params = useSearchParams(), router = useRouter();
  const { f } = useFind();
  const leads = useLeads((s) => s.rows);
  const jobs = useApplications((s) => s.rows);
  const cfg = useCareerConfig();
  useEffect(() => { useLeads.getState().init(); useApplications.getState().init(); initDocs(); useFacts.getState().init(); initFeeds(); }, []);
  useEffect(() => { void runFeeds(); }, [f.follow]);
  const queued = Object.values(leads).filter((l) => !l.deleted && (l.status === "new" || (l.status === "snoozed" && (l.snoozeUntil ?? "") <= dayOf(Date.now())))).length
    + Object.values(jobs).filter((j) => !j.deleted && groupOf(currentState(j, cfg.states), cfg.states) === "saved").length;
  // with no view in the address, open where there is something to do. Decided once, when the lists have been read, and then
  // kept: skipping the last role in the queue must not swap the page under you.
  const ready = useListsRead(), [first, setFirst] = useState<View | null>(null);
  if (ready && !first) setFirst(queued || f.follow.length ? "next" : "search");
  const asked = params.get("view"), view: View | null = asked === "next" || asked === "search" || asked === "companies" ? asked : first;
  const go = (v: View) => router.replace(`/career/find?view=${v}`, { scroll: false });
  const tabs: [View, string, number | undefined][] = [["next", "Up next", queued || undefined], ["search", "Searches", undefined], ["companies", "Companies", f.follow.length || undefined]];
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-center gap-3">
        <div className="seg flex gap-1 p-1" role="tablist" aria-label="Find jobs">
          {tabs.map(([v, label, n]) => (
            <button key={v} role="tab" aria-selected={view === v} onClick={() => go(v)} className="px-3 py-1.5 text-[13px] font-medium">{label}{n ? <span className="num ml-1.5 text-faint">{n}</span> : null}</button>
          ))}
        </div>
        <WeekChip />
      </div>
      {view === "next" ? <UpNext onCompanies={() => go("companies")} onSearch={() => go("search")} /> : view === "search" ? <Searches /> : view === "companies" ? <Companies /> : <div className="grid h-40 place-items-center text-sm text-faint animate-pulse-soft">Loading…</div>}
    </div>
  );
}

function WeekChip() {
  const cfg = useCareerConfig();
  const rows = useApplications((s) => s.rows);
  const p = useMemo(() => paceStatus(Object.values(rows), cfg.weeklyTarget, dayOf(Date.now()), cfg.weekStart), [rows, cfg.weeklyTarget, cfg.weekStart]);
  if (!cfg.weeklyTarget) return null;
  return <Link href="/career/applications" className="chip ml-auto inline-flex items-center gap-1.5 px-3 py-1 text-[12.5px] text-mute hover:text-text"><b className="num text-text">{p.done}</b> of {p.target} applied this week<ArrowRight size={12} /></Link>;
}

// ---------------------------------------------------------------- Up next

type Item = Candidate & { lead?: Lead; job?: Application; link?: string; location?: string; missing?: string[]; contactName?: string };
const PICKS_KEY = "ascent:career:picks";

function useItems(): Item[] {
  const cfg = useCareerConfig();
  const leads = useLeads((s) => s.rows);
  const jobs = useApplications((s) => s.rows);
  const docs = useDocs((s) => s.rows);
  const people = useContacts((s) => s.rows);
  useEffect(() => { useContacts.getState().init(); }, []);
  return useMemo(() => {
    const contactsList = Object.values(people);
    const who = (company: string) => contactsAt(company, contactsList)[0]?.name;
    const today = dayOf(Date.now());
    const follow = cfg.find.follow;
    const rank = (companyId?: string, name?: string) => { const id = companyId ?? COMPANIES.find((c) => c.name.toLowerCase() === (name ?? "").trim().toLowerCase())?.id; const i = id ? follow.indexOf(id) : -1; return i >= 0 ? i : undefined; };
    const out: Item[] = [];
    let fits = 0;
    const fit = (jd?: string) => { if (!jd || jd.length < 200 || fits++ > 80) return undefined; return bestResume(jd); };
    for (const l of Object.values(leads)) {
      if (l.deleted || !(l.status === "new" || (l.status === "snoozed" && (l.snoozeUntil ?? "") <= today))) continue;
      const b = fit(l.jd);
      out.push({ key: `lead:${l.id}`, kind: "lead", company: l.company, role: l.role, postedAt: l.postedAt, created: l.seenAt, fitPct: b?.pct, missing: b?.missing, companyRank: rank(l.companyId, l.company), followed: follow.length, lead: l, link: l.link, location: l.location, contactName: who(l.company), contact: !!who(l.company) });
    }
    for (const j of Object.values(jobs)) {
      if (j.deleted || groupOf(currentState(j, cfg.states), cfg.states) !== "saved") continue;
      const b = fit(j.jd);
      out.push({ key: `job:${j.id}`, kind: "job", company: j.company, role: j.role, postedAt: j.postedAt ?? dayOf(j.created), created: j.created, fitPct: b?.pct ?? j.fit?.pct, missing: b?.missing ?? j.fit?.missing, companyRank: rank(undefined, j.company), followed: follow.length, job: j, link: j.link, location: j.location, contactName: who(j.company), contact: !!who(j.company) });
    }
    return out;
    // docs: fit depends on your resumes
  }, [leads, jobs, docs, people, cfg.find.follow, cfg.states]); // eslint-disable-line react-hooks/exhaustive-deps
}

function UpNext({ onCompanies, onSearch }: { onCompanies: () => void; onSearch: () => void }) {
  const { f } = useFind();
  const items = useItems();
  const [only, setOnly] = useState<"all" | "lead" | "job">("all");
  const [sort, setSort] = useState<"best" | "new">("best");
  const today = dayOf(Date.now());
  const ready = useListsRead();
  // null = nothing picked yet today. Read once; written only when both lists are in, so a half-loaded page can't pick.
  const [kept, setKept] = useState<{ day: string; keys: string[] } | null>(() => { try { return JSON.parse(localStorage.getItem(PICKS_KEY) ?? "null"); } catch { return null; } });
  const picks = useMemo(() => dailyPicks(items, today, f.dailyPicks, kept ?? undefined), [items, today, f.dailyPicks, kept]);
  useEffect(() => {
    if (!ready || !picks.length || (kept?.day === today && JSON.stringify(picks) === JSON.stringify(kept.keys))) return;
    const now = { day: today, keys: picks };
    setKept(now);
    try { localStorage.setItem(PICKS_KEY, JSON.stringify(now)); } catch { /* storage full or blocked: they stay for this visit */ }
  }, [ready, picks, kept, today]);
  const byKey = new Map(items.map((i) => [i.key, i]));
  const queue = useMemo(() => ranked(items, today).filter((i) => !picks.includes(i.key)), [items, picks, today]);
  const count = (v: typeof only) => (v === "all" ? queue.length : queue.filter((i) => i.kind === v).length);
  const rest = useMemo(() => {
    const r = queue.filter((i) => only === "all" || i.kind === only);
    return sort === "new" ? r.sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? "")) : r;
  }, [queue, only, sort]);
  const [shown, setShown] = useState(QUEUE_PAGE);
  const show = (v: typeof only) => { setOnly(v); setShown(QUEUE_PAGE); };
  const picked = (v: "lead" | "job") => picks.filter((k) => byKey.get(k)?.kind === v).length;

  return (
    <div className="grid grid-cols-1 gap-5">
      <FeedLine onCompanies={onCompanies} />
      <QuickAdd placeholder="Paste a job link you found to add it here (or log it if you've applied)" />
      {!items.length ? (
        <div className="card max-w-2xl px-6 py-7">
          <h2 className="display text-xl font-semibold">Fill your queue</h2>
          <p className="mt-1.5 text-sm text-mute">Up next is the short list of roles to apply to, best first, with three picks a day so you never start from “what should I apply to?”.</p>
          <ol className="mt-3 grid gap-2 text-sm text-mute">
            <li><b className="text-text">Follow companies</b> you&apos;d like to work at. About half of them publish their openings, and new India roles arrive here on their own.</li>
            <li><b className="text-text">Run your searches</b> on LinkedIn, Naukri and the others, and paste the links you like above (or use the extension&apos;s clipper).</li>
          </ol>
          <div className="mt-4 flex flex-wrap gap-2"><Button variant="primary" onClick={onCompanies}><Star size={14} />Follow companies</Button><Button onClick={onSearch}><Search size={14} />Open your searches</Button></div>
        </div>
      ) : (
        <>
          <section className="grid grid-cols-1 gap-2.5" aria-label="Today's picks">
            <div className="flex flex-wrap items-baseline gap-x-2"><h2 className="display text-lg font-semibold">Today&apos;s picks</h2><span className="text-[12.5px] text-mute">best fit, freshest, companies you want most. They stay put until you act on them.</span></div>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-3">{picks.map((k) => byKey.get(k)).filter((i): i is Item => !!i).map((i) => <PickCard key={i.key} i={i} today={today} />)}</div>
          </section>
          {(queue.length > 0 || only !== "all") && (
            <section className="grid grid-cols-1 gap-2" aria-label="The queue">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="font-medium">The queue</h3>
                <div className="seg ml-auto flex gap-1 p-1 text-[12px]">
                  {([["all", "All"], ["lead", "From companies"], ["job", "Saved by you"]] as const).map(([v, l]) => <button key={v} onClick={() => show(v)} aria-pressed={only === v} className="px-2 py-0.5">{l}<span className="num ml-1 text-faint">{count(v)}</span></button>)}
                </div>
                <div className="seg flex gap-1 p-1 text-[12px]">
                  {([["best", "Best match"], ["new", "Newest"]] as const).map(([v, l]) => <button key={v} onClick={() => setSort(v)} aria-pressed={sort === v} className="px-2 py-0.5">{l}</button>)}
                </div>
              </div>
              {rest.length > 0 ? <ul className="card divide-y divide-line/60">{rest.slice(0, shown).map((i) => <QueueRow key={i.key} i={i} today={today} />)}</ul>
                : <EmptyQueue only={only} picked={only === "all" ? 0 : picked(only)} onAll={queue.length ? () => show("all") : undefined} onCompanies={onCompanies} />}
              {rest.length > shown && <button onClick={() => setShown((n) => n + QUEUE_PAGE)} className="chip w-fit px-3 py-1.5 text-[12.5px] text-mute hover:text-text">Show {Math.min(QUEUE_PAGE, rest.length - shown)} more of {rest.length - shown}</button>}
            </section>
          )}
        </>
      )}
    </div>
  );
}

const QUEUE_PAGE = 60;

/** A filter with nothing behind it: why it's empty, and the way out. The filters above it stay. */
function EmptyQueue({ only, picked, onAll, onCompanies }: { only: "all" | "lead" | "job"; picked: number; onAll?: () => void; onCompanies: () => void }) {
  const them = picked === 1 ? "is" : "are";
  return (
    <div className="card flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-4 text-[13px] text-mute">
      <span>{only === "job" ? (picked ? `No other saved jobs: the ${picked === 1 ? "one" : picked} you saved ${them} in Today's picks above.` : "You haven't saved any jobs yet. Paste a job link above and choose “Save for later”.")
        : only === "lead" ? (picked ? `No other postings from companies: ${picked === 1 ? "the one there is" : `all ${picked}`} ${them} in Today's picks above.` : "No postings from companies right now.")
        : "Nothing else is waiting."}</span>
      {only === "lead" && !picked && <Button size="sm" onClick={onCompanies}><Star size={13} />Follow companies</Button>}
      {onAll && <Button size="sm" onClick={onAll}>Show all</Button>}
    </div>
  );
}

function FeedLine({ onCompanies }: { onCompanies: () => void }) {
  const { f } = useFind();
  const runs = useFeeds((s) => s.runs), running = useFeeds((s) => s.running);
  const fed = f.follow.map((id) => companySourceById.get(id)).filter((c) => c?.board);
  const failed = fed.filter((c) => runs[c!.id] && !runs[c!.id].ok);
  const last = Math.max(0, ...fed.map((c) => runs[c!.id]?.at ?? 0));
  if (!f.follow.length) return <p className="text-[12.5px] text-mute"><Rss size={12} className="mr-1 inline" />Follow companies to get their new India roles here. <button onClick={onCompanies} className="text-accent hover:underline">Choose companies</button></p>;
  return (
    <div className="grid grid-cols-1 gap-1 text-[12.5px] text-mute">
      <div className="flex flex-wrap items-center gap-2">
        <Rss size={12} />Following {f.follow.length} compan{f.follow.length === 1 ? "y" : "ies"}{fed.length < f.follow.length ? ` (${fed.length} with a live feed)` : ""}
        {last > 0 && <span className="text-faint">· checked {ago(last)}</span>}
        <button disabled={running} onClick={async () => { const n = await runFeeds(true); toast(n ? `${n} new posting${n === 1 ? "" : "s"}` : "Nothing new since the last check"); }} className="inline-flex items-center gap-1 text-accent hover:underline disabled:opacity-50">{running ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}Check now</button>
        <button onClick={onCompanies} className="hover:text-text hover:underline">Edit</button>
      </div>
      {failed.map((c) => <span key={c!.id} className="text-[12px] text-faint">{c!.name}: {runs[c!.id].error}</span>)}
    </div>
  );
}

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} d ago`; };

function toJob(l: Lead): Application {
  const job = addJob({ company: l.company, role: l.role, link: l.link, jd: l.jd, location: l.location, postedAt: l.postedAt, kw: emptyKw(), source: "lead", leadId: l.id });
  saveLead({ ...l, status: "saved", applicationId: job.id });
  return job;
}
function applyTo(i: Item) {
  const base = i.job ?? (i.lead ? toJob(i.lead) : undefined);
  if (!base) return;
  const best = bestResume(base.jd);
  logApplied(base, { docId: best?.id, ...freezeSent(best?.id, [base.company, base.role].filter(Boolean).join(", ")), fit: best?.pct ? { pct: best.pct, missing: best.missing.slice(0, 8) } : base.fit });
  if (i.lead) saveLead({ ...i.lead, status: "applied", applicationId: base.id });
  toast(`Logged: ${base.company || base.role}. Nice, keep going.`);
}

function Actions({ i, big }: { i: Item; big?: boolean }) {
  const router = useRouter();
  const today = dayOf(Date.now());
  const snooze = () => { if (i.lead) { saveLead({ ...i.lead, status: "snoozed", snoozeUntil: dayOf(Date.now() + 3 * 86_400_000) }); toast("Snoozed 3 days", () => saveLead(i.lead!)); } };
  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {i.link && <a href={i.link} target="_blank" rel="noreferrer" className={cn("chip inline-flex items-center gap-1 px-2 py-1 text-[12.5px] text-mute hover:text-text", big && "px-2.5")}><ExternalLink size={12} />Posting</a>}
      {i.job ? <Button size="sm" onClick={() => router.push(`/career/applications?job=${i.job!.id}`)}>Open kit</Button>
        : <Button size="sm" onClick={() => { const j = toJob(i.lead!); toast(`Saved to your jobs: ${j.company}`); router.push(`/career/applications?job=${j.id}`); }}>Open kit</Button>}
      <Button size="sm" variant={big ? "primary" : "soft"} onClick={() => applyTo(i)}><Check size={13} />I applied</Button>
      {i.lead && (
        <Menu label="Skip or snooze" align="right" button={() => <span className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[12.5px] text-faint hover:text-text"><X size={13} />Skip</span>}>
          {(close) => (
            <>
              {SKIP_REASONS.map((r) => <button key={r} role="menuitem" onClick={() => { close(); saveLead({ ...i.lead!, status: "skipped", skipReason: r }); toast(`Skipped: ${i.company}`, () => saveLead(i.lead!)); }} className="block w-full rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-text/5">{r}</button>)}
              <button role="menuitem" onClick={() => { close(); snooze(); }} className="flex w-full items-center gap-1.5 rounded-lg border-t border-line px-2.5 py-1.5 text-left text-[13px] hover:bg-text/5"><Clock size={12} />Snooze 3 days</button>
            </>
          )}
        </Menu>
      )}
      {i.lead?.status === "snoozed" && i.lead.snoozeUntil && i.lead.snoozeUntil <= today && <span className="text-[11px] text-faint">back from snooze</span>}
    </div>
  );
}

function Meta({ i, today }: { i: Item; today: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-mute">
      {i.location && <span className="inline-flex max-w-[220px] items-center gap-1 truncate"><MapPin size={11} />{i.location}</span>}
      {i.postedAt && <span>{postedLabel(i.postedAt, today)}</span>}
      {i.fitPct !== undefined && <span className={cn(i.fitPct >= 60 ? "text-ok" : i.fitPct >= 35 ? "text-warn" : "text-bad")} title="How many of this posting's keywords your best resume already has">{i.fitPct}% keyword match</span>}
      {i.companyRank !== undefined && <span className="inline-flex items-center gap-0.5 text-warn"><Star size={10} />following</span>}
      {i.contactName && <span className="inline-flex items-center gap-0.5 text-ok" title="Ask for a referral before applying: open the kit"><Users size={11} />{i.contactName.split(" ")[0]} can refer you</span>}
    </div>
  );
}

function PickCard({ i, today }: { i: Item; today: string }) {
  return (
    <article className="card grid min-w-0 grid-cols-1 content-between gap-3 p-4">
      <div className="grid grid-cols-1 gap-1">
        <div className="flex items-center gap-2"><span className="eyebrow">{i.kind === "job" ? "Saved by you" : "New posting"}</span></div>
        <h3 className="font-semibold leading-snug">{i.role || "Role"}</h3>
        <div className="text-[13.5px] text-text/90">{i.company}</div>
        <Meta i={i} today={today} />
        {i.missing && i.missing.length > 0 && <p className="text-[12px] text-faint">Missing from your best resume: {i.missing.slice(0, 3).join(", ")}</p>}
      </div>
      <Actions i={i} big />
    </article>
  );
}

function QueueRow({ i, today }: { i: Item; today: string }) {
  const cfg = useCareerConfig();
  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5 hover:bg-text/[0.03]">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2 text-[13.5px]"><b className="font-medium">{i.company}</b><span className="truncate text-mute">{i.role}</span>{i.job && <StatePill s={cfg.states.find((s) => s.group === "saved")} />}</div>
        <Meta i={i} today={today} />
      </div>
      <Actions i={i} />
    </li>
  );
}

// ---------------------------------------------------------------- Searches

function Chips({ items, on, off, label }: { items: { id: string; label: string; on: boolean }[]; on: (id: string) => void; off: (id: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} aria-pressed={x.on} onClick={() => (x.on ? off(x.id) : on(x.id))} className={cn("chip px-2.5 py-1 text-[12.5px]", x.on ? "is-on text-text" : "text-mute hover:text-text")}>
          {x.on && <Check size={11} className="mr-1 inline" />}{x.label}
        </button>
      ))}
    </div>
  );
}

function useYears(): number {
  const facts = useFacts((s) => s.facts);
  const { f } = useFind();
  const fromFacts = useMemo(() => Math.round(yearsOfExperience(Object.values(facts))), [facts]);
  return f.years ?? (fromFacts || 3);
}

function Searches() {
  const { f, set } = useFind();
  const years = useYears();
  const roles = f.roles.length ? f.roles : defaultRoles(years);
  const [role, setRole] = useState("");
  const [add, setAdd] = useState("");
  const r = roles.includes(role) ? role : roles[0], full = roles.length >= MAX_ROLES;
  // the role you add is the one you want to search for now, so it's picked; one you already have is just picked
  const addRole = () => {
    const v = add.trim(), have = roles.find((x) => x.toLowerCase() === v.toLowerCase());
    if (!v || (full && !have)) return;
    if (!have) set({ roles: cleanRoles([...roles, v]) });
    setRole(have ?? v); setAdd("");
    if (have) toast(`${have} is already in your list`);
  };
  const places = PLACES.filter((p) => f.places.includes(p.id));
  const q = (place: PlaceId): SearchQuery => ({ role: r, place, years, days: f.days, easyApply: f.easyApply });
  return (
    <div className="grid grid-cols-1 gap-5">
      <section className="card grid grid-cols-1 gap-4 p-4">
        <div className="grid grid-cols-1 gap-1.5">
          <div className="text-[12.5px] font-medium text-mute">Roles you search for{!f.roles.length && <span className="font-normal text-faint"> (suggested from {years} years of experience; add your own)</span>}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            {roles.map((x) => (
              <span key={x} className={cn("badge inline-flex items-center gap-1 px-2.5 py-1 text-[12.5px]", x === r ? "border-accent/60 bg-accent/10" : "border-line text-mute")}>
                <button aria-pressed={x === r} onClick={() => setRole(x)}>{x}</button>
                {f.roles.length > 0 && <button aria-label={`Remove ${x}`} onClick={() => set({ roles: f.roles.filter((y) => y !== x) })} className="text-faint hover:text-bad"><X size={11} /></button>}
              </span>
            ))}
            <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); addRole(); }}>
              <input aria-label="Add a role" className={cn(inputClass, "h-8 w-44 py-1 text-[12.5px]")} placeholder="Add a role (SDE 2…)" value={add} onChange={(e) => setAdd(e.target.value)} />
              <Button size="sm" type="submit" aria-label="Add this role" disabled={!add.trim() || full}><Plus size={13} /></Button>
            </form>
            {full && <span className="text-[12px] text-warn">{MAX_ROLES} roles is the most. Remove one to add another.</span>}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <div className="text-[12.5px] font-medium text-mute">Places</div>
          <Chips label="Places" items={PLACES.map((p) => ({ id: p.id, label: p.label, on: f.places.includes(p.id) }))} on={(id) => set({ places: [...f.places, id as PlaceId] })} off={(id) => set({ places: f.places.filter((x) => x !== id) })} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12.5px] text-mute">
          <label className="flex items-center gap-1.5">Experience<NumberField min={0} max={40} className={cn(inputClass, "h-8 w-16 py-1 text-center")} value={Math.round(years)} onChange={(n) => set({ years: n })} />years</label>
          <div className="seg flex gap-1 p-1" role="radiogroup" aria-label="Posted within">
            {([[1, "Past 24 hours"], [7, "Past week"], [30, "Past month"]] as const).map(([d, l]) => <button key={d} role="radio" aria-checked={f.days === d} onClick={() => set({ days: d })} className="px-2 py-0.5">{l}</button>)}
          </div>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.easyApply} onChange={(e) => set({ easyApply: e.target.checked })} />LinkedIn Easy Apply only</label>
        </div>
      </section>

      {!places.length ? <p className="text-sm text-mute">Pick at least one place.</p> : (
        <section className="grid grid-cols-1 gap-2" aria-label="Search links">
          <p className="aside text-[12.5px] text-mute">Each link opens the site in a new tab, newest postings first. Tip: on LinkedIn and Naukri, save the search as a job alert to get new matches by email.</p>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-[13px]">
              <thead><tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute"><th className="px-3 py-2 font-medium">“{r}”</th>{places.map((p) => <th key={p.id} className="px-2 py-2 font-medium">{p.label}</th>)}</tr></thead>
              <tbody>
                {BOARDS.filter((b) => b.perPlace).map((b) => (
                  <tr key={b.id} className="border-b border-line/60 last:border-0">
                    <td className="px-3 py-2"><div className="font-medium">{b.name}</div><div className="max-w-[260px] text-[11.5px] text-faint">{b.what}</div></td>
                    {places.map((p) => { const u = b.url(q(p.id)); return <td key={p.id} className="px-2 py-2">{u ? <a href={u} target="_blank" rel="noreferrer" aria-label={`${b.name}: ${r} in ${p.label}`} className="chip inline-flex items-center gap-1 px-2 py-1 text-[12px] text-mute hover:text-text">Open<ExternalLink size={11} /></a> : <span className="text-faint">—</span>}</td>; })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="grid grid-cols-1 gap-2">
        <h3 className="font-medium">More places to look</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {BOARDS.filter((b) => !b.perPlace).map((b) => (
            <a key={b.id} href={b.url(q(places[0]?.id ?? "bengaluru"))} target="_blank" rel="noreferrer" className="card grid grid-cols-1 gap-1 p-3.5 hover:border-accent/40">
              <span className="inline-flex items-center gap-1.5 font-medium">{b.name}<ExternalLink size={12} className="text-faint" /></span>
              <span className="text-[12px] text-mute">{b.what}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}

// ---------------------------------------------------------------- Companies

function Companies() {
  const { f, set } = useFind();
  const focus = useStore((s) => s.settings.companies);
  const runs = useFeeds((s) => s.runs);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState<CompanyCat | "all" | "following">(f.follow.length ? "following" : "all");
  const [feedOnly, setFeedOnly] = useState(false);
  const years = useYears();
  const role = (f.roles[0] ?? defaultRoles(years)[0]);
  const shown = COMPANIES.filter((c) => (cat === "all" || (cat === "following" ? f.follow.includes(c.id) : c.cat === cat)) && (!feedOnly || c.board) && (!q || `${c.name} ${c.cities.join(" ")}`.toLowerCase().includes(q.toLowerCase())));
  const toggle = (id: string) => set({ follow: f.follow.includes(id) ? f.follow.filter((x) => x !== id) : [...f.follow, id] });
  const focusIds = COMPANIES.filter((c) => c.registry && focus?.includes(c.registry) && !f.follow.includes(c.id)).map((c) => c.id);
  const groups = (Object.keys(CAT_LABEL) as CompanyCat[]).map((k) => [k, shown.filter((c) => c.cat === k)] as const).filter(([, l]) => l.length);
  return (
    <div className="grid grid-cols-1 gap-4">
      <p className="text-[13px] text-mute">Careers pages of {COMPANIES.length} companies hiring software engineers in India. <b className="text-text">Follow</b> the ones you want: companies marked <span className="inline-flex items-center gap-0.5 text-ai"><Rss size={11} />live feed</span> publish their openings, so new India roles for your level arrive in Up next on their own; for the others, open their careers page.</p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative"><Search size={13} className="absolute left-3 top-2.5 text-faint" /><input aria-label="Find a company" className={cn(inputClass, "h-9 w-52 py-1 pl-8")} placeholder="Find a company or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <div className="seg flex flex-wrap gap-1 p-1 text-[12.5px]">
          {([["following", `Following ${f.follow.length}`], ["all", "All"], ...(Object.entries(CAT_LABEL) as [CompanyCat, string][])] as [string, string][]).map(([v, l]) => <button key={v} onClick={() => setCat(v as typeof cat)} aria-pressed={cat === v} className="px-2 py-0.5">{l}</button>)}
        </div>
        <label className="flex items-center gap-1.5 text-[12.5px] text-mute"><input type="checkbox" checked={feedOnly} onChange={(e) => setFeedOnly(e.target.checked)} />Live feed only</label>
        {focusIds.length > 0 && <Button size="sm" variant="ghost" className="ml-auto" onClick={() => set({ follow: [...f.follow, ...focusIds] })}><Star size={13} />Follow my {focusIds.length} focus companies</Button>}
      </div>
      {!shown.length ? <p className="text-sm text-mute">{cat === "following" ? (f.follow.length ? "None of the companies you follow match." : "You don't follow any company yet. Pick some under All.") : "No company matches."}</p> : groups.map(([k, list]) => (
        <section key={k} className="grid grid-cols-1 gap-1.5">
          <h3 className="eyebrow">{CAT_LABEL[k]}</h3>
          <ul className="card divide-y divide-line/60">
            {list.map((c) => {
              const on = f.follow.includes(c.id), run = runs[c.id], reg = c.registry ? companyById.get(c.registry) : undefined;
              return (
                <li key={c.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-3.5 py-2.5 hover:bg-text/[0.03]">
                  <button aria-pressed={on} aria-label={on ? `Unfollow ${c.name}` : `Follow ${c.name}`} onClick={() => toggle(c.id)} className={cn("chip grid h-8 w-8 shrink-0 place-items-center", on ? "is-warn text-warn" : "text-faint hover:text-text")}><Star size={14} fill={on ? "currentColor" : "none"} /></button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2 text-[13.5px]"><b className="font-medium">{c.name}</b>{c.board && <span className="inline-flex items-center gap-0.5 text-[11px] text-ai" title="Its openings are public: new ones arrive in Up next when you follow it"><Rss size={10} />live feed</span>}</div>
                    <div className="text-[12px] text-mute">{c.cities.join(" · ")}{on && run ? <span className="text-faint"> · {run.ok ? `${run.n} matching role${run.n === 1 ? "" : "s"} in India, checked ${ago(run.at)}` : run.error}</span> : null}</div>
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[12px]">
                    <a href={c.careers} target="_blank" rel="noreferrer" className="chip inline-flex items-center gap-1 px-2 py-1 text-mute hover:text-text">Careers<ExternalLink size={11} /></a>
                    <a href={linkedinCompanyUrl(c.name.replace(/\s*\(.*\)$/, ""), role, f.days)} target="_blank" rel="noreferrer" className="chip inline-flex items-center gap-1 px-2 py-1 text-mute hover:text-text">LinkedIn<ExternalLink size={11} /></a>
                    {reg && <Link href={`/learn/${reg.qpage}`} className="chip inline-flex items-center gap-1 px-2 py-1 text-mute hover:text-text"><BookOpen size={11} />Questions</Link>}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
