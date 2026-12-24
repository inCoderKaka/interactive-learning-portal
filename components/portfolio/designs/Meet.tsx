"use client";
// The Meet me design: a drawn version of the owner stands by their desk and introduces them, and then every section has a
// colour of its own. They speak out loud only when clicked, and what they say is always written beside them too.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { firstName, hello, lineFor } from "@/lib/portfolio/hello";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { coverOf } from "@/lib/portfolio/shows/model";
import { personOf } from "@/lib/portfolio/person";
import { hasSpeech, speak, type Speaking } from "@/lib/reader/voice";
import { SortSections, useEdit } from "../Editable";
import { Person } from "../Person";
import { Body, Cover, Headline, longest, Name, Pitch, Points, Scene, sectionsOf, SecTitle, Socials, Stats, useAnchor, visible } from "../Pieces";
import { Strip } from "../shows/Strip";
import "./meet.css";

/** the words in a speech bubble; the one being said is marked */
function Words({ text, at }: { text: string; at: number | null }) {
  const parts = text.split(/(\s+)/), starts = parts.map((_, i) => parts.slice(0, i).join("").length); return <>{parts.map((w, i) => { const s = starts[i], now = at !== null && !!w.trim() && at >= s && at < s + w.length + 1; return now ? <mark key={i}>{w}</mark> : w; })}</>;
}

/** a desk with two screens, a lamp and a plant, in the colours of the page */
const Desk = () => (
  <svg viewBox="0 0 620 420" className="mt-desk" aria-hidden>
    <path d="M40 236H580V252H40Z" className="d-top" /><path d="M66 252H84L78 410H62ZM536 252H554L558 410H542Z" className="d-leg" /><path d="M420 252H530V356H420Z" className="d-box" /><path d="M432 266H518V304H432ZM432 312H518V346H432Z" className="d-drawer" /><path d="M466 284H484M466 328H484" className="d-line" />
    <path d="M118 78H318V206H118Z" className="d-shell" /><path d="M126 86H310V198H126Z" className="d-screen" /><path d="M208 206H228V228H208ZM184 228H252V236H184Z" className="d-shell" /><path d="M334 100H470V206H334Z" className="d-shell" /><path d="M342 108H462V198H342Z" className="d-screen" /><path d="M394 206H410V228H394ZM374 228H430V236H374Z" className="d-shell" />
    <g className="d-code">{[[140, 100, 60], [152, 114, 92], [152, 128, 54], [164, 142, 84], [164, 156, 40], [152, 170, 70], [140, 184, 30]].map(([x, y, w]) => <path key={y} d={`M${x} ${y}H${x + w}`} />)}</g><g className="d-bars">{[[354, 40], [372, 62], [390, 30], [408, 74], [426, 54], [444, 80]].map(([x, h]) => <path key={x} d={`M${x} 190V${190 - h}`} />)}</g>
    <path d="M150 236H262L256 228H156Z" className="d-shell" /><path d="M66 236V170L96 118L112 126" className="d-lamp" /><path d="M104 108L134 124L110 146Z" className="d-shade" /><path d="M52 230H82V236H52Z" className="d-shell" />
  </svg>
);

const TONES = ["paper", "tint", "ink", "bold"] as const;

