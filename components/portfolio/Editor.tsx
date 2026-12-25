"use client";
// The portfolio editor (req6 P2–P8, P14): the real design as the preview (what you see is what visitors get), a
// Content and a Design panel, undo/redo, a save bar, and drawers for versions, share links and variants. Suggestions and
// changes in My details show inside the Content panel, under the section they belong to (Ideas.tsx). The draft is kept on this device as you type; Save makes a version and publishes it to your links.
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, Check, Copy, Ellipsis, Eye, GitBranch, History, Laptop, Link2, Loader2, Pencil, Redo2, Smartphone, Sparkles, Target, Trash2, Undo2 } from "lucide-react";
import { KeywordGuide } from "@/components/career/KeywordGuide";
import { initDocs, useDocs, useVersions } from "@/lib/career/docs";
import { countItems, normalize, type Layout, type PortfolioContent, type Typography } from "@/lib/portfolio/model";
import { hello } from "@/lib/portfolio/hello";
import { SAMPLE } from "@/lib/portfolio/sample";
import { setTheme } from "@/lib/portfolio/edit";
import { applyVerified } from "@/lib/portfolio/verify";
import { useProfile } from "@/lib/profile/useProfile";
import { usePlay } from "@/lib/play";
import { asP, pVersionsOf, deletePortfolio, duplicatePortfolio, renamePortfolio, saveVersion, setDraft, setIdeas, settleFirst, undeletePortfolio, type PDoc } from "@/lib/portfolio/store";
import { Button, cn } from "@/components/ui";
import { useChoices } from "@/lib/looks";
import { LookPicker, pagesOf, pickEverywhere, useCanPick } from "./shows/draw/Picker";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { useFacts } from "@/lib/career/store";
import { writePortfolio } from "@/lib/portfolio/write";
import { toast } from "@/lib/career/apply/actions";
import { Menu, MenuItem } from "./Menu";
import { useIdeas } from "./Ideas";
import { PortfolioView, useSystemMode } from "./View";
import { ContentPanel } from "./ContentPanel";
import { CatOptions } from "./CatOptions";
import { PersonOptions, WITH_PERSON } from "./PersonOptions";
import { AMBIENCES, AmbienceSwatch } from "./Ambience";
import { AddSourcePanel, ChatPanel, StatsPanel, SummaryPanel } from "./AiPanels";
import { Studio } from "./shows/Studio";
import { BaseUpdatesPanel, openPanel, SharePanel, useBaseChanges, VariantsPanel, VersionsPanel } from "./Panels";

const TYPES: { id: Typography; name: string; hint: string }[] = [
  { id: "default", name: "Default", hint: "Clean sans-serif" },
  { id: "editorial", name: "Editorial", hint: "Serif headings" },
  { id: "terminal", name: "Terminal", hint: "Monospace throughout" },
  { id: "poster", name: "Poster", hint: "Bold display headings" },
  { id: "airy", name: "Airy", hint: "Light and spacious" },
];

/** designs that move or hide sections until a visitor opens them: they can only be edited laid open */
const LAID_OPEN = new Set<Layout>(["doors", "folders", "computer", "meet", "typewriter", "planets", "journey", "room"]);

