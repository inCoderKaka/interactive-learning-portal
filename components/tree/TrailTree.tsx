"use client";
// Contents as a trail: one line runs down the list, bends in where a chapter is open and back out after it, solid where
// you've been and dotted where you haven't. It is the same trail, in the same order, as on the mountain beside it.
// A row with rows inside opens; a row without goes to its page. (WAI-ARIA tree view: arrows, Home/End, type to find.)
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createContext, memo, useCallback, useContext, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronRight, NotebookPen } from "lucide-react";
import { Ridge } from "@/components/landscape/Climb";
import { useLandscape } from "@/lib/landscape/store";
import { pct } from "@/lib/stage";
import { cn } from "../ui";

export interface Twig {
  id: string; /** side: a whole side of the mountain. group: a chapter. page: one stop. extra: part of the chapter but not a stop on the trail */
  kind: "side" | "group" | "page" | "extra"; label: string; href?: string; note?: string;
  state: "done" | "doing" | "todo"; next?: boolean; /** finished, but not revised lately */ soft?: boolean; /** finished and total, for rows with rows inside */ of?: [number, number];
  /** side only: every stop, for its profile, and how long its trail is next to the longest */ ridge?: (boolean | number)[]; scale?: number; beads?: boolean;
  /** the revision sheet can be opened from here */ revise?: boolean; children?: Twig[];
}
interface Acts { open: Set<string>; focus: string; current?: string; picked?: string; query: string; still: boolean; toggle: (t: Twig) => void; focusOn: (id: string) => void; revise?: (t: Twig) => void; go?: () => void }
const Ctx = createContext<Acts>(null!);
const X = { group: 19, page: 41, deep: 62 } as const, EASE = [0.23, 1, 0.32, 1] as const;

