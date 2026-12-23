"use client";
// The editor's Content panel (req6 P2, P5, P14): intro, links, proof numbers, and every section and item as small
// forms. Inline editing on the preview and drag-and-drop arrive with step E; arrows reorder here.
import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, Plus, Trash2 } from "lucide-react";
import { SECTION_TITLE, type PItem, type PortfolioContent, type PSection, type SectionKind, type SkillLevel } from "@/lib/portfolio/model";
import { addItem, addSection, deleteItem, deleteSection, moveItem, moveItemTo, moveSection, setHeader, updateItem, updateSection } from "@/lib/portfolio/edit";
import { cn } from "@/components/ui";

type Set = (c: PortfolioContent) => void;
const inp = "w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[13px] text-text outline-none placeholder:text-faint focus:border-accent/60";
const lbl = "grid gap-1 text-[11.5px] text-mute";
const iconBtn = "rounded p-1 text-faint hover:bg-white/5 hover:text-text disabled:opacity-30";

function Field({ label, value, onChange, area, placeholder, mono }: { label: string; value?: string; onChange: (v: string) => void; area?: boolean; placeholder?: string; mono?: boolean }) {
  return (
    <label className={lbl}>{label}
      {area ? <textarea rows={3} className={cn(inp, "resize-y leading-relaxed")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className={cn(inp, mono && "font-mono")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

const LEVELS: SkillLevel[] = ["beginner", "intermediate", "advanced", "expert"];

function ItemForm({ it, c, set, groups }: { it: PItem; c: PortfolioContent; set: Set; groups: PSection[] }) {
  const up = (p: Partial<PItem>) => set(updateItem(c, it.id, p));
  if (it.kind === "skill") return (
    <div className="grid gap-2">
      <Field label="Skill" value={it.title} onChange={(v) => up({ title: v })} />
      {/* the level sits below the name, so a long name ("Data Structures and Algorithms") takes 2 lines, not 4 */}
      <div className={lbl}>Level
        <div role="radiogroup" aria-label="Skill level" className="grid grid-cols-5 rounded-lg border border-line bg-bg p-0.5 text-[11.5px]">
          {[undefined, ...LEVELS].map((l) => <button key={l ?? "none"} role="radio" aria-checked={it.level === l} onClick={() => up({ level: l })} className={cn("rounded-md px-1 py-1 capitalize", it.level === l ? "bg-panel2 text-text" : "text-faint hover:text-text")}>{l ? l.slice(0, 5) + (l.length > 5 ? "." : "") : "none"}</button>)}
        </div>
      </div>
      <label className="flex items-center gap-2 text-[12px] text-mute"><input type="checkbox" checked={!it.noVerify} onChange={(e) => up({ noVerify: e.target.checked ? undefined : true })} className="accent-[var(--color-accent)]" />Practice-verified mark{it.verified ? <span className="text-ok">: {it.verified}</span> : <span className="text-faint"> (shows when your practice proves it)</span>}</label>
      {groups.length > 1 && <label className={lbl}>Group<select className={inp} value={groups.find((g) => g.items.some((x) => x.id === it.id))?.id} onChange={(e) => set(moveItemTo(c, it.id, e.target.value))}>{groups.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}</select></label>}
    </div>
  );
  if (it.kind === "text") return <div className="grid gap-2"><Field label="Heading (optional)" value={it.title} onChange={(v) => up({ title: v })} /><Field label="Text" area value={it.description} onChange={(v) => up({ description: v })} /></div>;
  if (it.kind === "link") return <div className="grid gap-2"><Field label="Label" value={it.title} onChange={(v) => up({ title: v })} /><Field label="URL" mono value={it.url} onChange={(v) => up({ url: v })} /></div>;
  return (
    <div className="grid gap-2">
      <div className="grid grid-cols-2 gap-2">
        <Field label={it.kind === "experience" ? "Role" : it.kind === "education" ? "Degree" : "Title"} value={it.title} onChange={(v) => up({ title: v })} />
        <Field label={it.kind === "experience" ? "Company" : it.kind === "education" ? "School" : it.kind === "certification" ? "Issuer" : "Subtitle"} value={it.subtitle} onChange={(v) => up({ subtitle: v })} />
      </div>
      <Field label="One line" area value={it.description} onChange={(v) => up({ description: v })} placeholder="What it was and the result, in one sentence." />
      <div className="grid grid-cols-3 gap-2">
        <Field label="From" value={it.start} onChange={(v) => up({ start: v })} placeholder="2021-06" mono />
        <Field label="To" value={it.end} onChange={(v) => up({ end: v })} placeholder="present" mono />
        <Field label="Note" value={it.value} onChange={(v) => up({ value: v || undefined })} placeholder="★ 940" />
      </div>
      <Field label="Link" mono value={it.url} onChange={(v) => up({ url: v || undefined })} placeholder="https://" />
      {it.kind === "project" && <Field label="Cover image URL (Gallery, Doors, Folders)" mono value={it.image} onChange={(v) => up({ image: v || undefined })} placeholder="https://…/cover.png" />}
      <Field label="Tags (comma-separated)" value={it.tags.join(", ")} onChange={(v) => up({ tags: v.split(",").map((t) => t.trim()).filter(Boolean) })} />
      <Field label="More (one point per line; folded under “more”)" area value={it.bullets.join("\n")} onChange={(v) => up({ bullets: v.split("\n").filter((x) => x.trim()) })} />
    </div>
  );
}

function ItemRow({ it, c, set, first, last, groups, focus }: { it: PItem; c: PortfolioContent; set: Set; first: boolean; last: boolean; groups: PSection[]; focus?: boolean }) {
  const [open, setOpen] = useState(!!focus);
  const name = it.title || it.description?.slice(0, 50) || "(empty)";
  return (
    <li className={cn("rounded-lg border border-line bg-panel", it.hidden && "opacity-60")}>
      <div className="flex items-center gap-1 px-2 py-1.5">
        <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex min-w-0 flex-1 items-center gap-1.5 text-left text-[13px]"><ChevronRight size={13} className={cn("shrink-0 text-faint transition", open && "rotate-90")} /><span className="truncate">{name}</span>{it.subtitle && <span className="truncate text-[12px] text-faint">· {it.subtitle}</span>}</button>
        <button className={iconBtn} aria-label="Move up" disabled={first} onClick={() => set(moveItem(c, it.id, -1))}><ArrowUp size={13} /></button>
        <button className={iconBtn} aria-label="Move down" disabled={last} onClick={() => set(moveItem(c, it.id, 1))}><ArrowDown size={13} /></button>
        <button className={iconBtn} aria-label={it.hidden ? "Show" : "Hide"} onClick={() => set(updateItem(c, it.id, { hidden: !it.hidden }))}>{it.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
        <button className={cn(iconBtn, "hover:text-bad")} aria-label={`Delete ${name}`} onClick={() => set(deleteItem(c, it.id))}><Trash2 size={13} /></button>
      </div>
      {open && <div className="border-t border-line px-2.5 py-2.5"><ItemForm it={it} c={c} set={set} groups={groups} /></div>}
    </li>
  );
}

function SectionBlock({ s, c, set, i, n, nested, groups }: { s: PSection; c: PortfolioContent; set: Set; i: number; n: number; nested?: boolean; groups: PSection[] }) {
  const [open, setOpen] = useState(!nested && i < 2);
  const [fresh, setFresh] = useState<string | null>(null);
  return (
    <div className={cn("rounded-xl border border-line", nested ? "bg-panel2/40" : "bg-panel2", s.hidden && "opacity-60")}>
      <div className="flex items-center gap-1 px-2.5 py-2">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${open ? "Fold" : "Open"} ${s.title}`} className={iconBtn}><ChevronRight size={14} className={cn("transition", open && "rotate-90")} /></button>
        <input aria-label="Section title" className="min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold outline-none" value={s.title} onChange={(e) => set(updateSection(c, s.id, { title: e.target.value }))} />
        <span className="text-[11px] text-faint">{s.items.length + s.subsections.reduce((k, x) => k + x.items.length, 0)}</span>
        <button className={iconBtn} aria-label="Move section up" disabled={i === 0} onClick={() => set(moveSection(c, s.id, -1))}><ArrowUp size={13} /></button>
        <button className={iconBtn} aria-label="Move section down" disabled={i === n - 1} onClick={() => set(moveSection(c, s.id, 1))}><ArrowDown size={13} /></button>
        <button className={iconBtn} aria-label={s.hidden ? "Show section" : "Hide section"} onClick={() => set(updateSection(c, s.id, { hidden: !s.hidden }))}>{s.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
        <button className={cn(iconBtn, "hover:text-bad")} aria-label={`Delete section ${s.title}`} onClick={() => { if (confirm(`Delete the section “${s.title}” and its ${s.items.length} item(s)? Undo can bring it back.`)) set(deleteSection(c, s.id)); }}><Trash2 size={13} /></button>
      </div>
      {open && (
        <div className="grid gap-2 border-t border-line px-2.5 py-2.5">
          {s.items.length > 0 && <ul className="grid gap-1.5">{s.items.map((it, k) => <ItemRow key={it.id} it={it} c={c} set={set} first={k === 0} last={k === s.items.length - 1} groups={groups} focus={fresh === it.id} />)}</ul>}
          {s.subsections.map((sub, k) => <SectionBlock key={sub.id} s={sub} c={c} set={set} i={k} n={s.subsections.length} nested groups={groups} />)}
          <div className="flex flex-wrap gap-1.5">
            <button onClick={() => { const r = addItem(c, s.id); setFresh(r.id); set(r.content); }} className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[12px] text-mute hover:border-accent/50 hover:text-text"><Plus size={12} />Add {s.kind === "skills" || s.kind === "custom" && groups.some((g) => g.id === s.id) ? "skill" : "item"}</button>
            {s.kind === "skills" && !nested && <button onClick={() => set(addSection(c, "custom", "New group", s.id).content)} className="inline-flex items-center gap-1 rounded-md border border-dashed border-line px-2 py-1 text-[12px] text-mute hover:text-text"><Plus size={12} />Add a group</button>}
          </div>
        </div>
      )}
    </div>
  );
}

const ADDABLE: SectionKind[] = ["about", "experience", "projects", "skills", "education", "certifications", "links", "custom"];

export function ContentPanel({ c, set, onAddSource, onStats, onSummary }: { c: PortfolioContent; set: Set; onAddSource?: () => void; onStats?: () => void; onSummary?: () => void }) {
  const [kind, setKind] = useState<SectionKind>("custom");
  const skillGroups = c.sections.filter((s) => s.kind === "skills").flatMap((s) => (s.subsections.length ? s.subsections : [s]));
  return (
    <div className="grid grid-cols-1 gap-4 [&_.grid>*]:min-w-0 [&_input]:w-full [&_input]:min-w-0">
      <p className="text-[11.5px] text-faint">Tip: click any text on the preview to edit it there; hover a row for its tools, or drag it.</p>
      {onAddSource && <button onClick={onAddSource} className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-[12.5px] text-mute hover:border-accent/50 hover:text-text"><Plus size={13} />Add from a document or text</button>}
      <section className="grid gap-2">
        <div className="eyebrow">Intro</div>
        <div className="grid grid-cols-2 gap-2"><Field label="Name" value={c.name} onChange={(v) => set(setHeader(c, { name: v }))} /><Field label="Role" value={c.headline} onChange={(v) => set(setHeader(c, { headline: v }))} /></div>
        <Field label="One line about you" area value={c.pitch} onChange={(v) => set(setHeader(c, { pitch: v }))} />
        {onSummary && <button onClick={onSummary} className="w-fit text-[12px] text-accent hover:underline">Write 3 versions with AI</button>}
        <div className="grid grid-cols-2 gap-2"><Field label="Location" value={c.location} onChange={(v) => set(setHeader(c, { location: v || undefined }))} /><Field label="Email (shown publicly)" value={c.email} onChange={(v) => set(setHeader(c, { email: v || undefined }))} /></div>
      </section>
      <section className="grid gap-1.5">
        <div className="eyebrow">Links</div>
        {c.socials.map((s, i) => (
          <div key={i} className="flex gap-1.5">
            <input aria-label="Link label" className={cn(inp, "w-28")} value={s.label} onChange={(e) => set(setHeader(c, { socials: c.socials.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) }))} />
            <input aria-label="Link URL" className={cn(inp, "font-mono")} value={s.url} onChange={(e) => set(setHeader(c, { socials: c.socials.map((x, k) => (k === i ? { ...x, url: e.target.value } : x)) }))} />
            <button className={cn(iconBtn, "hover:text-bad")} aria-label="Remove link" onClick={() => set(setHeader(c, { socials: c.socials.filter((_, k) => k !== i) }))}><Trash2 size={13} /></button>
          </div>
        ))}
        <button onClick={() => set(setHeader(c, { socials: [...c.socials, { label: "Website", url: "https://" }] }))} className="w-fit text-[12px] text-accent hover:underline">+ Add a link</button>
      </section>
      <section className="grid gap-1.5">
        <div className="eyebrow">Proof in numbers</div>
        <p className="text-[11.5px] text-faint">Three or four numbers near the top: years, scale, stars, users.</p>
        {c.stats.map((s, i) => (
          <div key={i} className="flex gap-1.5">
            <input aria-label="Number" className={cn(inp, "w-20")} value={s.value} onChange={(e) => set(setHeader(c, { stats: c.stats.map((x, k) => (k === i ? { ...x, value: e.target.value } : x)) }))} />
            <input aria-label="What it counts" className={inp} value={s.label} onChange={(e) => set(setHeader(c, { stats: c.stats.map((x, k) => (k === i ? { ...x, label: e.target.value } : x)) }))} />
            <button className={cn(iconBtn, "hover:text-bad")} aria-label="Remove number" onClick={() => set(setHeader(c, { stats: c.stats.filter((_, k) => k !== i) }))}><Trash2 size={13} /></button>
          </div>
        ))}
        <div className="flex gap-3">
          {c.stats.length < 4 && <button onClick={() => set(setHeader(c, { stats: [...c.stats, { value: "10k", label: "users" }] }))} className="w-fit text-[12px] text-accent hover:underline">+ Add a number</button>}
          {c.stats.length < 4 && onStats && <button onClick={onStats} className="w-fit text-[12px] text-accent hover:underline">Suggest numbers from my experience</button>}
        </div>
      </section>
      <section className="grid gap-2">
        <div className="eyebrow">Sections</div>
        {c.sections.map((s, i) => <SectionBlock key={s.id} s={s} c={c} set={set} i={i} n={c.sections.length} groups={skillGroups} />)}
        <div className="flex gap-1.5">
          <select aria-label="New section kind" className={cn(inp, "w-auto")} value={kind} onChange={(e) => setKind(e.target.value as SectionKind)}>{ADDABLE.map((k) => <option key={k} value={k}>{k === "custom" ? "Custom section" : SECTION_TITLE[k]}</option>)}</select>
          <button onClick={() => set(addSection(c, kind).content)} className="inline-flex items-center gap-1 rounded-lg border border-line px-2.5 text-[12.5px] text-mute hover:text-text"><Plus size={13} />Add section</button>
        </div>
      </section>
    </div>
  );
}
