"use client";
// Where the owner makes a project's previews: the list on the left, one preview's fields in the middle, and what visitors will
// see on the right, as it changes. "Fill from a source" (Fill.tsx) makes them from a repository, a page, files or text.
// Every change goes straight into the portfolio's draft, so the editor's undo, versions and Save work as for anything else.
import { useDeferredValue, useEffect, useRef, useState, type CSSProperties } from "react";
import { ChevronDown, ArrowDown, ArrowLeft, ArrowUp, ArrowRightLeft, BrainCircuit, Braces, ChartLine, Eye, EyeOff, Globe, Images, Laptop, Moon, Play, Plus, Smartphone, SquareTerminal, Sun, Trash2, Undo2, Wand2, Workflow, type LucideIcon } from "lucide-react";
import { useChoices } from "@/lib/looks";
import { useTheme } from "@/lib/look";
import type { PItem, PortfolioContent } from "@/lib/portfolio/model";
import { updateItem } from "@/lib/portfolio/edit";
import { eachItem, filled, LIMIT, drawingsIn, nameOf, SHOW_NAME, sid, type Show, type ShowKind, type ShowOf } from "@/lib/portfolio/shows/model";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { kindOf, type Looks } from "@/lib/portfolio/shows/drawings";
import { parse } from "@/lib/portfolio/shows/mermaid";
import { Button, cn } from "@/components/ui";
import "../portfolio.css";
import "./shows.css";
import { Fill } from "./Fill";
import { ShowForm } from "./Forms";
import { LooksCtx } from "./draw/ctx";
import { LookPicker, pickEverywhere, useCanPick } from "./draw/Picker";
import { iconBtn, small } from "./fields";
import { ShowView } from "./Views";

export const KIND_ICON: Record<ShowKind, LucideIcon> = { screens: Images, live: Globe, api: Braces, results: ChartLine, design: Workflow, ai: BrainCircuit, example: ArrowRightLeft, terminal: SquareTerminal, video: Play };
const EMPTY: Record<ShowKind, string> = { screens: "Add a picture to see it here.", live: "Give the site's address to see it here.", api: "Give the API's address and add an example.", results: "Add a number, a chart or a table.", design: "Write a page to see it here.", ai: "Write a page to see it here.", example: "Fill in what goes in and what comes out.", terminal: "Paste a command and what it printed.", video: "Give the video's address to see it here." };
export function fresh(kind: ShowKind, it: PItem): Show {
  const base = { id: sid() }, page = (title: string, level: "hld" | "ai", md: string) => [{ id: sid(), title, level, md }];
  switch (kind) {
    case "screens": return { ...base, kind, shots: [] }; case "live": return { ...base, kind, url: it.url && !/github\.com|gitlab\.com/.test(it.url) ? it.url : "", frames: false }; case "api": return { ...base, kind, base: "", calls: [] };
    case "results": return { ...base, kind, tiles: [], charts: [], tables: [] }; case "example": return { ...base, kind, pairs: [{ before: { type: "text", value: "" }, after: { type: "text", value: "" } }] }; case "terminal": return { ...base, kind, runs: [] }; case "video": return { ...base, kind, url: "" };
    case "design": return { ...base, kind, pages: page("Overview", "hld", "What the system does, and the one idea it is built around.\n\n```mermaid\nflowchart LR\n  U[User] --> A[App]\n  A --> S[Service]\n  S --> D[(Database)]\n```\n\n## Decisions\n\n| Choice | Why | What it costs |\n| --- | --- | --- |\n| … | … | … |") };
    case "ai": return { ...base, kind, pages: page("Overview", "ai", "Which model does what, and why it was chosen.\n\n```mermaid\nflowchart LR\n  Q[Request] --> P[Prompt]\n  P --> M[Model]\n  M --> C{Check}\n  C -- fails --> P\n  C -- passes --> A[Answer]\n```\n\n## How quality is checked\n\n…") };
  }
}

