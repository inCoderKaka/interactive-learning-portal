"use client";
// Career → Online profiles (req5 C15, C16, req6 R8): LinkedIn, Naukri, GitHub and portfolio checks, section by section,
// with fixes as paste-ready text within each site's limits. Your current text comes from the LinkedIn import or what
// you paste here; no app can read or edit your live LinkedIn profile.

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { careerConfig } from "@/lib/career/config";
import { draftProfileText } from "@/lib/career/ai";
import { useFacts } from "@/lib/career/store";
import { useApplications, jobTitle } from "@/lib/career/apply/store";
import { hasJd, isTargetRole, jobKeywords, rolesKeywords } from "@/lib/career/keywords/job";
import { todayISO } from "@/lib/srs";
import { factEvidence } from "@/lib/career/keywords/evidence";
import type { Keyword } from "@/lib/career/keywords/extract";
import { initDocs, useDocs, useVersions } from "@/lib/career/docs";
import { portfoliosOf, pVersionsOf, type PDoc } from "@/lib/portfolio/store";
import type { PortfolioContent, PSection } from "@/lib/portfolio/model";
import { checkGithub, checkLinkedIn, checkNaukri, checkPortfolioHtml, githubFromFacts, LI, linkedinFromFacts, score, type LinkedInSnapshot, type NaukriSnapshot, type Platform, type ProfileCheck } from "@/lib/career/profiles/checks";
import { saveProfile, useProfiles, type OnlineProfile } from "@/lib/career/apply/store";
import { Button, Ring, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import { CopyButton } from "../Copy";

const NAMES: Record<Platform, string> = { linkedin: "LinkedIn", naukri: "Naukri", github: "GitHub", portfolio: "Portfolio" };

/** Keywords to check profiles against: your target roles together (jobs with an interview lined up), or one job. */
function useKeywords(): { keywords: Keyword[]; backed: (k: Keyword) => boolean; picker: React.ReactNode } {
  const rows = useApplications((s) => s.rows);
  const facts = useFacts((s) => s.facts);
  const cfg = useCareerConfig();
  const today = todayISO();
  const list = useMemo(() => Object.values(rows).filter((j) => !j.deleted && hasJd(j)).sort((a, b) => Number(isTargetRole(b, today)) - Number(isTargetRole(a, today)) || b.created - a.created), [rows, today]);
  const roles = useMemo(() => list.filter((j) => isTargetRole(j, today)), [list, today]);
  const [tid, setTid] = useState("");
  const pick = tid || (roles.length ? "roles" : list[0]?.id ?? "");
  const keywords = useMemo(() => (pick === "roles" ? rolesKeywords(roles, { mustHavePct: cfg.mustHavePct, method: cfg.keywordMethod }) : (() => { const j = list.find((x) => x.id === pick); return j ? jobKeywords(j, cfg.keywordMethod) : []; })()), [pick, roles, list, cfg]);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const backedSet = useMemo(() => new Set(keywords.filter((k) => factEvidence(factList, k, careerConfig()).length > 0).map((k) => k.term)), [keywords, factList]);
  const backed = useCallback((k: Keyword) => backedSet.has(k.term), [backedSet]);
  const picker = list.length ? (
    <label className="flex items-center gap-2 text-[12.5px] text-mute">Check against
      <select className="max-w-[18rem] rounded-lg border border-line bg-panel2 px-2 py-1 text-[13px] text-text" value={pick} onChange={(e) => setTid(e.target.value)}>
        {roles.length > 0 && <option value="roles">Your target roles ({roles.length})</option>}
        {list.map((x) => <option key={x.id} value={x.id}>{isTargetRole(x, today) ? "★ " : ""}{jobTitle(x)}</option>)}
      </select>
    </label>
  ) : <span className="text-[12.5px] text-warn">Add the jobs you want in Applications, with their descriptions, to check keywords too.</span>;
  return { keywords, backed, picker };
}

export function Profiles() {
  const cfg = useCareerConfig();
  const [p, setP] = useState<Platform>(cfg.platforms[0]);
  useEffect(() => { useProfiles.getState().init(); useApplications.getState().init(); useFacts.getState().init(); }, []);
  const kw = useKeywords();
  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex gap-1 rounded-lg border border-line p-1" role="tablist" aria-label="Platform">
          {cfg.platforms.map((x) => <button key={x} role="tab" aria-selected={p === x} onClick={() => setP(x)} className={cn("rounded-md px-3 py-1 text-[13px]", p === x ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{NAMES[x]}</button>)}
        </div>
        <div className="ml-auto">{kw.picker}</div>
      </div>
      {p === "linkedin" ? <LinkedInView {...kw} /> : p === "naukri" ? <NaukriView {...kw} /> : p === "github" ? <GithubView keywords={kw.keywords} /> : <PortfolioView keywords={kw.keywords} />}
    </div>
  );
}

function Checks({ checks }: { checks: ProfileCheck[] }) {
  const sc = score(checks);
  return (
    <div className="grid gap-3">
      <div className="flex items-center gap-3"><Ring value={sc / 100} size={52} color={sc >= 75 ? "var(--color-ok)" : sc >= 45 ? "var(--color-warn)" : "var(--color-bad)"}>{sc}</Ring><span className="text-sm text-mute">{checks.filter((c) => c.ok).length} of {checks.length} checks pass</span></div>
      <ul className="grid gap-2">
        {checks.map((c) => (
          <li key={c.id} className="rounded-xl border border-line px-3.5 py-2.5">
            <div className="flex items-start gap-2.5">
              <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", c.level === "good" ? "bg-ok" : c.level === "warn" ? "bg-warn" : "bg-bad")} />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] uppercase tracking-wider text-faint">{c.section}</div>
                <div className="text-[13.5px] font-medium">{c.title}</div>
                <div className="text-[12.5px] text-mute">{c.detail}</div>
                {c.fix?.map((f) => (
                  <div key={f.label} className="mt-2 rounded-lg border border-accent/25 bg-accent/5 p-2.5">
                    <div className="mb-1 flex items-center gap-2 text-[11.5px] text-mute">{f.label}{f.limit ? <span className={cn("num", f.text.length > f.limit && "text-bad")}>{f.text.length}/{f.limit}</span> : null}<CopyButton text={f.text} className="ml-auto" /></div>
                    <div className="whitespace-pre-wrap text-[13px]">{f.text}</div>
                  </div>
                ))}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}

function AiDraft({ label, run }: { label: string; run: () => Promise<string> }) {
  const settings = useStore((s) => s.settings);
  const [out, setOut] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  if (!aiReady(settings)) return null;
  return (
    <div className="grid gap-2">
      <Button size="sm" variant="ghost" disabled={busy} onClick={async () => { setBusy(true); setErr(""); try { setOut(await run()); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}{label}</Button>
      {err && <p className="text-[12px] text-bad">{err}</p>}
      {out && <div className="rounded-lg border border-accent/25 bg-accent/5 p-2.5"><div className="mb-1 flex items-center text-[11.5px] text-mute"><span className="num">{out.length} characters</span><CopyButton text={out} className="ml-auto" /></div><div className="whitespace-pre-wrap text-[13px]">{out}</div></div>}
    </div>
  );
}

const Field = ({ label, value, onChange, rows, limit, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; limit?: number; hint?: string }) => (
  <label className="grid gap-1 text-[12.5px] text-mute">
    <span className="flex items-center">{label}{limit ? <span className={cn("num ml-auto text-[11px]", value.length > limit ? "text-bad" : "text-faint")}>{value.length}/{limit}</span> : null}</span>
    {rows ? <textarea rows={rows} className={inputClass} value={value} placeholder={hint} onChange={(e) => onChange(e.target.value)} /> : <input className={inputClass} value={value} placeholder={hint} onChange={(e) => onChange(e.target.value)} />}
  </label>
);

function LinkedInView({ keywords, backed }: { keywords: Keyword[]; backed: (k: Keyword) => boolean }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const stored = useProfiles((s) => s.rows.linkedin);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const snap: LinkedInSnapshot = useMemo(() => stored?.linkedin ?? linkedinFromFacts(factList), [stored, factList]);
  const set = (patch: Partial<LinkedInSnapshot>) => saveProfile({ ...(stored ?? { id: "linkedin" }), id: "linkedin", linkedin: { ...snap, ...patch } } as OnlineProfile);
  const checks = useMemo(() => checkLinkedIn(snap, keywords, backed, factList), [snap, keywords, backed, factList]);
  const cur = snap.positions.find((x) => x.current) ?? snap.positions[0];
  const top = keywords.filter(backed).slice(0, 8).map((k) => k.term);
  const fromImport = factList.some((f) => f.source === "linkedin-zip" || f.source === "linkedin-pdf");
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="card grid content-start gap-3 p-4">
        <div><h3 className="font-medium">Your LinkedIn now</h3><p className="text-[12.5px] text-mute">{stored?.linkedin ? "As you last edited it here." : fromImport ? "From your LinkedIn import." : "From My details: import your LinkedIn data in My details, or paste your sections here."} Paste changed sections to recheck.</p></div>
        <Field label="Headline" value={snap.headline} limit={LI.headline} onChange={(v) => set({ headline: v })} />
        <Field label="About" value={snap.about} rows={6} limit={LI.about} onChange={(v) => set({ about: v })} />
        <Field label={`Current role${cur ? `: ${cur.title}` : ""} (description)`} value={cur?.description ?? ""} rows={4} limit={LI.positionDescription} onChange={(v) => set({ positions: cur ? snap.positions.map((x) => (x === cur ? { ...x, description: v } : x)) : [{ title: "Current role", company: "", description: v, current: true }] })} />
        <Field label="Skills (comma separated)" value={snap.skills.join(", ")} onChange={(v) => set({ skills: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="Location" value={snap.location} onChange={(v) => set({ location: v })} />
          <Field label="Profile URL" value={snap.url} hint="linkedin.com/in/your-name" onChange={(v) => set({ url: v })} />
        </div>
        <label className="grid gap-1 text-[12.5px] text-mute">Open to Work
          <select className="rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-text" value={snap.openToWork} onChange={(e) => set({ openToWork: e.target.value as LinkedInSnapshot["openToWork"] })}>
            <option value="unknown">Not sure</option><option value="recruiters">On, recruiters only</option><option value="public">On, everyone (banner)</option><option value="off">Off</option>
          </select>
        </label>
        {stored?.linkedin && <button className="justify-self-start text-[12px] text-faint hover:text-text" onClick={() => saveProfile({ id: "linkedin", updated: 0 } as OnlineProfile)}>Reset to the import</button>}
        <div className="grid gap-2 border-t border-line pt-3">
          <AiDraft label="Draft an About with AI" run={() => draftProfileText(settings, { kind: "linkedin-about", facts: factList, keywords: top, cfg: careerConfig(), limit: LI.about })} />
          {cur && <AiDraft label={`Draft the ${cur.title} description`} run={() => draftProfileText(settings, { kind: "linkedin-position", facts: factList, keywords: top, role: cur.title, cfg: careerConfig(), limit: LI.positionDescription })} />}
        </div>
      </section>
      <Checks checks={checks} />
    </div>
  );
}

function NaukriView({ keywords, backed }: { keywords: Keyword[]; backed: (k: Keyword) => boolean }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const stored = useProfiles((s) => s.rows.naukri);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const snap: NaukriSnapshot = useMemo(() => stored?.naukri ?? { headline: "", keySkills: factList.filter((f) => f.status === "active" && f.section === "skill").map((f) => (f.data as { name: string }).name), summary: "" }, [stored, factList]);
  const set = (patch: Partial<NaukriSnapshot>) => saveProfile({ id: "naukri", naukri: { ...snap, ...patch } } as OnlineProfile);
  const checks = useMemo(() => checkNaukri(snap, keywords, backed, factList), [snap, keywords, backed, factList]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="card grid content-start gap-3 p-4">
        <div><h3 className="font-medium">Your Naukri profile now</h3><p className="text-[12.5px] text-mute">Paste each section from your Naukri profile.</p></div>
        <Field label="Resume headline" value={snap.headline} limit={250} onChange={(v) => set({ headline: v })} />
        <Field label="Key skills (comma separated)" value={snap.keySkills.join(", ")} onChange={(v) => set({ keySkills: v.split(",").map((x) => x.trim()).filter(Boolean) })} />
        <Field label="Profile summary" value={snap.summary} rows={5} onChange={(v) => set({ summary: v })} />
        <AiDraft label="Draft a summary with AI" run={() => draftProfileText(settings, { kind: "naukri-summary", facts: factList, keywords: keywords.filter(backed).slice(0, 8).map((k) => k.term), cfg: careerConfig(), limit: 1000 })} />
      </section>
      <Checks checks={checks} />
    </div>
  );
}

function GithubView({ keywords }: { keywords: Keyword[] }) {
  const facts = useFacts((s) => s.facts);
  const stored = useProfiles((s) => s.rows.github);
  const snap = useMemo(() => ({ ...githubFromFacts(Object.values(facts)), readme: stored?.github?.readme ?? false }), [facts, stored]);
  const checks = useMemo(() => checkGithub(snap, keywords), [snap, keywords]);
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="card grid content-start gap-3 p-4">
        <h3 className="font-medium">Your GitHub</h3>
        <p className="text-[12.5px] text-mute">{snap.repos.length ? `${snap.repos.length} repos from your GitHub import in My details.` : "Import your GitHub in My details first."}</p>
        <label className="flex items-center gap-2 text-[13px]"><input type="checkbox" className="accent-[var(--color-accent)]" checked={snap.readme} onChange={(e) => saveProfile({ id: "github", github: { ...snap, readme: e.target.checked } } as OnlineProfile)} />I have a profile README</label>
      </section>
      <Checks checks={checks} />
    </div>
  );
}

/** An Ascent portfolio as the HTML its public page serves (title, description, viewport, text, links). */
function asHtml(c: PortfolioContent): string {
  const esc = (x: string) => x.replace(/[<>&"]/g, " ");
  const text: string[] = [c.name, c.headline, c.pitch];
  const walk = (s: PSection) => { text.push(s.title); for (const i of s.items) if (!i.hidden) text.push(i.title, i.subtitle ?? "", i.description ?? "", i.tags.join(" "), i.bullets.join(" ")); s.subsections.forEach(walk); };
  c.sections.filter((s) => !s.hidden).forEach(walk);
  return `<title>${esc([c.name, c.headline].filter(Boolean).join(" · "))}</title><meta name="description" content="${esc(c.pitch)}"><meta name="viewport" content="width=device-width">${c.socials.map((x) => `<a href="${esc(x.url)}">${esc(x.label)}</a>`).join("")}${c.email ? `<a href="mailto:${esc(c.email)}">email</a>` : ""}<main>${esc(text.join(" "))}</main>`;
}

function PortfolioView({ keywords }: { keywords: Keyword[] }) {
  const facts = useFacts((s) => s.facts);
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  useEffect(() => { initDocs(); }, []);
  const mine = useMemo(() => portfoliosOf(docs), [docs]);
  const publishedOf = (d: PDoc) => { const vs = pVersionsOf(versions, d.id); return (vs.find((v) => v.id === d.activeVersion) ?? vs[0])?.content ?? d.draft; };
  const stored = useProfiles((s) => s.rows.portfolio);
  const name = (Object.values(facts).find((f) => f.status === "active" && f.section === "basics" && (f.data as { field: string }).field === "name")?.data as { value?: string } | undefined)?.value ?? "";
  const linked = Object.values(facts).find((f) => f.status === "active" && f.section === "link" && (f.data as { label: string }).label === "Portfolio")?.data as { url?: string } | undefined;
  const [url, setUrl] = useState(stored?.portfolioUrl ?? linked?.url ?? "");
  const [checks, setChecks] = useState<ProfileCheck[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async () => {
    setBusy(true); setErr(""); setChecks(null);
    try {
      const res = await fetch("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url }) });
      const j = await res.json() as { html?: string; error?: string };
      if (!res.ok || !j.html) throw new Error(j.error ?? `Fetch failed (${res.status}).`);
      setChecks(checkPortfolioHtml(j.html, keywords, name));
      saveProfile({ id: "portfolio", portfolioUrl: url } as OnlineProfile);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <section className="card grid content-start gap-3 p-4">
        <h3 className="font-medium">Your portfolio site</h3>
        {mine.length > 0 && (
          <div className="grid gap-1.5">
            <p className="text-[12.5px] text-mute">Your Ascent portfolios are checked directly (their saved version), with no fetching:</p>
            <div className="flex flex-wrap gap-1.5">{mine.map((d) => <Button key={d.id} size="sm" onClick={() => setChecks(checkPortfolioHtml(asHtml(publishedOf(d)), keywords, name))}>Check “{d.title}”</Button>)}</div>
          </div>
        )}
        <p className="text-[12.5px] text-mute">{mine.length ? "Or a site hosted anywhere else:" : "A site hosted anywhere. Portfolios you build in Career → Portfolio are checked directly."}</p>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (url.trim()) void run(); }}>
          <input className={inputClass} placeholder="https://janedoe.dev" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button type="submit" variant="primary" disabled={busy || !url.trim()}>{busy ? <Loader2 size={14} className="animate-spin" /> : "Check"}</Button>
        </form>
        {err && <p className="text-[12.5px] text-bad">{err}</p>}
      </section>
      {checks ? <Checks checks={checks} /> : <p className="text-sm text-mute">Enter the address and press Check.</p>}
    </div>
  );
}
