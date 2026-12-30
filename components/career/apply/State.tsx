"use client";
// A job's state on screen (req8 feature 0): a coloured pill that opens a menu of every state, the two likeliest moves as
// buttons, and the job's timeline (who moved it, when and why). Every move goes through the engine (lib/career/apply).

import { useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { Bot, Check, ChevronDown, Inbox, Pencil, Puzzle, Trash2, User, X } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { moveJob, saveWithUndo } from "@/lib/career/apply/actions";
import { applyTo } from "@/lib/career/apply/send";
import { currentState, dayOf, editEvent, eventsOf, likelyMoves, stateDef } from "@/lib/career/apply/states";
import type { Application, StateEvent } from "@/lib/career/apply/types";
import type { StateDef } from "@/lib/career/config";
import { cn } from "@/components/ui";

/** A small popover menu: closes on outside click and Escape, arrow keys move in it. It is drawn on top of the page (not inside
 *  the row it belongs to), so a scrolling table can't cut it off, and it opens upwards where there's no room below. */
export function Menu({ button, children, label, align = "left" }: { button: (open: boolean) => ReactNode; children: (close: () => void) => ReactNode; label: string; align?: "left" | "right" }) {
  const [open, setOpen] = useState(false);
  const btn = useRef<HTMLButtonElement>(null), pop = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    if (!open) return;
    let up: boolean | null = null; // chosen once: a menu that swaps sides while you scroll is hard to follow
    const place = (e?: Event) => {
      if (e && pop.current?.contains(e.target as Node)) return; // scrolling the menu itself
      const m = pop.current, r = btn.current?.getBoundingClientRect();
      if (!m || !r) return;
      m.style.maxHeight = "";
      const below = innerHeight - r.bottom - 12, above = r.top - 12, h = m.offsetHeight;
      up ??= h > below && above > below;
      m.style.maxHeight = `${Math.max(120, up ? above : below)}px`;
      m.style.top = `${up ? Math.max(8, r.top - 4 - Math.min(h, above)) : r.bottom + 4}px`;
      m.style.left = `${Math.max(8, Math.min(innerWidth - m.offsetWidth - 8, align === "right" ? r.right - m.offsetWidth : r.left))}px`;
    };
    place();
    pop.current?.querySelector<HTMLElement>("[role^=menuitem]")?.focus({ preventScroll: true });
    const shut = (back: boolean) => { setOpen(false); if (back) btn.current?.focus({ preventScroll: true }); };
    const off = (e: PointerEvent) => { const t = e.target as Node; if (!btn.current?.contains(t) && !pop.current?.contains(t)) shut(false); };
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") { e.stopPropagation(); shut(true); return; }
      if (e.key === "Tab") { shut(true); return; }
      const list = [...(pop.current?.querySelectorAll<HTMLElement>("[role^=menuitem]") ?? [])], at = list.indexOf(document.activeElement as HTMLElement);
      const to = e.key === "ArrowDown" ? at + 1 : e.key === "ArrowUp" ? at - 1 : e.key === "Home" ? 0 : e.key === "End" ? list.length - 1 : null;
      if (to !== null && list.length) { e.preventDefault(); list[(to + list.length) % list.length].focus(); }
    };
    document.addEventListener("pointerdown", off); document.addEventListener("keydown", key, true);
    addEventListener("scroll", place, true); addEventListener("resize", place);
    return () => { document.removeEventListener("pointerdown", off); document.removeEventListener("keydown", key, true); removeEventListener("scroll", place, true); removeEventListener("resize", place); };
  }, [open, align]);
  return (
    <div className="relative inline-block">
      <button ref={btn} type="button" aria-haspopup="menu" aria-expanded={open} aria-label={label} onClick={() => setOpen(!open)} className="inline-flex">{button(open)}</button>
      {open && createPortal(<div ref={pop} role="menu" aria-label={label} className="pop fixed z-[96] min-w-44 overflow-y-auto p-1">{children(() => { setOpen(false); btn.current?.focus({ preventScroll: true }); })}</div>, document.body)}
    </div>
  );
}

export function StatePill({ s, className }: { s?: StateDef; className?: string }) {
  const color = s?.color ?? "var(--color-mute)";
  return (
    <span className={cn("badge inline-flex items-center gap-1.5 whitespace-nowrap px-2 py-0.5 text-[12px] font-medium", className)}
      style={{ color, borderColor: `color-mix(in srgb, ${color} 40%, transparent)`, background: `color-mix(in srgb, ${color} 10%, transparent)` }}>
      <span className="h-1.5 w-1.5 rounded-full" style={{ background: color }} />{s?.group === "saved" ? "Not applied yet" : s?.label ?? "Unknown"}
    </span>
  );
}

