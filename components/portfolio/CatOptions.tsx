"use client";
// Design panel → The cat (req6 §5.6): on/off, which behaviours it does (a multi-select with a tiny drawing of each),
// coat, colour (only for the line-only cat: a coat sets its own), size, and whether sound starts on. All of it lives in
// the portfolio's theme, so each version keeps its own cat.
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CatFigure } from "@/components/cat/CatFigure";
import { BEHAVIOUR_LABEL } from "@/components/cat/CatStage";
import { CAT_SIZE_PX } from "@/components/cat/PortfolioCat";
import { COAT, coatInk, coatMarks } from "@/lib/cat/coat";
import { POSES } from "@/lib/cat/poses";
import { draw, solve } from "@/lib/cat/rig";
import { CAT_BEHAVIOURS, CAT_COATS, type CatBehaviour, type PortfolioContent } from "@/lib/portfolio/model";
import { cn } from "@/components/ui";

type Cat = PortfolioContent["theme"]["cat"];

/** The still pose that stands for each behaviour in the picker. */
const PREVIEW: Record<CatBehaviour, string> = {
  walk: "walk-1", sit: "sit", loaf: "loaf", look: "look", groom: "groom", sniff: "sniff", swish: "sit", "chase-tail": "chase-tail",
  pounce: "pounce-crouch", scratch: "scratch", knead: "knead", yawn: "yawn", sleep: "sleep",
};
const NOTE: Partial<Record<CatBehaviour, string>> = { sleep: "10 s, then always a waking stretch", walk: "3–5 s", scratch: "near the edge of the window" };
const pose = (id: string) => POSES.find((p) => p.id === id)!.pose;

const chip = (on: boolean) => cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");