const NONE = {};
/** the portfolio's own colours and type around one preview, as wide as a phone or as the space allows */
export function Paper({ c, dark, phone, children }: { c: PortfolioContent; dark: boolean; phone?: boolean; children: React.ReactNode }) {
  return <div className={cn("h-full overflow-hidden rounded-xl border border-line", phone && "mx-auto w-[390px] max-w-full")}><div className="pf pf-embedded h-full" data-mode={dark ? "dark" : "light"} data-type={c.theme.typography} data-layout={c.theme.layout ?? "split"} data-motion="off" style={{ "--accent": c.theme.accent, minHeight: 0, background: "var(--card)" } as CSSProperties}><div className="pv-panel h-full"><div className="pv-body"><LooksCtx.Provider value={c.theme.drawings ?? NONE}>{children}</LooksCtx.Provider></div></div></div></div>;
}

/** how this preview's drawings look, with a way to use the same everywhere */
function Drawings({ c, s, dark, set, everywhere }: { c: PortfolioContent; s: ShowOf<"design" | "ai">; dark: boolean; set: (f: (x: Show) => Show) => void; everywhere: (l: Looks) => void }) {
  const looks = { ...c.theme.drawings, ...s.looks }, own = !!s.looks && Object.keys(s.looks).length > 0; if (!useCanPick(s.pages, looks)) return null;
  const names = [...new Set(drawingsIn(s.pages).flatMap((x) => { const d = parse(x); return d ? [kindOf(d)] : []; }))].map((k) => CATALOGUE[`drawing-${k}`].find((l) => l.id === (looks[k] ?? "plain"))?.name).join(", ");
  return <details className="group mb-4 rounded-xl border border-line bg-panel"><summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2.5 [&::-webkit-details-marker]:hidden"><span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">How the drawings look</span><span className="block truncate text-[12.5px] text-mute">{names}</span></span><ChevronDown size={16} aria-hidden className="shrink-0 text-mute transition group-open:rotate-180" /></summary><section aria-label="How the drawings look" className="grid gap-3 border-t border-line p-3"><LookPicker c={c} pages={s.pages} looks={looks} dark={dark} onPick={(k, l) => set((x) => ({ ...x, looks: { ...(x as typeof s).looks, [k]: l } }) as Show)} />
    {own ? <div className="flex flex-wrap items-center gap-2"><button type="button" className={small} onClick={() => everywhere(s.looks!)}>Use in every project</button><button type="button" className={small} onClick={() => set((x) => ({ ...x, looks: undefined }) as Show)}>Follow the portfolio</button></div> : <p className="text-[12.5px] text-mute">Same as the rest of your portfolio. A change here is for this preview only.</p>}
  </section></details>;
}

