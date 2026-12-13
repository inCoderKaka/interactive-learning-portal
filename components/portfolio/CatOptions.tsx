"use client";
// Design panel → The cat (req6 §5.6): on/off, which behaviours it does (a multi-select with a tiny drawing of each),
// coat, colour (only for the line-only cat: a coat sets its own), size, and whether sound starts on. All of it lives in
// the portfolio's theme, so each version keeps its own cat. A live preview shows the cat as chosen, moving, on the
// portfolio's own page colours (the editor's page preview leaves it out: there it would sit over your content).
import { useEffect, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CatFigure } from "@/components/cat/CatFigure";
import { BEHAVIOUR_LABEL, CatStage } from "@/components/cat/CatStage";
import { CAT_SIZE_PX } from "@/components/cat/PortfolioCat";
import { COAT } from "@/lib/cat/coat";
import type { Behaviour } from "@/lib/cat/motion";
import { POSES } from "@/lib/cat/poses";
import { draw } from "@/lib/cat/rig";
import { CAT_BEHAVIOURS, CAT_COATS, type CatBehaviour, type PortfolioContent } from "@/lib/portfolio/model";
import { cn } from "@/components/ui";

type Cat = PortfolioContent["theme"]["cat"];

/** The still pose that stands for each behaviour in the picker. */
const PREVIEW: Record<CatBehaviour, string> = {
  walk: "walk-1", sit: "sit", loaf: "loaf", look: "look", groom: "groom", sniff: "sniff", swish: "sit",
  pounce: "pounce-crouch", scratch: "scratch", knead: "knead", yawn: "yawn", sleep: "sleep",
};
const NOTE: Partial<Record<CatBehaviour, string>> = { sleep: "10 s, then always a waking stretch", walk: "3–5 s", scratch: "at the edge of the window (it walks there first)" };
const pose = (id: string) => POSES.find((p) => p.id === id)!.pose;

const chip = (on: boolean) => cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");

/** The portfolio page's own colours (portfolio.css), so the preview shows the cat on the page it will walk on. */
const PAGE = { light: { bg: "#fbfaf7", fg: "#1c1c1f" }, dark: { bg: "#0d0d10", fg: "#ececef" } };

export function CatOptions({ cat, set, mode = "system" }: { cat: Cat; accent?: string; set: (c: Cat) => void; mode?: "system" | "light" | "dark" }) {
  const coat = cat.coat ?? "none";
  const put = (p: Partial<Cat>) => set({ ...cat, ...p });
  return (
    <div className="grid gap-3">
      <label className="flex items-start gap-2.5 text-[13px]">
        <input type="checkbox" checked={cat.on} onChange={(e) => put({ on: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
        <span><span className="font-semibold">Show a cat on this portfolio</span><span className="block text-[12px] text-mute">It walks along the bottom of the window, naps, grooms and swats at the cursor. Visitors can click it, right-click it for a menu, mute it or hide it. It never covers your content and sits still for visitors who reduce motion.</span></span>
      </label>
      {cat.on && (
        <>
          <LivePreview cat={cat} mode={mode} />
          <BehaviourPicker value={cat.behaviours} set={(behaviours) => put({ behaviours })} />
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

/** The cat as chosen, live: its coat, colour, size and behaviours, on the portfolio's page colours. It only runs while
 * it's on screen (and the tab is visible), it's silent, and it sits still for owners who reduce motion. Your cursor
 * works on it as a visitor's would: near it, it swats; a click makes it run; right-click opens its menu. */
function LivePreview({ cat, mode }: { cat: Cat; mode: "system" | "light" | "dark" }) {
  const box = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [seen, setSeen] = useState(false);
  const [env, setEnv] = useState({ dark: false, reduced: false });
  useEffect(() => {
    const el = box.current!;
    const ro = new ResizeObserver(() => setWidth(Math.floor(el.clientWidth)));
    const io = new IntersectionObserver(([e]) => setSeen(e.isIntersecting));
    ro.observe(el); io.observe(el);
    const dq = window.matchMedia("(prefers-color-scheme: dark)"), rq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => setEnv({ dark: dq.matches, reduced: rq.matches });
    read(); dq.addEventListener("change", read); rq.addEventListener("change", read);
    return () => { ro.disconnect(); io.disconnect(); dq.removeEventListener("change", read); rq.removeEventListener("change", read); };
  }, []);
  const dark = mode === "dark" || (mode === "system" && env.dark);
  const page = PAGE[dark ? "dark" : "light"], coat = cat.coat ?? "none";
  const height = Math.round(54 * CAT_SIZE_PX[cat.size]);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[12px] text-mute">
        <span>Preview</span><span className="text-faint">{mode === "system" ? `on a ${dark ? "dark" : "light"} page, as on this device` : `on your ${mode} page`}</span>
      </div>
      <div ref={box} className="overflow-hidden rounded-lg border border-line" style={{ background: page.bg, color: cat.color ?? page.fg, height }}>
        {seen && width > 0 && (
          // keyed by coat and page: the stage reads its own elements once, and their order depends on the coat
          <CatStage key={`${coat}-${dark}`} coat={coat} color="currentColor" paper={page.bg} dark={dark} width={width} height={height}
            behaviours={cat.behaviours as Behaviour[]} reduced={env.reduced} ground={false} />
        )}
      </div>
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
