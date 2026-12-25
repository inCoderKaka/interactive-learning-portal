"use client";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Pause, Play, RotateCcw } from "lucide-react";
import { ALGOS } from "./algos";
import { Bars, Code, Graph, graphBox, Grid, Hold, Hops, Key, Rows, skin, Spans } from "./parts";
import { cn } from "../ui";
import { sleep, useReadable } from "@/lib/reader/registry";

export default function Player({ id }: { id: string }) {
  const algo = ALGOS[id];
  const steps = useMemo(() => algo?.steps() ?? [], [algo]);
  const box = useMemo(() => graphBox(steps), [steps]);
  const [i, setI] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  // predict mode: at a step that carries a question, moving on waits for the learner's guess
  const hasAsk = steps.some((s) => s.ask);
  const [predict, setPredict] = useState(true);
  const [guess, setGuess] = useState<Record<number, number>>({});
  const gate = (k: number) => predict && !!steps[k]?.ask && guess[k] === undefined;
  const next = () => setI((x) => (gate(x) ? x : Math.min(steps.length - 1, x + 1)));

  useEffect(() => { setI(0); setPlaying(false); setGuess({}); }, [id]);
  useEffect(() => {
    if (!playing) return;
    if (i >= steps.length - 1 || gate(i)) { setPlaying(false); return; }
    const t = setTimeout(() => setI((x) => x + 1), 1700 / speed);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [playing, i, steps.length, speed, predict, guess]);

  // the reader steps through the animation, reading each step's caption
  const readRef = useReadable<HTMLElement>((ctx) => {
    if (!algo) return [];
    const intro = { say: `Let's run the visualiser: ${algo.title}. ${algo.about}`, focus: () => document.querySelector(`[data-viz="${id}"]`), act: () => { setPlaying(false); setI(0); } };
    if (!ctx.interact) return [intro, { say: "Step through it yourself with the arrows when you're ready." }];
    const max = Math.min(steps.length, 14);
    return [
      intro,
      ...steps.slice(0, max).map((s, k) => ({ say: s.note, act: () => setI(k), settle: 260, focus: () => document.querySelector(`[data-viz="${id}"]`), pause: 350 })),
      ...(steps.length > max ? [{ say: `And so on for ${steps.length - max} more steps; the slider lets you scrub through them.`, act: async () => { setI(steps.length - 1); await sleep(10); } }] : []),
    ];
  });

  if (!algo) return null;
  const st = steps[i];
  // containers stand beside the caption, unless they are the whole picture
  const alone = !(st.bars || st.spans || st.hops || st.graph || st.grid || st.rows);
  const holds = st.hold && <div className={cn("flex flex-wrap items-end gap-x-6 gap-y-3", alone && "min-h-[190px] justify-center")}>{st.hold.map((h) => <Hold key={h.name} h={h} lone={st.hold!.filter((x) => x.kind === "stack").length === 1} />)}</div>;
  return (
    <section ref={readRef} data-read-block data-viz={id} className="card overflow-hidden" aria-label={`Visualiser: ${algo.title}`}
      onKeyDown={(e) => { if (e.key === "ArrowRight") next(); if (e.key === "ArrowLeft") setI((x) => Math.max(0, x - 1)); if (e.key === " ") { e.preventDefault(); setPlaying((p) => !p); } }} tabIndex={0}>
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
        <div className="min-w-0">
          <div className="eyebrow">See it run</div>
          <div className="display text-[17px] font-semibold">{algo.title}</div>
        </div>
        <div className="flex items-center gap-1.5">
          <button aria-label="Restart" onClick={() => { setI(0); setPlaying(false); }} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-text/5 hover:text-text"><RotateCcw size={15} /></button>
          <button aria-label="Previous step" onClick={() => setI((x) => Math.max(0, x - 1))} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-text/5 hover:text-text"><ChevronLeft size={17} /></button>
          <button aria-label={playing ? "Pause" : "Play"} onClick={() => { if (i >= steps.length - 1) setI(0); setPlaying((p) => !p); }} className="grid h-9 w-9 place-items-center rounded-xl bg-fill text-onfill">{playing ? <Pause size={16} /> : <Play size={16} />}</button>
          <button aria-label="Next step" onClick={next} className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-text/5 hover:text-text"><ChevronRight size={17} /></button>
          <button aria-label="Playback speed" onClick={() => setSpeed((s) => (s === 1 ? 2 : s === 2 ? 0.5 : 1))} className="num h-8 rounded-lg px-2 text-[12px] font-semibold text-mute hover:bg-text/5 hover:text-text">{speed}×</button>
          {hasAsk && <button aria-pressed={predict} onClick={() => setPredict((p) => !p)} title="Predict mode: guess what happens next before the animation shows it" className={cn("h-8 rounded-lg border px-2 text-[11.5px] font-semibold", predict ? "border-accent/50 text-accent" : "border-line text-faint hover:text-mute")}>Predict</button>}
        </div>
      </div>
      <div className="@container">
      <div className="space-y-2 px-5 pt-3">
        <p className="text-[13.5px] leading-relaxed text-mute">{algo.about}</p>
        {algo.key && <Key items={algo.key} />}
      </div>
      <div className="px-5 pb-5 pt-3">
        <div className="flex h-9 items-center justify-center" aria-hidden={!st.tag}>
          <AnimatePresence mode="wait" initial={false}>
            {st.tag && <motion.span key={st.tag[0]} initial={{ opacity: 0, y: 5 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="rounded-full border px-3 py-1 text-[13px] font-semibold" style={{ background: skin(st.tag[1]).bg, borderColor: skin(st.tag[1]).bd, color: skin(st.tag[1]).fg }}>{st.tag[0]}</motion.span>}
          </AnimatePresence>
        </div>
        <div className="mt-2 space-y-4">
          {st.bars && <Bars b={st.bars} />}
          {st.spans && <Spans p={st.spans} />}
          {st.hops && <Hops p={st.hops} />}
          {st.graph && <Graph {...st.graph} box={box} />}
          {st.grid && <Grid g={st.grid} />}
          {st.rows && <Rows rows={st.rows} />}
          {alone && holds}
        </div>
      </div>
      <div className="border-t border-line bg-bg/40 px-5 py-4">
        <div className={cn("grid gap-4", algo.code && "@2xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]")}>
          <div className="min-w-0 space-y-3">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p key={i} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.16 }} className="min-h-[72px] text-[14.5px] leading-relaxed" aria-live="polite">{st.note}</motion.p>
            </AnimatePresence>
            {!alone && holds}
            {st.vars && (
              <div className="flex flex-wrap gap-1.5">
                {Object.entries(st.vars).map(([k, v]) => (
                  <div key={k} className="rounded-lg border border-line bg-bg px-2.5 py-1 text-[12.5px]"><span className="text-faint">{k} </span><span className="font-mono font-semibold text-text">{String(v)}</span></div>
                ))}
              </div>
            )}
          </div>
          {algo.code && <Code code={algo.code} at={st.at} />}
        </div>
        {predict && st.ask && (
          <div className="mt-3 rounded-xl border border-accent/30 bg-accent/[0.05] p-3.5">
            <div className="text-[13px] font-semibold text-accent">Predict: {st.ask.q}</div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {st.ask.options.map((o, k) => {
                const g = guess[i];
                const state = g === undefined ? "idle" : k === st.ask!.answer ? "right" : k === g ? "wrong" : "off";
                return <button key={k} disabled={g !== undefined} onClick={() => setGuess((m) => ({ ...m, [i]: k }))} className={cn("rounded-lg border px-2.5 py-1 text-[12.5px] transition", state === "idle" && "border-line hover:border-accent/50", state === "right" && "border-ok/60 bg-ok/10 text-ok", state === "wrong" && "border-bad/60 bg-bad/10 text-bad", state === "off" && "border-line opacity-40")}>{o}</button>;
              })}
            </div>
            {guess[i] !== undefined && <p className="mt-2 text-[12.5px] text-mute">{guess[i] === st.ask.answer ? "Right. " : "Not quite. "}{st.ask.why ?? "Step forward to see it happen."}</p>}
          </div>
        )}
        <div className="mt-3 flex items-center gap-3">
          <input type="range" min={0} max={steps.length - 1} value={i} onChange={(e) => { setI(+e.target.value); setPlaying(false); }} className="w-full" aria-label="Step" />
          <span className="num shrink-0 text-[12px] text-faint">{i + 1} / {steps.length}</span>
        </div>
      </div>
      </div>
    </section>
  );
}
