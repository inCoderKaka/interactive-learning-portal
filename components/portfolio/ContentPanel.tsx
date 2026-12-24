"use client";
// The editor's Content panel (req6 P2, P5, P14): intro, links, proof numbers, and every section and item as small forms,
// each with the suggestions that belong to it (Ideas.tsx). Arrows reorder here; dragging works on the preview.
import { createContext, useContext, useState } from "react";
import { ArrowDown, ArrowUp, ChevronRight, Eye, EyeOff, Lightbulb, Plus, Trash2 } from "lucide-react";
import { SECTION_TITLE, type PItem, type PortfolioContent, type PSection, type SectionKind, type SkillLevel } from "@/lib/portfolio/model";
import { addItem, addSection, deleteItem, deleteSection, moveItem, moveItemTo, moveSection, setHeader, updateItem, updateSection } from "@/lib/portfolio/edit";
import { nameOf } from "@/lib/portfolio/shows/model";
import { useChoices } from "@/lib/looks";
import { cn } from "@/components/ui";
import type { Idea } from "@/lib/portfolio/ideas";
import { MissingSections, sortIdeas, Tips, TipsSummary, TipsToggle, type IdeaApi } from "./Ideas";
import { toast } from "@/lib/career/apply/actions";

type Set = (c: PortfolioContent) => void;
/** opens a project's previews in the studio */
const Previews = createContext<((id: string) => void) | undefined>(undefined);
function PreviewsRow({ it }: { it: PItem }) {
  const open = useContext(Previews), any = useChoices("project-preview").length > 0, l = (it.shows ?? []).filter((s) => !s.hidden); if (!open || (!any && !it.shows?.length)) return null;
  return <div className="flex items-center gap-2 rounded-lg border border-line bg-panel2 px-2.5 py-2"><span className="min-w-0 flex-1 text-[12.5px]"><span className="block font-semibold text-text">Previews</span><span className="block text-mute">{l.length ? l.map(nameOf).join(", ") : "Screens, results, system design and more, for visitors to open."}</span></span><button type="button" onClick={() => open(it.id)} className="shrink-0 rounded-lg border border-line bg-panel px-2.5 py-1 text-[12.5px] font-medium hover:border-accent/60">{it.shows?.length ? "Change" : "Add"}</button></div>;
}
const inp = "w-full rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[13px] text-text outline-none placeholder:text-faint focus:border-accent/60";
const lbl = "grid gap-1 text-[11.5px] text-mute";
const iconBtn = "rounded p-1 text-faint hover:bg-text/5 hover:text-text disabled:opacity-30";

