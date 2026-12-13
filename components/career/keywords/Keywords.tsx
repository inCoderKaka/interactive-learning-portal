"use client";
// Career → Keywords (req5 C12, C13, C20): targets built from job descriptions, the keywords they share, and a grid of
// where each keyword appears in your resumes: present, missing but you have proof (add it), only practised on Ascent,
// or missing with no proof (learn it).

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Circle, CircleDot, Loader2, Plus, Sparkles, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { careerConfig } from "@/lib/career/config";
import { aiKeywords } from "@/lib/career/ai";
import { useFacts } from "@/lib/career/store";
import { initDocs, useDocs } from "@/lib/career/docs";
import { resumeLines } from "@/lib/career/resume/diff";
import { buildBank, mentions, mergeKeywords, type Cell, type Importance, type Keyword } from "@/lib/career/keywords/extract";
import { CATEGORY_LABEL } from "@/lib/career/keywords/dict";
import { factEvidence, learningEvidence } from "@/lib/career/keywords/evidence";
import { newTarget, saveTarget, useTargets, type Target } from "@/lib/career/keywords/store";
import { newId } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";
import { closeDrawer, openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";

const IMP: Record<Importance, { label: string; cls: string }> = {
  must: { label: "Must-have", cls: "text-bad border-bad/30 bg-bad/10" },
  team: { label: "Team signal", cls: "text-hld border-hld/30 bg-hld/10" },
  nice: { label: "Nice-to-have", cls: "text-mute border-line" },
};

/** The keyword list a target shows: free list from its JDs + AI + your additions, minus removals, with your overrides. */
export function targetKeywords(t: Target): Keyword[] {
  const cfg = careerConfig();
  let ks = buildBank(t.jds.map((j) => j.text), { mustHavePct: cfg.mustHavePct, max: 200 });
  if (cfg.keywordMethod !== "wordlist" && t.ai?.length) ks = mergeKeywords(ks, t.ai);
  ks = mergeKeywords(ks, t.added);
  const removed = new Set(t.removed.map((r) => r.toLowerCase()));
  const order: Importance[] = ["must", "team", "nice"];
  return ks.filter((k) => !removed.has(k.term.toLowerCase())).map((k) => ({ ...k, importance: t.importance[k.term] ?? k.importance }))
    .sort((a, b) => order.indexOf(a.importance) - order.indexOf(b.importance) || b.share - a.share || b.count - a.count);
}

export function Keywords() {
  const ready = useTargets((s) => s.ready);
  const targets = useTargets((s) => s.rows);
  const [sel, setSel] = useState<string | null>(null);
  useEffect(() => { useTargets.getState().init(); initDocs(); useFacts.getState().init(); }, []);
  const list = useMemo(() => Object.values(targets).filter((t) => !t.deleted).sort((a, b) => a.created - b.created), [targets]);
  const cur = list.find((t) => t.id === sel) ?? list[0];
  if (!ready) return <div className="grid h-40 place-items-center text-sm text-faint animate-pulse-soft">Loading…</div>;
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-center gap-1.5">
        {list.map((t) => (
          <button key={t.id} onClick={() => setSel(t.id)} className={cn("rounded-lg border px-3 py-1.5 text-[13px] transition", t.id === cur?.id ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>{t.name}</button>
        ))}
        <Button size="sm" variant={list.length ? "ghost" : "primary"} onClick={() => openDrawer("New target", <NewTarget onDone={(id) => setSel(id)} />)}><Plus size={13} />New target</Button>
      </div>
      {!cur ? (
        <div className="card max-w-2xl px-6 py-7">
          <h2 className="display text-xl font-semibold">What are you aiming at?</h2>
          <p className="mt-1 text-sm text-mute">A <b>target</b> is a role or team, like “Backend SDE 2, payments teams”. Paste a few job descriptions for it, and Ascent finds the keywords they share and shows where your resumes have them, and where you could add them because your details back them up.</p>
        </div>
      ) : <TargetView key={cur.id} t={cur} />}
    </div>
  );
}

function NewTarget({ onDone }: { onDone: (id: string) => void }) {
  const [name, setName] = useState("");
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (name.trim()) { const t = newTarget(name.trim()); onDone(t.id); closeDrawer(); openDrawer("Add a job description", <AddJd targetId={t.id} />, true); } }}>
      <label className="grid gap-1 text-[12.5px] text-mute">Role or team you&apos;re aiming at<input autoFocus className={inputClass} placeholder="Backend SDE 2, payments teams" value={name} onChange={(e) => setName(e.target.value)} /></label>
      <div><Button type="submit" variant="primary" disabled={!name.trim()}>Create</Button></div>
    </form>
  );
}

