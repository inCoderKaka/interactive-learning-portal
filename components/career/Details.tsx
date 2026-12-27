"use client";
// Career → My details (req5 C2, C6): everything true about you, each item tagged with where it came from.
// Imports open in the drawer; edits supersede (history is kept); removing keeps a tombstone so it syncs.

import { useMemo, useState } from "react";
import Link from "next/link";
import { aiReady } from "@/lib/ai";
import { suggestBasic, type BasicAsk } from "@/lib/career/ai";
import { toast } from "@/lib/toast";
import { useStore } from "@/lib/store";
import { BookUser, Clipboard, FileArchive, FileText, FolderGit2, Globe, IdCard, Loader2, Pencil, Plus, Sparkles, Trash2, Undo2, Upload, X } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { careerConfig, SALARY_LABEL, type ImportSource } from "@/lib/career/config";
import { addFact, editFact, removeFact, undoImport } from "@/lib/career/merge";
import { undoTidy } from "@/lib/career/consolidate";
import { strength } from "@/lib/portfolio/curate";
import { newestFirst } from "@/lib/career/order";
import { TidyButton } from "./TidyButton";
import { importsOf, useActive, useFacts } from "@/lib/career/store";
import { APPLY_HINT, APPLY_LABEL, BASIC_LABEL, dateRange, emptyData, titleOf, type ListSection } from "@/lib/career/forms";
import { APPLY_FIELDS, BASIC_FIELDS, SECTION_LABEL, SOURCE_LABEL, type Fact, type FieldData, type SectionData } from "@/lib/career/types";
import { SOURCE_UI } from "@/lib/career/import/run";
import { Button, cn } from "@/components/ui";
import { SureButton } from "@/components/portfolio/Menu";
import { openDrawer } from "./Drawer";
import { FactForm, inputClass } from "./FactForm";
import { ImportFlow } from "./ImportFlow";

const SOURCE_ICON: Record<ImportSource, typeof FileText> = { resume: FileText, "linkedin-zip": FileArchive, "linkedin-pdf": IdCard, portfolio: Globe, github: FolderGit2, paste: Clipboard };

export const openImport = (s?: ImportSource) => openDrawer(s ? `Import: ${SOURCE_UI[s].title}` : "Import your details", <ImportFlow initial={s} />, true);

function Tag({ f }: { f: Fact }) {
  if (!careerConfig().sourceTags) return null;
  return <span title={f.sourceLabel ? `From ${f.sourceLabel}` : undefined} className="badge shrink-0 px-1.5 py-px text-[10.5px] text-faint">{SOURCE_LABEL[f.source]}</span>;
}

const ago = (t: number) => { const m = Math.round((Date.now() - t) / 60000); return m < 1 ? "just now" : m < 60 ? `${m} min ago` : m < 1440 ? `${Math.round(m / 60)} h ago` : new Date(t).toLocaleDateString(); };

