"use client";
// Suggestions in the portfolio editor, shown where they apply: under each section, what to add, take off or change, one tap
// each. They come from lib/portfolio/ideas.ts. Skills are names to tap; everything else is a row with its reason.
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { Check, ChevronRight, Lightbulb, Loader2, Minus, Pencil, Plus, RefreshCw, X } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { toast } from "@/lib/career/apply/actions";
import { useFacts } from "@/lib/career/store";
import { tidied } from "@/lib/portfolio/curate";
import { applyIdea, ideasFor, printOf, type Idea, type IdeaStore } from "@/lib/portfolio/ideas";
import { SECTION_TITLE, type PortfolioContent, type PSection, type SectionKind } from "@/lib/portfolio/model";
import { setIdeas, type PDoc } from "@/lib/portfolio/store";
import { freshIdeas } from "@/lib/portfolio/write";
import { useStore } from "@/lib/store";
import { cn } from "@/components/ui";

export interface IdeaApi { list: Idea[]; take: (i: Idea[]) => void; drop: (i: Idea) => void; ai: boolean; busy: boolean; ask: () => void }

/** The suggestions for the open portfolio. The AI's part is made again by itself once My details have changed. */
export function useIdeas(doc: PDoc | undefined, draft: PortfolioContent | null, set: (c: PortfolioContent) => void): IdeaApi {
  const rows = useFacts((s) => s.facts), init = useFacts((s) => s.init), settings = useStore((s) => s.settings), ai = aiReady(settings), [busy, setBusy] = useState(false), slow = useDeferredValue(draft), kept = doc?.ideas;
  useEffect(() => { init(); }, [init]);
  const facts = useMemo(() => Object.values(rows), [rows]), view = useMemo(() => tidied(facts), [facts]), print = useMemo(() => printOf(facts), [facts]);
  const list = useMemo(() => (slow && facts.length ? ideasFor(slow, facts, kept, view) : []), [slow, facts, kept, view]);
  const now = useRef({ draft, facts, kept, id: doc?.id }); useEffect(() => { now.current = { draft, facts, kept, id: doc?.id }; });
  const store = (p: Partial<IdeaStore>) => { const { id, kept: k } = now.current; if (id) setIdeas(id, { print: "", at: 0, list: [], dropped: [], ...k, ...p }); };
  const ask = async (quiet?: boolean) => { const { draft: d, facts: fs, kept: k, id } = now.current; if (!d || !id) return; setBusy(true); try { setIdeas(id, await freshIdeas(d, fs, k?.dropped)); } catch (e) { if (quiet) store({ print: printOf(fs) }); else toast(`No new suggestions: ${e instanceof Error ? e.message : String(e)}`); } finally { setBusy(false); } };
  const asked = useRef("");
  useEffect(() => { if (!ai || !kept?.at || !facts.length || kept.print === print || asked.current === print) return; const t = setTimeout(() => { asked.current = print; void ask(true); }, 1500); return () => clearTimeout(t); }, [ai, kept, print, facts.length]); // eslint-disable-line react-hooks/exhaustive-deps
  return { list, ai, busy, ask: () => void ask(), take: (is) => { if (now.current.draft) set(is.reduce(applyIdea, now.current.draft)); }, drop: (i) => { const before = now.current.kept?.dropped ?? []; store({ dropped: [...before, i.key] }); toast("Suggestion dismissed", () => store({ dropped: before })); } };
}

/** Which section each suggestion belongs under: a section id, "intro", or the kind of a section the page doesn't have yet. */
export function sortIdeas(c: PortfolioContent, list: Idea[]): Map<string, Idea[]> {
  const out = new Map<string, Idea[]>(), holds = (s: PSection, id: string): boolean => s.items.some((i) => i.id === id) || s.subsections.some((g) => holds(g, id));
  for (const i of list) { const s = i.area === "intro" ? undefined : c.sections.find((x) => (i.section ? x.id === i.section : i.to ? holds(x, i.to) : i.area !== "custom" && x.kind === i.area)), k = i.area === "intro" ? "intro" : s?.id ?? i.area; out.set(k, [...(out.get(k) ?? []), i]); }
  return out;
}

