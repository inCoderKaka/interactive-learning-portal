"use client";
// The motion review (req6 §5.8 step 2): the cartoon cat live, every behaviour on a button, the equal-chance scheduler,
// slow motion, light and dark, coats, and the measured cost of a frame.
import { useEffect, useRef, useState } from "react";
import { CatStage, type StageHandle } from "@/components/cat/CatStage";
import { CAT_COATS, COAT, coatInk, type CatCoat } from "@/lib/cat/coat";
import { BEHAVIOURS, DURATION, type Behaviour } from "@/lib/cat/motion";
import { cn } from "@/components/ui";

const LABEL: Record<string, string> = {
  walk: "Walk", sit: "Sit", loaf: "Loaf", look: "Look around", groom: "Groom", sniff: "Smell the ground", swish: "Tail swish", "chase-tail": "Chase its tail",
  pounce: "Pounce", scratch: "Scratch", knead: "Knead", yawn: "Yawn", sleep: "Sleep → stretch", run: "Run (as on click)", swat: "Swat → meow", stand: "Stand", stretch: "Waking stretch",
};
const secs = (d: number | [number, number]) => (Array.isArray(d) ? `${d[0] / 1000}–${d[1] / 1000} s` : `${d / 1000} s`);

export function MotionLab() {
  const stage = useRef<StageHandle>(null);
  const box = useRef<HTMLDivElement>(null);
  const [w, setW] = useState(900);
  const [mode, setMode] = useState<"light" | "dark">("light");
  const [coat, setCoat] = useState<CatCoat>("none");
  const [auto, setAuto] = useState(true);
  const [slow, setSlow] = useState(false);
  const [now, setNow] = useState<Behaviour>("stand");
  const ms = useRef<number[]>([]);
  const [cost, setCost] = useState(0);
  useEffect(() => {
    const ro = new ResizeObserver(([e]) => setW(Math.floor(e.contentRect.width)));
    if (box.current) ro.observe(box.current);
    const id = setInterval(() => { const a = ms.current; if (a.length) setCost(a.reduce((x, y) => x + y, 0) / a.length); ms.current = []; }, 1000);
    return () => { ro.disconnect(); clearInterval(id); };
  }, []);
  const bg = mode === "light" ? "#faf9f6" : "#151513", ink = coatInk(coat)?.line ?? (mode === "light" ? "#2a2522" : "#ecebe8"); // with a coat there's no outline; face lines are the coat's
  const btn = (on: boolean) => cn("rounded-md border px-2 py-0.5", on ? "border-accent/60 bg-accent/10 text-text" : "border-line text-mute hover:text-text");
  return (
    <section className="mb-14">
      <div className="mb-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px]">
        <span className="flex items-center gap-1.5 text-mute">Page <button className={btn(mode === "light")} onClick={() => setMode("light")}>Light</button><button className={btn(mode === "dark")} onClick={() => setMode("dark")}>Dark</button></span>
        <span className="flex flex-wrap items-center gap-1.5 text-mute">Coat {CAT_COATS.map((k) => <button key={k} className={btn(coat === k)} onClick={() => setCoat(k)}>{k === "none" ? "Plain" : COAT[k].name}</button>)}</span>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={auto} onChange={(e) => setAuto(e.target.checked)} className="accent-[var(--color-accent)]" />Auto (equal-chance schedule)</label>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={slow} onChange={(e) => setSlow(e.target.checked)} className="accent-[var(--color-accent)]" />Slow motion (¼ speed)</label>
      </div>
      <div ref={box} className="overflow-hidden rounded-2xl border border-line" style={{ background: bg }}>
        <CatStage ref={stage} key={`${mode}-${coat}`} coat={coat} ink={ink} outline={coat === "none"} bg={bg} width={w} height={230} behaviours={BEHAVIOURS} auto={auto} slow={slow}
          onBehaviour={setNow} onFrameMs={(x) => ms.current.push(x)} />
      </div>
      <div className="mt-2 flex flex-wrap items-baseline justify-between gap-2 text-[12px] text-mute">
        <span>Now: <span className="font-semibold text-text">{LABEL[now] ?? now}</span>. Click the cat to make it run; bring the cursor close to it and it swats, then sits until you move away.</span>
        <span>Frame cost: {cost.toFixed(2)} ms (a frame at 60 fps has 16.7 ms)</span>
      </div>
      <div className="mt-3 flex flex-wrap gap-1.5 text-[13px]">
        {([...BEHAVIOURS, "stretch", "run", "swat"] as Behaviour[]).map((b) => (
          <button key={b} className={btn(now === b)} onClick={() => stage.current?.play(b)} title={secs(DURATION[b])}>{LABEL[b]} <span className="text-faint">{secs(DURATION[b])}</span></button>
        ))}
      </div>
    </section>
  );
}
