"use client";
// Form mode (Career → Resumes): edit a resume without touching code. Sections and items come from My details; each
// item can be hidden, reordered, edited for this resume only, or updated when it changed in My details.

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Eye, EyeOff, Pencil, Plus, RefreshCw, Sparkles, Trash2 } from "lucide-react";
import { useFacts } from "@/lib/career/store";
import { rid, SECTION_TITLES, type ResumeContent, type ResumeItem, type ResumeSection, type ResumeSectionKind } from "@/lib/career/resume/model";
import { titleOf, type ListSection } from "@/lib/career/forms";
import type { Fact, FactSection, SectionData } from "@/lib/career/types";
import { FactForm, inputClass } from "../FactForm";
import { Button, cn } from "@/components/ui";
import { ListInput } from "@/components/NumberField";
import { toast } from "@/lib/toast";

type SetContent = (c: ResumeContent) => void;

/** The current version of a fact (following supersede links), or null if it was removed. */
function currentFact(facts: Record<string, Fact>, id: string | undefined): Fact | null | undefined {
  if (!id) return undefined;
  let f = facts[id], hops = 0;
  while (f && f.status === "superseded" && f.supersededBy && hops++ < 50) f = facts[f.supersededBy];
  return f && f.status === "active" ? f : f ? null : undefined;
}

const move = <T,>(a: T[], i: number, d: -1 | 1) => { const b = [...a]; const j = i + d; if (j < 0 || j >= b.length) return b; [b[i], b[j]] = [b[j], b[i]]; return b; };

export function FormEditor({ content, set, onAi }: { content: ResumeContent; set: SetContent; onAi?: (sectionId: string, itemId: string) => void }) {
  const facts = useFacts((s) => s.facts);
  const upd = (f: (c: ResumeContent) => void) => { const c = structuredClone(content); f(c); set(c); };
  // Undo puts the thing back into the resume as it is by then, so edits made since the removal stay
  const latest = useRef({ content, set });
  useEffect(() => { latest.current = { content, set }; });
  const putBack = (f: (c: ResumeContent) => void) => () => { const c = structuredClone(latest.current.content); f(c); latest.current.set(c); };
  const dropSection = (s: ResumeSection, si: number) => { upd((c) => { c.sections.splice(si, 1); }); toast(`Removed the section “${s.title}”`, putBack((c) => { c.sections.splice(si, 0, s); })); };
  const dropItem = (s: ResumeSection, it: ResumeItem, ii: number, name: string) => {
    upd((c) => { const x = c.sections.find((y) => y.id === s.id); if (x) x.items = x.items.filter((y) => y.id !== it.id); });
    toast(`Removed “${name}” from this resume`, putBack((c) => { c.sections.find((y) => y.id === s.id)?.items.splice(ii, 0, it); }));
  };
  const missingKinds = (Object.keys(SECTION_TITLES) as ResumeSectionKind[]).filter((k) => !content.sections.some((s) => s.kind === k));
  return (
    <div className="grid gap-4">
      <HeaderCard content={content} upd={upd} />
      {content.sections.map((s, si) => (
        <SectionCard key={s.id} s={s} facts={facts} onAi={onAi}
          onMove={(d) => upd((c) => { c.sections = move(c.sections, si, d); })}
          onChange={(ns) => upd((c) => { c.sections[si] = ns; })}
          onRemove={() => dropSection(s, si)} onDrop={(it, ii, name) => dropItem(s, it, ii, name)} first={si === 0} last={si === content.sections.length - 1} />
      ))}
      {missingKinds.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-[12.5px] text-mute">
          Add a section:
          {missingKinds.map((k) => <button key={k} className="chip px-2.5 py-1 hover:text-text" onClick={() => upd((c) => { c.sections.push({ id: rid("s"), kind: k, title: SECTION_TITLES[k], items: [] }); })}>{SECTION_TITLES[k]}</button>)}
        </div>
      )}
    </div>
  );
}

