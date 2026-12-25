"use client";
// Every look a drawing can have, full size and working, on a made-up example or on your own drawing. Linked from the
// portfolio editor. Shows the looks this person can choose (lib/looks).
import { useState, type CSSProperties } from "react";
import { useTheme } from "@/lib/look";
import { useChoices } from "@/lib/looks";
import type { Kind } from "@/lib/looks/catalogue";
import { DEFAULT_ACCENT } from "@/lib/portfolio/model";
import { parse } from "@/lib/portfolio/shows/mermaid";
import { DRAWING_NAME, DRAWINGS, kindOf, unfit, type DrawingKind, type DrawingLook } from "@/lib/portfolio/shows/drawings";
import { DRAWING_SAMPLE } from "@/lib/portfolio/shows/sample";
import { Diagram } from "@/components/portfolio/shows/Diagram";
import { PageHead, cn } from "@/components/ui";
import "@/components/portfolio/portfolio.css";
import "@/components/portfolio/shows/shows.css";

const ABOUT: Record<DrawingKind, string> = { system: "The parts of a system and what talks to what.", calls: "One request, message by message. Use it when the order matters.", states: "Something that moves between named states, such as an order. Leave it out when nothing does.", data: "The tables and how they are tied together." };

export default function DrawingGallery() {
  const site = useTheme() === "dark", [flip, setFlip] = useState(false), dark = site !== flip, [kind, setKind] = useState<DrawingKind>("system"), [own, setOwn] = useState(""), [accent, setAccent] = useState(DEFAULT_ACCENT);
  const looks = useChoices(`drawing-${kind}` as Kind) as { id: DrawingLook; name: string; hint?: string }[], colours = useChoices("portfolio-palette"), d = own.trim() ? parse(own.replace(/^\s*```\w*\n|```\s*$/g, "")) : null, code = d && kindOf(d) === kind ? own.replace(/^\s*```\w*\n|```\s*$/g, "") : DRAWING_SAMPLE[kind];
  return (
    <div className="mx-auto max-w-[1080px]">
      <PageHead title="Drawings" sub="How the design pages of a project can look. Every one works here as it does for a visitor." />
      <div className="mb-6 flex flex-wrap items-center gap-x-6 gap-y-3">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kind of drawing">{DRAWINGS.map((k) => <button key={k} aria-pressed={k === kind} onClick={() => setKind(k)} className={cn("rounded-lg border px-3 py-1.5 text-[14px]", k === kind ? "border-accent/60 bg-accent/10 font-medium" : "border-line bg-panel text-mute hover:text-text")}>{DRAWING_NAME[k]}</button>)}</div>
        <span className="flex items-center gap-2 text-[13px] text-mute">Colour {colours.map(({ name, swatch: [a] = [""] }) => <button key={a} aria-label={name} title={name} aria-pressed={accent === a} onClick={() => setAccent(a)} className={cn("h-6 w-6 rounded-full border-2", accent === a ? "border-text" : "border-transparent")} style={{ background: a }} />)}</span>
        <button onClick={() => setFlip(!flip)} className="rounded-lg border border-line bg-panel px-3 py-1.5 text-[13px] text-mute hover:text-text">{dark ? "Show them light" : "Show them dark"}</button>
      </div>
      <p className="mb-5 text-[15px] text-mute">{ABOUT[kind]}</p>
      <div className="grid gap-8">{looks.map((l) => { const why = d && kindOf(d) === kind && unfit(d, l.id); return (
        <section key={l.id} data-look-card={l.id} className="card min-w-0 overflow-hidden !p-0">
          <div className="border-b border-line px-5 py-3.5"><h2 className="text-[17px] font-semibold">{l.name}</h2><p className="text-[14px] text-mute">{l.hint}{why && ` Your drawing is shown plain here: ${why}.`}</p></div>
          <div className="pf pf-embedded" data-mode={dark ? "dark" : "light"} data-type="default" data-motion="off" style={{ "--accent": accent, minHeight: 0, background: "var(--card)" } as CSSProperties}><div className="pv-panel"><div className="pv-body !pb-5"><Diagram key={`${kind}${code}`} code={code} look={l.id} /></div></div></div>
        </section>
      ); })}</div>
      <details className="card mt-8 px-5 py-4"><summary className="cursor-pointer text-[15px] font-medium">Try them on your own drawing</summary>
        <label className="mt-3 grid gap-1.5 text-[13px] text-mute">Paste Mermaid text, such as a drawing from a README<textarea rows={9} spellCheck={false} value={own} onChange={(e) => { setOwn(e.target.value); const x = parse(e.target.value.replace(/^\s*```\w*\n|```\s*$/g, "")); if (x) setKind(kindOf(x)); }} className="w-full rounded-lg border border-line bg-bg px-3 py-2 font-mono text-[13px] leading-relaxed text-text outline-none focus:border-accent/60" /></label>
        {own.trim() && !d && <p role="alert" className="mt-2 text-[13.5px] text-bad">This can&apos;t be drawn yet. Flowcharts, sequence, state and entity diagrams work.</p>}
      </details>
    </div>
  );
}
