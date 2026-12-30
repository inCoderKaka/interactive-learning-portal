"use client";
// Every word a job asks for, against what you'd send: the same resumes and portfolios the job kit shows, and what in your
// details backs each one. Your own changes (weight, added, removed) are kept with the job.
import { useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Check, Circle, CircleDot, LayoutTemplate, Loader2, Sparkles, X } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { aiKeywords } from "@/lib/career/ai";
import { saveJob, type Job } from "@/lib/career/apply/store";
import { CATEGORY_LABEL } from "@/lib/career/keywords/dict";
import { factEvidence, learningEvidence } from "@/lib/career/keywords/evidence";
import { mentions, type Cell, type Importance, type Keyword } from "@/lib/career/keywords/extract";
import { emptyKw, jobKeywords } from "@/lib/career/keywords/job";
import { useFacts } from "@/lib/career/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import type { Option } from "./options";

const IMP: Record<Importance, { label: string; cls: string }> = {
  must: { label: "Must-have", cls: "text-bad border-bad/30 bg-bad/10" },
  team: { label: "Team signal", cls: "text-hld border-hld/30 bg-hld/10" },
  nice: { label: "Nice-to-have", cls: "text-mute border-line" },
};

export function JobKeywords({ j, options }: { j: Job; options: Option[] }) {
  const cfg = useCareerConfig();
  const settings = useStore((s) => s.settings);
  const progress = useStore((s) => s.progress);
  const facts = useFacts((s) => s.facts);
  const [busy, setBusy] = useState(false), [err, setErr] = useState<string | null>(null);
  const [all, setAll] = useState(false), [add, setAdd] = useState("");
  const kw = j.kw ?? emptyKw();
  const keywords = useMemo(() => jobKeywords(j, cfg.keywordMethod), [j, cfg.keywordMethod]);
  const cols = options;
  const factList = useMemo(() => Object.values(facts), [facts]);
  const rows = useMemo(() => keywords.map((k) => {
    const ev = factEvidence(factList, k, cfg);
    const learn = cfg.evidence === "work+education+learning" ? learningEvidence(k, progress) : [];
    const cells: Record<string, Cell> = {};
    for (const c of cols) cells[c.id] = mentions(c.text, k) ? "present" : ev.length ? "evidence" : learn.some((l) => l.studied) ? "practised" : "missing";
    return { k, ev, learn, cells };
  }), [keywords, factList, cfg, progress, cols]);
  const shown = all ? rows : rows.slice(0, cfg.keywordsShown);
  const save = (patch: Partial<typeof kw>) => saveJob({ ...j, kw: { ...kw, ...patch } });
  const addWord = () => {
    const term = add.trim(), have = keywords.find((k) => k.term.toLowerCase() === term.toLowerCase() || k.aliases.some((a) => a.toLowerCase() === term.toLowerCase()));
    if (!term) return;
    if (!have) save({ added: [...kw.added.filter((k) => k.term.toLowerCase() !== term.toLowerCase()), { term, category: "other", importance: "nice", share: 0, count: 0, aliases: [term], source: "you" }], removed: kw.removed.filter((r) => r.toLowerCase() !== term.toLowerCase()) });
    // a new word goes last, which can be past the rows shown: show them all, and say what happened
    setAll(true); setAdd(""); toast(have ? `${have.term} is already in this list` : `Added: ${term}`);
  };

  const runAi = async () => {
    setBusy(true); setErr(null);
    try { save({ ai: await aiKeywords(settings, [j.jd ?? ""]) }); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  const setImp = (k: Keyword) => { const order: Importance[] = ["must", "team", "nice"]; save({ importance: { ...kw.importance, [k.term]: order[(order.indexOf(k.importance) + 1) % 3] } }); };

  return (
    <section className="grid gap-2" aria-label="Keywords">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-[13.5px] text-mute">{keywords.length} found in the posting</span>
        {aiReady(settings) && cfg.keywordMethod !== "wordlist" && <Button size="sm" variant="ghost" className="ml-auto" disabled={busy} onClick={runAi}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}{kw.ai ? "Refresh AI keywords" : "Find more with AI"}</Button>}
      </div>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[13px] text-bad">{err}</p>}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-mute">
        <span className="inline-flex items-center gap-1"><Check size={13} className="text-ok" />in it</span>
        <span className="inline-flex items-center gap-1"><CircleDot size={13} className="text-hld" />missing, but your details back it: add it</span>
        <span className="inline-flex items-center gap-1"><Circle size={12} className="text-ai" />practised on Ascent, not used at work</span>
        <span className="inline-flex items-center gap-1"><X size={13} className="text-bad" />no proof yet: learn it</span>
      </div>
      {!cols.length && <p className="text-[13px] text-warn">Make a resume or upload yours, and this shows where each keyword appears.</p>}
      {!keywords.length ? <p className="text-[13px] text-mute">No known keywords in this description. Add your own below{aiReady(settings) ? ", or find more with AI" : ""}.</p> : (
        <div className="plate overflow-x-auto">
          <table className="w-full min-w-[560px] text-[13px]">
            <thead>
              <tr className="border-b border-line bg-panel text-left text-[11.5px] text-mute">
                <th className="px-3 py-2 font-medium">Keyword</th>
                <th className="px-2 py-2 font-medium">Weight</th>
                {cols.map((c) => <th key={c.id} className="px-2 py-2 text-center font-medium" title={c.made ? "Made for this job" : undefined}>{c.kind === "portfolio" && <LayoutTemplate size={11} className="mr-1 inline" />}{c.label}{c.made && <span className="text-accent"> •</span>}</th>)}
                <th className="px-3 py-2 font-medium">Proof in your details</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {shown.map(({ k, ev, learn, cells }) => (
                <tr key={k.term} className="border-b border-line/60 last:border-0 hover:bg-text/[0.03]">
                  <td className="px-3 py-2">
                    <div className="font-medium">{k.term}</div>
                    <div className="text-[11px] text-faint">{k.source === "you" ? "added by you" : k.category === "other" ? "from the AI" : CATEGORY_LABEL[k.category]}{k.count > 1 ? ` · said ${k.count}×` : ""}</div>
                  </td>
                  <td className="px-2 py-2"><button title="Change weight" onClick={() => setImp(k)} className={cn("chip px-2 py-px text-[10.5px] font-medium", IMP[k.importance].cls)}>{IMP[k.importance].label}</button></td>
                  {cols.map((c) => {
                    const cell = cells[c.id];
                    return (
                      <td key={c.id} className="px-2 py-2 text-center">
                        {cell === "present" ? <Check size={15} className="mx-auto text-ok" aria-label="In it" />
                          : cell === "evidence" ? <Link href={c.href(k.term)} title={`Add it: backed by ${ev[0]?.title}`} className="inline-grid place-items-center"><CircleDot size={15} className="text-hld" aria-label="Add it" /></Link>
                          : cell === "practised" ? <span title="Practised on Ascent, not used at work yet" className="inline-grid place-items-center"><Circle size={13} className="text-ai" /></span>
                          : <X size={15} className="mx-auto text-bad/70" aria-label="No proof" />}
                      </td>
                    );
                  })}
                  <td className="max-w-[260px] px-3 py-2 text-[12px] text-mute">
                    {ev.length ? <span className="line-clamp-2">{ev.slice(0, 2).map((e) => e.title).join(" · ")}{ev.length > 2 ? ` +${ev.length - 2}` : ""}</span>
                      : learn.length ? <span className="inline-flex flex-wrap items-center gap-1">{learn.some((l) => l.studied) ? "Practised: " : <><BookOpen size={12} />Learn it: </>}{learn.slice(0, 2).map((l) => <Link key={l.topicId} href={l.href} className="underline decoration-line underline-offset-2 hover:text-text">{l.title}</Link>)}</span>
                      : <span className="text-faint">None yet</span>}
                  </td>
                  <td className="px-2 py-2"><button aria-label={`Remove ${k.term}`} className="icn p-1 text-faint hover:text-bad" onClick={() => save({ removed: [...kw.removed, k.term] })}><X size={13} /></button></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {rows.length > cfg.keywordsShown && <Button size="sm" variant="ghost" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${rows.length}`}</Button>}
        <form className="flex gap-1.5" onSubmit={(e) => { e.preventDefault(); addWord(); }}>
          <input className={cn(inputClass, "h-8 w-48 py-1")} placeholder="Add a keyword" value={add} onChange={(e) => setAdd(e.target.value)} />
          <Button size="sm" type="submit" disabled={!add.trim()}>Add</Button>
        </form>
        {kw.removed.length > 0 && <button className="text-[12px] text-faint hover:text-text" onClick={() => save({ removed: [] })}>Bring back {kw.removed.length} removed</button>}
      </div>
    </section>
  );
}
