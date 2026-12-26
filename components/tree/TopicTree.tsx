"use client";
// The whole curriculum as a trail you can open and search: side, chapter, page. Beside the mountain on the Journey page,
// and in a drawer on lessons. Row ids are the pages' own ids, so a row and its flag on the mountain are the same thing.
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { ChevronsDownUp, Search, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useItems, useToday } from "@/lib/hooks";
import { SHADE, stageOf } from "@/lib/stage";
import { useHidden } from "@/lib/focus";
import { chapterMinutes, counts, topicById } from "@/content";
import { SIDE_NAME } from "@/lib/landscape/places";
import { cn, fmtMin } from "../ui";
import { buildTree, pagesUnder, pruneTree, type TNode } from "./model";
import { TrailTree, type Twig } from "./TrailTree";

const OPEN_KEY = "ascent:tree:open";
export const RUN_KEY = "ascent:revise-run";
const TIER = { 1: "Must know", 2: "Expected", 3: "Stretch" } as const;
let TREE: TNode[] | null = null;
const tree = () => (TREE ??= buildTree());
const rowId = (n: TNode) => n.id.replace(/^[acp]:/, "");

/** the curriculum with what you've done. Mock interviews and their questions sit between the pages, off the trail */
function useCurriculum(): [Twig[], Map<string, TNode>] {
  const progress = useStore((s) => s.progress), hidden = useHidden(), items = useItems(), today = useToday(), base = useMemo(() => pruneTree(tree(), hidden), [hidden]);
  const byId = useMemo(() => { const m = new Map<string, TNode>(), walk = (n: TNode) => { m.set(rowId(n), n); n.children?.forEach(walk); }; base.forEach(walk); return m; }, [base]);
  const work = useMemo(() => { const m = new Map<string, number>(); for (const i of items) if (counts(i) && (i.kind === "problem" || i.kind === "design")) m.set(i.topic, (m.get(i.topic) ?? 0) + 1); return m; }, [items]);
  const rows = useMemo(() => {
    const state = (key: string): Twig["state"] => { const s = progress[key]?.status; return s === "done" || s === "doing" ? s : "todo"; };
    const extra = (n: TNode): Twig => { const kids = n.children?.map(extra); return { id: n.id, kind: "extra", label: n.label, href: n.href, state: state(n.key!), soft: stageOf(progress[n.key!], today) === "completed", ...(kids?.length ? { children: [{ id: `o:${n.id}`, kind: "extra", label: "Open the interview", note: "", href: n.href, state: "todo" }, ...kids], of: [kids.filter((k) => k.state === "done").length, kids.length] } : {}) }; };
    return base.map((a): Twig => {
      const all: number[] = []; let next = true; const stop = (id: string) => { const s = state(`t-${id}`), n = next && s !== "done"; if (n) next = false; const st = stageOf(progress[`t-${id}`], today); all.push(s === "done" ? SHADE[st] : 0); return { state: s, next: n, soft: st === "completed" }; };
      const children = (a.children ?? []).map((c): Twig => {
        const id = c.page!, t = topicById.get(id)!, ex = work.get(id) ?? 0, note = [TIER[t.tier], fmtMin(chapterMinutes(id)), ex ? `${ex} exercise${ex === 1 ? "" : "s"}` : ""].filter(Boolean).join(", "), pages = c.children?.filter((n) => n.kind === "page") ?? [];
        if (!c.children?.length) return { id, kind: "page", label: c.label, href: c.href, revise: c.revisable, ...stop(id) };
        if (!pages.length) { const me = stop(id); return { id, kind: "group", label: c.label, ...me, of: [me.state === "done" ? 1 : 0, 1], children: [{ id: `o:${id}`, kind: "extra", label: "The lesson", note, href: c.href, state: me.state }, ...c.children.map(extra)], revise: c.revisable }; }
        const kids = c.children.map((n): Twig => (n.kind === "page" ? { id: n.page!, kind: "page", label: n.label, href: n.href, revise: n.revisable, ...stop(n.page!) } : extra(n))), stops = kids.filter((k) => k.kind === "page"), d = stops.filter((k) => k.state === "done").length;
        return { id, kind: "group", label: c.label, state: d === stops.length ? "done" : d ? "doing" : "todo", next: stops.some((k) => k.next), of: [d, stops.length], revise: pagesUnder(c).length > 0, children: [{ id: `o:${id}`, kind: "extra", label: "Chapter overview", note, href: c.href, state: "todo" }, ...kids] };
      });
      const d = all.filter(Boolean).length; return { id: a.area, kind: "side", label: SIDE_NAME[a.area], state: d === all.length ? "done" : d ? "doing" : "todo", of: [d, all.length], ridge: all, children };
    });
  }, [base, progress, work, today]);
  return useMemo(() => { const long = Math.max(...rows.map((r) => r.of![1])); return [rows.map((r) => ({ ...r, scale: 0.34 + (0.66 * r.of![1]) / long })), byId]; }, [rows, byId]);
}