function HeaderCard({ content, upd }: { content: ResumeContent; upd: (f: (c: ResumeContent) => void) => void }) {
  const [open, setOpen] = useState(false);
  const h = content.header;
  return (
    <div className="card">
      <button className="flex w-full items-center gap-2 px-4 py-3 text-left" onClick={() => setOpen(!open)} aria-expanded={open}>
        {open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}
        <span className="font-medium">Header</span><span className="truncate text-[12.5px] text-mute">{[h.name, h.headline].filter(Boolean).join(" · ")}</span>
      </button>
      {open && (
        <div className="grid gap-3 border-t border-line p-4 sm:grid-cols-2">
          {(["name", "headline", "email", "phone", "location"] as const).map((k) => (
            <label key={k} className="grid gap-1 text-[12.5px] capitalize text-mute">{k}
              <input className={inputClass} value={h[k]} onChange={(e) => upd((c) => { c.header[k] = e.target.value; })} />
            </label>
          ))}
          <label className="grid gap-1 text-[12.5px] text-mute sm:col-span-2">Links (one per line)
            <ListInput lines className={inputClass} value={h.links.map((l) => l.url)}
              onChange={(l) => upd((c) => { c.header.links = l.map((url) => c.header.links.find((x) => x.url === url) ?? { label: "", url }); })} />
          </label>
        </div>
      )}
    </div>
  );
}

