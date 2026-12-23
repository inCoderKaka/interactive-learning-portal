"use client";
// Design panel → You, drawn: the owner's own drawing, put together from a few parts. Shown for the designs that have a
// person in them. It lives in the theme, so every version keeps its own.
import { DEFAULT_PERSON, HAIR, HAIR_COLOURS, personOf, SKIN, TOPS, type PersonLook } from "@/lib/portfolio/person";
import type { Layout } from "@/lib/portfolio/model";
import { cn } from "@/components/ui";
import { Person } from "./Person";

/** designs with the owner in them */
export const WITH_PERSON = new Set<Layout>(["doors", "folders"]);
const NAMES: Record<string, string> = { tee: "T-shirt", scarf: "Headscarf", bald: "None" }, name = (x: string) => NAMES[x] ?? x[0].toUpperCase() + x.slice(1);
const chip = (on: boolean) => cn("rounded-md border px-2 py-0.5 text-[12px]", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");

export function PersonOptions({ value, accent, set }: { value?: PersonLook; accent: string; set: (p: PersonLook) => void }) {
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
        {!value && <button type="button" onClick={() => set(DEFAULT_PERSON)} className="w-fit rounded-lg border border-line px-3 py-1.5 text-[13px] hover:border-[#3a4160]">Use this drawing</button>}
      </div>
    </div>
  );
}