function LayoutCards({ c: own, value, onPick, big }: { c: PortfolioContent; value: Layout | null; onPick: (l: Layout) => void; big?: boolean }) {
  const c = countItems(own) ? own : { ...SAMPLE, theme: { ...own.theme, person: own.theme.person ?? SAMPLE.theme.person } }; // nothing written yet: show the sample person instead of the same empty page in every card
  const offered = useChoices("portfolio-design", value) as { id: Layout; name: string; hint?: string; on: boolean }[];
  return (
    <div className={cn("grid gap-3", big ? "sm:grid-cols-2" : "grid-cols-2")}>
      {offered.map((l) => (
        <button key={l.id} onClick={() => onPick(l.id)} aria-pressed={value === l.id} className={cn("group flex flex-col overflow-hidden rounded-xl border bg-panel text-left transition", value === l.id ? "border-accent ring-1 ring-accent" : "border-line hover:border-accent/50")}>
          {/* zoom scales lengths in px but not percentages, so the height is divided by the zoom and the width is not */}
          <div className={cn("pointer-events-none w-full shrink-0 overflow-hidden", big ? "h-56" : "h-28")} aria-hidden>
            <div style={{ zoom: big ? 0.34 : 0.15, height: `${(big ? 224 : 112) / (big ? 0.34 : 0.15)}px`, width: "100%" }}>
              <PortfolioView content={c} layout={l.id} embedded motion={false} thumb />
            </div>
          </div>
          <div className="w-full border-t border-line px-3 py-2"><div className="flex items-baseline justify-between gap-2 text-[13px] font-semibold">{l.name}{!l.on && <span className="font-medium text-faint">Not offered</span>}</div>{big && <div className="text-[12px] text-mute">{l.hint}</div>}</div>
        </button>
      ))}
    </div>
  );
}

/** how drawings look in the whole portfolio, once it has any and there is a choice */
function DrawingLooks({ c, set }: { c: PortfolioContent; set: (c: PortfolioContent) => void }) {
  const site = useSystemMode() === "dark", pages = useMemo(() => pagesOf(c), [c]), looks = c.theme.drawings ?? {}; if (!useCanPick(pages, looks)) return null;
  return <div className="grid gap-3 border-t border-line pt-4"><div className="eyebrow">Drawings</div><LookPicker c={c} pages={pages} looks={looks} dark={c.theme.mode === "system" ? site : c.theme.mode === "dark"} onPick={(k, l) => set(pickEverywhere(c, { [k]: l }))} /><p className="text-[12px] text-faint">For the design pages of every project. To make one project different, choose it in that project&apos;s previews. <Link href="/design/drawings" target="_blank" className="hover:text-mute">See them all full size ↗</Link></p></div>;
}

