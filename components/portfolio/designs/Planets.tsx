"use client";
// The Planets design: the owner's name beside a star, with a planet for each project going round it. Choosing a planet flies
// there and shows the project. The other sections follow below the horizon.
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { sky, type Globe } from "@/lib/portfolio/planets";
import { SortSections, useEdit } from "../Editable";
import { Body, Headline, longest, Name, Pitch, Points, Scene, SecTitle, sectionsOf, Socials, Stats, useAnchor, visible } from "../Pieces";
import { Strip } from "../shows/Strip";
import "./planets.css";

const MOST = 8, hash = (s: string) => { let h = 7; for (const x of s) h = (h * 31 + x.charCodeAt(0)) >>> 0; return (h % 9973) / 9973; };
const rgb = (hex: string): [number, number, number] => { const n = parseInt(/^#[0-9a-f]{6}$/i.test(hex) ? hex.slice(1) : "3d63dd", 16); return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
const hsl = (h: number, s: number, l: number): [number, number, number] => { const f = (n: number) => { const k = (n + h * 12) % 12; return l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return [f(0), f(8), f(4)]; };
const css = (c: [number, number, number]) => `rgb(${c.map((x) => Math.round(x * 255)).join(" ")})`;

export default function Planets({ c, footer, still, dark, thumb }: { c: PortfolioContent; footer?: ReactNode; still?: boolean; dark: boolean; thumb?: boolean }) {
  const e = useEdit(), a = useAnchor(), all = sectionsOf(c, !!e), home = all.find((s) => s.kind === "projects") ?? all.find((s) => s.kind === "experience"), every = useMemo(() => (home ? [...visible(home.items), ...visible(home.subsections).flatMap((g) => visible(g.items))] : []), [home]), items = every.slice(0, MOST), rest = all.filter((s) => e || s !== home || every.length > MOST);
  const box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), [pick, setPick] = useState<number | null>(null), [flat, setFlat] = useState(false), goal = useRef<number | null>(null), hold = useRef(false), key = items.map((x) => x.id).join(), accent = c.theme.accent;
  const looks = useMemo(() => items.map((it, i) => { const h = hash(it.title + i), base = rgb(accent), mx = Math.max(...base), mn = Math.min(...base), d = mx - mn, hue = d < 0.02 ? 0.6 : ((mx === base[0] ? (base[1] - base[2]) / d : mx === base[1] ? 2 + (base[2] - base[0]) / d : 4 + (base[0] - base[1]) / d) / 6 + 1) % 1; return { seed: 1 + h * 50, colour: hsl((hue + i * 0.381966) % 1, d < 0.02 ? 0.16 : 0.56, 0.56), ring: i % 3 !== 2, size: 0.92 + ((h * 7919) % 1) * 0.42 }; }), [key, accent]); // eslint-disable-line react-hooks/exhaustive-deps
  const go = useCallback((i: number | null) => { goal.current = i; setPick(i); if (i === null) return; requestAnimationFrame(() => box.current?.querySelector<HTMLElement>(".pl-card h2")?.focus({ preventScroll: true })); }, []);
  const next = (d: number) => go(((pick ?? 0) + d + items.length) % items.length);
  useEffect(() => {
    const el = box.current, cv = canvas.current; if (!el || !cv || e) return; const calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches, pen = sky(cv); if (!pen) { const id = requestAnimationFrame(() => setFlat(true)); return () => cancelAnimationFrame(id); }
    let id = 0, then = 0, clock = 40, turn = 0, seen = true, zoom = 0; const cam: [number, number, number] = [0, 0, 1], at: [number, number] = [0, 0]; let set = false; const spots = [...el.querySelectorAll<HTMLElement>(".pl-spot")];
    const frame = (now: number) => {
      id = 0; const w = el.clientWidth, h = el.clientHeight, dt = Math.min(0.05, (now - then) / 1000 || 0.016); then = now; if (!w || !h) return; const wide = w > 820, n = items.length, g = goal.current; if (!calm) { turn += dt; if (g === null && !hold.current) clock += dt; }
      const mid: [number, number] = wide ? [w * 0.68, h * 0.5] : [w * 0.5, h * 0.66], room = wide ? Math.min(w * 0.285, h * 0.72) : w * 0.4, sun = room * 0.135, lean = wide ? Math.min(0.62, (h * 0.44) / room) : Math.min(0.85, (h * 0.25) / room), step = (room * 0.93 - sun * 2.35) / Math.max(1, n - 1);
      const orbits = items.map((_, i): [number, number] => { const r = n === 1 ? room * 0.62 : sun * 2.35 + i * step; return [r, r * lean]; }), size = Math.min(room * 0.135, step * 0.95 || room * 0.17) * (wide ? 1 : 1.05);
      const globes: Globe[] = orbits.map(([rx, ry], i) => { const t = i * 2.39996 + 0.6 + clock * 0.05; /* all at one pace, so that two never meet */ return { x: Math.cos(t) * rx, y: Math.sin(t) * ry, r: Math.max(8, size * looks[i].size * (0.88 + 0.16 * Math.sin(t))), depth: Math.sin(t), seed: looks[i].seed, colour: looks[i].colour, ring: looks[i].ring, spin: turn * (0.12 + (looks[i].seed % 1) * 0.12) + i }; });
      const to = g !== null && globes[g] ? { x: globes[g].x, y: globes[g].y, z: Math.min(wide ? w * 0.17 : w * 0.24, h * (wide ? 0.31 : 0.17)) / globes[g].r / (looks[g].ring ? 1.32 : 1), m: (wide ? [w * 0.29, h * 0.52] : [w * 0.5, h * 0.25]) as [number, number], f: 1 } : { x: 0, y: 0, z: 1, m: mid, f: 0 }, k = !set || calm ? 1 : 1 - Math.exp(-dt * 4.2); set = true;
      cam[2] *= Math.pow(to.z / cam[2], k); cam[0] += (to.x - cam[0]) * k; cam[1] += (to.y - cam[1]) * k; at[0] += (to.m[0] - at[0]) * k; at[1] += (to.m[1] - at[1]) * k; zoom += (to.f - zoom) * k;
      const away = g !== null && globes[g] ? globes[g] : null, push = (p: { x: number; y: number }) => (away ? { x: away.x + (p.x - away.x) * (1 + zoom * 4), y: away.y + (p.y - away.y) * (1 + zoom * 4) } : p), star = push({ x: 0, y: 0 }); globes.forEach((b, i) => { if (i !== g) Object.assign(b, push(b)); });
      pen.draw({ star: [star.x, star.y], w, h, dpr: Math.min(2, devicePixelRatio || 1), dark, time: turn, cam, at, orbits, globes, sun, accent: rgb(accent), dim: 1 - zoom });
      spots.forEach((s, i) => { const b = globes[i]; if (!b) return; const r = Math.max(22, b.r * cam[2]); s.style.transform = `translate(${(b.x - cam[0]) * cam[2] + at[0]}px, ${(b.y - cam[1]) * cam[2] + at[1]}px) translate(-50%, -50%)`; s.style.setProperty("--r", `${r}px`); s.style.setProperty("--g", `${b.r * cam[2]}px`); s.toggleAttribute("data-up", b.depth < 0); });
      if (!calm && seen && !document.hidden) id = requestAnimationFrame(frame);
    }, wake = () => { if (!id) { then = performance.now(); id = requestAnimationFrame(frame); } };
    const io = new IntersectionObserver(([x]) => { seen = x.isIntersecting; if (seen) wake(); }), ro = new ResizeObserver(wake); io.observe(el); ro.observe(el); document.addEventListener("visibilitychange", wake); el.addEventListener("pl-go", wake); return () => { cancelAnimationFrame(id); io.disconnect(); ro.disconnect(); document.removeEventListener("visibilitychange", wake); el.removeEventListener("pl-go", wake); pen.free(); };
  }, [key, dark, still, e, accent, looks]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { box.current?.dispatchEvent(new Event("pl-go")); }, [pick]);
  const it = pick === null ? null : items[pick];
  return (
    <div className="pl" data-editing={e ? "" : undefined}>
      <header className="pl-sky" ref={box} data-picked={it ? "" : undefined} data-flat={flat || e ? "" : undefined} onKeyDown={(x) => { if (it && x.key === "Escape") { const was = pick!; go(null); setTimeout(() => box.current?.querySelectorAll<HTMLElement>(".pl-spot")[was]?.focus(), 40); /* once the planets can be used again */ } if (it && x.key === "ArrowRight") next(1); if (it && x.key === "ArrowLeft") next(-1); }}>
        {!e && <canvas key={`${key}${dark}${accent}`} ref={canvas} aria-hidden />}{!e && <Scene over />}
        <div className="pl-name" inert={!!it}><h1 style={{ "--n": longest(c.name) } as CSSProperties}><Name c={c} /></h1><Headline c={c} /><Pitch c={c} /><Socials c={c} />{e && <Stats c={c} />}</div>
        {!e && items.length > 0 && <ul className="pl-spots" aria-label={home!.title}>{items.map((x, i) => <li key={x.id}><button type="button" className="pl-spot" style={{ "--c": css(looks[i].colour) } as CSSProperties} aria-expanded={pick === i} inert={!!it} tabIndex={thumb ? -1 : 0} onPointerEnter={() => { hold.current = true; }} onPointerLeave={() => { hold.current = false; }} onFocus={() => { hold.current = true; }} onBlur={() => { hold.current = false; }} onClick={() => go(i)}><i /><span>{x.title}</span></button></li>)}</ul>}
        {it && <article className="pl-card" key={it.id}><button type="button" className="pl-back" onClick={() => go(null)}>← Back to the sky</button><h2 tabIndex={-1}>{it.title}</h2>{it.subtitle && <p>{it.subtitle}</p>}{it.value && <p className="pl-value">{it.value}</p>}{it.description && <p>{it.description}</p>}<Points it={it} lead={3} />{it.tags.length > 0 && <p className="pf-muted">Made of {it.tags.join(", ")}</p>}<Strip it={it} /><div className="pl-row">{it.url && <a href={it.url} target="_blank" rel="noreferrer" className="pl-go">Visit {it.title}</a>}{items.length > 1 && <button type="button" className="pl-on" onClick={() => next(1)}>Next planet</button>}</div></article>}
      </header>
      {home && !e && <section className="pl-print"><h2>{home.title}</h2><Body s={home} /></section>}
      <main className="pl-ground"><Scene /><i className="pl-edge" aria-hidden />
        <div className="pl-in">{!e && <Stats c={c} />}<SortSections ids={rest.map((s) => s.id)}>{rest.map((s) => <section key={s.id} id={a(s.id)} className={s.hidden ? "pf-ed-hidden" : undefined}><SecTitle s={s} as="h2" className="pl-h" /><div><Body s={s === home && !e ? { ...s, items: s.items.filter((x) => !items.includes(x)), subsections: s.subsections.map((g) => ({ ...g, items: g.items.filter((x) => !items.includes(x)) })) } : s} /></div></section>)}</SortSections>
          {!e && (c.email || c.socials.length > 0) && <section className="pl-call"><h2 className="pl-h">Make contact</h2><div>{c.email && <a className="pl-mail" href={`mailto:${c.email}`}>{c.email}</a>}<Socials c={{ ...c, email: undefined }} /></div></section>}{footer}</div>
      </main>
    </div>
  );
}
