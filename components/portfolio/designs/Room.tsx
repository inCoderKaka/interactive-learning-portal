"use client";
// The Room design: a 3D room with something in it for every section. Choosing a thing takes the visitor up to it and opens the
// section beside it; the computer on the desk opens the Old computer design. Below the room the whole portfolio can be read plainly.
import dynamic from "next/dynamic";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { ledges } from "@/lib/cat/ledges";
import type { PItem, PortfolioContent, PSection } from "@/lib/portfolio/model";
import { personOf } from "@/lib/portfolio/person";
import type { radio } from "@/lib/portfolio/radio";
import type { Room as Built, RoomWords, Spot, Thing } from "@/lib/portfolio/room";
import { SortSections, useEdit } from "../Editable";
import { Person } from "../Person";
import { Body, Headline, longest, Name, Pitch, Scene, sectionsOf, SecTitle, Socials, Stats, useAnchor, visible } from "../Pieces";
import "./room.css";

const Computer = dynamic(() => import("./Computer"));
const PLACE: Partial<Record<PSection["kind"], Thing>> = { projects: "board", experience: "badges", skills: "poster", certifications: "frames", education: "books", about: "photo" };
const flat = (s?: PSection): PItem[] => (s ? [...visible(s.items), ...visible(s.subsections).flatMap(flat)] : []), year = (x?: string) => x?.match(/\d{4}/)?.[0] ?? "";

