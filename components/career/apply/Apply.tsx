"use client";
// Career → Apply (req5 C17–C19): the Apply kit for one job (best resume, details with copy buttons, saved answers, AI
// drafts for new questions), a small application log that freezes the exact resume version sent, and one-click prep.

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowDownToLine, BookOpen, ExternalLink, GitBranch, Loader2, Mic, Plus, Search, Sparkles, Trash2 } from "lucide-react";
import { useLinks } from "@/components/portfolio/List";
import { asP, freezeVersion, isLive, pVersionsOf, shareUrl } from "@/lib/portfolio/store";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { draftAnswer } from "@/lib/career/ai";
import { addFact } from "@/lib/career/merge";
import { useActive, useFacts } from "@/lib/career/store";
import { createDoc, initDocs, latestVersion, setVersion, snapshot, useDocs, useVersions } from "@/lib/career/docs";
import { resumeLines } from "@/lib/career/resume/diff";
import { compileResume, downloadPdf } from "@/lib/career/resume/export";
import { buildBank } from "@/lib/career/keywords/extract";
import { rankResumes, yearsOfExperience } from "@/lib/career/apply/rank";
import { logApplication, saveApplication, useApplications, type Application } from "@/lib/career/apply/store";
import { APPLY_LABEL, BASIC_LABEL } from "@/lib/career/forms";
import { SALARY_LABEL } from "@/lib/career/config";
import { htmlToMarkdown } from "@/lib/notes/import/read";
import { todayISO } from "@/lib/srs";
import { COMPANY_LIST } from "@/content/companies/registry";
import type { FieldData, SectionData } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import { CopyButton } from "../Copy";
import { ExtensionCard } from "./ExtensionCard";
import { useTargets } from "@/lib/career/keywords/store";

export function Apply() {
  const apps = useApplications((s) => s.rows);
  const [tab, setTab] = useState<"kit" | "log">("kit");
  useEffect(() => { useApplications.getState().init(); initDocs(); useFacts.getState().init(); useTargets.getState().init(); }, []);
  const n = Object.values(apps).filter((a) => !a.deleted).length;
  return (
    <div className="grid gap-4">
      <div className="flex gap-1 self-start rounded-lg border border-line p-1" role="tablist" aria-label="Apply">
        <button role="tab" aria-selected={tab === "kit"} onClick={() => setTab("kit")} className={cn("rounded-md px-3 py-1 text-[13px]", tab === "kit" ? "bg-panel2 text-text" : "text-mute hover:text-text")}>Apply kit</button>
        <button role="tab" aria-selected={tab === "log"} onClick={() => setTab("log")} className={cn("rounded-md px-3 py-1 text-[13px]", tab === "log" ? "bg-panel2 text-text" : "text-mute hover:text-text")}>Applications{n ? <span className="num ml-1.5 text-faint">{n}</span> : null}</button>
      </div>
      {tab === "kit" ? <Kit onLogged={() => setTab("log")} /> : <Log />}
    </div>
  );
}

function companyOf(name: string) {
  const n = name.trim().toLowerCase();
  return n ? COMPANY_LIST.find((c) => c.name.toLowerCase() === n || c.id === n || n.startsWith(c.name.toLowerCase())) : undefined;
}