function SectionCard({ s, facts, onMove, onChange, onRemove, onDrop, first, last, onAi }: { s: ResumeSection; facts: Record<string, Fact>; onMove: (d: -1 | 1) => void; onChange: (s: ResumeSection) => void; onRemove: () => void; onDrop: (it: ResumeItem, i: number, name: string) => void; first: boolean; last: boolean; onAi?: (sectionId: string, itemId: string) => void }) {
  const [open, setOpen] = useState(s.kind === "experience");
  const [editing, setEditing] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);
  const factSection = (s.kind === "summary" ? null : s.kind) as FactSection | null;
  const available = useMemo(() => !factSection ? [] : Object.values(facts).filter((f) => f.status === "active" && f.section === factSection && !s.items.some((i) => i.factId && (i.factId === f.id || currentFact(facts, i.factId)?.id === f.id))), [facts, factSection, s.items]);
  const setItems = (items: ResumeItem[]) => onChange({ ...s, items });
  const shown = s.items.filter((i) => !i.hidden).length;

  return (
    <div className={cn("card", s.hidden && "opacity-60")}>
      <div className="flex items-center gap-2 px-4 py-3">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="text-mute hover:text-text">{open ? <ChevronDown size={15} /> : <ChevronRight size={15} />}</button>
        <input aria-label="Section title" className="min-w-0 flex-1 bg-transparent font-medium outline-none focus:text-accent" value={s.title} onChange={(e) => onChange({ ...s, title: e.target.value })} />
        <span className="num text-[12px] text-faint">{shown}/{s.items.length}</span>
        <button aria-label={s.hidden ? "Show section" : "Hide section"} title={s.hidden ? "Show section" : "Hide section"} className="icn p-1 text-mute hover:text-text" onClick={() => onChange({ ...s, hidden: !s.hidden })}>{s.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
        <button aria-label="Move section up" disabled={first} className="icn p-1 text-mute hover:text-text disabled:opacity-30" onClick={() => onMove(-1)}><ArrowUp size={14} /></button>
        <button aria-label="Move section down" disabled={last} className="icn p-1 text-mute hover:text-text disabled:opacity-30" onClick={() => onMove(1)}><ArrowDown size={14} /></button>
        <button aria-label="Remove section" className="icn p-1 text-mute hover:text-bad" onClick={onRemove}><Trash2 size={14} /></button>
      </div>
      {open && (
        <div className="grid gap-1.5 border-t border-line p-3">
          {s.items.map((it, ii) => {
            const cur = currentFact(facts, it.factId);
            // facts are never edited in place: a newer row means My details changed (a per-resume edit doesn't count)
            const changed = !!cur && cur.id !== it.factId && JSON.stringify(cur.data) !== JSON.stringify(it.data);
            if (editing === it.id) return (
              <div key={it.id} className="plate p-3">
                {s.kind === "summary"
                  ? <SummaryForm text={(it.data as { text: string }).text} onSave={(text) => { setItems(s.items.map((x) => (x.id === it.id ? { ...x, data: { text } } as ResumeItem : x))); setEditing(null); }} onCancel={() => setEditing(null)} />
                  : <FactForm section={s.kind as ListSection} initial={it.data as SectionData[ListSection]} onCancel={() => setEditing(null)} onSave={(d) => { setItems(s.items.map((x) => (x.id === it.id ? { ...x, data: d } as ResumeItem : x))); setEditing(null); }} />}
              </div>
            );
            return (
              <div key={it.id} className={cn("group flex items-start gap-2 rounded-lg px-2 py-1.5 hover:bg-text/[0.03]", it.hidden && "opacity-50")}>
                <input type="checkbox" aria-label="Include in this resume" className="mt-1" checked={!it.hidden} onChange={() => setItems(s.items.map((x) => (x.id === it.id ? { ...x, hidden: !x.hidden } : x)))} />
                <div className="min-w-0 flex-1">
                  <div className="text-[13.5px] [overflow-wrap:anywhere]">{s.kind === "summary" ? (it.data as { text: string }).text.slice(0, 140) : titleOf(s.kind as FactSection, it.data) || "(untitled)"}</div>
                  {changed && <button className="mt-0.5 inline-flex items-center gap-1 text-[11.5px] text-hld hover:underline" onClick={() => setItems(s.items.map((x) => (x.id === it.id ? { ...x, data: structuredClone(cur!.data), factId: cur!.id } as ResumeItem : x)))}><RefreshCw size={11} />Updated in My details: use the update</button>}
                  {cur === null && <span className="mt-0.5 block text-[11.5px] text-faint">Removed from My details</span>}
                </div>
                <div className="flex shrink-0 opacity-50 transition group-hover:opacity-100 group-focus-within:opacity-100">
                  <button aria-label="Move up" disabled={ii === 0} className="icn p-1 text-mute hover:text-text disabled:opacity-30" onClick={() => setItems(move(s.items, ii, -1))}><ArrowUp size={13} /></button>
                  <button aria-label="Move down" disabled={ii === s.items.length - 1} className="icn p-1 text-mute hover:text-text disabled:opacity-30" onClick={() => setItems(move(s.items, ii, 1))}><ArrowDown size={13} /></button>
                  {onAi && (s.kind === "experience" || s.kind === "project") && <button aria-label="Improve bullets with AI" title="Improve bullets with AI" className="icn p-1 text-mute hover:text-accent" onClick={() => onAi(s.id, it.id)}><Sparkles size={13} /></button>}
                  <button aria-label="Edit for this resume" title="Edit for this resume only" className="icn p-1 text-mute hover:text-text" onClick={() => setEditing(it.id)}><Pencil size={13} /></button>
                  <button aria-label="Remove from this resume" className="icn p-1 text-mute hover:text-bad" onClick={() => onDrop(it, ii, (s.kind === "summary" ? "Summary" : titleOf(s.kind as FactSection, it.data)) || "(untitled)")}><Trash2 size={13} /></button>
                </div>
              </div>
            );
          })}
          {!s.items.length && <p className="px-2 text-[12.5px] text-faint">Empty.</p>}
          <div className="flex flex-wrap gap-2 px-1 pt-1">
            {s.kind === "summary" && !s.items.length && <Button size="sm" variant="ghost" onClick={() => setItems([{ id: rid("i"), data: { text: "" } } as ResumeItem])}><Plus size={13} />Write a summary</Button>}
            {available.length > 0 && <Button size="sm" variant="ghost" onClick={() => setAdding(!adding)}><Plus size={13} />Add from My details ({available.length})</Button>}
          </div>
          {adding && available.length > 0 && (
            <div className="plate grid gap-1 p-2">
              {available.map((f) => (
                <button key={f.id} className="rounded-md px-2 py-1 text-left text-[13px] hover:bg-panel2" onClick={() => { setItems([...s.items, { id: rid("i"), factId: f.id, data: structuredClone(f.data) } as ResumeItem]); }}>
                  + {titleOf(f.section, f.data)}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function SummaryForm({ text, onSave, onCancel }: { text: string; onSave: (t: string) => void; onCancel: () => void }) {
  const [t, setT] = useState(text);
  return (
    <div className="grid gap-2">
      <textarea rows={4} autoFocus className={inputClass} value={t} onChange={(e) => setT(e.target.value)} />
      <div className="flex gap-2"><Button size="sm" variant="primary" onClick={() => onSave(t.trim())}>Save</Button><Button size="sm" variant="ghost" onClick={onCancel}>Cancel</Button></div>
    </div>
  );
}
