"use client";
// What you see when you apply: the job's box becomes a letter, folds in three, goes into an envelope and flies to
// Applications in the menu, where the count goes up as it lands. Nothing waits for it: the list has already closed the gap
// and every button works meanwhile. With reduced motion the box fades and the count changes.
import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { land, useMenu, type Flight } from "@/lib/career/menu";
import "./discover.css";

const W = 208, H = 132, OUT = "cubic-bezier(.23,1,.32,1)", BOTH = "cubic-bezier(.77,0,.175,1)";
/** the menu's line for Applications: the side menu on a computer, the bar at the bottom on a phone */
const target = () => [...document.querySelectorAll<HTMLElement>("[data-fly=applications]")].find((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && r.bottom > 0 && r.top < innerHeight; });

function Letter({ f }: { f: Flight }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = box.current!, q = (s: string) => el.querySelector<HTMLElement>(s)!, runs: Animation[] = []; let gone = false;
    const go = (e: HTMLElement, k: Keyframe[], o: KeyframeAnimationOptions) => { const a = e.animate(k, { fill: "both", ...o }); runs.push(a); return a; };
    const { from } = f, x = from.left + from.width / 2 - W / 2, y = Math.max(12, Math.min(innerHeight - H - 24, from.top + from.height / 2 - H / 2)), sx = from.width / W, sy = from.height / H;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { go(el, [{ opacity: 0.9, transform: `translate(${x}px,${y}px)` }, { opacity: 0, transform: `translate(${x}px,${y}px)` }], { duration: 260 }).finished.then(() => land(f.id), () => {}); return () => runs.forEach((a) => a.cancel()); }
    // the box draws itself in to the size of a letter
    go(el, [{ transform: `translate(${x}px,${from.top + from.height / 2 - H / 2}px)` }, { transform: `translate(${x}px,${y}px)` }], { duration: 260, easing: OUT });
    go(q(".so-sheet"), [{ transform: `scale(${sx},${sy})` }, { transform: "none" }], { duration: 260, easing: OUT });
    go(q(".so-words"), [{ opacity: 0 }, { opacity: 1 }], { duration: 160, delay: 120 });
    // folds in three: the top comes down, and the bottom starts up before it has finished
    go(q(".so-top"), [{ transform: "rotateX(0)" }, { transform: "rotateX(-178deg)" }], { duration: 270, delay: 330, easing: BOTH });
    go(q(".so-low"), [{ transform: "rotateX(0)" }, { transform: "rotateX(176deg)" }], { duration: 270, delay: 430, easing: BOTH });
    // the envelope comes up round it, and closes
    go(q(".so-back"), [{ opacity: 0, transform: "translateY(26px)" }, { opacity: 1, transform: "none" }], { duration: 240, delay: 520, easing: OUT });
    go(q(".so-front"), [{ opacity: 0, transform: "translateY(40px)" }, { opacity: 1, transform: "none" }], { duration: 260, delay: 580, easing: OUT });
    go(q(".so-flap"), [{ opacity: 0, transform: "rotateX(180deg)" }, { opacity: 1, transform: "rotateX(180deg)", offset: 0.15 }, { opacity: 1, transform: "rotateX(0)" }], { duration: 300, delay: 720, easing: BOTH });
    const t = setTimeout(() => {
      // where the menu is now, not where it was when you clicked
      const m = target()?.getBoundingClientRect(), tx = (m ? m.left + Math.min(24, m.width / 2) : 40) - W / 2, ty = (m ? m.top + m.height / 2 : innerHeight / 2) - H / 2, up = Math.min(y, ty) - 90, far = Math.hypot(tx - x, ty - y);
      // rises a little, then drops into place: a curve, drawn as a few points of one
      const at = (p: number) => { const u = 1 - p; return `translate(${u * u * x + 2 * u * p * (x + (tx - x) * 0.45) + p * p * tx}px,${u * u * y + 2 * u * p * up + p * p * ty}px) rotate(${-7 * Math.sin(p * Math.PI)}deg) scale(${1 - 0.86 * p})`; };
      go(el, Array.from({ length: 13 }, (_, i) => ({ transform: at(i / 12), opacity: i === 12 ? 0.2 : 1 })), { duration: Math.max(460, Math.min(760, far * 0.62)), easing: "cubic-bezier(.45,.05,.4,1)" }).finished.then(() => { if (!gone) land(f.id); }, () => {});
    }, 1000);
    return () => { gone = true; clearTimeout(t); runs.forEach((a) => a.cancel()); };
  }, [f]);
  const words = <div className="so-words"><b>{f.title}</b><span>{f.sub}</span><i /><i /><i className="short" /></div>;
  return createPortal(
    <div ref={box} className="so" aria-hidden style={{ width: W, height: H }}>
      <div className="so-back" />
      <div className="so-sheet"><div className="so-mid">{words}</div><div className="so-top">{words}</div><div className="so-low">{words}</div></div>
      <div className="so-front" /><div className="so-flap" />
    </div>, document.body);
}
export function SendOff() { const l = useMenu((s) => s.flights); return <>{l.map((f) => <Letter key={f.id} f={f} />)}</>; }
