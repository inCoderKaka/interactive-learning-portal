"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Frame, Slider } from "../ai-kit";
import { CLASSES, SIZES, steps, timeWords } from "@/lib/growth-lab";

export default function Growth() {
  const [k, setK] = useState(3), n = SIZES[k];
  const w = (log: number) => Math.min(100, Math.max(1.5, ((log + 1) / 19) * 100)); // log10 of the steps on a scale from 1 to 10^18
  return (
    <Frame title="How long would it take?" about="A computer does roughly 100 million simple steps a second. Make the input bigger and watch which ways of solving a problem survive." tone="var(--color-dsa)"
      drive={(_, $) => [0, 3, 5].map((x) => ({ say: `With ${SIZES[x].toLocaleString("en")} items: ${CLASSES.map((c) => `${c.say} takes ${timeWords(steps(c.id, SIZES[x]))}`).join(", ")}.`, act: () => setK(x), focus: () => $("[data-bars]") }))}>
      <div className="mx-auto max-w-md"><Slider label="Number of items (n)" min={0} max={SIZES.length - 1} value={k} onChange={setK} fmt={(x) => SIZES[x].toLocaleString("en")} /></div>
      <div data-bars className="relative mt-5 space-y-2.5">
        {CLASSES.map((c) => {
          const s = steps(c.id, n), ok = s <= 8, slow = s > 8 && s <= 9.3;
          const col = ok ? "var(--color-dsa)" : slow ? "var(--color-lld)" : "var(--color-bad)";
          return (
            <div key={c.id} className="grid grid-cols-[92px_1fr] items-center gap-x-3 sm:grid-cols-[92px_1fr_172px]">
              <div className="font-mono text-[13.5px] font-semibold">{c.name}</div>
              <div className="relative h-7 rounded-lg bg-track/60">
                <motion.div className="h-full rounded-lg" initial={false} animate={{ width: `${w(s)}%`, backgroundColor: col }} transition={{ type: "spring", stiffness: 160, damping: 24 }} style={{ opacity: 0.85 }} />
                <div className="absolute inset-y-[-5px] border-l-2 border-dashed border-text/70" style={{ left: `${w(8)}%` }} />
              </div>
              <div className="col-start-2 text-[13px] sm:col-start-3"><b style={{ color: col }}>{timeWords(s)}</b></div>
              <div className="col-start-2 -mt-0.5 text-[12px] text-faint">{c.example}</div>
            </div>
          );
        })}
      </div>
      <p className="mt-4 text-[13px] text-mute">The dashed line is one second. Each step along a bar means ten times more work, or even the shortest bars would vanish. <b className="text-text">In an interview:</b> read the largest n in the task, find it here, and take the slowest approach that still fits left of the line.</p>
    </Frame>
  );
}
