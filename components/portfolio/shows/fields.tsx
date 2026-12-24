"use client";
// The studio's small form parts.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { ArrowDown, ArrowUp, Loader2, Trash2, Upload } from "lucide-react";
import { cn } from "@/components/ui";

export const inp = "w-full min-w-0 rounded-lg border border-line bg-bg px-2.5 py-2 text-[14px] text-text outline-none placeholder:text-faint focus:border-accent/60";
export const iconBtn = "rounded-md p-1.5 text-mute hover:bg-text/8 hover:text-text disabled:opacity-30";
export const small = "inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-[13px] font-medium hover:border-accent/60 disabled:opacity-50";
export function F({ label, value, onChange, placeholder, mono, hint, area, list, type }: { label: string; value?: string; onChange: (v: string) => void; placeholder?: string; mono?: boolean; hint?: ReactNode; area?: number; list?: string[]; type?: string }) {
  return <label className="grid gap-1 text-[13px] text-mute"><span>{label}</span>{list ? <select className={inp} value={value} onChange={(e) => onChange(e.target.value)}>{list.map((o) => <option key={o}>{o}</option>)}</select> : area ? <textarea rows={area} spellCheck={!mono} className={cn(inp, "resize-y leading-relaxed", mono && "font-mono !text-[13px]")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} /> : <input type={type} className={cn(inp, mono && "font-mono !text-[13px]")} value={value ?? ""} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />}{hint && <span className="text-[12.5px]">{hint}</span>}</label>;
}
/** Text that stands for something with a shape (a chart as CSV): what is typed stays as typed, and is handed over whenever it makes sense. */
export function Shaped({ label, text, take, area = 6, hint, placeholder }: { label: string; text: string; /** returns what is wrong, or nothing */ take: (t: string) => string | void; area?: number; hint?: ReactNode; placeholder?: string }) {
  const [own, setOwn] = useState(text), [wrong, setWrong] = useState(""), last = useRef(text); useEffect(() => { if (text !== last.current) { last.current = text; if (document.activeElement?.getAttribute("data-shaped") !== label) setOwn(text); } }, [text, label]);
  return <label className="grid gap-1 text-[13px] text-mute"><span>{label}</span><textarea data-shaped={label} rows={area} spellCheck={false} className={cn(inp, "resize-y font-mono !text-[13px] leading-relaxed")} value={own} placeholder={placeholder} onChange={(e) => { setOwn(e.target.value); setWrong(take(e.target.value) ?? ""); }} />{wrong ? <span role="alert" className="text-[12.5px] text-bad">{wrong}</span> : hint && <span className="text-[12.5px]">{hint}</span>}</label>;
}
export const swap = <T,>(l: T[], i: number, d: number) => { const n = [...l], [x] = n.splice(i, 1); n.splice(i + d, 0, x); return n; };
export function RowTools<T>({ l, i, set, name }: { l: T[]; i: number; set: (l: T[]) => void; name: string }) {
  return <span className="ml-auto inline-flex shrink-0"><button type="button" className={iconBtn} aria-label={`Move ${name} up`} disabled={!i} onClick={() => set(swap(l, i, -1))}><ArrowUp size={14} /></button><button type="button" className={iconBtn} aria-label={`Move ${name} down`} disabled={i === l.length - 1} onClick={() => set(swap(l, i, 1))}><ArrowDown size={14} /></button><button type="button" className={cn(iconBtn, "hover:text-bad")} aria-label={`Remove ${name}`} onClick={() => set(l.filter((_, k) => k !== i))}><Trash2 size={14} /></button></span>;
}
export function Pick({ accept, many, busy, children, onFiles, quiet }: { accept: string; many?: boolean; busy?: boolean; children: ReactNode; onFiles: (f: File[]) => void; quiet?: boolean }) {
  const [over, setOver] = useState(false);
  return <label onDragOver={(e) => { e.preventDefault(); setOver(true); }} onDragLeave={() => setOver(false)} onDrop={(e) => { e.preventDefault(); setOver(false); onFiles([...e.dataTransfer.files]); }} className={cn("cursor-pointer focus-within:ring-2 focus-within:ring-accent/50", quiet ? small : "flex items-center justify-center gap-2 rounded-xl border border-line bg-panel px-4 py-5 text-[14px] text-mute transition hover:border-accent/60 hover:text-text", over && "border-accent bg-accent/10 text-text", busy && "pointer-events-none opacity-60")}>{busy ? <Loader2 size={15} className="animate-spin" /> : <Upload size={15} />}{children}<input type="file" className="sr-only" accept={accept} multiple={many} onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ""; if (f.length) onFiles(f); }} /></label>;
}
/** runs something that takes a moment, one at a time, and says what went wrong */
export function useBusy() { const [busy, setBusy] = useState(""), [wrong, setWrong] = useState(""); return { busy, wrong, setWrong, run: async (what: string, f: () => Promise<void>) => { setBusy(what); setWrong(""); try { await f(); } catch (e) { setWrong(e instanceof Error ? e.message : String(e)); } setBusy(""); } }; }
export const Wrong = ({ children }: { children?: ReactNode }) => (children ? <p role="alert" className="text-[13.5px] text-bad">{children}</p> : null);
export const Box = ({ title, tools, children }: { title: ReactNode; tools?: ReactNode; children: ReactNode }) => <section className="grid gap-2.5 rounded-xl border border-line bg-panel p-3"><div className="flex min-h-7 items-center gap-2 text-[14px] font-semibold">{title}{tools}</div>{children}</section>;
