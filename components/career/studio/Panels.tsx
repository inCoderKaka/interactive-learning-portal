"use client";
// Studio side panels, each opened in the Career drawer: design, history, ATS check, base updates, new variant.

import { useEffect, useMemo, useState } from "react";
import { Check, History, Lock, RotateCcw, Snowflake, Tag } from "lucide-react";
import { TEMPLATES } from "@/lib/career/resume/templates";
import type { ResumeContent, TemplateId } from "@/lib/career/resume/model";
import { atsRules, pdfText, type AtsCheck } from "@/lib/career/resume/ats";
import { diffLines, resumeLines } from "@/lib/career/resume/diff";
import { applyBaseChanges, baseChanges, type BaseChange } from "@/lib/career/resume/merge";
import { careerConfig } from "@/lib/career/config";
import { latestVersion, renameDoc, restore, setVersion, snapshot, updateDraft, useDocs, useVersions, versionsOf, type Doc } from "@/lib/career/docs";
import { Button, cn } from "@/components/ui";
import { closeDrawer } from "../Drawer";
import { inputClass } from "../FactForm";

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };

export function DesignPanel({ content, set }: { content: ResumeContent; set: (c: ResumeContent) => void }) {
  const st = content.style;
  const upd = (p: Partial<ResumeContent["style"]>, template?: TemplateId) => set({ ...content, ...(template && { template }), style: { ...st, ...p } });
  return (
    <div className="grid gap-5">
      <section className="grid gap-2">
        <h3 className="eyebrow">Template</h3>
        <div className="grid grid-cols-2 gap-2">
          {TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => upd({}, t.id)} className={cn("rounded-xl border px-3 py-2.5 text-left transition", content.template === t.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
              <span className="block text-sm font-medium">{t.name}</span><span className="text-[11.5px] text-mute">{t.hint}</span>
            </button>
          ))}
        </div>
        {content.templateSource && <p className="text-[12px] text-warn">You&apos;re using your own copy of the template code. Picking a template here applies when you go back to the template in code mode.</p>}
      </section>
      <section className="grid gap-2">
        <h3 className="eyebrow">Text size · {st.size} pt</h3>
        <input type="range" min={9} max={12} step={0.5} value={st.size} onChange={(e) => upd({ size: Number(e.target.value) })} className="accent-[var(--color-accent)]" />
      </section>
      <section className="grid gap-2">
        <h3 className="eyebrow">Margins</h3>
        <Seg value={st.margins} options={[["tight", "Tight"], ["normal", "Normal"], ["roomy", "Roomy"]]} onChange={(v) => upd({ margins: v })} />
      </section>
      <section className="grid gap-2">
        <h3 className="eyebrow">Page</h3>
        <Seg value={st.page} options={[["a4", "A4"], ["letter", "US Letter"]]} onChange={(v) => upd({ page: v })} />
      </section>
      <section className="grid gap-2">
        <h3 className="eyebrow">Dates</h3>
        <Seg value={st.dateStyle} options={[["mon-yyyy", "Jun 2019"], ["mm/yyyy", "06/2019"], ["yyyy-mm", "2019-06"]]} onChange={(v) => upd({ dateStyle: v })} />
      </section>
      <section className="grid gap-2">
        <h3 className="eyebrow">Accent colour {content.template !== "accent" && <span className="normal-case tracking-normal text-faint">(used by Accent)</span>}</h3>
        <div className="flex items-center gap-2">
          {["#1f4e79", "#0f766e", "#7c3aed", "#b91c1c", "#c2410c", "#111827"].map((c) => (
            <button key={c} aria-label={`Accent ${c}`} onClick={() => upd({ accent: c })} className={cn("h-7 w-7 rounded-full border-2", st.accent === c ? "border-text" : "border-transparent")} style={{ background: c }} />
          ))}
          <input type="color" aria-label="Custom accent" value={st.accent} onChange={(e) => upd({ accent: e.target.value })} className="h-7 w-9 cursor-pointer rounded border border-line bg-transparent" />
        </div>
      </section>
    </div>
  );
}