export function Details() {
  const cfg = useCareerConfig();
  const facts = useFacts((s) => s.facts);
  const ready = useFacts((s) => s.ready);
  const write = useFacts((s) => s.write);
  const imports = useMemo(() => importsOf(facts), [facts]);
  const [allImports, setAllImports] = useState(false);
  const anything = useMemo(() => Object.values(facts).some((f) => f.status === "active"), [facts]);

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-8">
      <section aria-label="Import" className="grid gap-3">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <h2 className="display text-lg font-semibold">Import</h2>
            <p className="aside mt-1 text-[13px] text-mute">Read your details from what you already have. You review every item before it is saved, and the same thing found in two places is kept once.</p>
          </div>
          {anything && <TidyButton />}
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
          {cfg.importSources.map((s) => {
            const Icon = SOURCE_ICON[s];
            return (
              <button key={s} onClick={() => openImport(s)} className="card card-hover flex flex-col items-start gap-2 px-3.5 py-3 text-left">
                <Icon size={17} className="text-accent" />
                <span><span className="block text-[13.5px] font-medium">{SOURCE_UI[s].title}</span><span className="text-[11.5px] text-mute">{SOURCE_UI[s].hint}</span></span>
              </button>
            );
          })}
        </div>
        {imports.length > 0 && (
          <div className="flex flex-wrap gap-2">
            {(allImports ? imports : imports.slice(0, 6)).map((g) => (
              <span key={g.ref} className="inline-flex items-center gap-2 rounded-full border border-line bg-panel px-3 py-1 text-[12px] text-mute">
                <Upload size={12} />{g.label} · {g.active} item{g.active === 1 ? "" : "s"} · {ago(g.at)}
                <SureButton icon={<Undo2 size={12} />} sure={g.ref.startsWith("tidy:") ? { title: "Split these back up?", body: "Each goes back to how it was before tidying.", yes: "Split up" } : { title: `Take out ${g.active} item${g.active === 1 ? "" : "s"}?`, body: `Everything that came from ${g.label} goes, except what you’ve changed since.`, yes: "Take out", danger: true }} className="inline-flex items-center gap-1 rounded-md px-1 text-faint hover:text-text"
                  onClick={() => write((g.ref.startsWith("tidy:") ? undoTidy : undoImport)(Object.values(facts), g.ref))}>Undo</SureButton>
              </span>
            ))}
            {imports.length > 6 && <button onClick={() => setAllImports(!allImports)} className="chip px-3 py-1 text-[12px] text-mute hover:text-text">{allImports ? "Show fewer" : `Show ${imports.length - 6} more`}</button>}
          </div>
        )}
      </section>

      {ready && !anything && (
        <div className="card grid place-items-center gap-2 px-6 py-10 text-center">
          <BookUser size={22} className="text-accent" />
          <div className="display text-lg font-semibold">Nothing here yet</div>
          <p className="max-w-md text-sm text-mute">Start with an import above, or add items by hand below. Your resumes and, later, your portfolio are built from these details.</p>
        </div>
      )}

      <FieldCard section="basics" fields={BASIC_FIELDS} labels={BASIC_LABEL} title="Basics" />
      <ListBlock section="experience" />
      <ListBlock section="project" />
      <SkillsBlock />
      <ListBlock section="education" />
      <ListBlock section="achievement" />
      <ListBlock section="certification" />
      <ListBlock section="publication" hideEmpty />
      <ListBlock section="language" hideEmpty />
      <ListBlock section="link" />
      <ListBlock section="other" hideEmpty sub="What an import found that fits no other section, kept word for word. Edit an item to move its words where they belong, or remove it." />
      <FieldCard section="apply" fields={APPLY_FIELDS.filter((f) => cfg.applyFields.includes(f))} labels={APPLY_LABEL} title="Apply facts"
        sub="Answers most job forms ask for. Kept here so the Apply kit and, later, the extension can fill them in." />
      <ListBlock section="answer" sub="Answers to questions that come up on many forms. Write them once; reuse them everywhere." />
    </div>
  );
}

function SectionHead({ title, sub, onAdd, count }: { title: string; sub?: string; onAdd?: () => void; count?: number }) {
  return (
    <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="display text-lg font-semibold">{title}{count ? <span className="num ml-2 text-sm font-normal text-faint">{count}</span> : null}</h2>
        {sub && <p className="aside text-[13px] text-mute">{sub}</p>}
      </div>
      {onAdd && <Button size="sm" variant="ghost" onClick={onAdd}><Plus size={14} />Add</Button>}
    </div>
  );
}