export default function Room({ c, footer, still, dark, onMode, thumb }: { c: PortfolioContent; footer?: ReactNode; still?: boolean; dark: boolean; onMode?: () => void; thumb?: boolean }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), box = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), room = useRef<Built | null>(null), panel = useRef<HTMLElement>(null), tune = useRef<ReturnType<typeof radio>>(null), [pick, setPick] = useState<string | null>(null), [pc, setPc] = useState(false), [lamp, setLamp] = useState(dark), [music, setMusic] = useState(false), [ready, setReady] = useState(false), [none, setNone] = useState(false), first = c.name.trim().split(/\s+/)[0];
  // the first section of a kind gets that kind's thing; anything else goes in the notebook, or on the shelf when it is free
  const where = useMemo(() => { const used = new Set<Thing>(), m: Record<string, Thing> = {}; for (const s of secs) { const t = PLACE[s.kind]; m[s.id] = t && !used.has(t) ? t : !secs.some((x) => x.kind === "education") && !used.has("books") ? "books" : "notebook"; used.add(m[s.id]); } return m; }, [secs]), on = (t: Thing) => secs.find((s) => where[s.id] === t), sec = secs.find((s) => s.id === pick);
  const words = JSON.stringify((() => { const of = (k: PSection["kind"]) => flat(secs.find((s) => s.kind === k)), rank = { expert: 3, advanced: 2, intermediate: 1, beginner: 0 }; return { name: c.name, role: c.headline, projects: of("projects").map((x) => x.title), jobs: of("experience").map((x) => ({ at: x.subtitle || x.title, when: year(x.start) || year(x.end) })), skills: [...of("skills")].sort((x, y) => rank[y.level ?? "beginner"] - rank[x.level ?? "beginner"]).map((x) => x.title), certificates: of("certifications").map((x) => ({ title: x.title, by: x.subtitle ?? "" })), books: [...of("education").map((x) => x.subtitle || x.title), ...secs.filter((s) => !PLACE[s.kind]).map((s) => s.title)] }; })());
  const face = JSON.stringify(c.theme.person ?? null), accent = c.theme.accent;

  const spots = useCallback((all: Spot[]) => { const el = box.current; if (!el) return; for (const s of all) for (const b of el.querySelectorAll<HTMLElement>(`[data-thing="${s.thing}"]`)) { b.style.transform = `translate(${s.x.toFixed(1)}px, ${s.y.toFixed(1)}px)`; b.style.width = `${s.w.toFixed(1)}px`; b.style.height = `${s.h.toFixed(1)}px`; b.style.visibility = s.seen ? "" : "hidden"; const tag = b.firstElementChild as HTMLElement | null; if (tag) { const mid = s.x + s.w / 2, half = tag.offsetWidth / 2 + 10; tag.style.setProperty("--shift", `${(Math.min(Math.max(mid, half), Math.max(half, el.clientWidth - half)) - mid).toFixed(1)}px`); } el.querySelector(`[data-chip="${s.thing}"]`)?.toggleAttribute("data-far", !s.seen); } }, []);
  const state = useRef({ pick: null as Thing | null, pc, lamp, music }); useEffect(() => { state.current = { pick: pc ? "computer" : pick ? where[pick] ?? null : null, pc, lamp, music }; });
  const aside = useCallback((t: Thing | null) => { const el = box.current, w = el?.clientWidth || 1, tall = w / (el?.clientHeight || 1) < 0.95; el?.toggleAttribute("data-tall", tall); return tall ? 0 : t === "computer" ? 0 : t ? Math.min(0.5, 560 / w) : Math.min(0.3, 430 / w); }, []);
  useEffect(() => {
    const el = box.current, cv = canvas.current; if (!el || !cv || e) return; let gone = false, built: Built | null = null; const calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches, serif = getComputedStyle(el).getPropertyValue("--font-story").trim() || "Georgia, serif", ro = new ResizeObserver(() => { built?.size(el.clientWidth, el.clientHeight); built?.look(state.current.pick, aside(state.current.pick), true); });
    void import("@/lib/portfolio/room").then(async ({ makeRoom }) => {
      await Promise.all([document.fonts.load(`600 40px ${serif}`).catch(() => {}), document.fonts.ready]); if (gone) return; built = makeRoom(cv, { words: { ...(JSON.parse(words) as Omit<RoomWords, "serif">), serif }, accent, dark, calm, onSpots: spots, onLedges: (l) => { ledges.set(el, l); } }); if (!built) { setNone(true); return; } room.current = built; built.size(el.clientWidth, el.clientHeight); built.lamp(state.current.lamp); built.playing(state.current.music); built.look(state.current.pick, aside(state.current.pick), true); ro.observe(el); setReady(true);
      const svg = el.querySelector(".rm-face svg"); if (svg) { const copy = svg.cloneNode(true) as SVGElement, from = [svg, ...svg.querySelectorAll("*")], into = [copy, ...copy.querySelectorAll("*")]; from.forEach((x, i) => { const s = getComputedStyle(x); (into[i] as SVGElement).setAttribute("style", ["fill", "stroke", "stroke-width", "stroke-linecap", "stroke-linejoin", "opacity"].map((p) => `${p}:${s.getPropertyValue(p)}`).join(";")); }); copy.setAttribute("xmlns", "http://www.w3.org/2000/svg"); copy.setAttribute("width", "400"); copy.setAttribute("height", "840"); const img = new Image(); img.onload = () => { if (!gone) built?.face(img); }; img.src = `data:image/svg+xml,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`; }
    }).catch(() => { if (!gone) setNone(true); });
    return () => { gone = true; ro.disconnect(); room.current = null; built?.free(); };
  }, [words, face, accent, dark, still, e, spots, aside]);
  useEffect(() => { room.current?.lamp(lamp); }, [lamp]); useEffect(() => { room.current?.playing(music); }, [music]); useEffect(() => () => tune.current?.stop(), []);
  const go = (id: string | null) => { const t = id ? where[id] ?? null : null, was = pick; setPick(id); room.current?.look(t, aside(t)); setTimeout(() => (id ? panel.current?.focus({ preventScroll: true }) : box.current?.querySelector<HTMLElement>(`button[data-sec="${was}"]`)?.focus({ preventScroll: true })), 40); };
  const sit = (in_: boolean) => { setPick(null); room.current?.look(in_ ? "computer" : null, aside(in_ ? "computer" : null)); if (in_) setTimeout(() => setPc(true), still ? 0 : 900); else setPc(false); setTimeout(() => box.current?.querySelector<HTMLElement>(in_ ? ".rm-leave" : '[data-thing="computer"]')?.focus({ preventScroll: true }), in_ ? 1000 : 40); };
  const play = async () => { if (music) { tune.current?.stop(); tune.current = null; setMusic(false); return; } const { radio } = await import("@/lib/portfolio/radio"); tune.current = radio(); setMusic(!!tune.current); };
  const things = secs.filter((s) => where[s.id] !== "notebook" || on("notebook") === s), loose = secs.filter((s) => !things.includes(s));
  return (
    <div className="rm" data-editing={e ? "" : undefined}>
      {!e && !none && <div className="rm-stage" ref={box} data-ready={ready ? "" : undefined} data-busy={sec || pc ? "" : undefined} onPointerMove={(p) => { if (p.pointerType !== "mouse") return; const r = p.currentTarget.getBoundingClientRect(); room.current?.point(((p.clientX - r.left) / r.width) * 2 - 1, ((p.clientY - r.top) / r.height) * 2 - 1); }} onKeyDown={(k) => { if (k.key === "Escape" && !k.defaultPrevented) { if (sec) go(null); } }}>
        <canvas key={`${words}${face}${accent}${dark}`} ref={canvas} aria-hidden /><Scene over /><div className="rm-face" aria-hidden><Person look={personOf(c.theme.person)} accent={accent} /></div>
        <div className="rm-name" inert={!!sec || pc}><h1 style={{ "--n": longest(c.name) } as CSSProperties}>{c.name}</h1>{c.headline && <p className="pf-headline">{c.headline}</p>}{c.pitch && <p className="pf-pitch">{c.pitch}</p>}<Socials c={c} /></div>
        {!thumb && <div className="rm-things" inert={!!sec || pc}>
          {things.map((s) => <button key={s.id} type="button" data-thing={where[s.id]} data-sec={s.id} onClick={() => go(s.id)}><span>{s.title}</span></button>)}
          <button type="button" data-thing="computer" onClick={() => sit(true)}><span>Use the computer</span></button><button type="button" data-thing="lamp" className="rm-small" aria-pressed={lamp} onClick={() => setLamp(!lamp)}><span>{lamp ? "Lamp off" : "Lamp on"}</span></button><button type="button" data-thing="radio" className="rm-small" aria-pressed={music} onClick={() => void play()}><span>{music ? "Radio off" : "Radio on"}</span></button>{onMode && <button type="button" data-thing="window" className="rm-small" onClick={onMode}><span>{dark ? "Make it day" : "Make it night"}</span></button>}
        </div>}
        {!thumb && <div className="rm-loose" inert={!!sec || pc}>{things.map((s) => <button key={s.id} type="button" data-chip={where[s.id]} onClick={() => go(s.id)}>{s.title}</button>)}{loose.map((s) => <button key={s.id} type="button" data-sec={s.id} onClick={() => go(s.id)}>{s.title}</button>)}</div>}
        {sec && <article className="rm-panel" key={sec.id} ref={panel} tabIndex={-1} aria-label={sec.title}><button type="button" className="rm-back" onClick={() => go(null)}>← Back to the room</button><h2 className="rm-h">{sec.title}</h2><Body s={sec} /></article>}
        {pc && <div className="rm-pc pf pf-embedded" data-layout="computer" data-mode={dark ? "dark" : "light"}><Computer c={c} footer={footer} embedded still={still} dark={dark} onMode={onMode} /><button type="button" className="rm-leave" onClick={() => sit(false)}>Leave the computer</button></div>}
        {!thumb && !sec && !pc && <a className="rm-down" href={`#${a("all")}`}>Read it all as a page</a>}
      </div>}
      <main id={a("all")} className="rm-page">
        {(e || none) && <header><h1 style={{ "--n": longest(c.name) } as CSSProperties}><Name c={c} /></h1><Headline c={c} /><Pitch c={c} /><Socials c={c} /></header>}{!e && !none && <div className="rm-print"><p className="rm-h">{c.name}</p><Headline c={c} /><Pitch c={c} /><Socials c={c} /></div>}
        <Stats c={c} />
        <SortSections ids={secs.map((s) => s.id)}>{secs.map((s) => <section key={s.id} id={a(s.id)} className={s.hidden ? "pf-ed-hidden" : undefined}><SecTitle s={s} as="h2" className="rm-h" /><div><Body s={s} /></div></section>)}</SortSections>
        {!e && c.email && <section><h2 className="rm-h">{first.length > 14 ? "Write to me" : `Write to ${first}`}</h2><div><a className="rm-mail" href={`mailto:${c.email}`}>{c.email}</a></div></section>}{footer}
      </main>
    </div>
  );
}
