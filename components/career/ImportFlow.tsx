"use client";
// Import into My details (req5 C3–C5): pick a source, read it, then review every item before anything is saved.
// The review shows new items, items that add detail, and items that disagree with what you have (with both values).

import { useMemo, useRef, useState } from "react";
import { ArrowRight, Check, ChevronDown, FileUp, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { type ImportSource } from "@/lib/career/config";
import { readImport, SOURCE_UI, type ImportInput, type ImportRead, type ReadProgress } from "@/lib/career/import/run";
import { tidyNow } from "@/lib/career/tidyNow";
import { applyPlan, planImport, resolve, shownItems, toggleLine, type PlanItem } from "@/lib/career/merge";
import { fieldLabel, titleOf } from "@/lib/career/forms";
import { useFacts } from "@/lib/career/store";
import { newId, SECTION_LABEL, type FactSection } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";
import { closeDrawer } from "./Drawer";
import { inputClass } from "./FactForm";

const ACCEPT: Partial<Record<ImportSource, string>> = {
  resume: ".pdf,.docx,.txt,.md,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain",
  "linkedin-pdf": ".pdf,application/pdf",
  "linkedin-zip": ".zip,application/zip",
};

const HOW: Partial<Record<ImportSource, string>> = {
  "linkedin-zip": "On LinkedIn: Me → Settings & Privacy → Data privacy → Get a copy of your data. Pick the smaller set (it usually arrives in minutes) or everything. Upload the ZIP here unopened: it is read in your browser.",
  "linkedin-pdf": "On your LinkedIn profile: More (…) → Save to PDF. Quick, but has less detail than the data export.",
  github: "Your public repos become projects you can tick, and their languages become skills. No key needed.",
  portfolio: "Ascent fetches the page once and reads its text. Sites built entirely with JavaScript may show little: paste their text instead.",
  resume: "A resume or a longer portfolio document: PDF, Word, Markdown or text. Markdown keeps headings and lists best. Long documents are read in parts, and every line is checked so nothing is dropped. Scanned PDFs have no text: export to Word or paste the text.",
  paste: "Anything about you: a bio, a resume, a LinkedIn section.",
};

const KIND_LABEL: Record<PlanItem["kind"], { label: string; cls: string }> = {
  new: { label: "New", cls: "text-ok border-ok/30 bg-ok/10" },
  enrich: { label: "Adds detail", cls: "text-hld border-hld/30 bg-hld/10" },
  conflict: { label: "Differs", cls: "text-warn border-warn/30 bg-warn/10" },
  same: { label: "Already there", cls: "text-faint border-line" },
};

export function ImportFlow({ initial }: { initial?: ImportSource }) {
  const cfg = useCareerConfig();
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const [source, setSource] = useState<ImportSource | null>(initial ?? null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [read, setRead] = useState<ImportRead | null>(null);
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [progress, setProgress] = useState<ReadProgress | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const abort = useRef<AbortController | null>(null);

  async function go(input: ImportInput) {
    setBusy(true); setErr(null); setProgress(null);
    abort.current = new AbortController();
    try {
      const r = await readImport(input, settings, cfg, abort.current.signal, setProgress);
      if (!r.candidates.length) throw new Error(r.notes.join(" ") || "Nothing about you was found in that.");
      setRead(r);
      setPlan(planImport(Object.values(facts), r.candidates, cfg));
    } catch (e) {
      if (!abort.current.signal.aborted) setErr(e instanceof Error ? e.message : String(e));
    } finally { setBusy(false); setProgress(null); }
  }
  const busyLabel = !progress ? "Reading…"
    : progress.stage === "reading" ? (progress.total > 1 ? `Reading part ${Math.min(progress.done + 1, progress.total)} of ${progress.total}…` : "Reading…")
    : progress.stage === "checking" ? "Checking every line made it in…" : "Reading the lines that were missed…";

  if (!source) {
    return (
      <div className="grid gap-2">
        <p className="mb-1 text-sm text-mute">Where should Ascent read your details from? You will review everything before it is saved.</p>
        {cfg.importSources.map((s) => (
          <button key={s} onClick={() => setSource(s)} className="card card-hover flex items-center justify-between px-4 py-3 text-left">
            <span><span className="block text-sm font-medium">{SOURCE_UI[s].title}</span><span className="text-[12.5px] text-mute">{SOURCE_UI[s].hint}</span></span>
            <ArrowRight size={16} className="text-faint" />
          </button>
        ))}
      </div>
    );
  }

  if (read) return <Review read={read} plan={plan} setPlan={setPlan} onDone={(n) => { const rows = applyPlan(plan, { source: read.source, sourceRef: newId(), sourceLabel: read.label }); write(rows); closeDrawer(); void n; tidyNow(); }} onBack={() => { setRead(null); setPlan([]); }} />;

  const isFile = source === "resume" || source === "linkedin-pdf" || source === "linkedin-zip";
  return (
    <div className="grid gap-4">
      <div className="flex items-center gap-2 text-[13px] text-mute">
        <button className="hover:text-text" onClick={() => { setSource(null); setErr(null); }}>Sources</button><span>/</span><span className="text-text">{SOURCE_UI[source].title}</span>
      </div>
      {HOW[source] && <p className="text-sm text-mute">{HOW[source]}</p>}
      {(source === "resume" || source === "linkedin-pdf" || source === "paste" || source === "portfolio") && (
        <p className={cn("rounded-lg border px-3 py-2 text-[12.5px]", aiReady(settings) ? "border-line text-mute" : "border-warn/30 bg-warn/5 text-warn")}>
          {aiReady(settings) ? "Your AI key sorts the text into sections (it is sent to your AI provider only)." : "No AI key: simple heading rules will do a rough split. Add a key in Settings → AI for a cleaner read."}
          {aiReady(settings) && cfg.importNotes.trim() && <> Your own import instructions from Career settings are added.</>}
        </p>
      )}
      {isFile && (
        <>
          <input ref={fileRef} type="file" accept={ACCEPT[source]} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) void go({ kind: source as "resume", file: f }); e.target.value = ""; }} />
          <button disabled={busy} onClick={() => fileRef.current?.click()}
            onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); const f = e.dataTransfer.files?.[0]; if (f) void go({ kind: source as "resume", file: f }); }}
            className="grid place-items-center gap-2 rounded-xl border border-dashed border-line px-4 py-10 text-sm text-mute transition hover:border-accent/40 hover:text-text">
            {busy ? <Loader2 className="animate-spin" size={22} /> : <FileUp size={22} />}
            {busy ? busyLabel : "Choose a file or drop it here"}
          </button>
        </>
      )}
      {source === "paste" && (
        <>
          <textarea rows={10} className={inputClass} placeholder="Paste your resume, bio or a LinkedIn section…" value={text} onChange={(e) => setText(e.target.value)} />
          <Button variant="primary" disabled={busy || !text.trim()} onClick={() => go({ kind: "paste", text })}>{busy ? <Loader2 className="animate-spin" size={15} /> : null}{busy ? busyLabel : "Read it"}</Button>
        </>
      )}
      {(source === "portfolio" || source === "github") && (
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); if (text.trim()) void go(source === "github" ? { kind: "github", user: text } : { kind: "portfolio", url: text }); }}>
          <input autoFocus className={inputClass} placeholder={source === "github" ? "janedoe or github.com/janedoe" : "https://janedoe.dev"} value={text} onChange={(e) => setText(e.target.value)} />
          <Button type="submit" variant="primary" disabled={busy || !text.trim()}>{busy ? <Loader2 className="animate-spin" size={15} /> : "Read"}</Button>
        </form>
      )}
      {busy && <Button variant="ghost" size="sm" onClick={() => { abort.current?.abort(); setBusy(false); }}>Cancel</Button>}
      {err && <p role="alert" className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-[13px] text-bad">{err}</p>}
    </div>
  );
}