/** The pill (opens every state) and up to two likely-move buttons. `compact` hides the buttons (board cards). */
export function StateControl({ j, compact = false }: { j: Application; compact?: boolean }) {
  const cfg = useCareerConfig();
  const cur = currentState(j, cfg.states);
  const def = stateDef(cur, cfg.states);
  const likely = compact ? [] : likelyMoves(j, cfg.states), box = useRef<HTMLDivElement>(null);
  // out of “not applied yet” by any door is applying: what you sent is kept, and the job moves to Applications
  const move = (to: string) => { const g = stateDef(to, cfg.states)?.group; if (def?.group === "saved" && g !== "saved" && g !== "closed") { const next = applyTo(j, { box: box.current }); if (currentState(next, cfg.states) !== to) moveJob(next, to); } else moveJob(j, to); };
  return (
    <div ref={box} className={cn("flex items-center gap-1.5", compact ? "flex-wrap" : "flex-wrap xl:flex-nowrap")}>
      <Menu label={`State: ${def?.label ?? cur}. Change it`} button={(open) => <span className="inline-flex items-center gap-0.5"><StatePill s={def} className={compact ? undefined : "h-8 px-3 text-[13px]"} /><ChevronDown size={12} className={cn("text-faint transition", open && "rotate-180")} /></span>}>
        {(close) => cfg.states.filter((s) => !s.archived).map((s) => (
          <button key={s.id} role="menuitem" onClick={() => { close(); if (s.id !== cur) move(s.id); }}
            className={cn("flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] hover:bg-text/5", s.id === cur && "text-text")}>
            <span className="h-2 w-2 shrink-0 rounded-full" style={{ background: s.color }} />
            <span className="flex-1">{s.group === "saved" ? "Not applied yet" : s.label}</span>
            {s.id === cur && <Check size={13} className="text-accent" />}
          </button>
        ))}
      </Menu>
      {likely.map((s) => (
        <button key={s.id} onClick={() => move(s.id)} title={`Move to ${s.label}`}
          className="chip h-8 whitespace-nowrap px-2.5 text-[13px] text-mute hover:text-text" style={{ ["--c" as string]: s.color }}>
          {s.group === "closed" ? <X size={12} className="mr-0.5 inline" /> : "→ "}{s.verb || s.label}
        </button>
      ))}
    </div>
  );
}

const BY: Record<StateEvent["by"], { icon: typeof User; label: string }> = {
  you: { icon: User, label: "You" }, rule: { icon: Bot, label: "Rule" }, inbox: { icon: Inbox, label: "Inbox" },
  extension: { icon: Puzzle, label: "Extension" }, import: { icon: Check, label: "From before" },
};

/** The job's history, newest first. Each move can be re-dated or removed (with Undo). */
export function Timeline({ j }: { j: Application }) {
  const cfg = useCareerConfig();
  const ev = eventsOf(j);
  const [edit, setEdit] = useState<string | null>(null);
  const created = { id: "created", at: j.created };
  if (!ev.length) return <p className="text-[12.5px] text-faint">Saved {dayOf(j.created)}. No moves yet.</p>;
  return (
    <ol className="grid gap-0.5">
      {[...ev].reverse().map((e) => {
        const s = stateDef(e.to, cfg.states), who = BY[e.by], Icon = who.icon;
        const rule = e.ruleId ? cfg.rules.find((r) => r.id === e.ruleId)?.label : undefined;
        return (
          <li key={e.id} className="group grid grid-cols-[12px_minmax(0,1fr)] gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-text/[0.03]">
            <span className="mt-1.5 h-2.5 w-2.5 rounded-full border-2" style={{ borderColor: s?.color ?? "var(--color-faint)" }} />
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-x-2 text-[13px]">
                <span className="font-medium" style={{ color: s?.color }}>{s ? (s.group === "saved" ? "Not applied yet" : s.label) : e.to}</span>
                {edit === e.id ? (
                  <input type="date" autoFocus defaultValue={dayOf(e.at)} aria-label="Date of this move" className="field px-1.5 py-0.5 text-[12px]"
                    onBlur={() => setEdit(null)} onChange={(x) => { const v = x.target.value; if (v) { saveWithUndo(j, editEvent(j, e.id, { at: Date.parse(`${v}T06:30:00Z`) }, cfg.states), "Date changed"); setEdit(null); } }} />
                ) : <span className="text-[12px] text-faint">{dayOf(e.at)}</span>}
                <span className="ml-auto flex gap-0.5 opacity-0 transition group-hover:opacity-100 focus-within:opacity-100">
                  <button aria-label="Change the date" title="Change the date" onClick={() => setEdit(e.id)} className="icn p-1 text-faint hover:text-text"><Pencil size={12} /></button>
                  <button aria-label="Remove this move" title="Remove this move" onClick={() => saveWithUndo(j, editEvent(j, e.id, null, cfg.states), "Move removed")} className="icn p-1 text-faint hover:text-bad"><Trash2 size={12} /></button>
                </span>
              </div>
              <div className="flex items-center gap-1 text-[11.5px] text-mute"><Icon size={11} />{rule ? `Rule: ${rule}` : who.label}{e.evidence ? <span className="truncate">· “{e.evidence.subject}”</span> : e.note ? <span className="truncate">· {e.note}</span> : null}</div>
            </div>
          </li>
        );
      })}
      <li className="grid grid-cols-[12px_minmax(0,1fr)] gap-2.5 px-1.5 py-1 text-[12px] text-faint"><span className="mt-1.5 h-2.5 w-2.5 rounded-full border-2 border-line" />Saved {dayOf(created.at)}</li>
    </ol>
  );
}