/** the piece of trail that crosses one row: it comes in from where the row above was, and leaves at this row's own depth */
function Rail({ x, from, first, last, walked, share }: { x: number; from: number; first: boolean; last: boolean; walked: boolean; /** a closed chapter shows how much of it is walked */ share?: number }) {
  const bend = from !== x && !first, top = first ? "50%" : bend ? 14 : 0, dots = { backgroundImage: "radial-gradient(circle, var(--color-line2) 0.95px, transparent 1.25px)", backgroundSize: "3px 5px", backgroundPosition: "center top" };
  return (
    <span aria-hidden className="pointer-events-none absolute inset-y-0 left-0 w-[70px]">
      {bend && <svg className="absolute left-0 top-0" width="70" height="15"><path d={`M${from} 0C${from} 9 ${x} 5 ${x} 15`} fill="none" stroke={walked ? "var(--color-accent)" : "var(--color-line2)"} strokeWidth={walked ? 2 : 1.9} strokeLinecap="round" strokeDasharray={walked ? undefined : ".1 5"} /></svg>}
      <i className={cn("absolute w-[3px]", last && "!bottom-1/2")} style={{ left: x - 1.5, top, bottom: 0, ...(walked && share === undefined ? {} : dots) }} />
      {walked && <i className={cn("absolute w-0.5 rounded-full bg-accent", last && "!bottom-1/2")} style={{ left: x - 1, top, bottom: share === undefined ? 0 : `${(1 - share) * 100}%` }} />}
    </span>
  );
}
/** a chapter's marker: a ring that fills as its pages are done */
function Ring({ d, t, x, next }: { d: number; t: number; x: number; next?: boolean }) {
  const full = t > 0 && d === t, r = 7, c = 2 * Math.PI * r;
  return (
    <svg aria-hidden width="20" height="20" viewBox="-10 -10 20 20" className="absolute top-1/2 -translate-y-1/2" style={{ left: x - 10 }}>
      {next && <circle r="10" fill="var(--color-accent)" opacity=".2" />}
      <circle r={r} fill={full ? "var(--color-accent)" : "var(--color-panel)"} stroke={full || next ? "var(--color-accent)" : "var(--color-line2)"} strokeWidth="2" strokeOpacity={next && !full ? 0.45 : 1} />
      {!full && d > 0 && <circle r={r} fill="none" stroke="var(--color-accent)" strokeWidth="2.4" strokeLinecap="round" strokeDasharray={`${(c * d) / t} ${c}`} transform="rotate(-90)" className="transition-[stroke-dasharray] duration-500" />}
      {full && <path d="M-3.2 .2L-.9 2.5L3.3-2.3" fill="none" stroke="var(--color-ink)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />}
    </svg>
  );
}
function Dot({ state, soft, next, x, extra }: { state: Twig["state"]; soft?: boolean; next?: boolean; x: number; extra: boolean }) {
  return <i aria-hidden className={cn("absolute top-1/2 h-[9px] w-[9px] -translate-y-1/2 border-2", extra ? "rotate-45 rounded-[2px]" : "rounded-full", state === "done" ? (soft ? "border-accent/60 bg-accent/40" : "border-accent bg-accent") : state === "doing" || next ? "border-accent bg-panel" : "border-line2 bg-panel")} style={{ left: x - 4.5, boxShadow: next ? "0 0 0 4px color-mix(in srgb, var(--color-accent) 22%, transparent)" : undefined }} />;
}
function Label({ text, q }: { text: string; q: string }) {
  const i = q ? text.toLowerCase().indexOf(q) : -1; if (i < 0) return <>{text}</>;
  return <>{text.slice(0, i)}<mark className="rounded-[3px] bg-accent/25 text-inherit">{text.slice(i, i + q.length)}</mark>{text.slice(i + q.length)}</>;
}

const Row = memo(function Row({ t, level, from, first, tail, carry }: { t: Twig; level: number; from: number; first: boolean; /** nothing comes after this row and what is in it */ tail: boolean; /** for rows the trail only passes by: is it walked here? */ carry: boolean }) {
  const a = useContext(Ctx), kids = !!t.children?.length, opened = kids && a.open.has(t.id), hot = useLandscape((s) => s.hot === t.id), side = t.kind === "side", x = level <= 2 ? X.group : level === 3 ? X.page : X.deep, [d, n] = t.of ?? [0, 0], on = a.current === t.id, stop = t.kind !== "extra";
  const word = side || !kids ? "" : `, ${d} of ${n} done`, said = `${t.label}${word}${!kids && t.state === "done" ? (t.soft ? ", completed" : ", completed and revised") : ""}${t.next ? ", next" : ""}`;
  const body = side ? (
    <>
      <span className="flex items-baseline gap-2"><span className={cn("display min-w-0 text-[16px] font-semibold leading-[22px]", opened && "text-accent")}><Label text={t.label} q={a.query} /></span><span className="num ml-auto shrink-0 text-[13.5px] text-mute">{n > 20 ? pct(d / n) : `${d} of ${n}`}</span><ChevronRight size={15} aria-hidden className={cn("shrink-0 translate-y-0.5 self-center text-faint transition-transform duration-200", opened && "rotate-90")} /></span>
      {t.ridge && !a.query && <span className="mt-1 block pr-7"><Ridge id={t.id} done={t.ridge} scale={t.scale ?? 1} beads={t.beads} slim /></span>}
    </>
  ) : (
    <>
      <span className={cn("min-w-0 flex-1 leading-[19px]", kids ? "text-[15px] font-medium" : "text-[14.5px]", !kids && !t.next && !on && "text-mute group-hover/row:text-text", (on || a.picked === t.id || t.next) && "font-semibold text-text")}><Label text={t.label} q={a.query} />{t.note && <small className="block text-[13px] font-normal leading-[17px] text-faint">{t.note}</small>}</span>
      {t.next && !kids && <span className="shrink-0 text-[13px] font-semibold text-accent">Next</span>}
      {kids && <><span className="num shrink-0 text-[13px] text-faint">{d} of {n}</span><ChevronRight size={14} aria-hidden className={cn("shrink-0 text-faint transition-transform duration-200", opened && "rotate-90")} /></>}
    </>
  );
  const cls = cn("w-full text-left", side ? "block px-3 py-2.5" : "flex min-h-9 items-center gap-2 py-[7px] pr-2.5"), pad = side ? undefined : { paddingLeft: x + 17 };
  return (
    <li role="treeitem" aria-label={said} aria-level={level} aria-expanded={kids ? opened : undefined} aria-selected={on || a.picked === t.id} aria-current={on ? "page" : undefined} data-node={t.id} tabIndex={a.focus === t.id ? 0 : -1} className={cn("outline-none", side && "border-t border-line/60 first:border-0")}
      onFocus={(e) => { if (e.target === e.currentTarget) a.focusOn(t.id); }}>
      <div className={cn("group/row relative rounded-xl transition-colors duration-150", side && opened && "sticky top-0 z-[2] bg-panel", hot || on || (a.picked === t.id && !side) ? "bg-text/7" : "hover:bg-text/5", "[li:focus-visible>&]:ring-2 [li:focus-visible>&]:ring-accent")}
        onPointerEnter={(e) => { if (e.pointerType !== "touch") useLandscape.setState({ hot: t.id }); }} onPointerLeave={() => { if (useLandscape.getState().hot === t.id) useLandscape.setState({ hot: null }); }}>
        {!side && <Rail x={stop ? x : from} from={from} first={first} last={tail && !opened} walked={stop ? (kids ? d > 0 : t.state === "done") : carry} share={kids && !opened && d < n ? d / n : undefined} />}
        {!side && (kids && stop ? <Ring d={d} t={n} x={x} next={t.next && !opened} /> : t.note === undefined || !t.id.startsWith("o:") ? <Dot state={t.state} soft={t.soft} next={t.next} x={x} extra={!stop} /> : null)}
        {t.href && !kids ? <Link href={t.href} tabIndex={-1} onClick={a.go} className={cls} style={pad}>{body}</Link> : <button tabIndex={-1} onClick={() => a.toggle(t)} className={cls} style={pad}>{body}</button>}
        {t.revise && a.revise && <button tabIndex={-1} onClick={() => a.revise!(t)} title={kids ? `Go through every revision sheet in “${t.label}”` : `Open the revision sheet for “${t.label}”`} aria-label={`Revise ${t.label}`} className={cn("absolute top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-lg bg-panel2 text-mute opacity-0 transition-opacity hover:text-accent group-hover/row:opacity-100", kids ? "right-[86px]" : "right-1.5", t.next && !kids && "right-12")}><NotebookPen size={14} /></button>}
      </div>
      <AnimatePresence initial={false}>
        {opened && (
          <motion.div key="in" initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: a.still ? 0 : 0.24, ease: EASE }} style={{ overflow: "clip" }}>
            <Rows items={t.children!} level={level + 1} from={side ? X.group : x} top={side} end={tail || side} carry={stop ? d > 0 : carry} />
          </motion.div>
        )}
      </AnimatePresence>
    </li>
  );
});