const many = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;
export const tally = (list: Idea[]) => { const n = (a: Idea["act"]) => list.filter((i) => i.act === a).length; return [[n("add"), "to add"], [n("change"), "to change"], [n("remove"), "to remove"]].filter(([x]) => x).map(([x, w]) => `${x} ${w}`).join(", "); };

const MARK = { add: [Plus, "text-ok bg-ok/10", "Add"], remove: [Minus, "text-bad bg-bad/10", "Remove"], change: [Pencil, "text-warn bg-warn/10", "Change"] } as const;
function Tip({ i, api }: { i: Idea; api: IdeaApi }) {
  const [I, tone, plain] = MARK[i.act], verb = i.key.startsWith("trim:") ? "Trim" : plain, swap = i.act === "change" && !!i.was;
  return (
    <li className="group/tip grid grid-cols-[20px_1fr_auto] items-start gap-2 py-2 first:pt-0.5 last:pb-0.5">
      <span className={cn("mt-px grid h-5 w-5 place-items-center rounded-md", tone)} aria-hidden><I size={12} strokeWidth={2.4} /></span>
      <div className="min-w-0 text-[12.5px] leading-[1.45]">
        <p className={cn("text-text [overflow-wrap:anywhere]", swap && "text-faint line-through decoration-1", i.act === "remove" && "line-clamp-3 text-mute")} title={i.label.length > 120 ? i.label : undefined}>{i.label}</p>
        {i.sub && <p className={cn("[overflow-wrap:anywhere]", swap ? "text-text" : "line-clamp-2 text-mute")}>{i.sub}</p>}
        <p className="mt-0.5 text-[11.5px] text-faint">{i.fresh ? <span className="font-medium text-accent">{i.why}</span> : i.why}</p>
      </div>
      <div className="flex items-center gap-0.5">
        <button onClick={() => api.take([i])} aria-label={`${verb}: ${i.label}`} className="rounded-md border border-line bg-panel px-2 py-0.5 text-[12px] font-medium text-text transition hover:border-accent/60 active:scale-[.97]">{verb}</button>
        <button onClick={() => api.drop(i)} aria-label={`Dismiss: ${i.label}`} title="Dismiss" className="rounded-md p-1 text-faint hover:bg-text/5 hover:text-text"><X size={13} /></button>
      </div>
    </li>
  );
}

/** Skills: names in their groups, each one a tap. */
function SkillTips({ list, api }: { list: Idea[]; api: IdeaApi }) {
  const add = list.filter((i) => i.act === "add"), off = list.filter((i) => i.act === "remove"), groups = [...new Set(add.map((i) => i.group ?? "More"))];
  const chip = "inline-flex items-center gap-1 rounded-md border border-line bg-panel px-2 py-0.5 text-[12px] transition active:scale-[.97]";
  return (
    <div className="grid gap-2.5 py-1">
      {add.length > 0 && <div className="grid gap-2"><div className="flex items-baseline justify-between text-[11.5px] text-faint"><span>Tap to add</span><button onClick={() => api.take(add)} className="font-medium text-accent hover:underline">Add all {add.length}</button></div>
        {groups.map((g) => <div key={g} className="grid gap-1"><span className="text-[11.5px] text-mute">{g}</span><div className="flex flex-wrap gap-1">{add.filter((i) => (i.group ?? "More") === g).map((i) => <button key={i.key} title={i.why} onClick={() => api.take([i])} className={cn(chip, "text-text hover:border-ok/60")}><Plus size={11} className="text-ok" />{i.label}</button>)}</div></div>)}</div>}
      {off.length > 0 && <div className="grid gap-1"><div className="flex items-baseline justify-between gap-3 text-[11.5px] text-faint"><span>Tap to remove: repeats, and names nobody searches for</span><button onClick={() => api.take(off)} className="shrink-0 whitespace-nowrap font-medium text-accent hover:underline">Remove all {off.length}</button></div><div className="flex flex-wrap gap-1">{off.map((i) => <button key={i.key} title={i.why} onClick={() => api.take([i])} className={cn(chip, "text-mute hover:border-bad/60")}><Minus size={11} className="text-bad" />{i.label}</button>)}</div></div>}
      {list.some((i) => i.act === "change") && <ul className="divide-y divide-line">{list.filter((i) => i.act === "change").map((i) => <Tip key={i.key} i={i} api={api} />)}</ul>}
    </div>
  );
}

