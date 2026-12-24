"use client";
// Design panel → The cat (req6 §5.6): on/off, which cat (pixel art or line drawing), which behaviours it does (a
// multi-select with a tiny drawing of each), its fur or coat, colour (only for the line-only cat), size, and whether
// sound starts on. All of it lives in
// the portfolio's theme, so each version keeps its own cat. A live preview shows the cat as chosen, moving, on the
// portfolio's own page colours (the editor's page preview leaves it out: there it would sit over your content).
import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { CatFigure } from "@/components/cat/CatFigure";
import { BEHAVIOUR_LABEL, CatStage } from "@/components/cat/CatStage";
import { PIXEL_LABEL, PixelStage } from "@/components/cat/PixelStage";
import { PixelStill } from "@/components/cat/PixelStill";
import { CAT_SIZE_PX, PIXEL_SIZE } from "@/components/cat/PortfolioCat";
import { COAT } from "@/lib/cat/coat";
import type { Behaviour } from "@/lib/cat/motion";
import { FUR, type PixelBehaviour } from "@/lib/cat/pixel/kinds";
import { POSES } from "@/lib/cat/poses";
import { draw } from "@/lib/cat/rig";
import { CAT_BEHAVIOURS, CAT_CAN, CAT_COATS, catDoes, FURS, type CatBehaviour, type CatStyle, type PortfolioContent } from "@/lib/portfolio/model";
import { cn } from "@/components/ui";

type Cat = PortfolioContent["theme"]["cat"];

/** The still pose that stands for each behaviour in the picker. */
const PREVIEW: Record<(typeof CAT_CAN)["line"][number] & Behaviour, string> = {
  walk: "walk-1", sit: "sit", loaf: "loaf", look: "look", groom: "groom", sniff: "sniff", swish: "sit",
  pounce: "pounce-crouch", scratch: "scratch", knead: "knead", yawn: "yawn", sleep: "sleep",
};
const NOTE: Record<CatStyle, Partial<Record<CatBehaviour, string>>> = {
  line: { sleep: "10 s, then always a waking stretch", walk: "3–5 s", scratch: "at the edge of the window (it walks there first)" },
  pixel: { sleep: "10 s, then always a waking stretch", pounce: "crouch, wiggle, leap", play: "bats at something only it can see" },
};
const nameOf = (style: CatStyle, b: CatBehaviour) => (style === "pixel" ? PIXEL_LABEL[b as PixelBehaviour] : BEHAVIOUR_LABEL[b as Behaviour]);
const pose = (id: string) => POSES.find((p) => p.id === id)!.pose;

const chip = (on: boolean) => cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");

/** The portfolio page's own colours (portfolio.css), so the preview shows the cat on the page it will walk on. */
const PAGE = { light: { bg: "#fbfaf7", fg: "#1c1c1f" }, dark: { bg: "#0d0d10", fg: "#ececef" } };

