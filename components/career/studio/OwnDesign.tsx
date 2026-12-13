"use client";
// Your own resume design (req7 follow-up): making an uploaded PDF editable while keeping its look, and the controls for
// that design in the editor. Three ways, shown side by side with your PDF: pinned (your page, text set back in place),
// flow (your design rebuilt so text can move), or the nearest Ascent template.

import { useEffect, useMemo, useRef, useState } from "react";
import { AlertTriangle, Check, FileUp, Loader2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import { convertUpload, createDoc, setRole, useDocs, type Doc } from "@/lib/career/docs";
import type { ResumeContent } from "@/lib/career/resume/model";
import { pinnedRuns } from "@/lib/career/resume/design";
import type { DesignFont } from "@/lib/career/resume/fonts";
import { compileContent } from "@/lib/career/resume/render";
import { aiCheckDesign, ownFont, pageCanvas, readUpload, saveDesignFiles, similarity, type ImportOptions } from "@/lib/career/resume/importer";
import { fileBytes } from "@/lib/career/resume/files";
import { TEMPLATES } from "@/lib/career/resume/templates";
import { Button, cn } from "@/components/ui";

type Mode = "pinned" | "flow" | "template";
const MODES: { id: Mode; name: string; hint: string }[] = [
  { id: "pinned", name: "Pinned to your PDF", hint: "Your page exactly, with each line set back where it was. Best for changing words. Lines can't move, so a new bullet has no place." },
  { id: "flow", name: "Your design, flowing", hint: "Your fonts, colours, columns and spacing, rebuilt so text can move: add bullets, reorder, make variants freely." },
  { id: "template", name: "Nearest Ascent template", hint: "One of Ascent's own designs, closest to yours. Always works." },
];

/** Your PDF's page 1 beside a version of it, with a 0–100 likeness score. */
export function SideBySide({ original, content }: { original: Uint8Array | null; content: ResumeContent }) {
  const left = useRef<HTMLDivElement>(null), right = useRef<HTMLDivElement>(null);
  const [score, setScore] = useState<number | null>(null);
  const [busy, setBusy] = useState(true), [err, setErr] = useState("");
  useEffect(() => {
    let live = true;
    setBusy(true); setErr("");
    const t = setTimeout(async () => {
      try {
        const r = await compileContent(content);
        if (!live) return;
        if (!r.pdf) { setErr(r.diagnostics[0]?.message ?? "This version couldn't be built."); setBusy(false); return; }
        const [a, b] = await Promise.all([original ? pageCanvas(original, 1, 700) : null, pageCanvas(r.pdf, 1, 700)]);
        if (!live) return;
        for (const [box, c] of [[left.current, a], [right.current, b]] as const) if (box) { box.replaceChildren(); if (c) { c.className = "w-full rounded-md bg-white shadow"; box.append(c); } }
        setScore(a && b ? similarity(a, b) : null);
      } catch (e) { if (live) setErr(e instanceof Error ? e.message : String(e)); } finally { if (live) setBusy(false); }
    }, 250);
    return () => { live = false; clearTimeout(t); };
  }, [original, content]);
  return (
    <div className="grid gap-2">
      <div className="flex items-center gap-2 text-[12.5px] text-mute">
        {busy ? <><Loader2 size={13} className="animate-spin" />Building…</> : score !== null && <span>Looks <b className={cn("num", score >= 90 ? "text-ok" : score >= 75 ? "text-warn" : "text-bad")}>{score}%</b> like your PDF (page 1)</span>}
      </div>
      {err && <p role="alert" className="rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-[12.5px] text-bad">{err}</p>}
      <div className="grid grid-cols-2 gap-3">
        <figure className="grid gap-1"><figcaption className="text-[11.5px] text-faint">Your PDF</figcaption><div ref={left} className="min-h-40 rounded-lg bg-[#2a2d3a] p-2" /></figure>
        <figure className="grid gap-1"><figcaption className="text-[11.5px] text-faint">In Ascent</figcaption><div ref={right} className="min-h-40 rounded-lg bg-[#2a2d3a] p-2" /></figure>
      </div>
    </div>
  );
}

const SOURCE: Record<DesignFont["source"], { label: string; cls: string }> = {
  user: { label: "your file", cls: "text-ok border-ok/30" }, exact: { label: "same font", cls: "text-ok border-ok/30" },
  clone: { label: "same widths", cls: "text-hld border-hld/30" }, lookalike: { label: "look-alike", cls: "text-warn border-warn/30" }, builtin: { label: "stand-in", cls: "text-bad border-bad/30" },
};

export function FontsList({ fonts, onChange }: { fonts: DesignFont[]; onChange: (f: DesignFont[]) => void }) {
  const [busy, setBusy] = useState(""), [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const [key, setKey] = useState("");
  if (!fonts.length) return null;
  return (
    <div className="grid gap-1.5">
      <input ref={input} type="file" multiple accept=".ttf,.otf,font/ttf,font/otf" className="hidden" onChange={async (e) => {
        const files = [...(e.target.files ?? [])]; e.target.value = "";
        if (!files.length) return;
        setBusy(key); setErr("");
        try { onChange(await ownFont(fonts, key, files)); } catch (x) { setErr(x instanceof Error ? x.message : String(x)); } finally { setBusy(""); }
      }} />
      <ul className="grid gap-1">
        {fonts.map((f) => (
          <li key={f.key} className="flex flex-wrap items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-[12.5px]">
            <span className="font-medium">{f.original}</span><span className="text-faint">→</span><span>{f.family}</span>
            <span className={cn("rounded-full border px-2 py-px text-[10.5px]", SOURCE[f.source].cls)}>{SOURCE[f.source].label}</span>
            {f.note && f.source !== "exact" && <span className="w-full text-[11.5px] text-faint">{f.note}</span>}
            {f.source !== "exact" && f.source !== "user" && (
              <button className="ml-auto inline-flex items-center gap-1 text-[12px] text-accent hover:underline" disabled={!!busy} onClick={() => { setKey(f.key); input.current?.click(); }}>
                {busy === f.key ? <Loader2 size={12} className="animate-spin" /> : <FileUp size={12} />}Use my {f.original} files
              </button>
            )}
          </li>
        ))}
      </ul>
      {err && <p className="text-[12px] text-bad">{err}</p>}
      <p className="text-[11.5px] text-faint">Your own font files (TTF or OTF; pick regular, bold and italic together) are kept with your resume and used only to build it. Use fonts you have a licence for.</p>
    </div>
  );
}

function Nudges({ c, set }: { c: ResumeContent; set: (c: ResumeContent) => void }) {
  if (!c.design) return null;
  const n = c.design.nudge;
  const upd = (p: Partial<typeof n>) => set({ ...c, design: { ...c.design!, nudge: { ...n, ...p } } });
  return (
    <div className="grid gap-2 sm:grid-cols-2">
      <label className="grid gap-1 text-[12px] text-mute">Text size · {Math.round(n.scale * 100)}%<input type="range" min={0.85} max={1.15} step={0.01} value={n.scale} onChange={(e) => upd({ scale: +e.target.value })} className="accent-[var(--color-accent)]" /></label>
      <label className="grid gap-1 text-[12px] text-mute">Spacing · {Math.round(n.spacing * 100)}%<input type="range" min={0.8} max={1.25} step={0.01} value={n.spacing} onChange={(e) => upd({ spacing: +e.target.value })} className="accent-[var(--color-accent)]" /></label>
    </div>
  );
}

/** "Edit in Ascent" for an uploaded resume: read it once, compare the three ways, keep one. */
export function ImportDesign({ doc, onDone, onCancel }: { doc: Doc; onDone: (id: string) => void; onCancel: () => void }) {
  const settings = useStore((s) => s.settings);
  const cfg = useCareerConfig();
  const [step, setStep] = useState("Starting…");
  const [opt, setOpt] = useState<ImportOptions | null>(null);
  const [err, setErr] = useState("");
  const [mode, setMode] = useState<Mode>("pinned");
  const [pinned, setPinned] = useState<ResumeContent | undefined>();
  const [flow, setFlow] = useState<ResumeContent | undefined>();
  const [base, setBase] = useState<ResumeContent | undefined>();
  const [keep, setKeep] = useState(false);
  const [busy, setBusy] = useState(false), [aiBusy, setAiBusy] = useState(false);
  useEffect(() => {
    let live = true;
    readUpload(doc.upload!, settings, cfg, (m) => live && setStep(m))
      .then((o) => { if (!live) return; setOpt(o); setPinned(o.pinned); setFlow(o.flow); setBase(o.base); setMode(o.pinned ? "pinned" : o.flow ? "flow" : "template"); })
      .catch((e) => live && setErr(e instanceof Error ? e.message : String(e)));
    return () => { live = false; };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  if (err) return <div className="card grid gap-3 p-5"><p role="alert" className="text-sm text-bad">{err}</p><div><Button onClick={onCancel}>Back</Button></div></div>;
  if (!opt || !base) return <div className="card grid h-60 place-items-center p-5 text-sm text-mute"><span className="inline-flex items-center gap-2"><Loader2 size={15} className="animate-spin" />{step}</span></div>;
  const current = mode === "pinned" ? pinned : mode === "flow" ? flow : base;
  const setFonts = (f: DesignFont[]) => { setPinned((p) => p && { ...p, fonts: f }); setFlow((p) => p && { ...p, fonts: f }); };
  const extra = mode === "pinned" && pinned ? pinnedRuns(pinned) : null;

  const accept = async () => {
    if (!current) return;
    setBusy(true);
    try {
      // keep both designs with the resume, whichever is chosen, so the Design tab can switch between them later
      const fonts = (mode === "pinned" ? pinned : flow)?.fonts ?? pinned?.fonts ?? flow?.fonts;
      const chosen: ResumeContent = { ...current, pinned: pinned?.pinned, design: flow?.design, fonts, render: mode === "template" ? undefined : mode };
      if (chosen.pinned) await saveDesignFiles({ ...chosen, render: "pinned" });
      const d = useDocs.getState().rows[doc.id] ?? doc;
      if (keep) {
        const n = createDoc(chosen, { title: `${d.title} (editable)`, role: d.role, jobId: d.jobId, target: d.target });
        useDocs.getState().write([{ ...n, origin: d.upload }]);
        if (d.role === "variant") setRole(useDocs.getState().rows[n.id], "variant", d.parentId);
        onDone(n.id);
      } else onDone(convertUpload(d, chosen).id);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <div className="grid gap-4">
      <div className="card grid gap-4 p-5">
        <div>
          <h2 className="display text-lg font-semibold">Edit “{doc.title}” in Ascent</h2>
          <p className="mt-1 text-[13px] text-mute">Your words are now editable. Pick how the page should look: compare each with your PDF on the right. You can switch later in the Design tab.</p>
        </div>
        <div role="radiogroup" aria-label="How it looks" className="grid gap-2 sm:grid-cols-3">
          {MODES.map((m) => {
            const ok = m.id === "pinned" ? !!pinned : m.id === "flow" ? !!flow : true;
            return (
              <button key={m.id} role="radio" aria-checked={mode === m.id} disabled={!ok} onClick={() => setMode(m.id)}
                className={cn("rounded-xl border px-3 py-2.5 text-left transition disabled:opacity-40", mode === m.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
                <span className="block text-[13.5px] font-medium">{m.name}</span><span className="text-[11.5px] text-mute">{ok ? m.hint : "Not available for this file."}</span>
              </button>
            );
          })}
        </div>
        {mode === "template" && (
          <div className="flex flex-wrap gap-1.5">
            {TEMPLATES.map((t) => <button key={t.id} onClick={() => setBase({ ...base, template: t.id })} className={cn("rounded-lg border px-3 py-1 text-[12.5px]", base.template === t.id ? "border-accent/50 bg-accent/10" : "border-line text-mute")}>{t.name}</button>)}
          </div>
        )}
        {mode === "flow" && flow && (
          <div className="grid gap-2">
            <Nudges c={flow} set={setFlow} />
            {aiReady(settings) && opt.original && (
              <div><Button size="sm" variant="ghost" disabled={aiBusy} onClick={async () => { setAiBusy(true); try { setFlow({ ...flow, design: await aiCheckDesign(settings, opt.original!, flow) }); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setAiBusy(false); } }}>
                {aiBusy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Let my AI double-check the layout
              </Button></div>
            )}
          </div>
        )}
        {mode !== "template" && <FontsList fonts={(mode === "pinned" ? pinned : flow)?.fonts ?? []} onChange={setFonts} />}
        {opt.notes.length > 0 && <ul className="grid gap-1 text-[12px] text-faint">{opt.notes.map((n) => <li key={n}>• {n}</li>)}</ul>}
        {extra && extra.overflow.length > 0 && <p className="text-[12px] text-warn">Some lines may not fit their place.</p>}
        <div className="flex flex-wrap items-center gap-3 border-t border-line pt-3">
          <Button variant="primary" disabled={busy || !current} onClick={accept}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}Use this</Button>
          <Button variant="ghost" onClick={onCancel}>Cancel</Button>
          <label className="ml-auto flex items-center gap-2 text-[12.5px] text-mute"><input type="checkbox" checked={keep} onChange={(e) => setKeep(e.target.checked)} className="accent-[var(--color-accent)]" />Keep the uploaded file as its own resume too</label>
        </div>
      </div>
      {current && <SideBySide original={opt.original} content={current} />}
    </div>
  );
}

/** The Design tab for a resume with your own design: switch between pinned, flow and templates, fonts, nudges. */
export function OwnDesignPanel({ doc, content, set }: { doc: Doc; content: ResumeContent; set: (c: ResumeContent) => void }) {
  const settings = useStore((s) => s.settings);
  const [aiBusy, setAiBusy] = useState(false), [err, setErr] = useState("");
  const mode: Mode = content.render === "pinned" ? "pinned" : content.render === "flow" ? "flow" : "template";
  const pick = (m: Mode) => set({ ...content, render: m === "template" ? undefined : m });
  const original = useOriginal(doc);
  return (
    <div className="grid gap-4">
      <section className="grid gap-2">
        <h3 className="eyebrow">Your own design</h3>
        <div className="grid gap-1.5">
          {MODES.filter((m) => m.id !== "template").map((m) => {
            const ok = m.id === "pinned" ? !!content.pinned : !!content.design;
            return (
              <button key={m.id} disabled={!ok} onClick={() => pick(m.id)} className={cn("rounded-xl border px-3 py-2 text-left transition disabled:opacity-40", mode === m.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
                <span className="block text-[13px] font-medium">{m.name}</span><span className="text-[11.5px] text-mute">{m.hint}</span>
              </button>
            );
          })}
        </div>
        {mode === "template" && <p className="text-[12px] text-mute">Using an Ascent template now. Pick one of the above to go back to your design.</p>}
      </section>
      {mode === "flow" && <section className="grid gap-2"><h3 className="eyebrow">Fine-tune</h3><Nudges c={content} set={set} />
        {aiReady(settings) && original && <div><Button size="sm" variant="ghost" disabled={aiBusy} onClick={async () => { setAiBusy(true); setErr(""); try { set({ ...content, design: await aiCheckDesign(settings, original, content) }); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setAiBusy(false); } }}>{aiBusy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Let my AI double-check the layout</Button></div>}
        {err && <p className="text-[12px] text-bad">{err}</p>}
      </section>}
      {mode !== "template" && <section className="grid gap-2"><h3 className="eyebrow">Fonts</h3><FontsList fonts={content.fonts ?? []} onChange={(f) => set({ ...content, fonts: f })} /></section>}
      {original && <section className="grid gap-2"><h3 className="eyebrow">Compared with your PDF</h3><SideBySide original={original} content={content} /></section>}
    </div>
  );
}

function useOriginal(doc: Doc): Uint8Array | null {
  const [b, setB] = useState<Uint8Array | null>(null);
  const id = doc.origin?.type === "application/pdf" ? doc.origin.fileId : undefined;
  useEffect(() => { let live = true; if (id) fileBytes(id).then((x) => live && setB(x)); return () => { live = false; }; }, [id]);
  return b;
}

/** Pinned mode can't move things: say when an edit doesn't fit, or new content has no place, and offer flow. */
export function PinnedNotice({ content, set }: { content: ResumeContent; set: (c: ResumeContent) => void }) {
  const r = useMemo(() => (content.render === "pinned" ? pinnedRuns(content) : null), [content]);
  if (!r || (!r.overflow.length && !r.extra.length)) return null;
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-warn/30 bg-warn/10 px-4 py-2.5 text-[13px] text-warn">
      <AlertTriangle size={14} />
      <span>{[r.overflow.length && `${r.overflow.length} edited line${r.overflow.length === 1 ? "" : "s"} may not fit ${r.overflow.length === 1 ? "its" : "their"} place (outlined in red)`, r.extra.length && `${r.extra.length} new piece${r.extra.length === 1 ? " has" : "s have"} no place on your pinned page: ${r.extra.slice(0, 2).map((x) => `“${x}”`).join(", ")}`].filter(Boolean).join(". ")}.</span>
      {content.design && <button className="ml-auto underline" onClick={() => set({ ...content, render: "flow" })}>Switch to your design, flowing</button>}
    </div>
  );
}