function AddJd({ targetId }: { targetId: string }) {
  const t = useTargets((s) => s.rows[targetId]);
  const [title, setTitle] = useState(""), [company, setCompany] = useState(""), [text, setText] = useState("");
  if (!t) return null;
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (text.trim().length > 40) { saveTarget({ ...t, jds: [...t.jds, { id: newId(), title: title.trim() || "Job description", company: company.trim(), text: text.trim(), at: Date.now() }] }); closeDrawer(); } }}>
      <p className="text-sm text-mute">Paste the full job description. Three to five JDs for the same kind of role give the clearest picture.</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[12.5px] text-mute">Role<input className={inputClass} placeholder="SDE 2, Payments" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
        <label className="grid gap-1 text-[12.5px] text-mute">Company<input className={inputClass} placeholder="Razorpay" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
      </div>
      <label className="grid gap-1 text-[12.5px] text-mute">Job description<textarea rows={12} autoFocus className={inputClass} value={text} onChange={(e) => setText(e.target.value)} /></label>
      <div><Button type="submit" variant="primary" disabled={text.trim().length <= 40}>Add</Button></div>
    </form>
  );
}

function TargetView({ t }: { t: Target }) {
  const cfg = useCareerConfig();
  const settings = useStore((s) => s.settings);
  const progress = useStore((s) => s.progress);
  const facts = useFacts((s) => s.facts);
  const docs = useDocs((s) => s.rows);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const [add, setAdd] = useState("");
  const keywords = useMemo(() => targetKeywords(t), [t]);
  const resumes = useMemo(() => Object.values(docs).filter((d) => d.kind === "resume" && !d.deleted).sort((a, b) => (a.role === b.role ? a.created - b.created : a.role === "base" ? -1 : 1)), [docs]);
  const texts = useMemo(() => Object.fromEntries(resumes.map((d) => [d.id, resumeLines(d.draft).join("\n")])), [resumes]);
  const factList = useMemo(() => Object.values(facts), [facts]);
  const rows = useMemo(() => keywords.map((k) => {
    const ev = factEvidence(factList, k, cfg);
    const learn = cfg.evidence === "work+education+learning" ? learningEvidence(k, progress) : [];
    const cells: Record<string, Cell> = {};
    for (const d of resumes) cells[d.id] = mentions(texts[d.id], k) ? "present" : ev.length ? "evidence" : learn.some((l) => l.studied) ? "practised" : "missing";
    return { k, ev, learn, cells };
  }), [keywords, factList, cfg, progress, resumes, texts]);
  const shown = all ? rows : rows.slice(0, cfg.keywordsShown);

  const runAi = async () => {
    setBusy(true); setErr(null);
    try { saveTarget({ ...t, ai: await aiKeywords(settings, t.jds.map((j) => j.text)) }); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const setImp = (k: Keyword) => { const order: Importance[] = ["must", "team", "nice"]; saveTarget({ ...t, importance: { ...t.importance, [k.term]: order[(order.indexOf(k.importance) + 1) % 3] } }); };

  return (
    <div className="grid gap-5">
      <section className="grid gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="display text-lg font-semibold">{t.name}</h2>
          <span className="text-[12.5px] text-faint">{t.jds.length} job description{t.jds.length === 1 ? "" : "s"}</span>
          <div className="ml-auto flex gap-1.5">
            <Button size="sm" variant="ghost" onClick={() => openDrawer("Add a job description", <AddJd targetId={t.id} />, true)}><Plus size={13} />Add JD</Button>
            {aiReady(settings) && cfg.keywordMethod !== "wordlist" && <Button size="sm" variant="ghost" disabled={busy || !t.jds.length} onClick={runAi}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}{t.ai ? "Refresh AI keywords" : "Find more with AI"}</Button>}
            <Button size="sm" variant="ghost" aria-label="Delete target" onClick={() => { if (confirm(`Delete the target “${t.name}”?`)) saveTarget({ ...t, deleted: Date.now() }); }}><Trash2 size={13} /></Button>
          </div>
        </div>
        {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
        <div className="flex flex-wrap gap-1.5">
          {t.jds.map((j) => (
            <span key={j.id} className="inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1 text-[12px] text-mute">
              {[j.title, j.company].filter(Boolean).join(" · ")}
              <button aria-label="Remove JD" className="text-faint hover:text-bad" onClick={() => saveTarget({ ...t, jds: t.jds.filter((x) => x.id !== j.id) })}><X size={11} /></button>
            </span>
          ))}
        </div>
      </section>

      {!t.jds.length ? <p className="text-sm text-mute">Add a job description to see its keywords.</p> : (
        <section className="grid gap-2">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mute">
            <span className="inline-flex items-center gap-1"><Check size={13} className="text-ok" />in the resume</span>
            <span className="inline-flex items-center gap-1"><CircleDot size={13} className="text-hld" />missing, but your details back it: add it</span>
            <span className="inline-flex items-center gap-1"><Circle size={12} className="text-ai" />practised on Ascent, not used at work</span>
            <span className="inline-flex items-center gap-1"><X size={13} className="text-bad" />no proof yet: learn it</span>
          </div>
          {!resumes.length && <p className="text-[13px] text-warn">Make a base resume in the Resumes tab to see where each keyword appears.</p>}
          <div className="overflow-x-auto rounded-xl border border-line">
            <table className="w-full min-w-[560px] text-[13px]">
              <thead>
                <tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute">
                  <th className="px-3 py-2 font-medium">Keyword</th>
                  <th className="px-2 py-2 font-medium">Weight</th>
                  {resumes.map((d) => <th key={d.id} className="px-2 py-2 text-center font-medium">{d.role === "base" ? "Base" : d.title}</th>)}
                  <th className="px-3 py-2 font-medium">Proof in your details</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {shown.map(({ k, ev, learn, cells }) => (
                  <tr key={k.term} className="border-b border-line/60 last:border-0 hover:bg-white/[0.02]">
                    <td className="px-3 py-2">
                      <div className="font-medium">{k.term}</div>
                      <div className="text-[11px] text-faint">{k.category === "other" ? "from the AI" : CATEGORY_LABEL[k.category]}{k.share ? ` · ${Math.round(k.share * 100)}% of JDs` : ""}</div>
                    </td>
                    <td className="px-2 py-2"><button title="Change weight" onClick={() => setImp(k)} className={cn("rounded-full border px-2 py-px text-[10.5px] font-medium", IMP[k.importance].cls)}>{IMP[k.importance].label}</button></td>
                    {resumes.map((d) => {
                      const c = cells[d.id];
                      return (
                        <td key={d.id} className="px-2 py-2 text-center">
                          {c === "present" ? <Check size={15} className="mx-auto text-ok" aria-label="In the resume" />
                            : c === "evidence" ? <Link href={`/career/resumes?doc=${d.id}&kw=${encodeURIComponent(k.term)}`} title={`Add it: backed by ${ev[0]?.title}`} className="inline-grid place-items-center"><CircleDot size={15} className="text-hld" aria-label="Add it" /></Link>
                            : c === "practised" ? <span title="Practised on Ascent, not used at work yet" className="inline-grid place-items-center"><Circle size={13} className="text-ai" /></span>
                            : <X size={15} className="mx-auto text-bad/70" aria-label="No proof" />}
                        </td>
                      );
                    })}
                    <td className="max-w-[260px] px-3 py-2 text-[12px] text-mute">
                      {ev.length ? <span className="line-clamp-2">{ev.slice(0, 2).map((e) => e.title).join(" · ")}{ev.length > 2 ? ` +${ev.length - 2}` : ""}</span>
                        : learn.length ? <span className="inline-flex flex-wrap items-center gap-1">{learn.some((l) => l.studied) ? "Practised: " : <><BookOpen size={12} />Learn it: </>}{learn.slice(0, 2).map((l) => <Link key={l.topicId} href={l.href} className="underline decoration-line underline-offset-2 hover:text-text">{l.title}</Link>)}</span>
                        : <span className="text-faint">None yet</span>}
                    </td>
                    <td className="px-2 py-2"><button aria-label={`Remove ${k.term}`} className="rounded p-1 text-faint hover:text-bad" onClick={() => saveTarget({ ...t, removed: [...t.removed, k.term] })}><X size={13} /></button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {rows.length > cfg.keywordsShown && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</Button>}
            <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); const term = add.trim(); if (term) { saveTarget({ ...t, added: [...t.added, { term, category: "other", importance: "nice", share: 0, count: 0, aliases: [term], source: "you" }], removed: t.removed.filter((r) => r.toLowerCase() !== term.toLowerCase()) }); setAdd(""); } }}>
              <input className={cn(inputClass, "h-8 w-48 py-1")} placeholder="Add a keyword" value={add} onChange={(e) => setAdd(e.target.value)} />
              <Button size="sm" type="submit" disabled={!add.trim()}>Add</Button>
            </form>
            {t.removed.length > 0 && <button className="text-[12px] text-faint hover:text-text" onClick={() => saveTarget({ ...t, removed: [] })}>Bring back {t.removed.length} removed</button>}
          </div>
        </section>
      )}
    </div>
  );
}
