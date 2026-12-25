"use client";
// "Fill from a source" (Studio.tsx): 1. point at a repository, a page, files or some text; 2. tick what may be read; 3. keep the
// previews you like. What is in the sources is found without AI. With an AI key, it can also write pages from them; every
// number, command and address it uses is checked against the same sources (lib/portfolio/shows/write.ts).
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronRight, FileText, FolderGit2, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { runTask } from "@/lib/interview/tasks";
import type { PItem, PortfolioContent } from "@/lib/portfolio/model";
import { nameOf, SHOW_NAME, type Show, type ShowKind } from "@/lib/portfolio/shows/model";
import { findShows, type Found } from "@/lib/portfolio/shows/read";
import { loadAll, readAddress, readPaste, readUploads, type Src } from "@/lib/portfolio/shows/sources";
import { WRITABLE, writeShows } from "@/lib/portfolio/shows/write";
import { keepPicture } from "@/lib/portfolio/shows/media";
import { useStore } from "@/lib/store";
import { Button, cn } from "@/components/ui";
import { iconBtn, inp, Pick, small, useBusy, Wrong } from "./fields";
import { photo } from "./Forms";
import { ShowView } from "./Views";
import { Paper } from "./Studio";

interface Offer { show: Show; from: string; ai?: boolean; take: boolean; replace: boolean }
const size = (n?: number) => (n === undefined ? "" : n < 1000 ? `${n} B` : n < 1e6 ? `${Math.round(n / 1000)} KB` : `${(n / 1e6).toFixed(1)} MB`);

function SrcBox({ s, set, drop }: { s: Src; set: (s: Src) => void; drop: () => void }) {
  const [all, setAll] = useState(false), picked = s.entries.filter((e) => e.pick).length, shown = all ? s.entries : [...s.entries.filter((e) => e.pick), ...s.entries.filter((e) => !e.pick)].slice(0, Math.max(8, picked)), Icon = s.entries.length > 1 ? FolderGit2 : FileText;
  return <section className="rounded-xl border border-line bg-panel"><header className="flex items-start gap-2.5 p-3"><Icon size={17} className="mt-0.5 shrink-0 text-accent" /><div className="min-w-0 flex-1"><h4 className="truncate text-[14.5px] font-semibold">{s.name}</h4><p className="text-[13px] text-mute">{s.entries.length ? `${picked} of ${s.entries.length} chosen` : "Nothing readable in it"}{s.live ? `, live at ${new URL(s.live).host}` : ""}</p></div><button type="button" className={cn(iconBtn, "hover:text-bad")} aria-label={`Remove ${s.name}`} onClick={drop}><Trash2 size={15} /></button></header>
    {s.entries.length > 1 && <ul className="grid border-t border-line px-3 py-2">{shown.map((e) => <li key={e.id}><label className="flex cursor-pointer items-center gap-2.5 py-1 text-[13.5px]"><input type="checkbox" className="accent-[var(--color-accent)]" checked={e.pick} onChange={(x) => set({ ...s, entries: s.entries.map((y) => (y.id === e.id ? { ...y, pick: x.target.checked } : y)) })} /><span className="min-w-0 flex-1 truncate" title={e.name}>{e.name}</span><span className="num shrink-0 text-[12.5px] text-mute">{size(e.size)}</span></label></li>)}{s.entries.length > shown.length || all ? <li><button type="button" className="mt-1 text-[13px] font-medium text-accent hover:underline" onClick={() => setAll(!all)}>{all ? "Show fewer" : `Show all ${s.entries.length}`}</button></li> : null}</ul>}
  </section>;
}