export function CatOptions({ cat, set }: { cat: Cat; accent?: string; set: (c: Cat) => void }) {
  const coat = cat.coat ?? "none";
  const put = (p: Partial<Cat>) => set({ ...cat, ...p });
  // a still of the cat as it will look (drawn here, once per coat; about 10 ms)
  const still = useMemo(() => draw(pose("stand"), { cell: 0.4, weight: 1.3 }), []);
  const marks = useMemo(() => (coat === "none" ? undefined : coatMarks(solve(pose("stand")), coat)), [coat]);
  const paint = coat === "none" ? undefined : { base: COAT[coat].base, ...coatInk(coat), marks };
  return (
    <div className="grid gap-3">
      <label className="flex items-start gap-2.5 text-[13px]">
        <input type="checkbox" checked={cat.on} onChange={(e) => put({ on: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
        <span><span className="font-semibold">Show a cat on this portfolio</span><span className="block text-[12px] text-mute">It walks along the bottom of the window, naps, grooms and swats at the cursor. Visitors can click it, right-click it for a menu, mute it or hide it. It never covers your content and sits still for visitors who reduce motion.</span></span>
      </label>
      {cat.on && (
        <>
          <div className="flex items-end gap-4">
            <div className="grid h-[86px] w-[150px] shrink-0 place-items-end justify-center rounded-lg border border-line bg-panel2 pb-1" style={{ color: cat.color ?? "var(--color-text)" }} aria-hidden>
              <CatFigure d={still} id="cat-opt" scale={1.15} color="currentColor" coat={paint} />
            </div>
            <BehaviourPicker value={cat.behaviours} set={(behaviours) => put({ behaviours })} />
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Cat coat">
            <span className="mr-1 text-mute">Coat</span>
            {CAT_COATS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={coat === k} onClick={() => put({ coat: k })} className={chip(coat === k)}>
                {k !== "none" && <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: `linear-gradient(135deg, ${COAT[k].base} 55%, ${COAT[k].mark} 55%)` }} />}{COAT[k].name}
              </button>
            ))}
          </div>
          {coat === "none" && (
            <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Cat colour">
              <span className="mr-1 text-mute">Colour</span>
              <button type="button" role="radio" aria-checked={!cat.color} onClick={() => put({ color: null })} className={chip(!cat.color)}>Text colour</button>
              <label className={cn(chip(!!cat.color), "cursor-pointer")}>
                <input type="radio" className="sr-only" checked={!!cat.color} onChange={() => put({ color: cat.color ?? "#a4502e" })} />
                <input type="color" aria-label="Pick the cat's colour" value={cat.color ?? "#a4502e"} onChange={(e) => put({ color: e.target.value })} className="h-4 w-5 cursor-pointer border-0 bg-transparent p-0" />
                Your own
              </label>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Cat size">
            <span className="mr-1 text-mute">Size</span>
            {(Object.keys(CAT_SIZE_PX) as Cat["size"][]).map((k) => <button key={k} type="button" role="radio" aria-checked={cat.size === k} onClick={() => put({ size: k })} className={chip(cat.size === k)}>{k === "s" ? "Small" : k === "m" ? "Medium" : "Large"}</button>)}
          </div>
          <label className="flex items-start gap-2.5 text-[13px]">
            <input type="checkbox" checked={cat.sound} onChange={(e) => put({ sound: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
            <span><span className="font-semibold">Sounds on</span><span className="block text-[12px] text-mute">Real meows and a purr. Browsers keep sound off until a visitor clicks somewhere on the page, and visitors can mute it.</span></span>
          </label>
        </>
      )}
    </div>
  );
}

/** A dropdown of every behaviour with a checkbox and a tiny drawing; at least one stays on. */
function BehaviourPicker({ value, set }: { value: CatBehaviour[]; set: (v: CatBehaviour[]) => void }) {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); };
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); };
    window.addEventListener("pointerdown", down); window.addEventListener("keydown", key);
    return () => { window.removeEventListener("pointerdown", down); window.removeEventListener("keydown", key); };
  }, [open]);
  // the tiny drawings are made when the list first opens (13 small stills, a few ms each)
  const [thumbs, setThumbs] = useState<Record<string, ReturnType<typeof draw>> | null>(null);
  useEffect(() => { if (open && !thumbs) setThumbs(Object.fromEntries(CAT_BEHAVIOURS.map((b) => [b, draw(pose(PREVIEW[b]), { cell: 0.5, fur: false, weight: 1.6 })]))); }, [open, thumbs]);
  const on = new Set(value);
  const toggle = (b: CatBehaviour) => {
    const next = on.has(b) ? value.filter((x) => x !== b) : CAT_BEHAVIOURS.filter((x) => on.has(x) || x === b);
    if (next.length) set(next);
  };
  return (
    <div ref={box} className="relative grow">
      <div className="mb-1 text-[12px] text-mute">What it does</div>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-left text-[13px]">
        <span>{value.length === CAT_BEHAVIOURS.length ? "Everything" : `${value.length} of ${CAT_BEHAVIOURS.length} behaviours`}</span>
        <ChevronDown size={14} className="text-mute" />
      </button>
      {open && (
        <div role="listbox" aria-multiselectable aria-label="Behaviours" className="absolute right-0 z-30 mt-1 w-[300px] max-h-[340px] overflow-y-auto rounded-lg border border-line bg-panel p-1 shadow-xl">
          <div className="flex gap-2 px-2 py-1 text-[12px]">
            <button type="button" className="text-accent hover:underline" onClick={() => set([...CAT_BEHAVIOURS])}>All</button>
            <span className="text-faint">·</span>
            <span className="text-faint">each has the same chance; a click always makes it run</span>
          </div>
          {CAT_BEHAVIOURS.map((b) => (
            <label key={b} role="option" aria-selected={on.has(b)} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 text-[13px] hover:bg-panel2">
              <input type="checkbox" checked={on.has(b)} onChange={() => toggle(b)} className="accent-[var(--color-accent)]" />
              <span className="grid h-[30px] w-[46px] shrink-0 place-items-center text-text" aria-hidden>
                {thumbs && <CatFigure d={thumbs[b]} id={`cat-b-${b}`} scale={0.42} color="currentColor" className="max-h-[30px] w-auto" />}
              </span>
              <span>{BEHAVIOUR_LABEL[b]}{NOTE[b] && <span className="block text-[11.5px] text-faint">{NOTE[b]}</span>}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
