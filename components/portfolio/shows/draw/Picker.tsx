"use client";
// Choosing how the drawings look. Every choice is shown on the owner's own drawing, small, in the portfolio's colours. Only
// the looks the admins offer are here, plus the one in use (lib/looks). A kind of drawing with one look to pick isn't asked about.
import { useMemo, type CSSProperties } from "react";
import { cn } from "@/components/ui";
import { useChoices } from "@/lib/looks";
import type { Kind } from "@/lib/looks/catalogue";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { parse } from "@/lib/portfolio/shows/mermaid";
import { DRAWING_NAME, DRAWINGS, kindOf, unfit, type DrawingKind, type DrawingLook, type Looks } from "@/lib/portfolio/shows/drawings";
import { drawingsIn, eachItem, type Page } from "@/lib/portfolio/shows/model";
import { DRAWING_SAMPLE } from "@/lib/portfolio/shows/sample";
import { Diagram } from "../Diagram";
import { useWidth } from "./walk";
import "../../portfolio.css";
import "../shows.css";

const W = 640, H = 400;
/** A drawing in one look, as a still picture. Needs a .pf around it for its colours. */
export function Thumb({ code, look }: { code: string; look: DrawingLook }) {
  const [box, w] = useWidth<HTMLSpanElement>(); return <span className="dw-thumb" ref={box} inert aria-hidden><span className="dw-thumb-in" style={{ width: W, height: H, transform: `scale(${(w || 160) / W})` }}><Diagram code={code} look={look} bare /></span></span>;
}
/** the colours and type of a portfolio around something small */
export const Colours = ({ theme, dark, children, className }: { theme: Pick<PortfolioContent["theme"], "accent" | "typography">; dark: boolean; children: React.ReactNode; className?: string }) => <span className={cn("pf pf-embedded block", className)} data-mode={dark ? "dark" : "light"} data-type={theme.typography} data-motion="off" style={{ "--accent": theme.accent, minHeight: 0, background: "none" } as CSSProperties}>{children}</span>;
/** the made-up drawing of a kind, for the admin page */
export const DrawingSample = ({ kind, look, dark }: { kind: DrawingKind; look: string; dark: boolean }) => <Colours theme={{ accent: "#3d63dd", typography: "default" }} dark={dark} className="w-52 shrink-0"><Thumb code={DRAWING_SAMPLE[kind]} look={look as DrawingLook} /></Colours>;

function Kinds({ kind, code, value, theme, dark, onPick }: { kind: DrawingKind; code: string; value: DrawingLook; theme: PortfolioContent["theme"]; dark: boolean; onPick: (l: DrawingLook) => void }) {
  const list = useChoices(`drawing-${kind}` as Kind, value) as { id: DrawingLook; name: string; hint?: string; on: boolean }[], d = useMemo(() => parse(code), [code]), why = d && unfit(d, value); if (list.length < 2) return null;
  return <fieldset className="grid min-w-0 gap-1.5"><legend className="mb-1.5 text-[13px] text-mute">{DRAWING_NAME[kind]}</legend>
    <div className="grid grid-cols-2 gap-2">{list.map((l) => <button key={l.id} type="button" title={l.hint} aria-pressed={l.id === value} onClick={() => onPick(l.id)} className={cn("min-w-0 overflow-hidden rounded-lg border text-left transition active:scale-[.985]", l.id === value ? "border-accent ring-1 ring-accent" : "border-line hover:border-accent/50")}><Colours theme={theme} dark={dark}><Thumb code={code} look={l.id} /></Colours><span className="flex items-baseline justify-between gap-2 border-t border-line px-2.5 py-1.5 text-[13px] font-medium">{l.name}{!l.on && <span className="text-[11.5px] font-normal text-mute">Only you</span>}</span></button>)}</div>
    {why && <p className="text-[12.5px] text-mute">The first of these drawings is shown as {list.find((l) => l.id === "plain")?.name ?? "the plain one"} instead: {why}.</p>}
  </fieldset>;
}
const firstOf = (codes: string[]) => { const out: Partial<Record<DrawingKind, string>> = {}; for (const c of codes) { const d = parse(c); if (d) out[kindOf(d)] ??= c; } return out; };
/** looks: what is chosen now. pages: where the drawings to choose for are */
export function LookPicker({ c, pages, looks, dark, onPick }: { c: PortfolioContent; pages: Page[]; looks: Looks; dark: boolean; onPick: (kind: DrawingKind, look: DrawingLook) => void }) {
  const by = useMemo(() => firstOf(drawingsIn(pages)), [pages]); return <>{DRAWINGS.map((k) => by[k] && <Kinds key={k} kind={k} code={by[k]} value={looks[k] ?? "plain"} theme={c.theme} dark={dark} onPick={(l) => onPick(k, l)} />)}</>;
}
/** is there anything to choose, for these pages? */
export function useCanPick(pages: Page[], looks: Looks) {
  const a = useChoices("drawing-system", looks.system ?? "plain").length, b = useChoices("drawing-calls", looks.calls ?? "plain").length, s = useChoices("drawing-states", looks.states ?? "plain").length, t = useChoices("drawing-data", looks.data ?? "plain").length, by = useMemo(() => firstOf(drawingsIn(pages)), [pages]);
  return !!((by.system && a > 1) || (by.calls && b > 1) || (by.states && s > 1) || (by.data && t > 1));
}
/** every page with drawings in a portfolio */
export const pagesOf = (c: PortfolioContent): Page[] => { const out: Page[] = []; eachItem(c, (it) => { for (const s of it.shows ?? []) if (s.kind === "design" || s.kind === "ai") out.push(...s.pages); }); return out; };
/** One look for a kind of drawing in the whole portfolio. Previews that had their own for it follow again. */
export function pickEverywhere(c: PortfolioContent, looks: Looks): PortfolioContent {
  const out = structuredClone(c); out.theme = { ...out.theme, drawings: { ...out.theme.drawings, ...looks } };
  eachItem(out, (it) => { for (const s of it.shows ?? []) if ((s.kind === "design" || s.kind === "ai") && s.looks) { for (const k of DRAWINGS) if (looks[k]) delete s.looks[k]; if (!Object.keys(s.looks).length) delete s.looks; } }); return out;
}