export default function Meet({ c, footer, still }: { c: PortfolioContent; footer?: ReactNode; still?: boolean }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), me = personOf(c.theme.person), [saying, setSaying] = useState<{ id: string; at: number } | null>(null), job = useRef<Speaking | null>(null), root = useRef<HTMLDivElement>(null), greet = hello(c);
  const stop = useCallback(() => { job.current?.stop(); job.current = null; setSaying(null); }, []); useEffect(() => () => job.current?.stop(), []);
  const say = (id: string, text: string) => { const was = saying?.id; stop(); if (was === id || !hasSpeech()) return; setSaying({ id, at: 0 }); const j = speak(text, { engine: "browser", voice: "", openaiVoice: "", rate: 1, pitch: 1 }, (at) => { if (job.current === j) setSaying({ id, at }); }); job.current = j; void j.done.then(() => { if (job.current === j) { job.current = null; setSaying(null); } }); };
  // their eyes follow the pointer
  useEffect(() => { const el = root.current; if (!el || still || matchMedia("(prefers-reduced-motion: reduce)").matches || !matchMedia("(hover: hover)").matches) return; let id = 0; const look = (m: PointerEvent) => { if (id) return; id = requestAnimationFrame(() => { id = 0; const heads = [...el.querySelectorAll<HTMLElement>(".mt-look")]; for (const h of heads) { const r = h.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) continue; const x = m.clientX - r.left - r.width / 2, y = m.clientY - r.top - r.height * 0.22, d = Math.hypot(x, y) || 1, k = Math.min(1, d / 160) * 3.2; h.style.setProperty("--ex", `${(x / d) * k}px`); h.style.setProperty("--ey", `${(y / d) * k * 0.8}px`); } }); }; addEventListener("pointermove", look, { passive: true }); return () => { removeEventListener("pointermove", look); cancelAnimationFrame(id); }; }, [still]);
  const bubble = (id: string, text: string, big?: boolean) => { const on = saying?.id === id; return <button type="button" className={`mt-says${big ? " mt-loud" : ""}`} onClick={() => say(id, text)} aria-label={`${text} ${on ? "Stop" : "Hear it"}`}><span><Words text={text} at={on ? saying.at : null} /></span><small aria-hidden>{on ? "Stop" : "Hear it"}</small></button>; };
  return (
    <div className="mt" ref={root}>
      <header className="mt-hero"><Scene dark />
        <div className="mt-name"><h1 style={{ "--n": longest(c.name) } as CSSProperties}><Name c={c} /></h1><Headline c={c} />{e ? <Pitch c={c} /> : null}<Socials c={c} /><Stats c={c} /></div>
        <div className="mt-scene"><Desk /><div className="mt-me mt-look"><Person look={me} accent="var(--shirt)" wave={!saying} talk={saying?.id === "hello"} /></div>{bubble("hello", greet, true)}</div>
      </header>
      <SortSections ids={secs.map((s) => s.id)}>
        {secs.map((s, i) => { const line = lineFor(s); return (
          <section key={s.id} id={a(s.id)} className={`mt-band${s.hidden ? " pf-ed-hidden" : ""}`} data-tone={TONES[i % TONES.length]} data-flip={i % 2 ? "" : undefined} style={{ "--i": i } as CSSProperties}><Scene />
            <div className="mt-in"><div className="mt-side"><SecTitle s={s} as="h2" className="mt-h" /><div className="mt-tell"><span className="mt-bust mt-look" aria-hidden><Person look={me} accent="var(--shirt)" talk={saying?.id === s.id} /></span>{bubble(s.id, line)}</div></div>
              <div className="mt-body">{s.kind === "projects" && !e ? <div className="mt-made">{visible(s.items).map((it) => <article key={it.id}>{coverOf(it) && <Cover it={it} accent={c.theme.accent} />}<h3>{it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{it.title}<span className="pf-arrow" aria-hidden>↗</span></a> : it.title}</h3>{it.value && <b>{it.value}</b>}{it.description && <p>{it.description}</p>}<Points it={it} lead={2} />{it.tags.length > 0 && <small>{it.tags.join(", ")}</small>}<Strip it={it} /></article>)}{visible(s.subsections).map((g) => <div key={g.id} className="mt-wide"><h3>{g.title}</h3><Body s={g} /></div>)}</div> : <Body s={s} />}</div></div>
          </section>
        ); })}
      </SortSections>
      {!e && <footer className="mt-bye"><Scene dark /><div className="mt-in"><div><h2>{c.email || c.socials.length ? "Nice to meet you. Say hello back?" : `That’s ${firstName(c)}.`}</h2>{c.email && <a className="mt-mail" href={`mailto:${c.email}`}>{c.email}</a>}<Socials c={{ ...c, email: undefined }} />{footer}</div><div className="mt-last mt-look" aria-hidden><Person look={me} accent="var(--shirt)" wave /></div></div></footer>}
    </div>
  );
}