function Field({ label, value, onChange, area, placeholder, mono }: { label: string; value?: string; onChange: (v: string) => void; area?: boolean; placeholder?: string; mono?: boolean }) {
  return (
    <label className={lbl}>{label}
      {area ? <textarea rows={3} className={cn(inp, "resize-y leading-relaxed")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
        : <input className={cn(inp, mono && "font-mono")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}
    </label>
  );
}

/** A list typed as text. The box keeps what is being typed (a comma, a new line) and hands over the tidy list. */
function ListField({ label, join, value, onChange, area }: { label: string; join: string; value: string[]; onChange: (v: string[]) => void; area?: boolean }) {
  const [own, setOwn] = useState<string | null>(null), split = (s: string) => s.split(join.trim() || "\n").map((x) => x.trim()).filter(Boolean), text = own !== null && split(own).join("\n") === value.join("\n") ? own : value.join(join), on = (v: string) => { setOwn(v); onChange(split(v)); };
  return <label className={lbl}>{label}{area ? <textarea rows={Math.min(12, Math.max(3, value.length * 2))} className={cn(inp, "resize-y leading-relaxed")} value={text} onChange={(e) => on(e.target.value)} onBlur={() => setOwn(null)} /> : <input className={inp} value={text} onChange={(e) => on(e.target.value)} onBlur={() => setOwn(null)} />}</label>;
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
        <Field label={it.kind === "experience" ? "Company" : it.kind === "education" ? "School" : it.kind === "certification" ? "Issuer" : it.kind === "achievement" ? "With whom" : it.kind === "publication" ? "Published in" : "Subtitle"} value={it.subtitle} onChange={(v) => up({ subtitle: v })} />
      </div>
      <Field label="One line" area value={it.description} onChange={(v) => up({ description: v })} placeholder="What it was and the result, in one sentence." />
      {it.kind === "achievement" || it.kind === "publication" || it.kind === "certification" ? <Field label="Date" value={it.end} onChange={(v) => up({ end: v || undefined })} placeholder="2020-11" mono /> : <div className="grid grid-cols-3 gap-2">
        <Field label="From" value={it.start} onChange={(v) => up({ start: v })} placeholder="2021-06" mono />
        <Field label="To" value={it.end} onChange={(v) => up({ end: v })} placeholder="present" mono />
        <Field label="Note" value={it.value} onChange={(v) => up({ value: v || undefined })} placeholder="★ 940" />
      </div>}
      <Field label="Link" mono value={it.url} onChange={(v) => up({ url: v || undefined })} placeholder="https://" />
      {it.kind === "project" && <PreviewsRow it={it} />}
      {it.kind === "project" && <Field label="Cover image URL (Gallery, Doors, Folders)" mono value={it.image} onChange={(v) => up({ image: v || undefined })} placeholder="https://…/cover.png" />}
      {(it.kind === "experience" || it.kind === "project" || it.tags.length > 0) && <ListField label="Tags (comma-separated)" join=", " value={it.tags} onChange={(tags) => up({ tags })} />}
      {(it.kind === "experience" || it.kind === "project" || it.bullets.length > 0) && <ListField label="Points, one per line. Visitors see the first few and open the rest." join={"\n"} area value={it.bullets} onChange={(bullets) => up({ bullets })} />}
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
        <button className={cn(iconBtn, "hover:text-bad")} aria-label={`Delete ${name}`} onClick={() => { set(deleteItem(c, it.id)); toast(`Removed “${name}”`, () => set(c)); }}><Trash2 size={13} /></button>
      </div>
      {open && <div className="border-t border-line px-2.5 py-2.5"><ItemForm it={it} c={c} set={set} groups={groups} /></div>}
    </li>
  );
}

function SectionBlock({ s, c, set, i, n, nested, groups, tips, fold }: { s: PSection; c: PortfolioContent; set: Set; i: number; n: number; nested?: boolean; groups: PSection[]; tips?: { list: Idea[]; api: IdeaApi; open: boolean; toggle: () => void }; fold?: { open: boolean; set: (v: boolean) => void } }) {
  const [own, setOwn] = useState(false), open = fold?.open ?? own, setOpen = fold?.set ?? setOwn;
  const [fresh, setFresh] = useState<string | null>(null);
  return (
    <div className={cn("rounded-xl border border-line", nested ? "bg-panel2/40" : "bg-panel2", s.hidden && "opacity-60")}>
      <div className="flex items-center gap-1 px-2.5 py-2">
        <button onClick={() => setOpen(!open)} aria-expanded={open} aria-label={`${open ? "Fold" : "Open"} ${s.title}`} className={iconBtn}><ChevronRight size={14} className={cn("transition", open && "rotate-90")} /></button>
        <input aria-label="Section title" className="min-w-0 flex-1 bg-transparent text-[13.5px] font-semibold outline-none" value={s.title} onChange={(e) => set(updateSection(c, s.id, { title: e.target.value }))} />
        {tips && tips.list.length > 0 && !open && <button onClick={() => { setOpen(true); if (!tips.open) tips.toggle(); }} title={`${tips.list.length} suggestions`} aria-label={`${tips.list.length} suggestions for ${s.title}`} className="inline-flex items-center gap-0.5 rounded-md bg-accent/10 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-accent hover:bg-accent/20"><Lightbulb size={11} />{tips.list.length}</button>}<span className="text-[11px] tabular-nums text-faint">{s.items.length + s.subsections.reduce((k, x) => k + x.items.length, 0)}</span>
        <button className={iconBtn} aria-label="Move section up" disabled={i === 0} onClick={() => set(moveSection(c, s.id, -1))}><ArrowUp size={13} /></button>
        <button className={iconBtn} aria-label="Move section down" disabled={i === n - 1} onClick={() => set(moveSection(c, s.id, 1))}><ArrowDown size={13} /></button>
        <button className={iconBtn} aria-label={s.hidden ? "Show section" : "Hide section"} onClick={() => set(updateSection(c, s.id, { hidden: !s.hidden }))}>{s.hidden ? <EyeOff size={13} /> : <Eye size={13} />}</button>
        <button className={cn(iconBtn, "hover:text-bad")} aria-label={`Delete section ${s.title}`} onClick={() => { set(deleteSection(c, s.id)); toast(`Removed the section “${s.title}”`, () => set(c)); }}><Trash2 size={13} /></button>
      </div>
      {open && (
        <div className="grid gap-2 border-t border-line px-2.5 py-2.5">
          {tips && tips.list.length > 0 && <div className="grid gap-1.5"><TipsToggle list={tips.list} open={tips.open} onClick={tips.toggle} />{tips.open && <Tips list={tips.list} api={tips.api} area={s.kind} />}</div>}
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

const ADDABLE: SectionKind[] = ["about", "experience", "projects", "skills", "achievements", "publications", "certifications", "education", "links", "custom"];

export function ContentPanel({ c, set, ideas, onAddSource, onStats, onSummary, onPreviews }: { c: PortfolioContent; set: Set; ideas: IdeaApi; onAddSource?: () => void; onStats?: () => void; onSummary?: () => void; onPreviews?: (id: string) => void }) {
  const [kind, setKind] = useState<SectionKind>("custom");
  const at = sortIdeas(c, ideas.list), [tipsOpen, setTips] = useState<Record<string, boolean>>({}), [open, setOpen] = useState<Record<string, boolean>>({}), [every, setEvery] = useState(false), tip = (k: string) => tipsOpen[k] ?? every, toggle = (k: string) => setTips({ ...tipsOpen, [k]: !tip(k) });
  const missing = [...at].filter(([k]) => k !== "intro" && !c.sections.some((s) => s.id === k));
  const skillGroups = c.sections.filter((s) => s.kind === "skills").flatMap((s) => (s.subsections.length ? s.subsections : [s]));
  return (
    <Previews.Provider value={onPreviews}><div className="grid grid-cols-1 gap-4 [&_.grid>*]:min-w-0 [&_input]:w-full [&_input]:min-w-0">
      <TipsSummary api={ideas} open={every} onToggle={() => { setEvery(!every); setTips({}); setOpen(every ? {} : Object.fromEntries(c.sections.filter((s) => at.has(s.id)).map((s) => [s.id, true]))); }} />
      {onAddSource && <button onClick={onAddSource} className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-[12.5px] text-mute hover:border-accent/50 hover:text-text"><Plus size={13} />Add from a document or text</button>}
      <section className="grid gap-2">
        <div className="eyebrow">Intro</div>
        {at.has("intro") && <div className="grid gap-1.5"><TipsToggle list={at.get("intro")!} open={tip("intro")} onClick={() => toggle("intro")} />{tip("intro") && <Tips list={at.get("intro")!} api={ideas} area="intro" />}</div>}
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
        {c.sections.map((s, i) => <SectionBlock key={s.id} s={s} c={c} set={set} i={i} n={c.sections.length} groups={skillGroups} fold={{ open: open[s.id] ?? false, set: (v) => setOpen({ ...open, [s.id]: v }) }} tips={{ list: at.get(s.id) ?? [], api: ideas, open: tip(s.id), toggle: () => toggle(s.id) }} />)}
        <MissingSections groups={missing} api={ideas} open={tip} onToggle={toggle} />
        <div className="flex gap-1.5">
          <select aria-label="New section kind" className={cn(inp, "w-auto")} value={kind} onChange={(e) => setKind(e.target.value as SectionKind)}>{ADDABLE.map((k) => <option key={k} value={k}>{k === "custom" ? "Custom section" : SECTION_TITLE[k]}</option>)}</select>
          <button onClick={() => set(addSection(c, kind).content)} className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-line px-2.5 text-[12.5px] text-mute hover:text-text"><Plus size={13} />Add section</button>
        </div>
      </section>
    </div></Previews.Provider>
  );
}