function Kit({ onLogged }: { onLogged: () => void }) {
  const cfg = useCareerConfig();
  const router = useRouter();
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const [link, setLink] = useState(""), [jd, setJd] = useState(""), [company, setCompany] = useState(""), [role, setRole] = useState("");
  const [busy, setBusy] = useState<string | null>(null), [err, setErr] = useState("");
  const [pick, setPick] = useState<string | null>(null);
  const { links: shareLinks } = useLinks();
  const [plink, setPlink] = useState("");
  const liveLinks = useMemo(() => (shareLinks ?? []).filter((l) => isLive(l, asP(docs[l.document_id])) && docs[l.document_id]), [shareLinks, docs]);
  const resumes = useMemo(() => Object.values(docs).filter((d) => d.kind === "resume" && !d.deleted), [docs]);
  const kws = useMemo(() => (jd.trim().length > 40 ? buildBank([jd], { mustHavePct: 100, max: 40 }) : []), [jd]);
  const ranked = useMemo(() => rankResumes(resumes.map((d) => ({ id: d.id, title: d.role === "base" ? "Base resume" : d.title, text: resumeLines(d.draft).join("\n") })), kws), [resumes, kws]);
  const chosen = resumes.find((d) => d.id === (pick ?? ranked[0]?.id));

  const fetchJob = async () => {
    setBusy("fetch"); setErr("");
    try {
      const res = await fetch("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) });
      const j = await res.json() as { html?: string; error?: string };
      if (!res.ok || !j.html) throw new Error(j.error ?? "Could not fetch the page.");
      const md = htmlToMarkdown(j.html);
      if (md.length < 300) throw new Error("The job page returned little text (it's probably built with JavaScript). Paste the job description instead.");
      setJd(md.slice(0, 20000));
      const title = j.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "";
      if (!role && title) setRole(title.split(/[|–-]/)[0].trim().slice(0, 80));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(null); }
  };

  const download = async () => {
    if (!chosen) return;
    setBusy("pdf");
    const r = await compileResume(chosen.draft);
    setBusy(null);
    if (!r.pdf) { setErr(r.error ?? "Could not build the PDF."); return; }
    const name = (chosen.draft.header.name || "Resume").replace(/\s+/g, "_");
    downloadPdf(r.pdf, `${name}_Resume${company ? `_${company.replace(/\W+/g, "")}` : ""}.pdf`);
  };

  const makeVariant = () => {
    const base = resumes.find((d) => d.role === "base");
    if (!base) return;
    const v = latestVersion(versions, base.id) ?? snapshot(base, "manual");
    const d = createDoc(structuredClone(base.draft), { title: [company, role].filter(Boolean).join(" · ") || "New variant", target: [company, role].filter(Boolean).join(" · "), role: "variant", parentId: base.id, basedOn: v?.id });
    router.push(`/career/resumes?doc=${d.id}`);
  };

  const log = () => {
    if (!company.trim() && !role.trim()) { setErr("Add the company or the role first."); return; }
    let version = chosen ? latestVersion(versions, chosen.id) : undefined;
    if (chosen && (!version || chosen.draftAt > (chosen.versionedAt ?? 0))) version = snapshot(chosen, "manual", `Sent to ${company || role}`) ?? version;
    if (version && cfg.freezeOnLog === "auto") setVersion(version, { frozen: { at: Date.now(), note: [company, role].filter(Boolean).join(", ") } });
    // the portfolio link sent (req6 P18): its published version is frozen too, so you know what they saw
    const sent = liveLinks.find((l) => l.id === plink);
    if (sent && cfg.freezeOnLog === "auto") {
      const pd = asP(docs[sent.document_id]);
      const pv = pd ? pVersionsOf(versions, pd.id).find((v) => v.id === pd.activeVersion) ?? pVersionsOf(versions, pd.id)[0] : undefined;
      if (pv) freezeVersion(pv, `Sent to ${[company, role].filter(Boolean).join(", ")}`);
    }
    logApplication({ company: company.trim(), role: role.trim(), link: link.trim() || undefined, jd: jd.trim() || undefined, appliedOn: todayISO(), stage: cfg.stages[0].id, docId: chosen?.id, versionId: version?.id, versionN: version?.n, portfolioLink: sent ? shareUrl(sent.token) : undefined });
    onLogged();
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]">
      <div className="grid min-w-0 content-start gap-4">
        <section className="card grid gap-3 p-4">
          <h3 className="font-medium">The job</h3>
          <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (link.trim()) void fetchJob(); }}>
            <input className={inputClass} placeholder="Paste the job link (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
            <Button type="submit" disabled={!link.trim() || busy === "fetch"}>{busy === "fetch" ? <Loader2 size={14} className="animate-spin" /> : "Fetch"}</Button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2">
            <input className={inputClass} placeholder="Company" value={company} onChange={(e) => setCompany(e.target.value)} />
            <input className={inputClass} placeholder="Role" value={role} onChange={(e) => setRole(e.target.value)} />
          </div>
          <textarea rows={6} className={inputClass} placeholder="…or paste the job description" value={jd} onChange={(e) => setJd(e.target.value)} />
          {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
        </section>

        <section className="card grid gap-3 p-4">
          <div className="flex items-center gap-2"><h3 className="font-medium">Resume for this job</h3>{kws.length > 0 && <span className="text-[12px] text-faint">{kws.length} keywords in the JD</span>}</div>
          {!resumes.length ? <p className="text-[13px] text-mute">Make a base resume in the Resumes tab first.</p> : (
            <>
              <ul className="grid gap-1.5">
                {(kws.length ? ranked : resumes.map((d) => ({ id: d.id, title: d.role === "base" ? "Base resume" : d.title, pct: 0, missing: [] as string[], covered: 0, total: 0 }))).map((r, i) => (
                  <li key={r.id}>
                    <label className={cn("flex cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-[13px]", (pick ?? ranked[0]?.id ?? resumes[0]?.id) === r.id ? "border-accent/50 bg-accent/5" : "border-line")}>
                      <input type="radio" name="resume" className="accent-[var(--color-accent)]" checked={(pick ?? ranked[0]?.id ?? resumes[0]?.id) === r.id} onChange={() => setPick(r.id)} />
                      <span className="min-w-0 flex-1">{r.title}{i === 0 && kws.length > 0 && <span className="ml-2 text-[11px] text-ok">best match</span>}{kws.length > 0 && r.missing.length > 0 && <span className="block truncate text-[11.5px] text-faint">Missing: {r.missing.slice(0, 6).join(", ")}</span>}</span>
                      {kws.length > 0 && <span className="num text-[12px] text-mute">{r.pct}%</span>}
                    </label>
                  </li>
                ))}
              </ul>
              <div className="flex flex-wrap gap-2">
                <Button size="sm" variant="primary" disabled={!chosen || busy === "pdf"} onClick={download}>{busy === "pdf" ? <Loader2 size={13} className="animate-spin" /> : <ArrowDownToLine size={13} />}Download PDF</Button>
                <Button size="sm" variant="ghost" onClick={makeVariant}><GitBranch size={13} />Make a variant for this job</Button>
              </div>
            </>
          )}
          <div className="grid gap-2 border-t border-line pt-3">
            {liveLinks.length > 0 && (
              <label className="grid gap-1 text-[12.5px] text-mute">Portfolio link sent (optional)
                <select value={plink} onChange={(e) => setPlink(e.target.value)} className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px] text-text">
                  <option value="">None</option>
                  {liveLinks.map((l) => <option key={l.id} value={l.id}>{docs[l.document_id]?.title}{l.label ? ` · ${l.label}` : ""}</option>)}
                </select>
              </label>
            )}
            <div><Button variant="soft" onClick={log}><Plus size={14} />Log this application</Button></div>
            <p className="mt-1.5 text-[12px] text-faint">Logging {cfg.freezeOnLog === "auto" ? "freezes" : "records"} the exact resume version you send, so you always know what each company received.</p>
          </div>
        </section>

        <Answers jd={jd} company={company} aiOn={aiReady(settings)} />
      </div>
      <div className="grid min-w-0 content-start gap-4">
        <Details facts={Object.values(facts)} />
        <ExtensionCard />
      </div>
    </div>
  );
}