function Review({ read, plan, setPlan, onDone, onBack }: { read: ImportRead; plan: PlanItem[]; setPlan: (p: PlanItem[]) => void; onDone: (n: number) => void; onBack: () => void }) {
  const cfg = useCareerConfig();
  const shown = useMemo(() => shownItems(plan, cfg.importReview), [plan, cfg.importReview]);
  const same = plan.filter((i) => i.kind === "same").length;
  const chosen = plan.filter((i) => i.accept && i.kind !== "same").length;
  const maybeDup = plan.filter((i) => i.similar).length + plan.reduce((n, i) => n + i.added.reduce((m, g) => m + g.items.filter((l) => l.similar).length, 0), 0);
  const groups = useMemo(() => {
    const m = new Map<FactSection, PlanItem[]>();
    for (const i of shown) if (!i.unplaced) m.set(i.section, [...(m.get(i.section) ?? []), i]);
    return [...m];
  }, [shown]);
  const unplaced = shown.filter((i) => i.unplaced);
  const upd = (id: string, f: (i: PlanItem) => PlanItem) => setPlan(plan.map((i) => (i.id === id ? f(i) : i)));
  const setAll = (v: boolean, only?: (i: PlanItem) => boolean) => setPlan(plan.map((i) => (i.kind === "same" || (only && !only(i)) ? i : { ...i, accept: v })));

  return (
    <div className="grid gap-4">
      <div className="text-[13px] text-mute">
        From <span className="text-text">{read.label}</span> · {read.method === "ai" ? "read by your AI" : read.method === "rules" ? "read by heading rules" : "read directly"}
        {same > 0 && <> · {same} already in your details</>}
      </div>
      {read.notes.map((n) => <p key={n} className="rounded-lg border border-line px-3 py-2 text-[12.5px] text-mute">{n}</p>)}
      {maybeDup > 0 && <p className="rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[12.5px] text-warn">{maybeDup === 1 ? "1 item reads like something you already have, so it starts unticked. Tick it if you want it too." : `${maybeDup} items read like something you already have, so they start unticked. Tick any you want too.`}</p>}
      {!shown.length && <p className="text-sm text-mute">Nothing new: everything here is already in your details.</p>}
      {shown.length > 1 && (
        <div className="flex gap-3 text-[12.5px]">
          <button className="text-mute hover:text-text" onClick={() => setAll(true)}>Tick all</button>
          <button className="text-mute hover:text-text" onClick={() => setAll(false)}>Untick all</button>
        </div>
      )}
      {groups.map(([section, items]) => (
        <section key={section} className="grid gap-2">
          <h3 className="eyebrow">{SECTION_LABEL[section]} <span className="num text-faint">{items.length}</span></h3>
          {items.map((i) => <Row key={i.id} i={i} upd={upd} />)}
        </section>
      ))}
      {unplaced.length > 0 && (
        <section className="grid gap-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h3 className="eyebrow">Not placed <span className="num text-faint">{unplaced.length}</span></h3>
            <span className="flex gap-3 text-[12px]">
              <button className="text-mute hover:text-text" onClick={() => setAll(true, (x) => !!x.unplaced)}>Keep all</button>
              <button className="text-mute hover:text-text" onClick={() => setAll(false, (x) => !!x.unplaced)}>Drop all</button>
            </span>
          </div>
          <p className="text-[12.5px] text-mute">Lines the import could not sort into a section. Ticked ones are saved word for word under Other details, so nothing from the document is lost; you can move them later by editing.</p>
          {unplaced.map((i) => <Row key={i.id} i={i} upd={upd} />)}
        </section>
      )}
      <div className="sticky bottom-0 -mx-5 flex items-center gap-2 border-t border-line bg-panel px-5 py-3">
        <Button variant="primary" disabled={!chosen} onClick={() => onDone(chosen)}><Check size={15} />Save {chosen} item{chosen === 1 ? "" : "s"}</Button>
        <Button variant="ghost" onClick={onBack}>Back</Button>
      </div>
    </div>
  );
}

