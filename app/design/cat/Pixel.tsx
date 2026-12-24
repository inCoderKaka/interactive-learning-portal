"use client";
// The pixel cat on its own bench: every move on a button, its own schedule, slow motion, furs, sizes, light and dark.
import { useEffect, useRef, useState } from "react";
import { PIXEL_LABEL, PixelStage, type PixelHandle } from "@/components/cat/PixelStage";
import { PIXEL_SIZE } from "@/components/cat/PortfolioCat";
import { cn } from "@/components/ui";
import type { PixelMove } from "@/lib/cat/pixel/brain";
import { FUR, FURS, PIXEL_BEHAVIOURS, type Fur } from "@/lib/cat/pixel/kinds";

const MOVES: PixelMove[] = ["pet", ...PIXEL_BEHAVIOURS, "run", "stretch", "hop", "stand"];

export function PixelLab() {
  const stage = useRef<PixelHandle>(null), box = useRef<HTMLDivElement>(null), ms = useRef<number[]>([]);
  const [w, setW] = useState(0), [cost, setCost] = useState(0);
  const [dark, setDark] = useState(false), [fur, setFur] = useState<Fur>("ginger-tabby"), [size, setSize] = useState<keyof typeof PIXEL_SIZE>("m");
  const [auto, setAuto] = useState(true), [slow, setSlow] = useState(false), [reduced, setReduced] = useState(false), [now, setNow] = useState<PixelMove>("stand");
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    if (box.current) ro.observe(box.current);
    const id = setInterval(() => { const a = ms.current; if (a.length) setCost(a.reduce((x, y) => x + y, 0) / a.length); ms.current = []; }, 1000);
    return () => { ro.disconnect(); clearInterval(id); };
  }, []);
  const btn = (on: boolean) => cn("rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");
  const tick = (label: string, on: boolean, set: (v: boolean) => void) => <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={on} onChange={(e) => set(e.target.checked)} className="accent-[var(--color-accent)]" />{label}</label>;
  return (
    <section className="mb-14" id="pixel">
      <h2 className="display mb-3 text-2xl font-semibold">Pixel art</h2>
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        <span className="flex items-center gap-1.5 text-mute">Page <button className={btn(!dark)} onClick={() => setDark(false)}>Light</button><button className={btn(dark)} onClick={() => setDark(true)}>Dark</button></span>
        <span className="flex flex-wrap items-center gap-1.5 text-mute">Fur {FURS.map((k) => <button key={k} className={btn(fur === k)} onClick={() => setFur(k)}>{FUR[k].name}</button>)}</span>
        <span className="flex items-center gap-1.5 text-mute">Size {(["s", "m", "l"] as const).map((k) => <button key={k} className={btn(size === k)} onClick={() => setSize(k)}>{k === "s" ? "Small" : k === "m" ? "Medium" : "Large"}</button>)}</span>
        {tick("Auto (equal chances)", auto, setAuto)}{tick("Slow motion (¼ speed)", slow, setSlow)}{tick("Reduced motion", reduced, setReduced)}
      </div>
      <div ref={box} className="overflow-hidden rounded-2xl border border-line" style={{ background: dark ? "#0d0d10" : "#fbfaf7", color: dark ? "#ececef" : "#1c1c1f" }}>
        {w > 0 && <PixelStage ref={stage} fur={fur} width={w} size={PIXEL_SIZE[size]} height={260} behaviours={PIXEL_BEHAVIOURS} auto={auto} slow={slow} reduced={reduced} dark={dark} onBehaviour={setNow} onFrameMs={(x) => ms.current.push(x)} />}
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-[12px] text-mute">
        <span>Now: <span className="font-semibold text-text">{PIXEL_LABEL[now]}</span>. Click it to startle it, rub the cursor over it to stroke it, move the cursor near the floor and it hunts it.</span>
        <span>A frame costs {cost.toFixed(2)} ms</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[13px]">{MOVES.map((b) => <button key={b} data-move={b} className={btn(now === b)} onClick={() => stage.current?.play(b)}>{PIXEL_LABEL[b]}</button>)}</div>
    </section>
  );
}