export function TopicTree({ current, picked, lit, start, onPick, onNavigate, heading, actions, scroll }: { /** always scrolls on its own, also on a phone */ scroll?: boolean; /** the side to open when none is */ start?: string; /** the page you are on */ current?: string; /** what was opened on the map */ picked?: string; /** what it is showing right now */ lit?: string; onPick?: (id: string | null) => void; onNavigate?: () => void; heading?: ReactNode; actions?: ReactNode }) {
  const [items, byId] = useCurriculum(), router = useRouter(), [q, setQ] = useState(""), [open, setOpen] = useState<Set<string>>(() => new Set()), [loaded, setLoaded] = useState(false);
  useEffect(() => { try { const l = JSON.parse(localStorage.getItem(OPEN_KEY) ?? "[]") as string[]; setOpen((s) => new Set([...l, ...s])); } catch { /* start closed */ } setLoaded(true); }, []);
  const began = useRef(false); useEffect(() => { if (!loaded || !start || began.current) return; began.current = true; setOpen((s) => (picked || items.some((t) => s.has(t.id)) ? s : new Set([...s, start]))); }, [loaded, start, picked, items]);
  const keep = useMemo(() => (s: Set<string>) => { setOpen(s); localStorage.setItem(OPEN_KEY, JSON.stringify([...s].slice(-200))); }, []);
  /** a page opens its revision sheet; a chapter goes through every sheet inside, in order: the sheet then offers "next" */
  const revise = (t: Twig) => {
    const n = byId.get(t.id); if (!n) return; const ids = n.children?.length ? pagesUnder(n) : [n.page!]; if (!ids.length) return;
    if (n.children?.length) sessionStorage.setItem(RUN_KEY, JSON.stringify({ ids, label: n.label })); router.push(`/learn/${ids[0]}#revise`); onNavigate?.();
  };
  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {heading}
      <div className="flex items-center gap-1.5 px-4 pb-3">
        <label className="flex h-10 min-w-0 flex-1 items-center gap-2 rounded-xl bg-text/6 px-3 text-mute focus-within:ring-2 focus-within:ring-accent/60">
          <Search size={15} className="shrink-0" /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === "Escape" && q) { e.stopPropagation(); setQ(""); } }} placeholder="Find a chapter or page" aria-label="Find a chapter or page" className="min-w-0 flex-1 bg-transparent text-[15px] text-text outline-none placeholder:text-mute" />
          {q && <button onClick={() => setQ("")} aria-label="Clear"><X size={15} /></button>}
        </label>
        <button onClick={() => { keep(new Set()); setQ(""); onPick?.(null); }} title="Close everything" aria-label="Close everything" className="icon-b shrink-0"><ChevronsDownUp size={17} /></button>
        {actions}
      </div>
      <TrailTree items={items} label="Chapters and pages" query={q} current={current} picked={picked} lit={lit} open={open} setOpen={keep} onPick={onPick} onRevise={revise} onGo={onNavigate} className={cn("min-h-0 flex-1 px-2 pb-4", scroll ? "overflow-y-auto overscroll-contain" : "lg:overflow-y-auto lg:overscroll-contain")} />
    </div>
  );
}