const BETTER: Record<BasicAsk, string> = { headline: "headline", summary: "summary", openTo: "line" };
/** "Suggest a better one" beside a field: three versions from your own details, and you choose. */
function Better({ field, current, onUse }: { field: BasicAsk; current: string; onUse: (v: string) => void }) {
  const settings = useStore((s) => s.settings), [list, setList] = useState<string[] | null>(null), [busy, setBusy] = useState(false), [err, setErr] = useState(""), ready = aiReady(settings);
  const ask = async () => { setErr(""); if (!ready) { setErr("no-key"); return; } setBusy(true); try { setList(await suggestBasic(settings, field, Object.values(useFacts.getState().facts))); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  return (
    <>
      <button type="button" onClick={() => void ask()} disabled={busy} className="ml-auto inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] font-medium text-accent hover:bg-accent/10 disabled:opacity-70">{busy ? <Loader2 size={12} className="animate-spin" /> : <Sparkles size={12} />}{busy ? "Writing…" : list ? "Try again" : current ? `Suggest a better ${BETTER[field]}` : `Suggest a ${BETTER[field]}`}</button>
      {(list || err) && <div data-better="" className="order-last basis-full" role="status">
        {err && <p className="text-[12.5px] text-mute">{err === "no-key" ? <>This needs an AI key. <Link href="/settings#ai" className="font-medium text-accent hover:underline">Add one in Settings</Link></> : err}</p>}
        {list && <ul className="plate mt-1 divide-y divide-line px-3">{list.map((v) => <li key={v} className="flex items-start gap-3 py-2.5"><span className="min-w-0 flex-1 text-[13.5px] leading-relaxed text-text">{v}</span><Button size="sm" onClick={() => { setList(null); onUse(v); }}>Use</Button></li>)}<li className="py-1.5 text-right"><button type="button" onClick={() => setList(null)} className="text-[12px] text-mute hover:text-text">Keep mine</button></li></ul>}
      </div>}
    </>
  );
}

/** Remove an item, with a way back. */
const takeOut = (f: Fact, name: string) => { const { write } = useFacts.getState(); write([removeFact(f)]); toast(`Removed “${name.length > 60 ? `${name.slice(0, 58)}…` : name}”`, () => write([{ ...f, updated: Date.now() }])); };

/** Basics and apply facts: one fact per field, edited in place. */
function FieldCard({ section, fields, labels, title, sub }: { section: "basics" | "apply"; fields: readonly string[]; labels: Record<string, string>; title: string; sub?: string }) {
  const cfg = useCareerConfig();
  const list = useActive(section);
  const write = useFacts((s) => s.write);
  const byField = new Map(list.map((f) => [(f.data as FieldData).field, f]));
  const save = (field: string, value: string) => {
    const cur = byField.get(field), v = value.trim();
    if ((cur ? (cur.data as FieldData).value : "") === v) return;
    if (!v && cur) write([removeFact(cur)]);
    else if (cur) write(editFact(cur, { field, value: v } as never));
    else if (v) write([addFact(section, { field, value: v } as SectionData["basics"])]);
  };
  return (
    <section>
      <SectionHead title={title} sub={sub} />
      <div className="card grid grid-flow-dense grid-cols-[minmax(0,1fr)] gap-x-5 gap-y-3 p-4 sm:grid-cols-2">
        {fields.map((field) => {
          const f = byField.get(field), long = field === "summary";
          const unit = section === "apply" && /Ctc$/.test(field) ? SALARY_LABEL[cfg.salaryUnit] : "";
          return (
            <div key={`${field}:${f?.id ?? "none"}`} className={cn("grid content-start gap-1 text-[12.5px] text-mute", long ? "sm:col-span-2" : "sm:has-[[data-better]]:col-span-2")}>
              <span className="flex min-h-6 flex-wrap items-center gap-2"><label htmlFor={`d-${field}`}>{labels[field] ?? field}</label>{unit && <span className="text-faint">({unit})</span>}{f && <Tag f={f} />}{field in BETTER && <Better field={field as BasicAsk} current={f ? (f.data as FieldData).value : ""} onUse={(v) => { const was = f ? (f.data as FieldData).value : ""; save(field, v); toast(`Changed your ${(labels[field] ?? field).toLowerCase()}`, () => { const cur = Object.values(useFacts.getState().facts).find((x) => x.status === "active" && x.section === "basics" && (x.data as FieldData).field === field); if (cur) write(was ? editFact(cur, { field, value: was } as never) : [removeFact(cur)]); }); }} />}</span>
              {long
                ? <textarea id={`d-${field}`} rows={5} className={inputClass} defaultValue={f ? (f.data as FieldData).value : ""} onBlur={(e) => save(field, e.target.value)} />
                : <input id={`d-${field}`} className={inputClass} placeholder={section === "apply" ? APPLY_HINT[field] : undefined} defaultValue={f ? (f.data as FieldData).value : ""} onBlur={(e) => save(field, e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") (e.target as HTMLInputElement).blur(); }} />}
            </div>
          );
        })}
      </div>
    </section>
  );
}

function Tech({ list = [] }: { list?: string[] }) {
  if (!list.length) return null;
  return <div className="mt-1.5 flex flex-wrap gap-1">{list.slice(0, 10).map((t) => <span key={t} className="rounded-md bg-panel2 px-1.5 py-px text-[11.5px] text-mute">{t}</span>)}{list.length > 10 && <span className="px-1 text-[11.5px] text-faint">+{list.length - 10} more</span>}</div>;
}

function Summary({ section, d }: { section: ListSection; d: SectionData[ListSection] }) {
  const cfg = useCareerConfig();
  const x = d as unknown as Record<string, string & string[]>;
  if (section === "experience" || section === "education") {
    const bullets = (x.bullets as string[] | undefined) ?? [];
    return (
      <div className="min-w-0">
        <div className="text-[14.5px] font-medium">{section === "experience" ? x.role || "(role)" : x.degree || x.school}</div>
        <div className="text-[13px] text-mute">{section === "experience" ? x.org : x.degree ? [x.school, x.field].filter(Boolean).join(" · ") : x.field}{x.location ? ` · ${x.location}` : ""}{x.grade ? ` · ${x.grade}` : ""}</div>
        <div className="num text-[12px] text-faint">{dateRange(x.start, x.end, cfg.dateDisplay)}</div>
        {bullets.length > 0 && (
          <ul className="mt-1.5 list-disc space-y-0.5 pl-4 text-[13px] text-mute marker:text-faint">
            {[...bullets].sort((x, y) => strength(y) - strength(x)).slice(0, 3).map((b) => <li key={b}>{b}</li>)}
            {bullets.length > 3 && <li className="list-none text-faint">+{bullets.length - 3} more</li>}
          </ul>
        )}
        <Tech list={x.tech as string[] | undefined} />
      </div>
    );
  }
  if (section === "project") {
    return (
      <div className="min-w-0">
        <div className="flex flex-wrap items-baseline gap-2 text-[14.5px] font-medium">{x.name}{x.url && <a href={/^https?:/.test(x.url) ? x.url : `https://${x.url}`} target="_blank" rel="noreferrer" className="truncate text-[12px] font-normal text-faint hover:text-text">{x.url.replace(/^https?:\/\//, "")}</a>}{(d as SectionData["project"]).stars ? <span className="num text-[11.5px] font-normal text-faint">★ {(d as SectionData["project"]).stars}</span> : null}</div>
        {x.description && <div className="text-[13px] text-mute">{x.description}</div>}
        <Tech list={x.tech as string[] | undefined} />
      </div>
    );
  }
  if (section === "answer") return <div className="min-w-0"><div className="text-[14px] font-medium">{x.question}</div><div className="whitespace-pre-line text-[13px] text-mute">{x.answer}</div></div>;
  if (section === "other") return <div className="min-w-0">{x.heading && <div className="eyebrow mb-0.5">{x.heading}</div>}<div className="whitespace-pre-line break-words text-[13.5px]">{x.text}</div></div>;
  if (section === "publication") return <div className="min-w-0"><div className="text-[14px] font-medium">{x.url ? <a href={/^https?:/.test(x.url) ? x.url : `https://${x.url}`} target="_blank" rel="noreferrer" className="hover:text-accent">{x.title}</a> : x.title}</div><div className="text-[13px] text-mute">{[x.venue, x.date, x.authors].filter(Boolean).join(" · ")}</div></div>;
  return <div className="min-w-0 break-words text-[14px]">{titleOf(section, d)}</div>;
}

function ListBlock({ section, sub, hideEmpty }: { section: ListSection; sub?: string; hideEmpty?: boolean }) {
  const saved = useActive(section), list = useMemo(() => (["experience", "education", "project", "certification", "publication"].includes(section) ? [...saved].sort((a, b) => newestFirst(a.data as object, b.data as object)) : saved), [saved, section]);
  const write = useFacts((s) => s.write);
  const [editing, setEditing] = useState<string | "new" | null>(null);
  if (hideEmpty && !list.length && editing !== "new") return null;
  return (
    <section>
      <SectionHead title={SECTION_LABEL[section]} sub={sub} count={list.length} onAdd={() => setEditing("new")} />
      <div className="grid gap-2">
        {editing === "new" && (
          <div className="card p-4"><FactForm section={section} initial={emptyData(section)} saveLabel="Add" onCancel={() => setEditing(null)} onSave={(d) => { write([addFact(section, d)]); setEditing(null); }} /></div>
        )}
        {list.map((f) => editing === f.id ? (
          <div key={f.id} className="card p-4"><FactForm section={section} initial={f.data as SectionData[ListSection]} onCancel={() => setEditing(null)} onSave={(d) => { write(editFact(f, d)); setEditing(null); }} /></div>
        ) : (
          <div key={f.id} className="card group flex items-start gap-3 px-4 py-3">
            <div className="min-w-0 flex-1"><Summary section={section} d={f.data as SectionData[ListSection]} /></div>
            <Tag f={f} />
            <div className="flex shrink-0 gap-0.5 opacity-60 transition group-hover:opacity-100 group-focus-within:opacity-100">
              <button aria-label="Edit" className="icn p-1.5 text-mute hover:text-text" onClick={() => setEditing(f.id)}><Pencil size={14} /></button>
              <button aria-label="Remove" className="icn p-1.5 text-mute hover:text-bad" onClick={() => takeOut(f, titleOf(section, f.data) || SECTION_LABEL[section])}><Trash2 size={14} /></button>
            </div>
          </div>
        ))}
        {!list.length && editing !== "new" && <p className="text-[13px] text-faint">None yet.</p>}
      </div>
    </section>
  );
}

/** Skills as compact chips grouped by category; the chip wraps long names instead of overflowing. */
function SkillsBlock() {
  const list = useActive("skill");
  const write = useFacts((s) => s.write);
  const [adding, setAdding] = useState(false);
  const [editing, setEditing] = useState<Fact<"skill"> | null>(null);
  const groups = useMemo(() => {
    const m = new Map<string, Fact<"skill">[]>();
    for (const f of list) { const c = f.data.category?.trim() || "Other"; m.set(c, [...(m.get(c) ?? []), f]); }
    return [...m].sort((a, b) => (a[0] === "Other" ? 1 : b[0] === "Other" ? -1 : 0));
  }, [list]);
  return (
    <section>
      <SectionHead title="Skills" count={list.length} onAdd={() => { setEditing(null); setAdding(true); }} />
      {(adding || editing) && (
        <div className="card mb-2 p-4">
          <FactForm key={editing?.id ?? "new"} section="skill" initial={editing ? editing.data : emptyData("skill") as SectionData["skill"]} saveLabel={editing ? "Save" : "Add"}
            onCancel={() => { setAdding(false); setEditing(null); }}
            onSave={(d) => { write(editing ? editFact(editing, d) : [addFact("skill", d)]); setAdding(false); setEditing(null); }} />
        </div>
      )}
      <div className="card grid gap-3 p-4">
        {!list.length && <p className="text-[13px] text-faint">None yet.</p>}
        {groups.map(([cat, fs]) => (
          <div key={cat}>
            {groups.length > 1 && <div className="eyebrow mb-1.5">{cat}</div>}
            <div className="flex flex-wrap gap-1.5">
              {fs.map((f) => (
                <span key={f.id} className="plate group inline-flex max-w-full items-center gap-1.5 py-1 pl-2.5 pr-1 text-[13px]" title={`From ${f.sourceLabel ?? SOURCE_LABEL[f.source]}`}>
                  <button className="min-w-0 text-left [overflow-wrap:anywhere] hover:text-accent" onClick={() => setEditing(f)}>{f.data.name}</button>
                  {f.data.level && <span className="text-[11px] text-faint">{f.data.level}</span>}
                  <button aria-label={`Remove ${f.data.name}`} className="icn p-0.5 text-faint opacity-0 hover:text-bad group-hover:opacity-100 focus:opacity-100" onClick={() => takeOut(f, f.data.name)}><X size={12} /></button>
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
