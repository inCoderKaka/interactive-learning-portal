"use client";
// The cat on a portfolio page (req6 §5.4–5.7): a strip along the bottom of the window that only the cat itself
// catches the mouse in, so it never covers content. It follows the portfolio's theme (on/off, behaviours, coat, colour,
// size, sound), is hidden below 600 px wide, sits still and blinks for visitors who reduce motion, and can be hidden
// for the rest of the visit from its menu.
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { CatSound } from "@/lib/cat/sound";
import { pageWorld } from "./places";
import { catDoes, type PortfolioContent } from "@/lib/portfolio/model";

/** Pixels per centimetre of cat at each size setting. */
export const CAT_SIZE_PX = { s: 1.3, m: 1.65, l: 2.1 } as const; // smaller since 2026-12-13 ("make the whole cat smaller")
/** CSS pixels per art pixel of the pixel cat, which sits about 65 art pixels tall. */
export const PIXEL_SIZE = { s: 1, m: 1.5, l: 2 } as const;
// only the cat this page uses is downloaded, after the page itself
const CatStage = dynamic(() => import("./CatStage").then((m) => m.CatStage), { ssr: false });
const PixelStage = dynamic(() => import("./PixelStage").then((m) => m.PixelStage), { ssr: false });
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
  const pixel = cat.style !== "line";
  const does = useMemo(() => catDoes("pixel", cat.behaviours), [cat.behaviours]);
  if (!cat.on || hidden || !wide || !width) return null;
  // the stage shows 54 cm of height
  const height = pixel ? 0 : Math.round(54 * CAT_SIZE_PX[cat.size]);
  const hide = () => { try { sessionStorage.setItem(HIDE_KEY, "1"); } catch { /* private mode */ } setHidden(true); };
  return (
    <div aria-label="A cat" role="region" style={{ position: "fixed", left: 0, right: 0, bottom: 0, height, zIndex: 40, pointerEvents: "none", color: pixel ? "var(--fg)" : cat.color ?? "var(--fg)" }}>
      {pixel ? <PixelStage fur={cat.fur} width={width} size={PIXEL_SIZE[cat.size]} height={0} behaviours={does} dark={dark} reduced={reduced} sound={sound} world={cat.climb === false ? null : pageWorld} onHide={hide} enter />
        : <CatStage key={cat.coat ?? "none"} coat={cat.coat ?? "none"} color="currentColor" paper="var(--bg)" dark={dark} width={width} height={height}
        behaviours={catDoes("line", cat.behaviours)} reduced={reduced} sound={sound} onHide={hide} ground={false} />}
    </div>
  );
}
