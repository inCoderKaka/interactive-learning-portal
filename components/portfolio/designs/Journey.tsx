"use client";
// The Journey design: the whole portfolio is one walk up a mountain. The scenery stays in the window while the page scrolls,
// and the drawn owner walks from the valley to the summit, stopping at a camp for every job and section, oldest job first.
import { Fragment, useEffect, useRef, type CSSProperties, type ReactNode } from "react";
import { closeIn, drawClimb, stopsOf } from "@/lib/portfolio/climb";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { personOf } from "@/lib/portfolio/person";
import { SortSections, useEdit } from "../Editable";
import { Body, Headline, longest, Name, Pitch, Row, Scene, SecTitle, sectionsOf, Socials, Stats, useAnchor } from "../Pieces";
import "./journey.css";

export default function Journey({ c, footer, still, dark, thumb }: { c: PortfolioContent; footer?: ReactNode; still?: boolean; dark: boolean; thumb?: boolean }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), stops = stopsOf(secs), root = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), signs = [...stops.map((s) => s.sign), "The top"], key = signs.join("|"), look = JSON.stringify(c.theme.person ?? null), end = c.email || c.socials.length > 0;
  useEffect(() => {
    const el = root.current, cv = canvas.current; if (!el || !cv || e) return; const calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches, person = personOf(JSON.parse(look)), names = key.split("|").map((sign) => ({ sign })); let id = 0, now = -1, then = 0, busy = 0;
    const goal = () => { if (thumb) return 0; /* a small preview stands at the foot, wherever it is in the window */ const box = cv.getBoundingClientRect(), wide = box.width > 860, line = wide ? box.top + box.height * 0.58 : box.bottom + (innerHeight - box.bottom) * 0.42, tops = [...el.querySelectorAll<HTMLElement>("[data-stop]")].map((x) => x.getBoundingClientRect().top), start = el.getBoundingClientRect().top; if (!tops.length) return 0;
        const from = Math.max(start + line - box.top, start + 1), marks = [from, ...tops]; let i = 0; while (i < marks.length - 1 && marks[i + 1] <= line) i++; if (i >= marks.length - 1) return marks.length - 1; return Math.max(0, i + (line - marks[i]) / Math.max(1, marks[i + 1] - marks[i])); };
    const frame = (t: number) => {
      id = 0; const w = cv.clientWidth, h = cv.clientHeight, dt = Math.min(0.05, (t - then) / 1000 || 0.016), g = goal(); then = t; if (!w || !h) return; if (now < 0 || calm) now = calm ? Math.round(g) : g; const d = g - now; now += d * (1 - Math.exp(-dt * 5)); if (Math.abs(d) < 0.0008) now = calm ? Math.round(g) : g; el.style.setProperty("--away", String(closeIn(now))); const wide = w > 860, scale = wide ? Math.min(1.1, Math.max(0.72, w / 1500)) : Math.max(0.42, Math.min(0.66, h / 640));
      drawClimb(cv, { w, h, dpr: Math.min(2, devicePixelRatio || 1), dark, at: now, stops: names, look: person, accent: /^#[0-9a-f]{6}$/i.test(c.theme.accent) ? c.theme.accent : "#3d63dd", time: calm ? 3 : t / 1000, focus: wide ? [w * 0.68, h * 0.64] : [w * 0.5, h * 0.72], scale });
      if (!calm && !document.hidden && cv.getBoundingClientRect().bottom > 0) { if (Math.abs(d) > 0.0008) id = requestAnimationFrame(frame); else busy = window.setTimeout(wake, 90); } // standing still, only the clouds and the flag move
    };
    function wake() { clearTimeout(busy); if (!id) id = requestAnimationFrame(frame); }
    wake(); const ro = new ResizeObserver(() => { wake(); }); ro.observe(el); ro.observe(cv); addEventListener("scroll", wake, { passive: true, capture: true }); document.addEventListener("visibilitychange", wake); return () => { cancelAnimationFrame(id); clearTimeout(busy); ro.disconnect(); removeEventListener("scroll", wake, { capture: true }); document.removeEventListener("visibilitychange", wake); };
  }, [key, look, dark, still, e, c.theme.accent, thumb]);
  return (
    <div className="jr" ref={root} data-editing={e ? "" : undefined}>
      {!e && <div className="jr-view" aria-hidden><canvas ref={canvas} /><Scene over /></div>}
      <div className="jr-text">
        <header className="jr-hero"><h1 style={{ "--n": longest(c.name) } as CSSProperties}><Name c={c} /></h1><Headline c={c} /><Pitch c={c} /><Socials c={c} />
          {!e && !thumb && secs.length > 0 && <nav aria-label="Stops on the way"><p>The way up</p><ol>{secs.map((s) => <li key={s.id}><a href={`#${a(s.id)}`}>{s.title}</a></li>)}{end && <li><a href={`#${a("top")}`}>Contact</a></li>}</ol></nav>}</header>
        {e ? <><Stats c={c} /><SortSections ids={secs.map((s) => s.id)}>{secs.map((s) => <section key={s.id} className={`jr-card ${s.hidden ? "pf-ed-hidden" : ""}`}><SecTitle s={s} as="h2" className="jr-h" /><Body s={s} /></section>)}</SortSections></>
          : stops.map((x) => <Fragment key={x.id}><section id={x.job && !x.first ? undefined : a(x.sec.id)} data-stop className="jr-card">{x.job ? <>{x.first && <h2 className="jr-h">{x.sec.title}</h2>}<Row it={x.job} /></> : <><h2 className="jr-h">{x.sec.title}</h2><Body s={x.sec} /></>}</section></Fragment>)}
        {!e && <section id={a("top")} data-stop className="jr-card jr-top"><h2 className="jr-h">{end ? "Say hello" : "The top"}</h2><Stats c={c} />{c.email && <a className="jr-mail" href={`mailto:${c.email}`}>{c.email}</a>}<Socials c={{ ...c, email: undefined }} />{footer}</section>}{e && footer}
      </div>
    </div>
  );
}
