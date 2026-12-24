"use client";
// A model name: pick one from the provider's list, or type any name. Opening it always shows every model, whatever is chosen
// now; the list narrows only while you type. (A plain <datalist> hides everything that doesn't match the current value.)
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { Check, ChevronDown, Loader2, RefreshCw } from "lucide-react";
import { listModels, providerReady, type Provider } from "@/lib/ai";
import { useStore } from "@/lib/store";
import { cn } from "@/components/ui";

export interface ModelOption { id: string; hint?: string }
const seen = new Map<string, string[]>();

export function ModelPicker({ value, onChange, provider, filter, extra = [], placeholder, className, label, check }: { value: string; onChange: (v: string) => void; provider: Provider; filter?: "realtime"; extra?: ModelOption[]; placeholder?: string; className?: string; label: string; /** look the name up at once, and say so if the provider does not have it */ check?: boolean }) {
  const settings = useStore((s) => s.settings), ready = providerReady(settings, provider), key = `${provider}:${filter ?? ""}:${provider === "local" ? settings.localUrl : ""}`;
  const [open, setOpen] = useState(false), [typed, setTyped] = useState<string | null>(null), [on, setOn] = useState(-1), [got, setGot] = useState<{ key: string; list: string[]; err?: string; busy?: boolean }>({ key: "", list: [] });
  const id = useId(), box = useRef<HTMLDivElement>(null), input = useRef<HTMLInputElement>(null), pop = useRef<HTMLDivElement>(null);
  const list = got.key === key ? got.list : seen.get(key) ?? [], busy = got.key === key && !!got.busy, err = got.key === key ? got.err : undefined;
  const load = async (again?: boolean) => {
    if (!ready || busy || (!again && list.length)) return; setGot({ key, list, busy: true });
    try { const l = await listModels(settings, provider, filter); seen.set(key, l); setGot({ key, list: l }); } catch (e) { setGot({ key, list, err: e instanceof Error ? e.message : String(e) }); }
  };
  const all: ModelOption[] = [...extra, ...list.filter((m) => !extra.some((x) => x.id === m)).map((m) => ({ id: m }))], q = typed?.trim().toLowerCase() ?? "", shown = q ? all.filter((m) => m.id.toLowerCase().includes(q)) : all;
  const show = () => { if (!open) { setOpen(true); setOn(-1); } void load(); }, hide = () => { setOpen(false); setTyped(null); };
  const pick = (m: string) => { onChange(m); hide(); };

  useEffect(() => { if (check) void load(); }, [check, key, ready]); // eslint-disable-line react-hooks/exhaustive-deps -- once per provider
  const unknown = check && !open && !!value && list.length > 0 && !list.includes(value);

  // in the top layer, so no card around it can cut it off
  useLayoutEffect(() => {
    const p = pop.current, b = box.current; if (!open || !p || !b) return; p.showPopover?.();
    const place = () => { const r = b.getBoundingClientRect(), below = innerHeight - r.bottom - 12, above = r.top - 12, up = below < 220 && above > below; Object.assign(p.style, { left: `${r.left}px`, width: `${r.width}px`, maxHeight: `${Math.min(300, up ? above : below)}px`, top: up ? "auto" : `${r.bottom + 4}px`, bottom: up ? `${innerHeight - r.top + 4}px` : "auto" }); };
    place(); addEventListener("scroll", place, true); addEventListener("resize", place); return () => { removeEventListener("scroll", place, true); removeEventListener("resize", place); };
  }, [open]);
  useEffect(() => { if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !pop.current?.contains(e.target as Node)) hide(); }; addEventListener("pointerdown", out); return () => removeEventListener("pointerdown", out); }, [open]);
  useEffect(() => { if (open) pop.current?.querySelector('[data-on="true"]')?.scrollIntoView({ block: "nearest" }); }, [on, open]);

  return (<>
    <div ref={box} className="relative">
      <input ref={input} className={cn(className, "pr-9")} role="combobox" aria-label={label} aria-expanded={open} aria-controls={id} aria-autocomplete="list" aria-activedescendant={open && on >= 0 ? `${id}-${on}` : undefined} autoComplete="off" spellCheck={false}
        value={typed ?? value} placeholder={placeholder} onFocus={(e) => { e.target.select(); show(); }} onClick={show}
        onChange={(e) => { setTyped(e.target.value); setOpen(true); setOn(-1); onChange(e.target.value.trim()); }}
        onBlur={(e) => { if (!pop.current?.contains(e.relatedTarget as Node)) hide(); }}
        onKeyDown={(e) => { if (e.key === "ArrowDown" || e.key === "ArrowUp") { e.preventDefault(); if (!open) return show(); const n = shown.length; if (n) setOn((on + (e.key === "ArrowDown" ? 1 : -1) + n + (on < 0 && e.key === "ArrowUp" ? 1 : 0)) % n); } else if (e.key === "Enter" && open) { e.preventDefault(); if (shown[on]) pick(shown[on].id); else hide(); } else if (e.key === "Escape" && open) { e.stopPropagation(); hide(); } }} />
      <button type="button" tabIndex={-1} aria-label={`Show models for ${label}`} onMouseDown={(e) => { e.preventDefault(); if (open) hide(); else { input.current?.focus(); show(); } }} className="absolute inset-y-0 right-0 grid w-9 place-items-center text-faint hover:text-text"><ChevronDown size={15} className={cn("transition", open && "rotate-180")} /></button>
      {open && (
        <div ref={pop} popover="manual" className="fixed inset-auto m-0 overflow-y-auto rounded-xl border border-line bg-panel p-1 text-[13px] text-text shadow-xl" onMouseDown={(e) => e.preventDefault()}>
          <ul id={id} role="listbox" aria-label={label}>{shown.map((m, i) => (
            <li key={m.id} id={`${id}-${i}`} role="option" aria-selected={m.id === value} data-on={i === on} onMouseEnter={() => setOn(i)} onClick={() => pick(m.id)} className={cn("flex cursor-pointer items-center gap-2 rounded-lg px-2.5 py-1.5", i === on && "bg-text/5")}>
              <span className="min-w-0 flex-1"><span className="block truncate font-mono text-[12.5px]">{m.id}</span>{m.hint && <span className="block text-[11.5px] text-mute">{m.hint}</span>}</span>{m.id === value && <Check size={14} className="shrink-0 text-accent" />}
            </li>
          ))}</ul>
          {!shown.length && !busy && <p className="px-2.5 py-1.5 text-[12.5px] text-mute">{!ready ? "Add a key first to see the models you can use. You can also type a name." : q ? "No model has that in its name. It is used as typed." : err ? "" : "No models found."}</p>}
          {busy && <p className="flex items-center gap-2 px-2.5 py-1.5 text-[12.5px] text-mute"><Loader2 size={13} className="animate-spin" />Loading the models…</p>}
          {err && <p className="px-2.5 py-1.5 text-[12.5px] text-bad">{err}</p>}
          {ready && !busy && <button type="button" tabIndex={-1} onClick={() => void load(true)} className="mt-1 flex w-full items-center gap-2 border-t border-line px-2.5 pb-1 pt-2 text-left text-[12px] text-mute hover:text-text"><RefreshCw size={12} />Load the list again</button>}
        </div>
      )}
    </div>
    {unknown && <p role="status" className="mt-1.5 text-[12.5px] text-warn">Your key has no model called {value}, so a small one that works is used instead. Pick one from the list.</p>}
  </>);
}
