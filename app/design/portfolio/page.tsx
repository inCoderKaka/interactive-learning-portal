"use client";
// The layout gallery (req6 §4.3): the same sample portfolio in every layout you can pick, light and dark, side by side.
// Open any one full size.
import { useState } from "react";
import { Maximize2, X } from "lucide-react";
import { PortfolioView } from "@/components/portfolio/View";
import { useChoices } from "@/lib/looks";
import { SAMPLE } from "@/lib/portfolio/sample";
import { DEFAULT_ACCENT, type Layout, type Typography } from "@/lib/portfolio/model";
import { PageHead, cn } from "@/components/ui";

const TYPES: Typography[] = ["default", "editorial", "terminal", "poster", "airy"];

export default function PortfolioGallery() {
  const [full, setFull] = useState<{ layout: Layout; mode: "light" | "dark" } | null>(null);
  const [accent, setAccent] = useState(DEFAULT_ACCENT);
  const [type, setType] = useState<Typography>("default");
  const designs = useChoices("portfolio-design") as { id: Layout; name: string; hint?: string }[], colours = useChoices("portfolio-palette");
  const content = { ...SAMPLE, theme: { ...SAMPLE.theme, accent, typography: type } };
  return (
    <div className="mx-auto max-w-[1400px]">
      <PageHead title="Portfolio layouts" sub="The same sample portfolio in each layout, light and dark. Scroll inside a preview, or open it full size." />
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13px]">
        <span className="flex items-center gap-2 text-mute">Accent {colours.map(({ name, swatch: [a] = [""] }) => <button key={a} aria-label={name} title={name} aria-pressed={accent === a} onClick={() => setAccent(a)} className={cn("h-5 w-5 rounded-full border-2", accent === a ? "border-text" : "border-transparent")} style={{ background: a }} />)}</span>
        <span className="flex items-center gap-1.5 text-mute">Type {TYPES.map((t) => <button key={t} onClick={() => setType(t)} className={cn("rounded-md border px-2 py-0.5 capitalize", type === t ? "border-accent/60 bg-accent/10 text-text" : "border-line hover:text-text")}>{t}</button>)}</span>
      </div>
      <div className="grid gap-12">
        {designs.map((l) => (
          <section key={l.id}>
            <div className="mb-3 flex items-baseline gap-3"><h2 className="display text-xl font-semibold">{l.name}</h2><p className="text-[13px] text-mute">{l.hint}</p></div>
            <div className="grid gap-4 lg:grid-cols-2">
              {(["light", "dark"] as const).map((mode) => (
                <div key={mode} className="group relative overflow-hidden rounded-2xl border border-line">
                  <div className="flex items-center justify-between border-b border-line bg-panel px-3 py-1.5 text-[12px] text-mute"><span className="capitalize">{mode}</span><button onClick={() => setFull({ layout: l.id, mode })} className="inline-flex items-center gap-1 hover:text-text"><Maximize2 size={12} />Full size</button></div>
                  <div className="overflow-y-auto" style={{ zoom: 0.62, height: `${560 / 0.62}px` }}>
                    <PortfolioView content={content} layout={l.id} mode={mode} embedded motion={false} />
                  </div>
                </div>
              ))}
            </div>
          </section>
        ))}
      </div>
      {full && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-black" role="dialog" aria-label={`${full.layout} layout, ${full.mode}`}>
          <button onClick={() => setFull(null)} className="fixed left-4 top-4 z-[110] inline-flex items-center gap-1.5 rounded-full bg-black/70 px-3 py-1.5 text-[13px] text-white backdrop-blur hover:bg-black"><X size={14} />Close</button>
          <PortfolioView content={content} layout={full.layout} mode={full.mode} />
        </div>
      )}
    </div>
  );
}
