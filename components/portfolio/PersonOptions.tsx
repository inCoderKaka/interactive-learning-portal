"use client";
// Design panel → You, drawn: the owner's own drawing, put together from a few parts. Shown for the designs that have a
// person in them. It lives in the theme, so every version keeps its own.
import { useRef, useState } from "react";
import { aiReady } from "@/lib/ai";
import { fromPhoto } from "@/lib/portfolio/fromPhoto";
import { useStore } from "@/lib/store";
import { DEFAULT_PERSON, HAIR, HAIR_COLOURS, personOf, SKIN, TOPS, type PersonLook } from "@/lib/portfolio/person";
import type { Layout } from "@/lib/portfolio/model";
import { cn } from "@/components/ui";
import { Person } from "./Person";

/** designs with the owner in them */
export const WITH_PERSON = new Set<Layout>(["doors", "folders", "computer", "meet", "journey", "room"]);
const NAMES: Record<string, string> = { tee: "T-shirt", scarf: "Headscarf", bald: "None" }, name = (x: string) => NAMES[x] ?? x[0].toUpperCase() + x.slice(1);
const chip = (on: boolean) => cn("rounded-md border px-2 py-0.5 text-[12px]", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");

export function PersonOptions({ value, accent, set, hello }: { value?: PersonLook; accent: string; set: (p: PersonLook) => void; hello?: { value: string; auto: string; set: (x: string) => void } }) {
  const settings = useStore((s) => s.settings), pick = useRef<HTMLInputElement>(null), [busy, setBusy] = useState(false), [note, setNote] = useState<string | null>(null);
  const draw = async (f?: File) => { if (!f) return; setBusy(true); setNote(null); try { set(await fromPhoto(settings, f)); setNote("Drawn. Change any part that isn’t right."); } catch (e) { setNote(e instanceof Error ? e.message : "That didn’t work. Try another photo."); } setBusy(false); };
  const p = personOf(value), put = (x: Partial<PersonLook>) => set({ ...p, ...x });
  const dots = (label: string, all: readonly string[], now: string, on: (c: string) => void) => <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label={label}><span className="w-14 text-[12px] text-mute">{label}</span>{all.map((x, i) => <button key={x} type="button" role="radio" aria-checked={now === x} aria-label={`${label} ${i + 1} of ${all.length}`} onClick={() => on(x)} className={cn("h-6 w-6 rounded-full border-2", now === x ? "border-text" : "border-transparent")} style={{ background: x }} />)}<label className="ml-1 inline-flex items-center gap-1 text-[12px] text-mute"><input type="color" aria-label={`Your own ${label.toLowerCase()} colour`} value={now} onChange={(e) => on(e.target.value)} className="h-6 w-7 cursor-pointer rounded border border-line bg-transparent" />own</label></div>;
  return (
    <div className="grid grid-cols-[104px_1fr] gap-4">
      <div className="grid place-items-center self-start rounded-lg border border-line bg-[#f3efe6] py-2"><Person look={p} accent={accent} className="h-[190px] w-auto" /></div>
      <div className="grid content-start gap-3">
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Hair"><span className="w-full text-[12px] text-mute">Hair</span>{HAIR.map((h) => <button key={h} type="button" role="radio" aria-checked={p.hair === h} onClick={() => put({ hair: h })} className={chip(p.hair === h)}>{name(h)}</button>)}</div>
        {p.hair !== "bald" && dots(["cap", "scarf", "turban"].includes(p.hair) ? "Cloth" : "Colour", HAIR_COLOURS, p.hairColour, (hairColour) => put({ hairColour }))}
        {dots("Skin", SKIN, p.skin, (skin) => put({ skin }))}
        <div className="flex flex-wrap items-center gap-1.5" role="radiogroup" aria-label="Clothes"><span className="w-full text-[12px] text-mute">Clothes, in your accent colour</span>{TOPS.map((t) => <button key={t} type="button" role="radio" aria-checked={p.top === t} onClick={() => put({ top: t })} className={chip(p.top === t)}>{name(t)}</button>)}</div>
        <div className="flex gap-4 text-[13px]">{(["glasses", "beard"] as const).map((k) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={p[k]} onChange={(e) => put({ [k]: e.target.checked })} className="accent-[var(--color-accent)]" />{name(k)}</label>)}</div>
        <div className="grid gap-1 border-t border-line pt-3 text-[12px] text-mute"><input ref={pick} type="file" accept="image/*" className="sr-only" tabIndex={-1} aria-hidden onChange={(e) => { void draw(e.target.files?.[0]); e.target.value = ""; }} /><button type="button" disabled={busy || !aiReady(settings)} onClick={() => pick.current?.click()} className="w-fit rounded-lg border border-line px-3 py-1.5 text-[13px] text-text hover:border-[#3a4160] disabled:opacity-50">{busy ? "Looking at the photo…" : "Draw me from a photo"}</button><p>{aiReady(settings) ? "Your AI model looks at the photo once and picks the closest parts. Ascent doesn’t keep the photo." : "Add an AI key in Settings to use this. The choices above work without one."}</p><p role="status" className="text-text">{note}</p></div>
        {hello && <label className="grid gap-1 text-[12px] text-mute">What you say first<textarea rows={3} maxLength={320} value={hello.value} placeholder={hello.auto} onChange={(e) => hello.set(e.target.value)} className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px] text-text" /></label>}
        {!value && <button type="button" onClick={() => set(DEFAULT_PERSON)} className="w-fit rounded-lg border border-line px-3 py-1.5 text-[13px] hover:border-[#3a4160]">Use this drawing</button>}
      </div>
    </div>
  );
}
