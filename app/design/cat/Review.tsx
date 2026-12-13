"use client";
import { useMemo, useState } from "react";
import { MotionLab } from "./Motion";
import { CatFigure } from "@/components/cat/CatFigure";
import { CAT_COATS, COAT, coatInk, coatMarks, type CatCoat } from "@/lib/cat/coat";
import { POSES } from "@/lib/cat/poses";
import { solve } from "@/lib/cat/rig";
import type { Drawing } from "@/lib/cat/rig";
import { PageHead, cn } from "@/components/ui";

interface P { id: string; name: string; note: string; group: string; d: Drawing; smooth: Drawing; rig: { g: [number, number][]; r?: number[] }[] }

const COLOURS = [
  { name: "Text colour", light: "#1c1b19", dark: "#ecebe8" },
  { name: "Warm grey", light: "#6f6a62", dark: "#b7b1a7" },
  { name: "Ink blue", light: "#2f4a8a", dark: "#9db4ec" },
  { name: "Terracotta", light: "#a4502e", dark: "#e39a77" },
];
// portfolio sizes: centimetres → pixels
const SIZES = [{ id: "s", label: "Small", px: 2.2 }, { id: "m", label: "Medium", px: 2.8 }, { id: "l", label: "Large", px: 3.6 }];
const BIG = 7;

function Panel({ mode, children, className }: { mode: "light" | "dark"; children: React.ReactNode; className?: string }) {
  return <div className={cn("grid place-items-center rounded-xl", mode === "light" ? "bg-[#faf9f6]" : "bg-[#151513]", className)}>{children}</div>;
}

export function CatReview({ poses, small }: { poses: P[]; small: { fur: Drawing; smooth: Drawing } }) {
  const [view, setView] = useState<"both" | "light" | "dark">("both");
  const [colour, setColour] = useState(0);
  const [rig, setRig] = useState(false);
  const [coat, setCoat] = useState<CatCoat>("none");
  // markings are cheap (no tracing), so they're placed in the browser for whichever coat is picked
  const marks = useMemo(() => coat === "none" ? null : Object.fromEntries(POSES.map((p) => [p.id, coatMarks(solve(p.pose), coat)])), [coat]);
  // the outline and fur are the coat's colour, made deeper (coatInk) so they show on the coat and on the page
  const paint = (id: string) => marks ? { base: COAT[coat].base, ...coatInk(coat), marks: marks[id] } : undefined;
  const [fur, setFur] = useState(true);
  const groups = [...new Set(poses.map((p) => p.group))];
  const c = COLOURS[colour];
  const modes = view === "both" ? (["light", "dark"] as const) : ([view] as const);
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHead eyebrow="Design review · step 2 of 3" title="The cat"
        sub="The cartoon cat, live. Same skeleton, joints and poses as before, drawn as a few smooth shapes with one outline round the whole cat, so nothing seams or cuts at the joints while it moves. Try each behaviour, click it, bring the cursor near it, and slow it down to check the motion." />
      <MotionLab />
      <h2 className="display mb-1 mt-4 text-2xl font-semibold">Line-art stills (the earlier direction)</h2>
      <p className="mb-6 max-w-2xl text-[13px] text-mute">Kept for comparison. Re-tracing this outline takes about 100 ms a frame, too slow to animate smoothly, which is why the live cat above is drawn the cartoon way.</p>

      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px]">
        <span className="flex items-center gap-1.5 text-mute">Show {(["both", "light", "dark"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cn("rounded-md border px-2 py-0.5", view === v ? "border-accent/60 bg-accent/10 text-text" : "border-line hover:text-text")}>{v === "both" ? "Light and dark" : v === "light" ? "Light" : "Dark"}</button>)}</span>
        {/* the cat's colour only exists for the line-only cat: with a coat, the outline and fur follow the coat */}
        {coat === "none" && <span className="flex items-center gap-2 text-mute">Cat colour {COLOURS.map((k, i) => <button key={k.name} aria-label={k.name} title={k.name} onClick={() => setColour(i)} className={cn("h-5 w-5 rounded-full border-2", colour === i ? "border-text" : "border-transparent")} style={{ background: `linear-gradient(135deg, ${k.light} 50%, ${k.dark} 50%)` }} />)}</span>}
        <span className="flex flex-wrap items-center gap-1.5 text-mute">Coat {CAT_COATS.map((k) => <button key={k} onClick={() => setCoat(k)} className={cn("inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5", coat === k ? "border-accent/60 bg-accent/10 text-text" : "border-line hover:text-text")}>{k !== "none" && <span aria-hidden className="h-3 w-3 rounded-full" style={{ background: `linear-gradient(135deg, ${COAT[k].base} 55%, ${COAT[k].mark} 55%)` }} />}{COAT[k].name}</button>)}</span>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={fur} onChange={(e) => setFur(e.target.checked)} className="accent-[var(--color-accent)]" />Fur</label>
        <label className="flex items-center gap-2 text-mute"><input type="checkbox" checked={rig} onChange={(e) => setRig(e.target.checked)} className="accent-[var(--color-accent)]" />Show the rig (the shapes the line is traced from)</label>
      </div>

      <section className="mb-12">
        <h2 className="display mb-1 text-xl font-semibold">At real size</h2>
        <p className="mb-4 text-[13px] text-mute">How the cat looks on a portfolio page at each size setting. Small sizes use a heavier line.</p>
        <div className="grid gap-4 lg:grid-cols-2">
          {modes.map((m) => (
            <Panel key={m} mode={m} className="flex min-h-[200px] flex-wrap items-end justify-around gap-x-3 gap-y-6 p-5">
              {SIZES.map((s) => (
                <figure key={s.id} className="flex flex-col items-center gap-2">
                  <CatFigure d={fur ? small.fur : small.smooth} id={`real-${m}-${s.id}`} scale={s.px} color={c[m]} coat={paint("stand")} />
                  <figcaption className={cn("text-[11px]", m === "light" ? "text-black/45" : "text-white/45")}>{s.label}</figcaption>
                </figure>
              ))}
            </Panel>
          ))}
        </div>
      </section>

      {groups.map((g) => (
        <section key={g} className="mb-12">
          <h2 className="display mb-4 text-xl font-semibold">{g}</h2>
          <div className="grid items-start gap-6 md:grid-cols-2">
            {poses.filter((p) => p.group === g).map((p) => (
              <figure key={p.id} id={p.id} className="overflow-hidden rounded-2xl border border-line">
                <div className={cn("grid gap-px bg-line", modes.length === 2 && "grid-cols-2")}>
                  {modes.map((m) => (
                    <Panel key={m} mode={m} className="min-h-[260px] rounded-none p-3">
                      <CatFigure d={fur ? p.d : p.smooth} id={`${p.id}-${m}`} scale={modes.length === 2 ? BIG * 0.62 : BIG} color={c[m]} coat={paint(p.id)} rig={rig ? p.rig : undefined} ground className="max-w-full h-auto" />
                    </Panel>
                  ))}
                </div>
                <figcaption className="flex items-baseline gap-3 border-t border-line bg-panel px-4 py-2.5"><span className="font-semibold">{p.name}</span><span className="text-[13px] text-mute">{p.note}</span></figcaption>
              </figure>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
