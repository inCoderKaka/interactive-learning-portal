"use client";
// The cat on a portfolio page (req6 §5.4–5.7): a strip along the bottom of the window that only the cat itself
// catches the mouse in, so it never covers content. It follows the portfolio's theme (on/off, behaviours, coat, colour,
// size, sound), is hidden below 600 px wide, sits still and blinks for visitors who reduce motion, and can be hidden
// for the rest of the visit from its menu.
import { useEffect, useState } from "react";
import { CatStage } from "./CatStage";
import type { Behaviour } from "@/lib/cat/motion";
import { CatSound } from "@/lib/cat/sound";
import { TOON } from "@/lib/cat/toon";
import type { PortfolioContent } from "@/lib/portfolio/model";

/** Pixels per centimetre of cat at each size setting. */
export const CAT_SIZE_PX = { s: 2.2, m: 2.8, l: 3.6 } as const;
const HIDE_KEY = "ascent:cat:hidden";

const media = (q: string) => typeof window !== "undefined" && window.matchMedia(q).matches;

export function PortfolioCat({ cat, dark }: { cat: PortfolioContent["theme"]["cat"]; dark: boolean }) {
  const [width, setWidth] = useState(0);
  const [wide, setWide] = useState(false);
  const [reduced, setReduced] = useState(false);
  const [hidden, setHidden] = useState(true);
  const [sound, setSound] = useState<CatSound | null>(null);
  useEffect(() => {
    const read = () => { setWidth(document.documentElement.clientWidth); setWide(media("(min-width: 600px)")); setReduced(media("(prefers-reduced-motion: reduce)")); };
    read();
    let hid = false;
    try { hid = sessionStorage.getItem(HIDE_KEY) === "1"; } catch { /* private mode */ }
    setHidden(hid);
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    window.addEventListener("resize", read); mq.addEventListener("change", read);
    return () => { window.removeEventListener("resize", read); mq.removeEventListener("change", read); };
  }, []);
  useEffect(() => {
    if (!cat.on) return;
    const s = new CatSound(cat.sound);
    setSound(s);
    return () => { s.dispose(); setSound(null); };
  }, [cat.on, cat.sound]);
  if (!cat.on || hidden || !wide || !width) return null;
  // the stage shows 46 motion units of height; a motion unit is TOON.k cm of cat
  const height = Math.round((46 * CAT_SIZE_PX[cat.size]) / TOON.k);
  const hide = () => { try { sessionStorage.setItem(HIDE_KEY, "1"); } catch { /* private mode */ } setHidden(true); };
  return (
    <div aria-label="A cat" role="region" style={{ position: "fixed", left: 0, right: 0, bottom: 0, height, zIndex: 40, pointerEvents: "none", color: cat.color ?? "var(--fg)" }}>
      <CatStage coat={cat.coat ?? "none"} color="currentColor" paper="var(--bg)" dark={dark} width={width} height={height}
        behaviours={cat.behaviours as Behaviour[]} reduced={reduced} sound={sound} onHide={hide} ground={false} />
    </div>
  );
}