function Details({ facts }: { facts: ReturnType<typeof useFacts.getState>["facts"][string][] }) {
  const cfg = useCareerConfig();
  const field = (s: "basics" | "apply", f: string) => (facts.find((x) => x.status === "active" && x.section === s && (x.data as FieldData).field === f)?.data as FieldData | undefined)?.value ?? "";
  const exps = facts.filter((f) => f.status === "active" && f.section === "experience").map((f) => f.data as SectionData["experience"]);
  const cur = exps.find((e) => !e.end || /present/i.test(e.end));
  const edu = facts.find((f) => f.status === "active" && f.section === "education")?.data as SectionData["education"] | undefined;
  const links = facts.filter((f) => f.status === "active" && f.section === "link").map((f) => f.data as SectionData["link"]);
  const rows: [string, string][] = [
    ...(["name", "email", "phone", "location"] as const).map((f) => [BASIC_LABEL[f], field("basics", f)] as [string, string]),
    ["Current role", cur?.role ?? ""], ["Current company", cur?.org ?? ""], ["Years of experience", String(yearsOfExperience(facts) || "")],
    ["Highest education", edu ? [edu.degree, edu.field, edu.school].filter(Boolean).join(", ") : ""],
    ...links.map((l) => [l.label || "Link", l.url] as [string, string]),
    ...cfg.applyFields.map((f) => [`${APPLY_LABEL[f]}${/Ctc$/.test(f) && SALARY_LABEL[cfg.salaryUnit] ? ` (${SALARY_LABEL[cfg.salaryUnit]})` : ""}`, field("apply", f)] as [string, string]),
  ];
  const copyText = (k: string, v: string) => (cfg.copyFormat === "label-value" ? `${k}: ${v}` : v);
  return (
    <section className="card grid min-w-0 content-start gap-2 p-4">
      <div><h3 className="font-medium">Your details, ready to copy</h3><p className="text-[12.5px] text-mute">From My details. Missing ones are worth filling in there once.</p></div>
      <ul className="grid min-w-0 gap-1">
        {rows.map(([k, v]) => (
          <li key={k + v} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-white/[0.03]">
            <span className="w-36 shrink-0 text-[12px] text-mute">{k}</span>
            <span title={v} className={cn("min-w-0 flex-1 truncate text-[13px]", !v && "text-faint")}>{v || "—"}</span>
            {v && <CopyButton text={copyText(k, v)} />}
          </li>
        ))}
      </ul>
      <CopyButton text={rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")} label="Copy all" className="justify-self-start" />
    </section>
  );
}

function Answers({ jd, company, aiOn }: { jd: string; company: string; aiOn: boolean }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const saved = useActive("answer");
  const [q, setQ] = useState(""), [find, setFind] = useState(""), [draft, setDraft] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const shown = saved.filter((a) => !find || `${a.data.question} ${a.data.answer} ${a.data.tags.join(" ")}`.toLowerCase().includes(find.toLowerCase()));
  return (
    <section className="card grid gap-3 p-4">
      <h3 className="font-medium">Saved answers</h3>
      {saved.length > 3 && <div className="relative"><Search size={13} className="absolute left-3 top-2.5 text-faint" /><input className={cn(inputClass, "pl-8")} placeholder="Find an answer" value={find} onChange={(e) => setFind(e.target.value)} /></div>}
      {!saved.length && <p className="text-[12.5px] text-faint">None yet. Add them in My details, or draft one below.</p>}
      <ul className="grid gap-1.5">
        {shown.map((a) => (
          <li key={a.id} className="rounded-lg border border-line px-3 py-2">
            <div className="flex items-start gap-2"><span className="min-w-0 flex-1 text-[13px] font-medium">{a.data.question}</span><CopyButton text={a.data.answer} /></div>
            <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-mute">{a.data.answer}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 border-t border-line pt-3">
        <label className="grid gap-1 text-[12.5px] text-mute">A question this form asks
          <input className={inputClass} placeholder="Why do you want to join us?" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {aiOn ? (
          <Button size="sm" variant="ghost" disabled={!q.trim() || busy} onClick={async () => { setBusy(true); setErr(""); try { setDraft(await draftAnswer(settings, { question: q, jd, company, facts: Object.values(facts), saved: saved.map((a) => a.data) })); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Draft an answer with AI
          </Button>
        ) : <p className="text-[12px] text-faint">With an AI key (Settings → AI), Ascent drafts answers from your details.</p>}
        {err && <p className="text-[12px] text-bad">{err}</p>}
        {(draft || (!aiOn && q)) && (
          <>
            <textarea rows={5} className={inputClass} value={draft} placeholder="Your answer" onChange={(e) => setDraft(e.target.value)} />
            <div className="flex gap-2">
              <CopyButton text={draft} />
              <Button size="sm" disabled={!draft.trim() || !q.trim()} onClick={() => { write([addFact("answer", { question: q.trim(), answer: draft.trim(), tags: [] })]); setQ(""); setDraft(""); }}>Save for next time</Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}

function Log() {
  const cfg = useCareerConfig();
  const apps = useApplications((s) => s.rows);
  const docs = useDocs((s) => s.rows);
  const list = useMemo(() => Object.values(apps).filter((a) => !a.deleted).sort((a, b) => b.appliedOn.localeCompare(a.appliedOn) || b.created - a.created), [apps]);
  if (!list.length) return <div className="card max-w-xl px-6 py-7 text-sm text-mute">No applications logged yet. Use “Log this application” in the Apply kit; it remembers the exact resume version you sent.</div>;
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[820px] text-[13px]">
        <thead><tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute">
          <th className="px-3 py-2 font-medium">Company · role</th><th className="px-2 py-2 font-medium">Applied</th><th className="px-2 py-2 font-medium">Resume sent</th><th className="px-2 py-2 font-medium">Status</th><th className="px-2 py-2 font-medium">Interview</th><th className="px-2 py-2 font-medium">Prep</th><th />
        </tr></thead>
        <tbody>
          {list.map((a) => <LogRow key={a.id} a={a} docTitle={a.docId ? (docs[a.docId]?.role === "base" ? "Base" : docs[a.docId]?.title) : undefined} stages={cfg.stages} />)}
        </tbody>
      </table>
    </div>
  );
}

function LogRow({ a, docTitle, stages }: { a: Application; docTitle?: string; stages: { id: string; label: string; color: string }[] }) {
  const co = companyOf(a.company);
  const [notes, setNotes] = useState(false);
  const stage = stages.find((s) => s.id === a.stage) ?? stages[0];
  return (
    <>
      <tr className="border-b border-line/60 align-top hover:bg-white/[0.02]">
        <td className="px-3 py-2">
          <div className="font-medium">{a.company || "—"}</div>
          <div className="text-[12px] text-mute">{a.role}{a.link && <a href={a.link} target="_blank" rel="noreferrer" className="ml-1.5 inline-flex text-faint hover:text-text"><ExternalLink size={11} /></a>}{a.portfolioLink && <a href={a.portfolioLink} target="_blank" rel="noreferrer" title="Portfolio link sent" className="ml-1.5 text-[11px] text-faint hover:text-text">portfolio</a>}</div>
        </td>
        <td className="num px-2 py-2 text-[12.5px] text-mute">{a.appliedOn}</td>
        <td className="px-2 py-2 text-[12.5px]">{a.docId ? <Link href={`/career/resumes?doc=${a.docId}`} className="hover:underline">{docTitle ?? "Resume"}{a.versionN ? ` · v${a.versionN}` : ""}</Link> : <span className="text-faint">—</span>}</td>
        <td className="px-2 py-2">
          <select aria-label="Status" value={a.stage} onChange={(e) => saveApplication({ ...a, stage: e.target.value })} className="rounded-md border border-line bg-panel2 px-2 py-1 text-[12.5px]" style={{ color: stage.color }}>
            {stages.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
          </select>
        </td>
        <td className="px-2 py-2"><input type="date" aria-label="Interview date" value={a.interviewAt ?? ""} onChange={(e) => saveApplication({ ...a, interviewAt: e.target.value || undefined, stage: e.target.value && a.stage === stages[0].id ? (stages.find((s) => s.id === "interview")?.id ?? a.stage) : a.stage })} className="rounded-md border border-line bg-panel2 px-2 py-1 text-[12.5px] text-text [color-scheme:dark]" /></td>
        <td className="px-2 py-2">
          <div className="flex flex-wrap gap-1.5 text-[12px]">
            {co && <Link href={`/learn/${co.qpage}`} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-mute hover:text-text"><BookOpen size={11} />{co.name} questions</Link>}
            <Link href={`/mock?kind=coding${co ? `&company=${co.id}` : ""}`} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-mute hover:text-text"><Mic size={11} />Mock</Link>
          </div>
        </td>
        <td className="px-2 py-2">
          <div className="flex gap-0.5">
            <button className="rounded px-1.5 text-[12px] text-faint hover:text-text" onClick={() => setNotes(!notes)}>{a.notes ? "Notes•" : "Notes"}</button>
            <button aria-label="Delete" className="rounded p-1 text-faint hover:text-bad" onClick={() => { if (confirm(`Delete the application to ${a.company || a.role}?`)) saveApplication({ ...a, deleted: Date.now() }); }}><Trash2 size={13} /></button>
          </div>
        </td>
      </tr>
      {notes && <tr className="border-b border-line/60"><td colSpan={7} className="px-3 pb-3"><textarea rows={2} className={inputClass} placeholder="Recruiter name, next steps…" defaultValue={a.notes ?? ""} onBlur={(e) => saveApplication({ ...a, notes: e.target.value || undefined })} /></td></tr>}
    </>
  );
}
