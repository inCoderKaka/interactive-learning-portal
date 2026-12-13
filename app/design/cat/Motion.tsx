"use client";
// The motion review (req6 §5.8 steps 2 and 3): the line-art cat live, every behaviour on a button, the equal-chance
// scheduler, slow motion, light and dark, coats, the right-click menu, and the sounds with a play button each.
import { useEffect, useRef, useState } from "react";
import { BEHAVIOUR_LABEL, CatStage, type StageHandle } from "@/components/cat/CatStage";
import { CAT_COATS, COAT, type CatCoat } from "@/lib/cat/coat";
import { BEHAVIOURS, DURATION, type Behaviour } from "@/lib/cat/motion";
import { CatSound } from "@/lib/cat/sound";
import { CAT_SIZE_PX } from "@/components/cat/PortfolioCat";
import { cn } from "@/components/ui";

const secs = (d: number | [number, number]) => (Array.isArray(d) ? `${d[0] / 1000}–${d[1] / 1000} s` : `${d / 1000} s`);
const LABEL: Partial<Record<Behaviour, string>> = { sleep: "Sleep → stretch", run: "Run (as on click)", swat: "Swat → meow" };
const CLIPS = [
  ...[1, 2, 3, 4, 5].map((i) => ({ file: `meow-${i}`, name: `Meow ${i}` })),
  ...[1, 2, 3].map((i) => ({ file: `purr-${i}`, name: `Purr ${i} (loops while the cursor stays)` })),
];

export function MotionLab() {
  const stage = useRef<StageHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [coat, setCoat] = useState<CatCoat>("none");
  const [auto, setAuto] = useState(true);
  const [slow, setSlow] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [size, setSize] = useState<keyof typeof CAT_SIZE_PX>("m");
  const [now, setNow] = useState<Behaviour>("stand");
  const [sound, setSound] = useState<CatSound | null>(null);
  useEffect(() => { const s = new CatSound(true); setSound(s); return () => s.dispose(); }, []);
  const ms = useRef<number[]>([]);
  const [cost, setCost] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    if (box.current) ro.observe(box.current);
    const id = setInterval(() => { const a = ms.current; if (a.length) setCost(a.reduce((x, y) => x + y, 0) / a.length); ms.current = []; }, 1000);
    return () => { ro.disconnect(); clearInterval(id); };
  }, []);
  const bg = mode === "light" ? "#faf9f6" : "#151513", ink = mode === "light" ? "#2a2522" : "#ecebe8";
  const btn = (on: boolean) => cn("rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");
  return (
    <section className="mb-14">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        <span className="flex items-center gap-1.5 text-mute">Page <button className={btn(mode === "light")} onClick={() => setMode("light")}>Light</button><button className={btn(mode === "dark")} onClick={() => setMode("dark")}>Dark</button></span>
        <span className="flex flex-wrap items-center gap-1.5 text-mute">Coat {CAT_COATS.map((k) => <button key={k} className={btn(coat === k)} onClick={() => setCoat(k)}>{k === "none" ? "Line only" : COAT[k].name}</button>)}</span>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[var(--color-accent)]" />Auto (equal-chance schedule)</label>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} className="accent-[var(--color-accent)]" />Slow motion (¼ speed)</label>
        <span className="flex items-center gap-1.5 text-mute">Size {(["s", "m", "l"] as const).map((k) => <button key={k} className={btn(size === k)} onClick={() => setSize(k)}>{k === "s" ? "Small" : k === "m" ? "Medium" : "Large"}</button>)}</span>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={reduced} onChange={(e) => setReduced(e.target.checked)} className="accent-[var(--color-accent)]" />Reduced motion</label>
      </div>
      <div ref={box} className="rounded-2xl border border-line" style={{ background: bg }}>
        <CatStage ref={stage} key={`${mode}-${coat}`} coat={coat} color={ink} paper={bg} dark={mode === "dark"} width={w} height={Math.round(54 * CAT_SIZE_PX[size])} behaviours={BEHAVIOURS} auto={auto} slow={slow} reduced={reduced}
          sound={sound} onBehaviour={setNow} onFrameMs={(x) => ms.current.push(x)} />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-[12px] text-mute">
        <span>Now: <span className="font-semibold text-text">{LABEL[now] ?? BEHAVIOUR_LABEL[now]}</span>. Click the cat to make it run; right-click it (or Tab to it and press Shift+F10) for the menu; bring the cursor close and it swats, then purrs until you move away.</span>
        <span>Drawing a frame: {cost.toFixed(1)} ms, off the page&apos;s main thread</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[13px]">
        {([...BEHAVIOURS, "stretch", "run", "swat"] as Behaviour[]).map((b) => (
          <button key={b} className={btn(now === b)} onClick={() => stage.current?.play(b)} title={secs(DURATION[b])}>{LABEL[b] ?? BEHAVIOUR_LABEL[b]} <span className="text-faint">{secs(DURATION[b])}</span></button>
        ))}
      </div>
      <h3 className="display mb-1 mt-8 text-lg font-semibold">Sounds</h3>
      <p className="mb-3 max-w-2xl text-[13px] text-mute">Your recordings, trimmed and levelled to the same loudness (the originals are kept in <code>assets/cat-sounds</code>). A meow plays when the cat runs and after the swats, never the same one twice running; a purr loops while the cursor stays.</p>
      <div className="flex flex-wrap gap-2 text-[13px]">
        {CLIPS.map((c) => <figure key={c.file} className="rounded-lg border border-line px-3 py-2"><figcaption className="mb-1 text-mute">{c.name}</figcaption><audio controls preload="none" src={`/sounds/cat/${c.file}.mp3`} className="h-8" /></figure>)}
      </div>
    </section>
  );
}