function DesignPanel({ c, set }: { c: PortfolioContent; set: (c: PortfolioContent) => void }) {
  const t = c.theme, used = CATALOGUE["portfolio-palette"].find((p) => p.swatch![0] === t.accent)?.id, colours = useChoices("portfolio-palette", used);
  const th = (p: Partial<PortfolioContent["theme"]>) => set(setTheme(c, p));
  const row = "grid gap-2 border-t border-line pt-4 first:border-t-0 first:pt-0";
  return (
    <div className="grid gap-4">
      <div className={row}><div className="eyebrow">Layout</div><LayoutCards c={c} value={t.layout} onPick={(layout) => th({ layout })} /><Link href="/design/portfolio" target="_blank" className="text-[12px] text-faint hover:text-mute">Compare all layouts side by side ↗</Link></div>
      {t.layout && WITH_PERSON.has(t.layout) && <div className={row}><div className="eyebrow">You, drawn</div><PersonOptions value={t.person} accent={t.accent} set={(person) => th({ person })} hello={t.layout === "meet" ? { value: t.hello ?? "", auto: hello({ ...c, theme: { ...t, hello: undefined } }), set: (x) => th({ hello: x || undefined }) } : undefined} /></div>}
      <div className={row}>
        <div className="eyebrow">Colour</div>
        <div className="flex flex-wrap items-center gap-2">
          {colours.map(({ name, swatch: [a] = [""] }) => <button key={a} aria-label={name} title={name} aria-pressed={t.accent === a} onClick={() => th({ accent: a })} className={cn("h-7 w-7 rounded-full border-2 transition active:scale-90", t.accent === a ? "border-text" : "border-transparent hover:border-line")} style={{ background: a }} />)}
          <label className="inline-flex items-center gap-1.5 text-[12px] text-mute"><input type="color" aria-label="Your own colour" value={t.accent} onChange={(e) => th({ accent: e.target.value })} className="!h-7 !w-9 cursor-pointer rounded border border-line bg-transparent" />Your own</label>
        </div>
        <div className="flex gap-1.5" role="group" aria-label="Light or dark">{(["system", "light", "dark"] as const).map((m) => <button key={m} onClick={() => th({ mode: m })} aria-pressed={t.mode === m} className={cn("rounded-lg border px-3 py-1.5 text-[13px] capitalize", t.mode === m ? "border-accent/60 bg-accent/10" : "border-line text-mute hover:text-text")}>{m === "system" ? "Visitor’s device" : m}</button>)}</div>
        <p className="text-[11.5px] text-faint">Visitors can switch between light and dark with a small toggle.</p>
      </div>
      <div className={row}>
        <div className="eyebrow">Type</div>
        <div className="grid grid-cols-2 gap-1.5">{TYPES.map((x) => <button key={x.id} onClick={() => th({ typography: x.id })} aria-pressed={t.typography === x.id} className={cn("rounded-lg border px-3 py-2 text-left", t.typography === x.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-accent/50")}><span className="block text-[13px] font-semibold">{x.name}</span><span className="block text-[11.5px] text-mute">{x.hint}</span></button>)}</div>
      </div>
      <DrawingLooks c={c} set={set} />
      <div className={row}>
        <div className="eyebrow">Ambience</div>
        <div className="grid grid-cols-3 gap-1.5">{AMBIENCES.map((a) => <button key={a.id} onClick={() => th({ ambience: a.id })} aria-pressed={t.ambience === a.id} className={cn("overflow-hidden rounded-lg border text-left", t.ambience === a.id ? "border-accent ring-1 ring-accent" : "border-line hover:border-accent/50")}><AmbienceSwatch kind={a.id} accent={t.accent} /><span className="block border-t border-line px-2 py-1 text-[12px]">{a.name}</span></button>)}</div>
        {t.ambience !== "none" && <label className="flex items-center gap-2 text-[12.5px] text-mute"><input type="checkbox" checked={!!t.parallax} onChange={(e) => th({ parallax: e.target.checked })} className="accent-[var(--color-accent)]" />Drift with scroll</label>}
        <p className="text-[11.5px] text-faint">Moves quietly behind your words, in every layout. It stays still for visitors who turn off motion on their device.</p>
      </div>
      <div className={row}>
        <label className="flex items-start gap-2.5 text-[13px]"><input type="checkbox" checked={t.verified} onChange={(e) => th({ verified: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" /><span><span className="font-semibold">Practice-verified marks</span><span className="block text-[12px] text-mute">A small ✓ on skills your Ascent practice shows you&apos;re strong at (or a gold medal). Hovering it says what backs it. It never shows weak spots; turn it off per skill in Content.</span></span></label>
      </div>
      <div className={row}>
        <div className="eyebrow">The cat</div>
        <CatOptions cat={t.cat} accent={t.accent} mode={t.mode} set={(cat) => th({ cat })} />
      </div>
    </div>
  );
}

export function PortfolioEditor({ id }: { id: string }) {
  const router = useRouter();
  const job = useSearchParams().get("job");
  const raw = useDocs((s) => s.rows[id]);
  const ready = useDocs((s) => s.ready);
  const all = useVersions((s) => s.rows);
  useEffect(() => { initDocs(); }, []);
  const doc = asP(raw);
  const versions = useMemo(() => pVersionsOf(all, id), [all, id]);

  const [draft, setLocal] = useState<PortfolioContent | null>(null);
  const past = useRef<PortfolioContent[]>([]), future = useRef<PortfolioContent[]>([]);
  const [, bump] = useState(0);
  const docRef = useRef<PDoc | undefined>(doc); docRef.current = doc;
  useEffect(() => { if (doc && !doc.deleted && !draft) setLocal(normalize(doc.draft)); }, [doc, draft]);

  // persist the draft shortly after each change, and on leaving
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const pending = useRef<PortfolioContent | null>(null);
  const flush = useCallback(() => { clearTimeout(timer.current); if (pending.current && docRef.current) { setDraft(docRef.current, pending.current); pending.current = null; } }, []);
  useEffect(() => () => flush(), [flush]);
  const persist = (c: PortfolioContent) => { pending.current = c; clearTimeout(timer.current); timer.current = setTimeout(flush, 400); };

  const set = useCallback((c: PortfolioContent) => {
    setLocal((prev) => { if (prev) { past.current = [...past.current.slice(-99), prev]; future.current = []; } return c; });
    persist(c); bump((n) => n + 1);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const undo = useCallback(() => { setLocal((cur) => { const p = past.current.pop(); if (!p || !cur) return cur; future.current.push(cur); persist(p); return p; }); bump((n) => n + 1); }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const redo = useCallback(() => { setLocal((cur) => { const n = future.current.pop(); if (!n || !cur) return cur; past.current.push(cur); persist(n); return n; }); bump((x) => x + 1); }, []); // eslint-disable-line react-hooks/exhaustive-deps

  // practice-verified marks are worked out from your profile and written into what is saved (P13)
  const { model } = useProfile();
  const play = usePlay();
  const effective = useMemo(() => (draft ? applyVerified(draft, model, play) : null), [draft, model, play]);
  const published = versions.find((v) => v.id === doc?.activeVersion) ?? versions[0];
  const dirty = !!effective && (!published || JSON.stringify(published.content) !== JSON.stringify(effective));
  const [saved, setSaved] = useState(false);
  const save = useCallback(() => {
    if (!effective || !docRef.current) return;
    pending.current = effective; flush();
    const d = asP(useDocs.getState().rows[id]);
    if (d) saveVersion(d, "manual");
    setSaved(true); setTimeout(() => setSaved(false), 1800);
  }, [effective, flush, id]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      const mod = e.metaKey || e.ctrlKey;
      if (!mod) return;
      const typing = /^(INPUT|TEXTAREA)$/.test((e.target as HTMLElement)?.tagName ?? "");
      if (e.key.toLowerCase() === "s") { e.preventDefault(); save(); }
      else if (e.key.toLowerCase() === "z" && !typing) { e.preventDefault(); if (e.shiftKey) redo(); else undo(); }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [save, undo, redo]);
  useEffect(() => {
    if (!dirty) return;
    const h = (e: BeforeUnloadEvent) => { e.preventDefault(); };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [dirty]);

  const [tab, setTab] = useState<"content" | "design" | "ai">("content"), side = useRef<HTMLDivElement>(null);
  useEffect(() => { side.current?.scrollTo(0, 0); }, [tab]); // each tab starts at its top
  const [folded, setFolded] = useState<Set<string>>(new Set());
  const fold = useCallback((sid: string) => setFolded((f) => { const n = new Set(f); if (n.has(sid)) n.delete(sid); else n.add(sid); return n; }), []);
  const [device, setDevice] = useState<"desktop" | "phone">(() => (typeof window !== "undefined" && window.innerWidth < 640 ? "phone" : "desktop"));
  const [view, setView] = useState<"live" | "edit">("live"); // live: the design itself, playing, as visitors get it
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, [draft === null]); // eslint-disable-line react-hooks/exhaustive-deps
  const zoom = device === "phone" ? 1 : Math.min(1, (w - 2) / 1280);
  const inner = useRef<HTMLDivElement>(null);
  const [innerH, setInnerH] = useState(800);
  useEffect(() => { const el = inner.current; if (!el) return; const ro = new ResizeObserver(() => setInnerH(el.offsetHeight)); ro.observe(el); return () => ro.disconnect(); }, [device, draft === null]); // eslint-disable-line react-hooks/exhaustive-deps

  const [studio, setStudio] = useState<string | null>(null), previews = useChoices("project-preview").length > 0; // studio: the project whose previews are being made
  const ideas = useIdeas(doc, draft, set);
  const base = useBaseChanges(doc, draft ?? (doc?.draft as PortfolioContent));
  const [title, setTitle] = useState<string | null>(null);
  // starts the text again from My details and keeps the design; Undo brings the old text back
  const [stage, setStage] = useState<string | null>(null);
  const rewrite = async () => {
    const facts = Object.values(useFacts.getState().facts); if (!draft || !facts.some((f) => f.status === "active")) return;
    setStage("Choosing what to show"); const { content: c, ideas: fresh } = await writePortfolio(facts, setStage); setStage(null); set({ ...c, name: draft.name || c.name, theme: draft.theme }); if (fresh) setIdeas(id, fresh); setView("live");
  };

  // arriving from a job's keyword grid (?job=) opens that job's keywords
  const openedFor = useRef<string | null>(null);
  const hasDoc = !!doc, picked = !!draft?.theme.layout; // a new portfolio shows the layout picker first
  useEffect(() => { if (job && hasDoc && picked && openedFor.current !== job) { openedFor.current = job; openPanel("Job keywords", <KeywordsPanel docId={id} preferJob={job} />); } }, [job, hasDoc, picked, id]);

  if (!ready) return <div className="grid h-[60vh] place-items-center text-sm text-faint">Loading…</div>;
  if (!doc || doc.deleted) return <div className="card mx-auto max-w-lg p-8 text-center"><p className="text-sm text-mute">{doc?.deleted ? <>You deleted “{doc.title}”. <button className="text-accent hover:underline" onClick={() => undeletePortfolio(id)}>Bring it back</button></> : <>This portfolio doesn&apos;t exist on this device.</>}</p><Link href="/career/portfolio" className="mt-3 inline-block text-accent hover:underline">Back to your portfolios</Link></div>;
  if (!draft) return null;

  const leave = () => { flush(); if (dirty) toast(`Your draft of “${doc.title}” is kept. ${published ? `Links still show v${published.n} until you save.` : "Save it to share it."}`); router.push("/career/portfolio"); };
  const nBase = base?.changes.length ?? 0;
  const remove = () => { flush(); deletePortfolio(asP(useDocs.getState().rows[id]) ?? doc); router.push("/career/portfolio"); toast(`Deleted “${doc.title}”. Its links stopped working.`, () => undeletePortfolio(id)); };
  const copy = () => { flush(); const n = duplicatePortfolio(asP(useDocs.getState().rows[id]) ?? doc); toast(`Made “${n.title}”`); router.push(`/career/portfolio/${n.id}`); };
  const pickFirst = (layout: Layout) => { const next = setTheme(draft, { layout }); setLocal(next); settleFirst(docRef.current ?? doc, applyVerified(next, model, play)); };

  return (
    <div className="-mx-4 -mt-8 sm:-mx-6">
      {/* top bar */}
      <div className="glass sticky top-[68px] z-30 mx-3 mt-4 flex flex-wrap items-center gap-2 rounded-2xl px-3 py-2">
        <button onClick={leave} className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1.5 text-[13px] text-mute hover:text-text"><ArrowLeft size={15} />Portfolios</button>
        <input aria-label="Portfolio name" value={title ?? doc.title} onChange={(e) => setTitle(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); if (e.key === "Escape") { setTitle(null); e.currentTarget.value = doc.title; requestAnimationFrame(() => (document.activeElement as HTMLElement)?.blur()); } }} onBlur={() => { if (title !== null) { renamePortfolio(docRef.current ?? doc, title); setTitle(null); } }} title="Rename" size={Math.min(28, Math.max(8, (title ?? doc.title).length + 1))} className="min-w-0 max-w-64 rounded-md border border-transparent bg-transparent px-1.5 py-1 text-[14px] font-semibold outline-none hover:border-line focus:border-accent/60 focus:bg-panel2" />
        <span className="text-[12px] text-faint">{doc.role === "variant" && <><span className="inline-flex items-center gap-1"><GitBranch size={11} />variant</span> · </>}{dirty ? <span className="text-warn">unsaved changes</span> : `saved, v${published?.n ?? 0}`}</span>
        {nBase > 0 && <button onClick={() => openPanel(`Changes in “${base!.base?.title}”`, <BaseUpdatesPanel docId={id} onApply={(c, basedOn) => { set(c); useDocs.getState().write([{ ...useDocs.getState().rows[id], basedOn, updated: Date.now() }]); }} />)} className="inline-flex items-center gap-1 rounded-md bg-accent/10 px-2 py-0.5 text-[12px] font-medium text-accent hover:bg-accent/20">{nBase} new in “{base!.base?.title}”</button>}
        <div className="ml-auto flex flex-wrap items-center gap-1.5 max-sm:w-full max-sm:flex-nowrap max-sm:justify-between max-sm:gap-0 max-sm:[&_button]:px-1.5">
          <button aria-label="Undo" title="Undo (⌘Z)" disabled={!past.current.length} onClick={undo} className="rounded-lg p-1.5 text-mute hover:bg-panel2 hover:text-text disabled:opacity-30"><Undo2 size={15} /></button>
          <button aria-label="Redo" title="Redo (⇧⌘Z)" disabled={!future.current.length} onClick={redo} className="rounded-lg p-1.5 text-mute hover:bg-panel2 hover:text-text disabled:opacity-30"><Redo2 size={15} /></button>
          <span className="mx-1 h-5 w-px bg-line max-sm:hidden" />
          <Button size="sm" variant="ghost" disabled={!!stage} title="Chooses and words everything again from My details. Your design stays, and Undo brings this text back." onClick={() => void rewrite()}>{stage ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}<span className={stage ? undefined : "max-sm:sr-only"}>{stage ? `${stage}…` : "Rewrite"}</span></Button>
          <Button size="sm" variant="ghost" onClick={() => openPanel("Versions", <VersionsPanel docId={id} onRestore={(c) => { past.current.push(draft); future.current = []; setLocal(normalize(c)); bump((n) => n + 1); }} />)}><History size={14} /><span className="max-sm:sr-only">Versions</span> <span className="num text-faint">{versions.length}</span></Button>
          <Button size="sm" variant="ghost" onClick={() => openPanel("Variants", <VariantsPanel docId={id} onCreated={(nid) => router.push(`/career/portfolio/${nid}`)} />, false)}><GitBranch size={14} /><span className="max-sm:sr-only">Variants</span></Button>
          <Button size="sm" variant="ghost" title="The keywords of the job this portfolio is for" onClick={() => openPanel("Job keywords", <KeywordsPanel docId={id} />)}><Target size={14} /><span className="max-sm:sr-only">Keywords</span></Button>
          <Button size="sm" variant="ghost" onClick={() => openPanel("Share", <SharePanel docId={id} dirty={dirty} />)}><Link2 size={14} /><span className="max-sm:sr-only">Share</span></Button>
          <Button size="sm" variant="primary" onClick={save} disabled={!dirty && !saved}>{saved ? <Check size={14} /> : null}{saved ? "Saved" : "Save"}</Button>
          <Menu label="More for this portfolio" icon={<Ellipsis size={16} />}><MenuItem icon={<Copy size={14} />} onClick={copy}>Duplicate</MenuItem><MenuItem icon={<Trash2 size={14} />} bad onClick={remove}>Delete</MenuItem></Menu>
        </div>
      </div>

      <div className="flex flex-col lg:flex-row">
        {/* preview */}
        <div className="min-w-0 flex-1 p-3">
          <div className="mb-2 flex w-fit items-center gap-1.5 rounded-xl bg-panel px-1.5 py-1 text-[12.5px] text-mute">
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {([["desktop", Laptop], ["phone", Smartphone]] as const).map(([d, I]) => <button key={d} onClick={() => setDevice(d)} aria-pressed={device === d} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5 capitalize", device === d ? "bg-panel2 text-text" : "hover:text-text")}><I size={13} />{d}</button>)}
            </div>
            <div className="inline-flex rounded-lg border border-line p-0.5">
              {([["live", "Preview", Eye], ["edit", "Edit text", Pencil]] as const).map(([v, l, I]) => <button key={v} onClick={() => setView(v)} aria-pressed={view === v} className={cn("inline-flex items-center gap-1 rounded-md px-2 py-0.5", view === v ? "bg-panel2 text-text" : "hover:text-text")}><I size={13} />{l}</button>)}
            </div>
            <span className="text-faint max-sm:hidden">{view === "live" ? "This is what visitors see" : draft.theme.layout && LAID_OPEN.has(draft.theme.layout) ? "Every section lies open so that you can edit it" : "Click any text to change it"}{device === "desktop" && zoom < 1 ? ` (shown at ${Math.round(zoom * 100)}%)` : ""}.</span>
          </div>
          <div ref={box} className="h-[calc(100dvh-11rem)] overflow-hidden rounded-xl border border-line bg-black/20">
            {view === "live" ? <LiveFrame c={effective ?? draft} phone={device === "phone"} /> : device === "phone" ? (
              <div className="mx-auto h-full w-[390px] overflow-y-auto border-x border-line">
                <PortfolioView content={effective ?? draft} layout={draft.theme.layout ?? "split"} embedded showToggle={false} edit={{ c: effective ?? draft, set, folded, fold }} manage={previews ? setStudio : undefined} />
              </div>
            ) : (
              // desktop: the page laid out at 1280 px and scaled to fit (a transform, which drag-and-drop measures correctly)
              <div className="h-full overflow-y-auto overflow-x-hidden">
                <div style={{ height: innerH * zoom }}>
                  <div ref={inner} style={{ width: 1280, transform: `scale(${zoom})`, transformOrigin: "0 0" }}>
                    <PortfolioView content={effective ?? draft} layout={draft.theme.layout ?? "split"} embedded showToggle={false} edit={{ c: effective ?? draft, set, folded, fold, zoom }} manage={previews ? setStudio : undefined} />
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        {/* side panel */}
        <aside className="w-full shrink-0 p-3 lg:w-[412px] lg:pl-0">
          <div className="sticky top-[8.5rem] flex max-h-[calc(100dvh-10rem)] flex-col overflow-hidden rounded-2xl border border-line bg-panel">
            <div className="flex gap-1 border-b border-line px-3 pt-2">{([["content", "Content"], ["design", "Design"], ["ai", "Ask AI"]] as const).map(([t, l]) => <button key={t} onClick={() => setTab(t)} aria-pressed={tab === t} className={cn("rounded-t-lg px-3 py-1.5 text-[13px]", tab === t ? "bg-panel2 text-text" : "text-mute hover:text-text")}>{l}{t === "content" && ideas.list.length > 0 && <span className="ml-1.5 rounded-md bg-accent/10 px-1.5 text-[11px] font-semibold tabular-nums text-accent">{ideas.list.length}</span>}</button>)}</div>
            <div ref={side} className="min-h-0 flex-1 overflow-y-auto p-3 pb-20">{/* room at the end for the notes button that floats over this corner */}
              {tab === "content" && <ContentPanel c={effective ?? draft} set={set} ideas={ideas} onPreviews={setStudio}
                onAddSource={() => openPanel("Add from a document or text", <AddSourcePanel current={draft} onApply={set} />)}
                onStats={() => openPanel("Proof in numbers", <StatsPanel current={draft} onApply={set} />, false)}
                onSummary={() => openPanel("Your opening, three ways", <SummaryPanel current={draft} onApply={set} />)} />}
              {tab === "design" && <DesignPanel c={draft} set={set} />}
              <div className={tab === "ai" ? "h-full" : "hidden"}><ChatPanel c={draft} set={set} /></div>
            </div>
          </div>
        </aside>
      </div>

      {/* save bar */}
      {dirty && (
        <div className="fixed bottom-4 left-[var(--pl)] right-0 z-40 mx-auto flex w-fit items-center gap-3 rounded-full border border-line bg-panel px-4 py-2 text-[13px] shadow-2xl">
          <span className="text-mute">{published ? `Unsaved changes. Links still show v${published.n}.` : "Not saved yet. Save it to share it."}</span>
          {published && <button onClick={() => set(structuredClone(published.content))} className="text-faint hover:text-text">Discard</button>}
          <Button size="sm" variant="primary" onClick={save}>Save <kbd className="text-[10px] opacity-70">⌘S</kbd></Button>
        </div>
      )}

      {studio && <Studio key={studio} id={studio} c={draft} set={set} close={() => setStudio(null)} />}

      {/* first open: pick a layout */}
      {!draft.theme.layout && doc.role !== "variant" && !versions.some((v) => v.content.theme.layout) && (
        <div className="fixed inset-0 z-[60] overflow-y-auto bg-black/70 p-4 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Pick a layout">
          <div className="card mx-auto mt-[6vh] max-w-4xl p-6">
            <h2 className="display text-xl font-semibold">Pick a layout</h2>
            <p className="mt-1 text-[13.5px] text-mute">Your content in each layout. You can switch any time in Design.</p>
            <label className="mt-4 flex w-fit flex-wrap items-center gap-2 text-[13px] text-mute">Name<input defaultValue={doc.title} onBlur={(e) => renamePortfolio(docRef.current ?? doc, e.target.value)} className="w-64 rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[13.5px] text-text outline-none focus:border-accent/60" /><span className="text-[12px] text-faint">Only you see it.</span></label>
            <div className="mt-5"><LayoutCards c={draft} value={null} onPick={pickFirst} big /></div>
          </div>
        </div>
      )}
    </div>
  );
}

/** The page itself in a frame of its own, so that window-sized scenes, scrolling and phone widths behave as they do for visitors. */
function LiveFrame({ c, phone }: { c: PortfolioContent; phone: boolean }) {
  const frame = useRef<HTMLIFrameElement>(null), latest = useRef(c), box = useRef<HTMLDivElement>(null), [w, setW] = useState(0);
  const send = useCallback(() => frame.current?.contentWindow?.postMessage({ type: "ascent:portfolio", content: latest.current }, location.origin), []);
  useEffect(() => { latest.current = c; const id = setTimeout(send, 120); return () => clearTimeout(id); }, [c, send]);
  useEffect(() => { const on = (e: MessageEvent) => { if (e.origin === location.origin && e.source === frame.current?.contentWindow && e.data?.type === "ascent:portfolio-ready") send(); }; addEventListener("message", on); return () => removeEventListener("message", on); }, [send]);
  useEffect(() => { const el = box.current; if (!el) return; const ro = new ResizeObserver(() => setW(el.clientWidth)); ro.observe(el); return () => ro.disconnect(); }, []);
  const wide = phone ? 390 : 1280, k = w ? Math.min(1, w / wide) : 1;
  return <div ref={box} className="h-full overflow-hidden"><iframe ref={frame} src="/preview/portfolio" title="Your portfolio as visitors see it" className="mx-auto block border-0" style={{ width: phone ? 390 : w ? w / k : "100%", height: `${100 / k}%`, transform: k < 1 ? `scale(${k})` : undefined, transformOrigin: "0 0" }} /></div>;
}

function KeywordsPanel({ docId, preferJob }: { docId: string; preferJob?: string | null }) {
  return (
    <div className="grid gap-3">
      <p className="text-[13px] text-mute">Pick the job this portfolio is for. Keywords your details back up but the portfolio doesn&apos;t mention yet are worth working into a project, a skill or your pitch. Changes you make show here as you edit.</p>
      <KeywordGuide docId={docId} preferJob={preferJob} />
    </div>
  );
}
