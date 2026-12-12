"use client";
import { useState } from "react";
import { CatFigure } from "@/components/cat/CatFigure";
import type { Drawing } from "@/lib/cat/rig";
import { PageHead, cn } from "@/components/ui";

interface P { id: string; name: string; note: string; group: string; d: Drawing; smooth: Drawing; rig: { g: [number, number][]; r?: number[] }[] }

const COLOURS = [
  { name: "Text colour", light: "#1c1b19", dark: "#ecebe8" },
  { name: "Warm grey", light: "#6f6a62", dark: "#b7b1a7" },
  { name: "Ink blue", light: "#2f4a8a", dark: "#9db4ec" },
  { name: "Terracotta", light: "#a4502e", dark: "#e39a77" },
];
// coat fills for the preview: a soft tone inside the line (the line colour stays separate)
const COATS = [
  { name: "No coat (line only)", light: "", dark: "" },
  { name: "Cream", light: "#efe3cc", dark: "#5a5043" },
  { name: "Ginger", light: "#ecb27a", dark: "#8a5a32" },
  { name: "Silver grey", light: "#d5d7da", dark: "#4b4e53" },
  { name: "Black", light: "#3b3936", dark: "#2a2927" },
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
  const [coat, setCoat] = useState(0);
  const [fur, setFur] = useState(true);
  const groups = [...new Set(poses.map((p) => p.group))];
  const c = COLOURS[colour];
  const k = COATS[coat];
  const modes = view === "both" ? (["light", "dark"] as const) : ([view] as const);
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHead eyebrow="Design review · step 1 of 3" title="The cat: still poses"
        sub="One rig draws every pose: a skeleton with real joints, a body of soft shapes blended together, and one variable-width line traced around it, with tapered tufts of fur. No circles, no images. Approve these drawings and motion work starts; sound comes after that." />

      <div className="mb-8 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px]">
        <span className="flex items-center gap-1.5 text-mute">Show {(["both", "light", "dark"] as const).map((v) => <button key={v} onClick={() => setView(v)} className={cn("rounded-md border px-2 py-0.5", view === v ? "border-accent/60 bg-accent/10 text-text" : "border-line hover:text-text")}>{v === "both" ? "Light and dark" : v === "light" ? "Light" : "Dark"}</button>)}</span>
        <span className="flex items-center gap-2 text-mute">Cat colour {COLOURS.map((k, i) => <button key={k.name} aria-label={k.name} title={k.name} onClick={() => setColour(i)} className={cn("h-5 w-5 rounded-full border-2", colour === i ? "border-text" : "border-transparent")} style={{ background: `linear-gradient(135deg, ${k.light} 50%, ${k.dark} 50%)` }} />)}</span>
        <span className="flex items-center gap-2 text-mute">Coat {COATS.map((k, i) => <button key={k.name} aria-label={k.name} title={k.name} onClick={() => setCoat(i)} className={cn("h-5 w-5 rounded-full border-2", coat === i ? "border-text" : "border-line")} style={{ background: i ? `linear-gradient(135deg, ${k.light} 50%, ${k.dark} 50%)` : "transparent" }} />)}</span>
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
                  <CatFigure d={fur ? small.fur : small.smooth} id={`real-${m}-${s.id}`} scale={s.px} color={c[m]} coat={k[m] || undefined} />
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
                      <CatFigure d={fur ? p.d : p.smooth} id={`${p.id}-${m}`} scale={modes.length === 2 ? BIG * 0.62 : BIG} color={c[m]} coat={k[m] || undefined} rig={rig ? p.rig : undefined} ground className="max-w-full h-auto" />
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