function Seg<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange: (v: T) => void }) {
  return (
    <div className="flex gap-1 rounded-lg border border-line p-1">
      {options.map(([v, l]) => <button key={v} onClick={() => onChange(v)} className={cn("flex-1 rounded-md px-2 py-1 text-[12.5px]", value === v ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{l}</button>)}
    </div>
  );
}

export function HistoryPanel({ docId }: { docId: string }) {
  const doc = useDocs((s) => s.rows[docId]);
  const all = useVersions((s) => s.rows);
  const vs = useMemo(() => versionsOf(all, docId), [all, docId]);
  const [compare, setCompare] = useState<string | null>(null);
  const [form, setForm] = useState<{ kind: "save" | "name" | "freeze"; id?: string } | null>(null);
  const [label, setLabel] = useState("");
  const submit = () => {
    const t = label.trim();
    const v = vs.find((x) => x.id === form?.id);
    if (form?.kind === "save") snapshot(useDocs.getState().rows[docId], "manual", t || undefined);
    else if (form?.kind === "name" && v) setVersion(v, { label: t || undefined });
    else if (form?.kind === "freeze" && v) setVersion(v, { frozen: { at: Date.now(), note: t } });
    setForm(null); setLabel("");
  };
  const inline = (placeholder: string, cta: string) => (
    <form className="mt-2 flex gap-2" onSubmit={(e) => { e.preventDefault(); submit(); }}>
      <input autoFocus className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} placeholder={placeholder} />
      <Button size="sm" type="submit">{cta}</Button>
      <Button size="sm" type="button" variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
    </form>
  );
  if (!doc) return null;
  const cmp = vs.find((v) => v.id === compare);
  const unsaved = doc.draftAt > (doc.versionedAt ?? 0);
  return (
    <div className="grid gap-3">
      <div>
        <div className="flex items-center gap-2">
          <Button size="sm" variant="primary" onClick={() => { setForm({ kind: "save" }); setLabel(""); }}><Tag size={13} />Save a version now</Button>
          {unsaved && <span className="text-[12px] text-mute">Changes since the last version</span>}
        </div>
        {form?.kind === "save" && inline("Name it (optional), e.g. sent to Razorpay", "Save")}
      </div>
      {cmp && (
        <div className="card p-3">
          <div className="mb-2 flex items-center justify-between"><span className="text-[13px] font-medium">v{cmp.n} → your current draft</span><button className="text-[12px] text-mute hover:text-text" onClick={() => setCompare(null)}>Close</button></div>
          <div className="max-h-80 overflow-auto font-mono text-[11.5px] leading-relaxed">
            {diffLines(resumeLines(cmp.content), resumeLines(doc.draft)).filter((l, i, a) => l.t !== " " || a[i - 1]?.t !== " " || a[i + 1]?.t !== " ").map((l, i) => (
              <div key={i} className={cn("whitespace-pre-wrap px-1", l.t === "+" && "bg-ok/10 text-ok", l.t === "-" && "bg-bad/10 text-bad line-through decoration-bad/40", l.t === " " && "text-faint")}>{l.t === " " ? "  " : `${l.t} `}{l.s}</div>
            ))}
          </div>
        </div>
      )}
      <ul className="grid gap-1.5">
        {vs.map((v) => (
          <li key={v.id} className="rounded-xl border border-line px-3 py-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="num text-sm font-medium">v{v.n}</span>
              {v.label && <span className="text-sm">{v.label}</span>}
              <span className="text-[12px] text-faint">{v.cause === "auto" ? "autosave" : v.cause === "seed" ? "created" : v.cause === "base-update" ? "base updates" : v.cause === "restore" ? "restore" : "saved"} · {ago(v.created)}</span>
              {v.frozen && <span title={v.frozen.note} className="inline-flex items-center gap-1 rounded-full border border-hld/30 px-2 py-px text-[11px] text-hld"><Snowflake size={11} />Frozen</span>}
            </div>
            {v.frozen?.note && <div className="text-[12px] text-mute">{v.frozen.note}</div>}
            {form && form.id === v.id ? (form.kind === "name" ? inline("e.g. sent to Razorpay", "Save") : inline("Where did it go? e.g. Razorpay, Backend SDE 2", "Freeze")) : (
              <div className="mt-1.5 flex flex-wrap gap-3 text-[12px]">
                <button className="text-mute hover:text-text" onClick={() => setCompare(v.id)}><History size={12} className="mr-1 inline" />Compare with now</button>
                <button className="text-mute hover:text-text" onClick={() => { if (confirm(`Restore v${v.n}? Your current draft is kept as a version first.`)) { snapshot(useDocs.getState().rows[docId], "auto"); restore(useDocs.getState().rows[docId], v); } }}><RotateCcw size={12} className="mr-1 inline" />Restore</button>
                <button className="text-mute hover:text-text" onClick={() => { setForm({ kind: "name", id: v.id }); setLabel(v.label ?? ""); }}><Tag size={12} className="mr-1 inline" />Name</button>
                {v.frozen
                  ? <button className="text-mute hover:text-text" onClick={() => setVersion(v, { frozen: undefined })}><Lock size={12} className="mr-1 inline" />Unfreeze</button>
                  : <button className="text-mute hover:text-text" title="Freeze: mark it as sent, so you always know what a company received" onClick={() => { setForm({ kind: "freeze", id: v.id }); setLabel(""); }}><Snowflake size={12} className="mr-1 inline" />Freeze</button>}
              </div>
            )}
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-faint">A version is saved automatically after {careerConfig().versionIdleMin} minutes without edits, when you leave the page, and whenever you save one yourself.</p>
    </div>
  );
}

export function AtsPanel({ pdf }: { pdf: Uint8Array | null }) {
  const [res, setRes] = useState<{ text: string; pages: number; checks: AtsCheck[] } | null>(null);
  useEffect(() => {
    if (!pdf) return;
    let off = false;
    pdfText(pdf).then(({ text, pages }) => { if (!off) setRes({ text, pages, checks: atsRules(text, pages, careerConfig().ats) }); }).catch(() => {});
    return () => { off = true; };
  }, [pdf]);
  if (!pdf) return <p className="text-sm text-mute">Compile the resume first.</p>;
  if (!res) return <p className="text-sm text-mute">Reading the PDF…</p>;
  return (
    <div className="grid gap-4">
      <ul className="grid gap-1.5">
        {res.checks.map((c) => (
          <li key={c.id} className="flex gap-2.5 rounded-lg border border-line px-3 py-2">
            <span className={cn("mt-1 h-2 w-2 shrink-0 rounded-full", c.level === "good" ? "bg-ok" : c.level === "warn" ? "bg-warn" : "bg-bad")} />
            <span><span className="block text-[13px] font-medium">{c.title}</span><span className="text-[12.5px] text-mute">{c.detail}</span></span>
          </li>
        ))}
      </ul>
      <section>
        <h3 className="eyebrow mb-1.5">What an ATS sees</h3>
        <p className="mb-2 text-[12px] text-faint">The plain text read from your PDF, in reading order. If it reads in the right order here, a parser can follow it.</p>
        <pre className="max-h-96 overflow-auto whitespace-pre-wrap rounded-lg border border-line bg-panel2 p-3 font-mono text-[11.5px] leading-relaxed text-mute">{res.text}</pre>
      </section>
      <p className="text-[12px] text-faint">A guide, not a guarantee: each company&apos;s system differs. Keyword coverage for a target comes with the Keywords tab. Turn rules on or off, or change their limits, in <a href="/settings#career" className="text-accent hover:underline">Settings → Career</a>.</p>
    </div>
  );
}

/** Variants: changes made in the base since this variant last synced, applied item by item. */
export function BaseUpdatesPanel({ docId }: { docId: string }) {
  const doc = useDocs((s) => s.rows[docId]);
  const docs = useDocs((s) => s.rows);
  const all = useVersions((s) => s.rows);
  const base = doc?.parentId ? docs[doc.parentId] : undefined;
  const then = doc?.basedOn ? all[doc.basedOn] : undefined;
  const now = base ? latestVersion(all, base.id) : undefined;
  const changes = useMemo(() => (doc && then && now ? baseChanges(then.content, now.content, doc.draft) : []), [doc, then, now]);
  const [take, setTake] = useState<Record<string, boolean>>({});
  if (!doc || !base || !now) return <p className="text-sm text-mute">This resume has no base to follow.</p>;
  if (!changes.length) return <p className="text-sm text-mute">Up to date with the base resume (v{now.n}).</p>;
  const apply = () => {
    const merged = applyBaseChanges(doc.draft, changes, take);
    const d = updateDraft(doc, merged);
    const synced = { ...d, basedOn: now.id, updated: Date.now() };
    useDocs.getState().write([synced]);
    snapshot(synced, "base-update", `Base v${now.n} brought in`);
    closeDrawer();
  };
  return (
    <div className="grid gap-3">
      <p className="text-sm text-mute">The base resume changed since this variant was made (v{then?.n ?? "?"} → v{now.n}). Changes you haven&apos;t touched here are ticked; where you edited the same item, pick which to keep.</p>
      <ul className="grid gap-1.5">
        {changes.map((c: BaseChange) => (
          <li key={c.key} className="rounded-xl border border-line px-3 py-2">
            {c.conflict ? (
              <>
                <div className="text-[13px]">{c.label} <span className="ml-1 rounded-full border border-warn/30 px-2 py-px text-[10.5px] text-warn">you edited this too</span></div>
                <div className="mt-1.5 flex gap-1.5">
                  {[false, true].map((t) => <button key={String(t)} onClick={() => setTake({ ...take, [c.key]: t })} className={cn("rounded-lg border px-2.5 py-1 text-[12px]", !!take[c.key] === t ? "border-accent/50 bg-accent/10" : "border-line text-mute")}>{t ? "Use the base's" : "Keep mine"}</button>)}
                </div>
              </>
            ) : (
              <label className="flex cursor-pointer items-center gap-2 text-[13px]">
                <input type="checkbox" className="accent-[var(--color-accent)]" checked={take[c.key] !== false} onChange={(e) => setTake({ ...take, [c.key]: e.target.checked })} />
                {c.label} <span className="text-[11.5px] text-faint">({c.sectionTitle})</span>
              </label>
            )}
          </li>
        ))}
      </ul>
      <div className="flex gap-2"><Button variant="primary" onClick={apply}><Check size={14} />Bring them in</Button><Button variant="ghost" onClick={closeDrawer}>Not now</Button></div>
    </div>
  );
}

export function NewVariantPanel({ base, onCreate }: { base: Doc; onCreate: (title: string, target: string) => void }) {
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) onCreate(title.trim(), target.trim()); }}>
      <p className="text-sm text-mute">A variant starts as a copy of <b>{base.title}</b> and remembers it, so later changes to the base can be brought in.</p>
      <label className="grid gap-1 text-[12.5px] text-mute">Name<input autoFocus className={inputClass} placeholder="Razorpay · payments" value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <label className="grid gap-1 text-[12.5px] text-mute">For which job or team (optional)<input className={inputClass} placeholder="Backend SDE 2, payments team" value={target} onChange={(e) => setTarget(e.target.value)} /></label>
      <div><Button type="submit" variant="primary" disabled={!title.trim()}>Create variant</Button></div>
    </form>
  );
}

export function RenamePanel({ doc }: { doc: Doc }) {
  const [title, setTitle] = useState(doc.title);
  const [target, setTarget] = useState(doc.target ?? "");
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (title.trim()) { renameDoc(doc, title.trim(), target.trim() || undefined); closeDrawer(); } }}>
      <label className="grid gap-1 text-[12.5px] text-mute">Name<input autoFocus className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      {doc.role === "variant" && <label className="grid gap-1 text-[12.5px] text-mute">For which job or team<input className={inputClass} value={target} onChange={(e) => setTarget(e.target.value)} /></label>}
      <div><Button type="submit" variant="primary" disabled={!title.trim()}>Save</Button></div>
    </form>
  );
}