export function Studio({ c, id, set, close }: { c: PortfolioContent; id: string; set: (c: PortfolioContent) => void; close: () => void }) {
  let it: PItem | undefined; eachItem(c, (x) => { if (x.id === id) it = x; });
  const box = useRef<HTMLDialogElement>(null), now = useRef(c), before = useRef<Show[] | null>(null), offered = useChoices("project-preview") as { id: ShowKind; name: string; hint?: string; on: boolean }[], siteDark = useTheme() === "dark";
  useEffect(() => { now.current = c; });
  const shows = it?.shows ?? [], [at, setAt] = useState<string | null>(shows[0]?.id ?? null), [mode, setMode] = useState<"edit" | "fill">(shows.length ? "edit" : "fill"), [dark, setDark] = useState(c.theme.mode === "system" ? siteDark : c.theme.mode === "dark"), [phone, setPhone] = useState(false), [undo, setUndo] = useState(""), [adding, setAdding] = useState(false), [tab, setTab] = useState<"list" | "form" | "look">("list");
  useEffect(() => { const el = box.current; if (el && !el.open) el.showModal(); }, []);
  const s = shows.find((x) => x.id === at) ?? shows[0], look = useDeferredValue(s); if (!it) return null; const item = it;
  // uploads and requests finish later, so every change starts from the newest draft
  const change = (f: (l: Show[]) => Show[]) => { let cur: Show[] = []; eachItem(now.current, (x) => { if (x.id === id) cur = x.shows ?? []; }); const next = f(cur), n = updateItem(now.current, id, { shows: next.length ? next : undefined }); now.current = n; set(n); return cur; };
  const upd = (sidd: string) => (f: (x: Show) => Show) => { change((l) => l.map((x) => (x.id === sidd ? f(x) : x))); }, move = (x: Show, d: number) => change((l) => { const i = l.findIndex((y) => y.id === x.id), n = [...l]; const [y] = n.splice(i, 1); n.splice(Math.max(0, i + d), 0, y); return n; });
  const drop = (x: Show) => { before.current = change((l) => l.filter((y) => y.id !== x.id)); setUndo(`Removed “${nameOf(x)}”`); }, add = (k: ShowKind) => { const x = fresh(k, item); change((l) => [...l, x]); setAt(x.id); setMode("edit"); setAdding(false); setTab("form"); };
  const kinds = offered.map((o) => o.id), full = shows.length >= LIMIT.shows;
  return (
    <dialog ref={box} aria-label={`Previews of ${item.title}`} onClose={(e) => { if (e.target === box.current) close(); }} className="m-0 h-dvh max-h-none w-screen max-w-none bg-bg p-0 text-text backdrop:bg-black/60">
      <div className="flex h-full flex-col">
        <header className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-panel px-4 py-2.5">
          <div className="min-w-0 flex-1"><h2 className="truncate text-[16px] font-semibold">Previews of {item.title || "this project"}</h2></div>
          {undo && <span role="status" className="flex items-center gap-2 text-[13px] text-mute">{undo}<button onClick={() => { if (before.current) change(() => before.current!); setUndo(""); }} className="inline-flex items-center gap-1 font-medium text-accent hover:underline"><Undo2 size={13} />Put it back</button></span>}
          {mode === "edit" ? <Button size="sm" variant="soft" onClick={() => { setMode("fill"); setTab("form"); }}><Wand2 size={14} />Fill from a source</Button> : shows.length > 0 && <Button size="sm" variant="ghost" onClick={() => setMode("edit")}><ArrowLeft size={14} />Back to the previews</Button>}
          <Button size="sm" variant="primary" onClick={() => box.current?.close()}>Done</Button>
        </header>
        {offered.length === 0 && !shows.length ? <div className="m-auto max-w-sm p-8 text-center"><p className="text-[16px] font-semibold">No previews on offer yet</p><p className="mt-1 text-[14px] text-mute">The people who run Ascent choose which kinds of preview portfolios can have. None are switched on.</p></div>
        : mode === "fill" ? <Fill c={c} item={item} kinds={kinds} dark={dark} room={LIMIT.shows - shows.length} onAdd={(l, replace) => { const cur = change((x) => [...x.filter((y) => !replace.includes(y.id)), ...l].slice(0, LIMIT.shows)); if (replace.length) { before.current = cur; setUndo("Replaced what was there"); } setAt(l[0]?.id ?? null); setMode("edit"); setTab("list"); }} />
        : <>
          <div className="flex gap-1 border-b border-line bg-panel px-3 lg:hidden" role="group" aria-label="Show">{([["list", "All previews"], ["form", "Edit"], ["look", "How it looks"]] as const).map(([k, l]) => <button key={k} aria-pressed={tab === k} onClick={() => setTab(k)} className={cn("border-b-2 px-3 py-2 text-[13.5px]", tab === k ? "border-accent font-semibold" : "border-transparent text-mute")}>{l}</button>)}</div>
          <div className="grid min-h-0 flex-1 lg:grid-cols-[248px_minmax(340px,440px)_minmax(0,1fr)]">
            <nav aria-label="Previews" className={cn("min-h-0 overflow-y-auto border-r border-line bg-panel p-3", tab !== "list" && "max-lg:hidden")}>
              <ul className="grid gap-1">{shows.map((x, i) => { const I = KIND_ICON[x.kind], on = x === s; return <li key={x.id} className={cn("group rounded-lg", on ? "bg-accent/10" : "hover:bg-text/5", x.hidden && "opacity-55")}>
                <button onClick={() => { setAt(x.id); setTab("form"); }} aria-current={on || undefined} className="flex w-full items-center gap-2.5 px-2.5 pb-1 pt-2 text-left"><I size={16} className={cn("shrink-0", on ? "text-accent" : "text-mute")} /><span className="min-w-0"><span className="block truncate text-[14px] font-medium">{nameOf(x)}</span>{x.title && <span className="block text-[12px] text-mute">{SHOW_NAME[x.kind]}</span>}</span></button>
                <div className="flex items-center gap-0.5 pb-1.5 pl-[30px]"><button className={iconBtn} aria-label={`Move ${nameOf(x)} up`} disabled={!i} onClick={() => move(x, -1)}><ArrowUp size={14} /></button><button className={iconBtn} aria-label={`Move ${nameOf(x)} down`} disabled={i === shows.length - 1} onClick={() => move(x, 1)}><ArrowDown size={14} /></button><button className={iconBtn} aria-label={x.hidden ? `Show ${nameOf(x)}` : `Hide ${nameOf(x)}`} onClick={() => upd(x.id)((y) => ({ ...y, hidden: y.hidden ? undefined : true }))}>{x.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button><button className={cn(iconBtn, "hover:text-bad")} aria-label={`Remove ${nameOf(x)}`} onClick={() => drop(x)}><Trash2 size={14} /></button>{!filled(x) && <span className="ml-1 text-[12px] text-warn">Empty: not shown</span>}{x.hidden && <span className="ml-1 text-[12px] text-mute">Hidden</span>}</div>
              </li>; })}</ul>
              {!shows.length && <p className="px-2 py-1 text-[13.5px] text-mute">Nothing here yet.</p>}
              {full ? <p className="mt-3 px-2 text-[13px] text-mute">Nine is the most a project can have.</p> : <button aria-expanded={adding} onClick={() => setAdding(!adding)} className="mt-3 flex w-full items-center gap-2 rounded-lg border border-line px-2.5 py-2 text-[14px] font-medium hover:border-accent/60"><Plus size={15} className={cn("transition", adding && "rotate-45")} />Add a preview</button>}
              {adding && !full && <ul className="mt-2 grid gap-0.5">{offered.map((o) => { const I = KIND_ICON[o.id]; return <li key={o.id}><button onClick={() => add(o.id)} className="flex w-full gap-2.5 rounded-lg px-2.5 py-2 text-left hover:bg-text/5"><I size={16} className="mt-0.5 shrink-0 text-accent" /><span><span className="block text-[14px] font-medium">{o.name}{!o.on && <span className="font-normal text-mute"> (only you)</span>}</span><span className="block text-[12.5px] leading-[17px] text-mute">{o.hint}</span></span></button></li>; })}</ul>}
            </nav>
            <section aria-label="Edit" className={cn("min-h-0 overflow-y-auto border-r border-line p-4", tab !== "form" && "max-lg:hidden")}>{s && (s.kind === "design" || s.kind === "ai") && <Drawings c={c} s={s} dark={dark} set={upd(s.id)} everywhere={(l) => { const n = pickEverywhere(now.current, l); now.current = n; set(n); }} />}{s ? <ShowForm key={s.id} s={s} item={item} set={upd(s.id)} /> : <p className="text-[14px] text-mute">Add a preview, or fill them from your repository.</p>}</section>
            <section aria-label="How it looks" className={cn("flex min-h-0 flex-col gap-2 bg-panel2/50 p-3", tab !== "look" && "max-lg:hidden")}>
              <div className="flex items-center gap-1"><span className="mr-auto text-[13px] text-mute">What visitors see when they open it</span><button className={iconBtn} aria-pressed={!phone} aria-label="Desktop width" onClick={() => setPhone(false)}><Laptop size={16} className={cn(!phone && "text-accent")} /></button><button className={iconBtn} aria-pressed={phone} aria-label="Phone width" onClick={() => setPhone(true)}><Smartphone size={16} className={cn(phone && "text-accent")} /></button><button className={iconBtn} aria-label={dark ? "Show it light" : "Show it dark"} onClick={() => setDark(!dark)}>{dark ? <Sun size={16} /> : <Moon size={16} />}</button></div>
              <div className="min-h-0 flex-1">{look && <Paper c={c} dark={dark} phone={phone}>{filled(look) ? <ShowView key={look.id} s={look} item={item.id} /> : <p style={{ color: "var(--muted)", padding: "12vh 0", textAlign: "center" }}>{EMPTY[look.kind]}</p>}</Paper>}</div>
            </section>
          </div>
        </>}
      </div>
    </dialog>
  );
}
