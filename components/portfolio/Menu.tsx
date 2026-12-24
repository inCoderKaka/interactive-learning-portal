"use client";
// A small menu behind a button: closes on a choice, on Escape and on a press outside; arrows move through it.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { cn } from "@/components/ui";

const Close = createContext<() => void>(() => {});
export function Menu({ label, icon, children, className }: { label: string; icon: ReactNode; children: ReactNode; className?: string }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null), button = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!open) return; const items = () => [...(box.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])]; items()[0]?.focus({ preventScroll: true });
    const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); button.current?.focus(); } const d = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" ? -1 : 0; if (d) { e.preventDefault(); const xs = items(), i = xs.indexOf(document.activeElement as HTMLElement); xs[(i + d + xs.length) % xs.length]?.focus(); } };
    addEventListener("pointerdown", out); addEventListener("keydown", key); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", key); };
  }, [open]);
  return (
    <div ref={box} className={cn("relative", className)}>
      <button ref={button} type="button" aria-label={label} title={label} aria-haspopup="menu" aria-expanded={open} onClick={(e) => { e.preventDefault(); e.stopPropagation(); setOpen(!open); }} className={cn("rounded-lg p-1.5 text-mute hover:bg-text/5 hover:text-text", open && "bg-text/5 text-text")}>{icon}</button>
      {open && <Close.Provider value={() => setOpen(false)}><div role="menu" className="absolute right-0 top-[calc(100%+4px)] z-50 grid min-w-40 rounded-xl border border-line bg-panel p-1 shadow-xl">{children}</div></Close.Provider>}
    </div>
  );
}
export function MenuItem({ icon, children, onClick, bad }: { icon: ReactNode; children: ReactNode; onClick: () => void; bad?: boolean }) {
  const close = useContext(Close);
  return <button type="button" role="menuitem" onClick={(e) => { e.preventDefault(); e.stopPropagation(); close(); onClick(); }} className={cn("flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] outline-none hover:bg-text/5 focus-visible:bg-text/5", bad ? "text-bad" : "text-text")}>{icon}{children}</button>;
}

/** A button that asks once more in its own place: the first press turns it into the question, the second does it. */
export function SureButton({ icon, children, sure, onClick, className }: { icon?: ReactNode; children: ReactNode; sure: string; onClick: () => void; className?: string }) {
  const [asked, ask] = useState(false);
  useEffect(() => { if (!asked) return; const t = setTimeout(() => ask(false), 5000); return () => clearTimeout(t); }, [asked]);
  return <button type="button" onBlur={() => ask(false)} onClick={() => { if (asked) { ask(false); onClick(); } else ask(true); }} className={cn(className, asked && "!border-bad/50 bg-bad/10 font-medium !text-bad")}>{icon}<span aria-live="polite">{asked ? sure : children}</span></button>;
}