function addedSummary(i: PlanItem): string {
  return i.added.map((g) => {
    const n = g.items.filter((l) => l.accept).length, label = fieldLabel(i.section, g.field);
    return g.scalar ? label : `${n} of ${g.items.length} × ${label}`;
  }).join(", ");
}

function Row({ i, upd }: { i: PlanItem; upd: (id: string, f: (i: PlanItem) => PlanItem) => void }) {
  const [open, setOpen] = useState(false);
  const section = i.section;
  const lines = i.added.filter((g) => !g.scalar);
  return (
    <div className={cn("rounded-xl border px-3 py-2.5 transition", i.accept ? "border-line bg-panel2" : "border-line/60 opacity-60")}>
      <label className="flex cursor-pointer items-start gap-3">
        <input type="checkbox" className="mt-1 accent-accent" checked={i.accept} onChange={(e) => upd(i.id, (x) => ({ ...x, accept: e.target.checked }))} />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-2">
            <span className="text-sm [overflow-wrap:anywhere]">{titleOf(section, i.merged) || "(untitled)"}</span>
            <span className={cn("rounded-full border px-2 py-px text-[10.5px] font-medium", KIND_LABEL[i.kind].cls)}>{i.unplaced ? "Kept as is" : KIND_LABEL[i.kind].label}</span>
          </span>
          {i.similar && <span className="mt-1 block text-[12px] text-warn">Looks like: {i.similar}</span>}
          {i.added.length > 0 && i.kind !== "new" && <span className="mt-1 block text-[12px] text-mute">Adds {addedSummary(i)}</span>}
        </span>
      </label>
      {lines.length > 0 && i.accept && (
        <div className="mt-1 pl-7">
          <button className="inline-flex items-center gap-1 text-[12px] text-faint hover:text-text" onClick={() => setOpen(!open)} aria-expanded={open}>
            <ChevronDown size={13} className={cn("transition", open && "rotate-180")} />{open ? "Hide" : "Choose"} lines
          </button>
          {open && lines.map((g) => (
            <div key={g.field} className="mt-1.5 grid gap-1">
              <div className="text-[11.5px] text-faint">{fieldLabel(section, g.field)}</div>
              {g.items.map((l, k) => (
                <label key={k} className="flex cursor-pointer items-start gap-2 text-[12.5px]">
                  <input type="checkbox" className="mt-0.5 accent-accent" checked={l.accept} onChange={(e) => upd(i.id, (x) => toggleLine(x, g.field, k, e.target.checked))} />
                  <span className="min-w-0">
                    <span className={cn("[overflow-wrap:anywhere]", l.accept ? "text-text" : "text-mute")}>{l.text}</span>
                    {l.replaces && <span className="block text-faint">Replaces the shorter line: {l.replaces}</span>}
                    {l.similar && <span className="block text-warn">Similar to: {l.similar}</span>}
                  </span>
                </label>
              ))}
            </div>
          ))}
        </div>
      )}
      {i.kind === "conflict" && i.accept && (
        <div className="mt-2 grid gap-1.5 pl-7">
          {i.diffs.map((d) => (
            <div key={d.field} className="text-[12.5px]">
              {d.field !== "value" && <span className="text-mute">{fieldLabel(section, d.field)}: </span>}
              <span className={cn(i.resolution === "keep" ? "text-text" : "text-faint line-through")}>{d.old}</span>
              <span className="text-faint"> → </span>
              <span className={cn(i.resolution === "replace" ? "text-text" : "text-faint")}>{d.new}</span>
            </div>
          ))}
          <div className="mt-1 flex gap-1.5">
            {(["keep", "replace"] as const).map((r) => (
              <button key={r} onClick={() => upd(i.id, (x) => resolve(x, r))}
                className={cn("rounded-lg border px-2.5 py-1 text-[12px]", i.resolution === r ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>
                {r === "keep" ? "Keep mine" : "Use imported"}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