/** rows of one level. `from` is where the trail comes in; `end` when nothing follows this group, so the trail stops at its last stop */
function Rows({ items, level, from, top, end, carry }: { items: Twig[]; level: number; from: number; top: boolean; end: boolean; carry: boolean }) {
  const { open } = useContext(Ctx), rows: ReactNode[] = [], own = level === 2 ? X.group : level === 3 ? X.page : X.deep; let x = from, walked = carry;
  for (const [i, t] of items.entries()) { rows.push(<Row key={t.id} t={t} level={level} from={x} first={top && i === 0} tail={end && i === items.length - 1} carry={walked} />); if (t.kind === "extra") continue; x = t.children?.length && open.has(t.id) ? X.page : own; walked = t.of ? t.of[0] === t.of[1] : t.state === "done"; }
  return <ul role="group" className={cn(top && "pb-3 pt-0.5")}>{rows}</ul>;
}

/** Opening one side closes another above it. Keep the row that was clicked under the pointer while that happens, or bring it up if what opened would be out of view */
function hold(li: HTMLElement | null | undefined) {
  let box = li?.parentElement ?? null; while (box && !/(auto|scroll)/.test(getComputedStyle(box).overflowY)) box = box.parentElement; if (!li || !box) return; if (box.scrollHeight <= box.clientHeight + 1) box = document.scrollingElement as HTMLElement; // on a phone the page scrolls, not the list
  const page = box === document.scrollingElement, top = page ? 0 : box.getBoundingClientRect().top, y0 = li.getBoundingClientRect().top - top, y1 = Math.min(y0, box.clientHeight * 0.22), t0 = performance.now(), still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const step = (now: number) => { const k = still ? 1 : Math.min(1, (now - t0) / 280), y = y0 + (y1 - y0) * (1 - (1 - k) ** 3); box!.scrollTop += li.getBoundingClientRect().top - top - y; if (now - t0 < 320) requestAnimationFrame(step); }; requestAnimationFrame(step);
}
const within = (ts: Twig[], id: string, way: string[] = []): string[] | null => { for (const t of ts) { if (t.id === id) return way; const r = t.children && within(t.children, id, [...way, t.id]); if (r) return r; } return null; };

