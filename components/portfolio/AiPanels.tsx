"use client";
// AI and source panels for the portfolio editor (req6 P10, P11, P12).
import { useMemo, useRef, useState } from "react";
import { Check, FileUp, Loader2, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { careerConfig } from "@/lib/career/config";
import { readImport } from "@/lib/career/import/run";
import { normText } from "@/lib/career/identity";
import type { Fact } from "@/lib/career/types";
import { proposeEdit, statsFromText, suggestStats, suggestSummaries, type ChatTurn, type Proposal, type StatSuggestion } from "@/lib/portfolio/ai";
import { addFacts, diffContent, itemFromFact, type PortfolioContent, type PSection } from "@/lib/portfolio/model";
import { Button, cn } from "@/components/ui";
import { closeDrawer } from "@/components/career/Drawer";

const NEED_KEY = <p className="rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[12.5px] text-warn">This needs an AI key: add one in Settings → AI (your key, your cost).</p>;

// ---------------------------------------------------------------- chat edits (P10)
export function ChatPanel({ c, set }: { c: PortfolioContent; set: (c: PortfolioContent) => void }) {
  const settings = useStore((s) => s.settings);
  const [turns, setTurns] = useState<(ChatTurn & { proposal?: Proposal; state?: "open" | "accepted" | "rejected" })[]>([]);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [ok, setOk] = useState<Record<number, boolean>>({});
  const abort = useRef<AbortController | null>(null);
  const lastAsk = useRef("");
  if (!aiReady(settings)) return NEED_KEY;

  const ask = async (req: string, temperature?: number) => {
    setBusy(true); setErr(null); lastAsk.current = req;
    abort.current = new AbortController();
    const hist = turns.map((t) => ({ role: t.role, text: t.text }));
    if (temperature === undefined) setTurns((t) => [...t, { role: "user", text: req }]);
    try {
      const p = await proposeEdit(settings, c, hist, req, { temperature, signal: abort.current.signal });
      setTurns((t) => [...t.map((x) => (x.state === "open" ? { ...x, state: "rejected" as const } : x)), { role: "assistant", text: p.reply, proposal: p.ops.length ? p : undefined, state: p.ops.length ? "open" : undefined }]);
    } catch (e) { if (!abort.current.signal.aborted) setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };

  return (
    <div className="flex h-full min-h-[60vh] flex-col gap-3">
      <p className="text-[12px] text-faint">Ask for changes in plain words: “tighten the Razorpay bullets”, “move Projects above Experience”, “split skills into languages and systems”. The AI only edits the section involved, and nothing changes until you accept.</p>
      <div className="grid flex-1 content-start gap-2 overflow-y-auto">
        {turns.map((t, i) => (
          <div key={i} className={cn("rounded-xl px-3 py-2 text-[13px]", t.role === "user" ? "ml-8 bg-accent/10" : "mr-4 border border-line")}>
            <p>{t.text}</p>
            {t.proposal && (
              <div className="mt-2 grid gap-1.5 border-t border-line pt-2">
                <ul className="grid gap-0.5 text-[12px] text-mute">{diffContent(c, t.proposal.next).map((d) => <li key={d.id + d.status}>· {d.title}: {d.status}</li>)}</ul>
                {t.proposal.warnings.map((w) => <p key={w} className="text-[12px] text-warn">{w}</p>)}
                {t.proposal.deletes.length > 0 && t.state === "open" && <label className="flex items-start gap-2 text-[12px] text-bad"><input type="checkbox" checked={!!ok[i]} onChange={(e) => setOk({ ...ok, [i]: e.target.checked })} className="mt-0.5 accent-[var(--color-bad)]" />Yes, delete {t.proposal.deletes.join(", ")}.</label>}
                {t.state === "open" ? (
                  <div className="flex flex-wrap gap-1.5">
                    <Button size="sm" variant="primary" disabled={t.proposal.deletes.length > 0 && !ok[i]} onClick={() => { set(t.proposal!.next); setTurns((x) => x.map((y, k) => (k === i ? { ...y, state: "accepted" } : y))); }}><Check size={13} />Accept</Button>
                    <Button size="sm" variant="ghost" onClick={() => setTurns((x) => x.map((y, k) => (k === i ? { ...y, state: "rejected" } : y)))}><X size={13} />Reject</Button>
                    <Button size="sm" variant="ghost" disabled={busy} onClick={() => ask(lastAsk.current, 0.9)}><RotateCcw size={13} />Try again</Button>
                  </div>
                ) : <span className={cn("text-[12px]", t.state === "accepted" ? "text-ok" : "text-faint")}>{t.state === "accepted" ? "Accepted: Undo takes it back." : "Not applied."}</span>}
              </div>
            )}
          </div>
        ))}
        {busy && <p className="inline-flex items-center gap-2 text-[12.5px] text-mute"><Loader2 size={13} className="animate-spin" />Working… <button onClick={() => abort.current?.abort()} className="text-faint underline">stop</button></p>}
        {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
      </div>
      <form className="sticky bottom-0 flex gap-1.5 bg-panel pt-1" onSubmit={(e) => { e.preventDefault(); if (text.trim() && !busy) { void ask(text.trim()); setText(""); } }}>
        <textarea rows={2} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }} placeholder="What should change?" aria-label="Ask for a change" className="min-w-0 flex-1 resize-none rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[13px] outline-none focus:border-accent/60" />
        <Button type="submit" variant="primary" disabled={busy || !text.trim()} aria-label="Send"><Send size={14} /></Button>
      </form>
    </div>
  );
}

// ---------------------------------------------------------------- add from a source (P11)
const keyOf = (t: string, s?: string) => `${normText(t)}|${normText(s ?? "")}`;
function existingKeys(c: PortfolioContent) {
  const keys = new Set<string>();
  const walk = (s: PSection) => { for (const i of s.items) keys.add(keyOf(i.title, i.subtitle)); s.subsections.forEach(walk); };
  c.sections.forEach(walk);
  return keys;
}

export function AddSourcePanel({ current, onApply }: { current: PortfolioContent; onApply: (c: PortfolioContent) => void }) {
  const settings = useStore((s) => s.settings);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [found, setFound] = useState<{ facts: Fact[]; known: number; method: string } | null>(null);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const file = useRef<HTMLInputElement>(null);
  const read = async (input: { kind: "paste"; text: string } | { kind: "resume"; file: File }) => {
    setBusy(true); setErr(null); setFound(null);
    try {
      const r = await readImport(input, settings, careerConfig());
      const keys = existingKeys(current);
      const facts = r.candidates.map((cand, i) => ({ id: `src${i}`, section: cand.section, key: "", data: cand.data, source: "paste", status: "active", created: 0, updated: 0 }) as Fact);
      // only what's new: anything already in the portfolio (same title and place) is left out
      const fresh = facts.filter((f) => { const it = itemFromFact(f); return it && ["experience", "project", "skill", "education", "certification"].includes(f.section) && !keys.has(keyOf(it.title, it.subtitle)); });
      setFound({ facts: fresh, known: facts.length - fresh.length, method: r.method === "ai" ? "with your AI key" : "with simple heading rules" });
      setPick(Object.fromEntries(fresh.map((f) => [f.id, true])));
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">Add from a resume (PDF or Word) or pasted text. Only things that aren&apos;t already in this portfolio are offered, and nothing existing is changed or removed. To add from your saved details instead, use “updates from your profile”.</p>
      <input ref={file} type="file" accept=".pdf,.docx,.txt,.md" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void read({ kind: "resume", file: f }); e.target.value = ""; }} />
      <div className="flex gap-2"><Button disabled={busy} onClick={() => file.current?.click()}><FileUp size={14} />Upload a document</Button></div>
      <textarea rows={6} value={text} onChange={(e) => setText(e.target.value)} placeholder="…or paste text (a resume, a LinkedIn About, a project write-up)" className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px]" />
      <div><Button disabled={busy || text.trim().length < 20} onClick={() => read({ kind: "paste", text })}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}Read it</Button></div>
      {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
      {found && (
        <div className="grid gap-2">
          <p className="text-[12.5px] text-mute">Read {found.method}: {found.facts.length} new item{found.facts.length === 1 ? "" : "s"}{found.known ? `, ${found.known} already here` : ""}.</p>
          <ul className="grid gap-1">{found.facts.map((f) => { const it = itemFromFact(f)!; return <li key={f.id}><label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!pick[f.id]} onChange={(e) => setPick({ ...pick, [f.id]: e.target.checked })} className="accent-[var(--color-accent)]" /><span className="flex-1">{it.title}{it.subtitle && <span className="text-faint"> · {it.subtitle}</span>}</span><span className="text-[11.5px] text-faint">{f.section}</span></label></li>; })}</ul>
          {found.facts.length > 0 && <div><Button variant="primary" onClick={() => { onApply(addFacts(current, found.facts.filter((f) => pick[f.id]).map((f) => ({ ...f, id: `x${Math.random().toString(36).slice(2)}` })))); closeDrawer(); }}><Check size={14} />Add {Object.values(pick).filter(Boolean).length}</Button></div>}
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------- proof numbers (P12)
export function StatsPanel({ current, onApply }: { current: PortfolioContent; onApply: (c: PortfolioContent) => void }) {
  const settings = useStore((s) => s.settings);
  const local = useMemo(() => statsFromText(current), [current]);
  const [ai, setAi] = useState<StatSuggestion[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [pick, setPick] = useState<Record<string, boolean>>({});
  const all = [...(ai ?? []), ...local];
  const k = (x: StatSuggestion) => `${x.value}|${x.label}`;
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">Three or four numbers near the top make your work concrete. These come from numbers already in your portfolio{aiReady(settings) ? "; the AI can group them into better ones" : ""}. Pick up to {4 - current.stats.length} more.</p>
      {aiReady(settings) && <div><Button disabled={busy} onClick={async () => { setBusy(true); setErr(null); try { setAi(await suggestStats(settings, current)); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}Suggest with AI</Button></div>}
      {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
      {all.length ? <ul className="grid gap-1">{all.map((x) => <li key={k(x)}><label className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!pick[k(x)]} onChange={(e) => setPick({ ...pick, [k(x)]: e.target.checked })} className="accent-[var(--color-accent)]" /><b className="num">{x.value}</b><span className="flex-1">{x.label}</span><span className="truncate text-[11.5px] text-faint">{x.from}</span></label></li>)}</ul> : <p className="text-[13px] text-faint">No numbers found in your text yet.</p>}
      <div><Button variant="primary" disabled={!Object.values(pick).some(Boolean)} onClick={() => { const add = all.filter((x) => pick[k(x)]).map(({ value, label }) => ({ value, label })); onApply({ ...current, stats: [...current.stats, ...add].slice(0, 4) }); closeDrawer(); }}><Check size={14} />Add to the top</Button></div>
    </div>
  );
}

// ---------------------------------------------------------------- summary versions (P17)
export function SummaryPanel({ current, onApply }: { current: PortfolioContent; onApply: (c: PortfolioContent) => void }) {
  const settings = useStore((s) => s.settings);
  const [res, setRes] = useState<{ pitches: string[]; abouts: string[] } | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  if (!aiReady(settings)) return NEED_KEY;
  const about = current.sections.find((x) => x.kind === "about");
  const applyAbout = (text: string) => {
    if (about) onApply({ ...current, sections: current.sections.map((x) => (x.id === about.id ? { ...x, items: [{ ...(x.items[0] ?? { id: `i${Date.now().toString(36)}`, kind: "text" as const, title: "", tags: [], bullets: [] }), description: text }, ...x.items.slice(1)] } : x)) });
    else onApply({ ...current, sections: [{ id: `s${Date.now().toString(36)}`, kind: "about", title: "About", subsections: [], items: [{ id: `i${Date.now().toString(36)}`, kind: "text", title: "", description: text, tags: [], bullets: [] }] }, ...current.sections] });
  };
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">Three takes on your opening, written from what&apos;s already in your portfolio. Pick one, then edit it as you like.</p>
      <div><Button disabled={busy} onClick={async () => { setBusy(true); setErr(null); try { setRes(await suggestSummaries(settings, current)); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}{res ? "Write three more" : "Write three versions"}</Button></div>
      {err && <p role="alert" className="text-[12.5px] text-bad">{err}</p>}
      {res && <>
        <div className="eyebrow">One line</div>
        <ul className="grid gap-1.5">{res.pitches.map((p) => <li key={p} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-[13px]"><span className="flex-1">{p}</span><Button size="sm" variant="ghost" onClick={() => onApply({ ...current, pitch: p })}>Use</Button></li>)}</ul>
        <div className="eyebrow">About</div>
        <ul className="grid gap-1.5">{res.abouts.map((p) => <li key={p} className="flex items-start gap-2 rounded-lg border border-line px-3 py-2 text-[13px]"><span className="flex-1">{p}</span><Button size="sm" variant="ghost" onClick={() => applyAbout(p)}>Use</Button></li>)}</ul>
      </>}
    </div>
  );
}