export function CatOptions({ cat, set, mode = "system" }: { cat: Cat; accent?: string; set: (c: Cat) => void; mode?: "system" | "light" | "dark" }) {
  const coat = cat.coat ?? "none", style: CatStyle = cat.style ?? "pixel", fur = cat.fur ?? "ginger-tabby";
  const put = (p: Partial<Cat>) => set({ ...cat, ...p });
  return (
    <div className="grid gap-3">
      <label className="flex items-start gap-2.5 text-[13px]">
        <input type="checkbox" checked={cat.on} onChange={(e) => put({ on: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
        <span><span className="font-semibold">Show a cat on this portfolio</span><span className="block text-[12px] text-mute">It lives along the bottom of the window: it walks, naps, grooms, and hunts the cursor when it moves nearby. Visitors can click it, stroke it, right-click it for a menu, mute it or hide it. It never covers your content and sits still for visitors who reduce motion.</span></span>
      </label>
      {cat.on && (
        <>
          <LivePreview cat={cat} mode={mode} />
          <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Which cat">
            <span className="mr-1 text-mute">Drawn as</span>
            {(["pixel", "line"] as const).map((k) => <button key={k} type="button" role="radio" aria-checked={style === k} onClick={() => put({ style: k })} className={chip(style === k)}>{k === "pixel" ? "Pixel art" : "Line drawing"}</button>)}
          </div>
          <BehaviourPicker cat={cat} style={style} set={(behaviours) => put({ behaviours })} />
          {style === "pixel" && <label className="flex items-start gap-2.5 text-[13px]">
            <input type="checkbox" checked={cat.climb !== false} onChange={(e) => put({ climb: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
            <span><span className="font-semibold">Jumps on things</span><span className="block text-[12px] text-mute">It gets up on whatever your design has: cards, big letters, windows, folders, planets, the typewriter. It never sits on anything written.</span></span>
          </label>}
          {style === "pixel" && (
            <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Cat fur">
              <span className="mr-1 text-mute">Fur</span>
              {FURS.map((k) => (
                <button key={k} type="button" role="radio" aria-checked={fur === k} onClick={() => put({ fur: k })} className={chip(fur === k)}>
                  <span aria-hidden className="h-3 w-3 rounded-full border border-line" style={{ background: `linear-gradient(135deg, ${FUR[k].base} 55%, ${FUR[k].mark} 55%)` }} />{FUR[k].name}
                </button>
              ))}
            </div>
          )}
          {style === "line" && <div className="flex flex-wrap items-center gap-1.5 text-[12px]" role="radiogroup" aria-label="Cat coat">
            <span className="mr-1 text-mute">Coat</span>
            {CAT_COATS.map((k) => (
              <button key={k} type="button" role="radio" aria-checked={coat === k} onClick={() => put({ coat: k })} className={chip(coat === k)}>
                {k !== "none" && <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: `linear-gradient(135deg, ${COAT[k].base} 55%, ${COAT[k].mark} 55%)` }} />}{COAT[k].name}
              </button>
            ))}
          </div>}
          {style === "line" && coat === "none" && (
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
 * works on it as a visitor's would: it hunts it, a click makes it run, right-click opens its menu. */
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
  const pixel = cat.style !== "line", height = Math.round(pixel ? 104 * PIXEL_SIZE[cat.size] : 54 * CAT_SIZE_PX[cat.size]);
  const does = useMemo(() => catDoes("pixel", cat.behaviours), [cat.behaviours]);
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between text-[12px] text-mute">
        <span>Preview</span><span className="text-faint">{mode === "system" ? `on a ${dark ? "dark" : "light"} page, as on this device` : `on your ${mode} page`}</span>
      </div>
      <div ref={box} className="overflow-hidden rounded-lg border border-line" style={{ background: page.bg, color: pixel ? page.fg : cat.color ?? page.fg, height }}>
        {seen && width > 0 && pixel && <PixelStage fur={cat.fur} width={width} height={height} size={PIXEL_SIZE[cat.size]} behaviours={does} dark={dark} reduced={env.reduced} />}
        {seen && width > 0 && !pixel && (
          // keyed by coat and page: the stage reads its own elements once, and their order depends on the coat
          <CatStage key={`${coat}-${dark}`} coat={coat} color="currentColor" paper={page.bg} dark={dark} width={width} height={height}
            behaviours={catDoes("line", cat.behaviours)} reduced={env.reduced} ground={false} />
        )}
      </div>
    </div>
  );
}

/** A dropdown of every behaviour with a checkbox and a tiny drawing; at least one stays on. */
function BehaviourPicker({ cat, style, set }: { cat: Cat; style: CatStyle; set: (v: CatBehaviour[]) => void }) {
  const can = CAT_CAN[style], value = catDoes(style, cat.behaviours) as readonly CatBehaviour[];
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
  useEffect(() => { if (open && style === "line" && !thumbs) setThumbs(Object.fromEntries(CAT_CAN.line.map((b) => [b, draw(pose(PREVIEW[b as keyof typeof PREVIEW]), { cell: 0.5, fur: false, weight: 1.6 })]))); }, [open, thumbs, style]);
  const on = new Set(value);
  const toggle = (b: CatBehaviour) => {
    // the other cat's own behaviours stay as they were chosen
    const next = can.filter((x) => (x === b ? !on.has(b) : on.has(x)));
    if (next.length) set(CAT_BEHAVIOURS.filter((x) => (can.includes(x) ? next.includes(x) : cat.behaviours.includes(x))));
  };
  return (
    <div ref={box} className="relative grow">
      <div className="mb-1 text-[12px] text-mute">What it does</div>
      <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-2 rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-left text-[13px]">
        <span>{value.length === can.length ? "Everything" : `${value.length} of ${can.length} behaviours`}</span>
        <ChevronDown size={14} className="text-mute" />
      </button>
      {open && (
        <div role="listbox" aria-multiselectable aria-label="Behaviours" className="absolute right-0 z-30 mt-1 w-[300px] max-h-[340px] overflow-y-auto rounded-lg border border-line bg-panel p-1 shadow-xl">
          <div className="flex gap-2 px-2 py-1 text-[12px]">
            <button type="button" className="text-accent hover:underline" onClick={() => set([...CAT_BEHAVIOURS])}>All</button>
            <span className="text-faint">·</span>
            <span className="text-faint">each has the same chance; a click always makes it run</span>
          </div>
          {can.map((b) => (
            <label key={b} role="option" aria-selected={on.has(b)} className="flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1 text-[13px] hover:bg-panel2">
              <input type="checkbox" checked={on.has(b)} onChange={() => toggle(b)} className="accent-[var(--color-accent)]" />
              <span className="grid h-[30px] w-[46px] shrink-0 place-items-center text-text" aria-hidden>
                {style === "pixel" ? <PixelStill b={b as PixelBehaviour} fur={cat.fur ?? "ginger-tabby"} scale={0.42} /> : thumbs && <CatFigure d={thumbs[b]} id={`cat-b-${b}`} scale={0.42} color="currentColor" className="max-h-[30px] w-auto" />}
              </span>
              <span>{nameOf(style, b)}{NOTE[style][b] && <span className="block text-[11.5px] text-faint">{NOTE[style][b]}</span>}</span>
            </label>
          ))}
        </div>
      )}
    </div>
  );
}