export function TrailTree({ items, label, query = "", current, picked, lit = picked, open, setOpen, onPick, onRevise, onGo, className, empty }: {
  items: Twig[]; label: string; query?: string; /** the page you are on */ current?: string; /** what was opened on the map: the way to it opens here too */ picked?: string; /** what the map is showing right now, when you have moved on by hand */ lit?: string; open: Set<string>; setOpen: (s: Set<string>) => void;
  /** a side or a chapter was opened, or closed (then: what it was in) */ onPick?: (id: string | null) => void; onRevise?: (t: Twig) => void; onGo?: () => void; className?: string; empty?: ReactNode;
}) {
  const root = useRef<HTMLUListElement>(null), router = useRouter(), [focus, setFocus] = useState(""), [still, setStill] = useState(false), typed = useRef({ s: "", t: 0 }), q = query.trim().toLowerCase();
  // searching keeps a row for its own name or for something inside it, and opens the way to every match
  const [shown, forced] = useMemo(() => {
    if (!q) return [items, null] as const; const must = new Set<string>();
    const keep = (t: Twig): Twig | null => { const own = t.label.toLowerCase().includes(q), kids = (t.children ?? []).map(keep).filter(Boolean) as Twig[]; if (kids.length) { must.add(t.id); return { ...t, children: kids }; } return own ? t : null; };
    return [items.map(keep).filter(Boolean) as Twig[], must] as const;
  }, [items, q]);
  const all = useMemo(() => (forced ? new Set([...forced, ...open]) : open), [forced, open]);
  const flat = useMemo(() => { const out: { t: Twig; up?: string }[] = [], walk = (ts: Twig[], up?: string) => { for (const t of ts) { out.push({ t, up }); if (t.children?.length && all.has(t.id)) walk(t.children, t.id); } }; walk(shown); return out; }, [shown, all]);
  const latest = useRef({ open, items, onPick }); useEffect(() => { latest.current = { open, items, onPick }; });
  const toggle = useCallback((t: Twig) => {
    const { open: o, items: ts, onPick: pick } = latest.current, s = new Set(o), up = within(ts, t.id) ?? [];
    if (s.has(t.id)) { s.delete(t.id); if (t.kind !== "extra") pick?.(up.at(-1) ?? null); } // one side at a time, as on the mountain: you can only stand in front of one
    else { if (t.kind === "side") for (const x of ts) s.delete(x.id); for (const u of up) s.add(u); s.add(t.id); if (t.kind !== "extra") pick?.(t.id); if (t.kind === "side") hold(root.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(t.id)}"]`)); }
    setOpen(s);
  }, [setOpen]);
  // open the way to the page you're on, and bring it into view
  useEffect(() => { if (!current) return; const way = within(items, current); if (way) setOpen(new Set([...latest.current.open].filter((x) => !items.some((s) => s.id === x)).concat(way, current))); const id = setTimeout(() => root.current?.querySelector(`[data-node="${CSS.escape(current)}"]`)?.scrollIntoView({ block: "center" }), 60); return () => clearTimeout(id); }, [current]); // eslint-disable-line react-hooks/exhaustive-deps
  // something was picked on the map: open the way to it
  useEffect(() => { if (!picked || latest.current.open.has(picked)) return; const way = within(items, picked); if (!way) return; setStill(false); const side = way[0] ?? picked; setOpen(new Set([...[...latest.current.open].filter((x) => !items.some((s) => s.id === x)), side, ...way, picked])); const id = setTimeout(() => root.current?.querySelector(`[data-node="${CSS.escape(picked)}"]`)?.scrollIntoView({ block: way.length ? "center" : "start", behavior: "smooth" }), 300); return () => clearTimeout(id); }, [picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const at = Math.max(0, flat.findIndex((f) => f.t.id === focus)), goTo = (i: number) => { const f = flat[Math.max(0, Math.min(flat.length - 1, i))]; if (!f) return; setFocus(f.t.id); root.current?.querySelector<HTMLElement>(`[data-node="${CSS.escape(f.t.id)}"]`)?.focus(); };
  const onKey = (e: KeyboardEvent) => {
    const f = flat[at], k = e.key; if (!f) return; const kids = !!f.t.children?.length, opened = kids && all.has(f.t.id), did = () => e.preventDefault(); setStill(true); // keys act at once, without the slide
    if (k === "ArrowDown") { did(); goTo(at + 1); } else if (k === "ArrowUp") { did(); goTo(at - 1); } else if (k === "Home") { did(); goTo(0); } else if (k === "End") { did(); goTo(flat.length - 1); }
    else if (k === "ArrowRight") { did(); if (kids) { if (opened) goTo(at + 1); else toggle(f.t); } } else if (k === "ArrowLeft") { did(); if (opened) toggle(f.t); else if (f.up) goTo(flat.findIndex((x) => x.t.id === f.up)); }
    else if (k === "Enter" && e.shiftKey && f.t.revise) { did(); onRevise?.(f.t); } else if (k === "Enter" || k === " ") { did(); if (kids) toggle(f.t); else if (f.t.href) { router.push(f.t.href); onGo?.(); } }
    else if (k.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) { const now = Date.now(); typed.current = { s: (now - typed.current.t < 600 ? typed.current.s : "") + k.toLowerCase(), t: now }; const hit = [...flat.slice(at + 1), ...flat.slice(0, at + 1)].find((x) => x.t.label.toLowerCase().startsWith(typed.current.s)); if (hit) goTo(flat.indexOf(hit)); }
  };
  const acts = useMemo<Acts>(() => ({ open: all, focus: flat.some((f) => f.t.id === focus) ? focus : flat[0]?.t.id ?? "", current, picked: lit, query: q, still: still || !!q, toggle, focusOn: setFocus, revise: onRevise, go: onGo }), [all, flat, focus, current, lit, q, still, toggle, onRevise, onGo]);
  return (
    <Ctx value={acts}>
      <ul ref={root} role="tree" aria-label={label} onKeyDown={onKey} onPointerDown={() => setStill(false)} className={className}>
        {shown.map((t) => <Row key={t.id} t={t} level={1} from={X.group} first tail carry={false} />)}
        {!shown.length && <li className="px-4 py-8 text-center text-[14.5px] text-mute">{empty ?? <>Nothing matches “{query.trim()}”.</>}</li>}
      </ul>
    </Ctx>
  );
}