const FEW = 4;
export function Tips({ list, api, area }: { list: Idea[]; api: IdeaApi; area: string }) {
  const [all, setAll] = useState(false); if (!list.length) return null;
  if (area === "skills") return <div className="rounded-lg bg-bg px-2.5 py-1.5"><SkillTips list={list} api={api} /></div>;
  const shown = all || list.length <= FEW + 1 ? list : list.slice(0, FEW);
  return (
    <div className="rounded-lg bg-bg px-2.5 py-1.5">
      <ul className="divide-y divide-line">{shown.map((i) => <Tip key={i.key} i={i} api={api} />)}</ul>
      {(shown.length < list.length || list.length > 2) && <div className="flex gap-4 border-t border-line pb-0.5 pt-1.5 text-[12px]">{shown.length < list.length && <button onClick={() => setAll(true)} className="text-mute hover:text-text">Show {list.length - shown.length} more</button>}{list.length > 2 && <button onClick={() => api.take(list)} className="text-mute hover:text-text">Take all {list.length}</button>}</div>}
    </div>
  );
}

/** The button on a section: how many suggestions it has, and whether they are open. */
export function TipsToggle({ list, open, onClick }: { list: Idea[]; open: boolean; onClick: () => void }) {
  if (!list.length) return null;
  return <button onClick={onClick} aria-expanded={open} title={tally(list)} className={cn("inline-flex w-fit items-center gap-1.5 rounded-md px-1.5 py-1 text-[12px] font-medium transition", open ? "text-text" : "text-accent hover:bg-accent/10")}><Lightbulb size={13} />{many(list.length, "suggestion")}<ChevronRight size={12} className={cn("transition", open && "rotate-90")} /></button>;
}

/** The line at the top of the Content panel. */
export function TipsSummary({ api, open, onToggle }: { api: IdeaApi; open: boolean; onToggle: () => void }) {
  return (
    <div className="flex items-start gap-2.5 rounded-xl border border-line bg-panel2 px-3 py-2.5">
      <Lightbulb size={15} className="mt-0.5 shrink-0 text-accent" />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] font-semibold">{api.list.length ? many(api.list.length, "suggestion") : "Nothing to suggest right now"}</p>
        <p className="text-[12px] leading-snug text-mute">{api.list.length ? `${tally(api.list)[0].toUpperCase()}${tally(api.list).slice(1)}. Each one sits in its section below.` : "This page shows what is strongest in My details."}</p>
        <div className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
          {api.list.length > 0 && <button onClick={onToggle} className="font-medium text-accent hover:underline">{open ? "Hide them" : "Show them all"}</button>}
          {api.ai && <button disabled={api.busy} onClick={api.ask} className="inline-flex items-center gap-1 text-mute hover:text-text disabled:opacity-60">{api.busy ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />}{api.busy ? "Reading your page…" : "Ask AI for more"}</button>}
        </div>
      </div>
    </div>
  );
}

/** Sections the page doesn't have yet, with what could go in them. */
export function MissingSections({ groups, api, open, onToggle }: { groups: [string, Idea[]][]; api: IdeaApi; open: (k: string) => boolean; onToggle: (k: string) => void }) {
  if (!groups.length) return null;
  return (
    <div className="grid gap-2">{groups.map(([k, list]) => (
      <div key={k} className="rounded-xl border border-dashed border-line px-2.5 py-2">
        <div className="flex items-center gap-2"><span className="min-w-0 flex-1 truncate pl-1 text-[13.5px] font-semibold text-mute">{k === "custom" ? "Languages" : SECTION_TITLE[k as SectionKind] ?? k}</span><TipsToggle list={list} open={open(k)} onClick={() => onToggle(k)} />{list.length > 0 && <button onClick={() => api.take(list)} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-[12px] font-medium hover:border-accent/60"><Check size={12} />Add section</button>}</div>
        {open(k) && <div className="mt-2"><Tips list={list} api={api} area={k} /></div>}
      </div>
    ))}</div>
  );
}