export function Fill({ c, item, kinds, dark, room, onAdd }: { c: PortfolioContent; item: PItem; kinds: ShowKind[]; dark: boolean; room: number; onAdd: (l: Show[], replace: string[]) => void }) {
  const settings = useStore((s) => s.settings), ai = aiReady(settings), have = item.shows ?? [];
  const [srcs, setSrcs] = useState<Src[]>([]), [addr, setAddr] = useState(item.url ?? ""), [text, setText] = useState<string | null>(null), [wish, setWish] = useState(""), [offers, setOffers] = useState<Offer[] | null>(null), [open, setOpen] = useState<string | null>(null), [notes, setNotes] = useState<string[]>([]), b = useBusy(), stop = useRef<AbortController | null>(null), found = useRef<HTMLElement>(null), shownFor = offers?.[0]?.show.id;
  useEffect(() => { if (shownFor) found.current?.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }, [shownFor]);
  const add = (s: Src) => { setSrcs((l) => [...l.filter((x) => x.name !== s.name), s]); setOffers(null); }, picked = srcs.reduce((n, s) => n + s.entries.filter((e) => e.pick).length, 0), offer = (f: Found[], isAi = false): Offer[] => f.filter((x) => kinds.includes(x.show.kind)).map((x) => ({ ...x, ai: isAi, take: true, replace: false }));
  const go = (withAi: boolean) => b.run(withAi ? "ai" : "find", async () => {
    stop.current = new AbortController(); const signal = stop.current.signal, got = await loadAll(srcs, signal), say: string[] = got.failed.length ? [`Couldn't read ${got.failed.join(", ")}.`] : [], label = srcs.length === 1 ? srcs[0].name : undefined, plain = offer(findShows(got.docs, { live: got.live, pictures: got.pictures, label })); let out = plain;
    if (withAi) {
      const r = await writeShows(got.docs, { project: item.title, about: item.description, wish, kinds, have: have.map((s) => nameOf(s)) }, (system, user) => runTask(settings, "portfolio.previews", system, [{ role: "user", content: user }], { signal })), from = got.docs.map((d) => d.name).slice(0, 4).join(", "), written = offer(r.shows.map((show) => ({ show: { ...show, from: `${from}, written by AI` }, from })), true);
      out = [...written, ...plain.filter((f) => !written.some((w) => w.show.kind === f.show.kind))]; if (!r.shows.length && !r.left.length) say.push("The AI didn't write any previews this time. Try again, or add a source that says more."); if (r.left.length) say.push(`Left out because the sources don't back it up: ${r.left.join("; ").toLowerCase()}.`); if (r.cut.length) say.push(`Too long to read in full: ${r.cut.join(", ")}.`);
    }
    out = out.map((o, i) => ({ ...o, take: i < 9 })); setNotes(say); setOffers(out); setOpen(out[0]?.show.id ?? null); if (!out.length) throw new Error(kinds.length ? "Nothing in these sources can be shown as it is. Add a file with a table, a diagram, results or pictures." : "No kinds of preview are on offer.");
  });
  const taken = offers?.filter((o) => o.take) ?? [], replaced = taken.filter((o) => o.replace).flatMap((o) => have.filter((h) => h.kind === o.show.kind).map((h) => h.id)), over = taken.length - new Set(replaced).size - room;
  const keep = () => b.run("keep", async () => {
    const out: Show[] = [], lost: string[] = [];
    for (const { show } of taken) {
      if (show.kind === "screens") { const shots = []; for (const x of show.shots) { try { shots.push({ ...x, src: await keepPicture(x.src) }); } catch (e) { if (x.src.startsWith("https:")) shots.push(x); else lost.push((e as Error).message); } } if (shots.length) out.push({ ...show, shots }); }
      else if (show.kind === "live") { try { const p = await photo(show.url); out.push({ ...show, frames: p.frames, poster: p.desktop ? await keepPicture(p.desktop) : undefined }); } catch { out.push(show); } } // without a picture it is still a link
      else out.push(show);
    }
    if (!out.length) throw new Error(lost[0] ?? "Nothing to add."); onAdd(out, [...new Set(replaced)]);
  });
  const at = offers?.find((o) => o.show.id === open);
  return <div className="grid min-h-0 flex-1 lg:grid-cols-[minmax(380px,520px)_minmax(0,1fr)]">
    <div className="grid min-h-0 grid-cols-1 content-start gap-6 overflow-y-auto border-r border-line p-5 [&>*]:min-w-0">
      <section className="grid grid-cols-1 gap-3 [&>*]:min-w-0">
        <div><h3 className="text-[17px] font-semibold">Where is it?</h3><p className="mt-0.5 text-[14px] text-mute">A public GitHub or Hugging Face repository, or any page about the project, such as its docs. Add as many as you like.</p></div>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void b.run("read", async () => { stop.current = new AbortController(); add(await readAddress(addr, stop.current.signal)); setAddr(""); }); }}><input aria-label="Address of a repository or page" className={inp} value={addr} placeholder="github.com/you/project" onChange={(e) => setAddr(e.target.value)} /><Button size="md" variant={srcs.length ? "soft" : "primary"} disabled={!addr.trim() || !!b.busy}>{b.busy === "read" ? <Loader2 size={15} className="animate-spin" /> : <Plus size={15} />}Add</Button></form>
        <div className="flex flex-wrap gap-2"><Pick quiet many accept=".md,.mdx,.markdown,.txt,.csv,.tsv,.json,.jsonl,.yaml,.yml,.ipynb,image/*" onFiles={(f) => { const r = readUploads(f); if (r.src) add(r.src); b.setWrong(r.skipped.length ? `Not read: ${r.skipped.join(", ")}. It takes Markdown, CSV, JSON, YAML, notebooks and pictures.` : ""); }}>Upload files</Pick><button type="button" className={small} aria-expanded={text !== null} onClick={() => setText(text === null ? "" : null)}><FileText size={14} />Paste text</button></div>
        {text !== null && <div className="grid gap-2"><textarea autoFocus aria-label="Pasted text" rows={7} className={cn(inp, "font-mono !text-[13px]")} value={text} placeholder="A README, a design note, a results table, a training log, an OpenAPI file…" onChange={(e) => setText(e.target.value)} /><button type="button" className={cn(small, "w-fit")} disabled={text.trim().length < 20} onClick={() => { add(readPaste(text)); setText(null); }}>Use this text</button></div>}
        <p className="text-[13px] text-mute">For a private repository, upload only the files you are happy to show. Anything that looks like a key is removed.</p>
        {srcs.map((s) => <SrcBox key={s.id} s={s} set={(n) => { setSrcs(srcs.map((x) => (x.id === s.id ? n : x))); setOffers(null); }} drop={() => { setSrcs(srcs.filter((x) => x.id !== s.id)); setOffers(null); }} />)}
      </section>
      {srcs.length > 0 && <section className="grid gap-3 border-t border-line pt-5">
        <div><h3 className="text-[17px] font-semibold">What should come out?</h3></div>
        {ai && WRITABLE.some((k) => kinds.includes(k)) && <label className="grid gap-1 text-[13.5px] text-mute">Anything the AI should bring out (optional)<textarea rows={2} className={inp} value={wish} placeholder="How the retry queue works, and the accuracy before and after" onChange={(e) => setWish(e.target.value)} /></label>}
        <div className="flex flex-wrap items-center gap-2">
          {ai && WRITABLE.some((k) => kinds.includes(k)) && <Button variant="primary" disabled={!picked || !!b.busy} onClick={() => void go(true)}>{b.busy === "ai" ? <Loader2 size={15} className="animate-spin" /> : <Sparkles size={15} />}{b.busy === "ai" ? "Reading and writing…" : "Write them with AI"}</Button>}
          <Button variant={ai ? "soft" : "primary"} disabled={!picked || !!b.busy} onClick={() => void go(false)}>{b.busy === "find" && <Loader2 size={15} className="animate-spin" />}{ai ? "Only use what is there" : "Find previews"}</Button>
          {(b.busy === "ai" || b.busy === "find") && <button type="button" className="text-[13.5px] text-mute hover:text-text" onClick={() => stop.current?.abort()}>Stop</button>}
        </div>
        <p className="text-[13px] text-mute">{ai ? "The AI writes design pages and picks out results from the files you ticked, which can take a minute or two. It uses your own AI key. You check everything before it is added." : <>This picks out diagrams, tables, results and pictures as they are. With an AI key in <Link href="/settings" className="font-medium text-accent underline underline-offset-2">Settings</Link>, it can also write the design pages for you.</>}</p>
      </section>}
      <Wrong>{b.wrong}</Wrong>
      {offers && offers.length > 0 && <section ref={found} className="grid grid-cols-1 gap-3 border-t border-line pt-5 [&>*]:min-w-0">
        <h3 className="text-[17px] font-semibold">Keep what you like</h3>{notes.map((n) => <p key={n} className="text-[13.5px] text-mute">{n}</p>)}
        <ul className="grid gap-1.5">{offers.map((o) => { const same = have.some((h) => h.kind === o.show.kind), up = (p: Partial<Offer>) => setOffers(offers.map((x) => (x.show.id === o.show.id ? { ...x, ...p } : x))), on = o.show.id === open; return <li key={o.show.id} className={cn("rounded-xl border", on ? "border-accent/60 bg-accent/5" : "border-line bg-panel")}>
          <div className="flex items-center gap-3 px-3 py-2.5"><input type="checkbox" aria-label={`Add ${SHOW_NAME[o.show.kind]}`} className="accent-[var(--color-accent)]" checked={o.take} onChange={(e) => up({ take: e.target.checked })} /><button type="button" onClick={() => setOpen(o.show.id)} className="min-w-0 flex-1 text-left"><span className="block text-[14.5px] font-semibold">{nameOf(o.show)}{o.ai && <span className="ml-2 text-[12.5px] font-normal text-mute">written by AI</span>}</span><span className="block truncate text-[13px] text-mute">{o.from}</span></button><ChevronRight size={16} className={cn(on ? "text-accent" : "text-mute")} /></div>
          {same && o.take && <label className="flex items-center gap-2 border-t border-line px-3 py-2 text-[13.5px]"><input type="checkbox" className="accent-[var(--color-accent)]" checked={o.replace} onChange={(e) => up({ replace: e.target.checked })} />Take the place of the {SHOW_NAME[o.show.kind]} you have</label>}
        </li>; })}</ul>
        {over > 0 && <p className="text-[13.5px] text-warn">That is {over} more than a project can have. Untick some, or let them take the place of others.</p>}
        <Button variant="primary" className="w-fit" disabled={!taken.length || over > 0 || !!b.busy} onClick={() => void keep()}>{b.busy === "keep" && <Loader2 size={15} className="animate-spin" />}{b.busy === "keep" ? "Adding…" : `Add ${taken.length === 1 ? "this preview" : `${taken.length} previews`}`}</Button>
      </section>}
    </div>
    <div className="min-h-0 bg-panel2/50 p-3 max-lg:hidden">{at ? <Paper c={c} dark={dark}><ShowView key={at.show.id} s={at.show} item={item.id} /></Paper> : <div className="grid h-full place-items-center"><p className="max-w-xs text-center text-[14px] text-mute">What you find opens here, the way visitors will see it.</p></div>}</div>
  </div>;
}
