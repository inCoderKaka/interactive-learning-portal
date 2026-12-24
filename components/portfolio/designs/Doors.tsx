"use client";
// The Doors design: a corridor with a coloured door for every section. A door swings open, you step into its room, and the
// way back leads to the corridor. Experience and education aren't behind a door: there the years count back as you scroll.
import { useCallback, useEffect, useEffectEvent, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PortfolioContent, PSection } from "@/lib/portfolio/model";
import { personOf } from "@/lib/portfolio/person";
import { SortSections, useEdit } from "../Editable";
import { Person } from "../Person";
import { Body, Cover, Headline, longest, Name, Pitch, Points, Scene, sectionsOf, SecTitle, Socials, Stats, useAnchor, visible } from "../Pieces";
import { Strip } from "../shows/Strip";
import "./doors.css";

/** the roles on the calendar: the headline first, then other job titles. A calendar needs short lines */
export function rolesOf(c: PortfolioContent): string[] {
  const own = c.headline.split(/\s*[|·•/]\s*/).map((x) => x.trim()), jobs = c.sections.filter((s) => s.kind === "experience" && !s.hidden).flatMap((s) => visible(s.items)).map((i) => i.title.trim()); const seen = new Set<string>();
  return [...own, ...jobs].filter((r) => r && r.length < 64 && !seen.has(r.toLowerCase()) && seen.add(r.toLowerCase())).slice(0, 4);
}

/** a small flip calendar. The next leaf falls over the old one every few seconds, until someone asks for less motion */
function Calendar({ roles, still }: { roles: string[]; still?: boolean }) {
  const [i, setI] = useState(0), n = roles.length, now = roles[i % n], was = roles[(i + n - 1) % n];
  useEffect(() => { if (still || n < 2 || matchMedia("(prefers-reduced-motion: reduce)").matches) return; const id = setInterval(() => { if (!document.hidden) setI((x) => x + 1); }, 3200); return () => clearInterval(id); }, [still, n]);
  return (
    <div className="dr-cal"><span className="dr-rings" aria-hidden />{/* every role sits in the box, unseen, so that it is always wide enough */}
      <span className="dr-leaf dr-size" aria-hidden>{roles.map((r) => <span key={r}>{r}</span>)}</span><span className="dr-leaf dr-now">{now}</span>{i > 0 && <span key={i} className="dr-leaf dr-fall" aria-hidden>{was}</span>}
    </div>
  );
}

function Door({ s, k, href, state, onOpen }: { s: PSection; k: number; href: string; state?: "opening"; onOpen: (e: React.MouseEvent<HTMLAnchorElement>) => void }) {
  const n = visible(s.items).length + visible(s.subsections).reduce((m, g) => m + visible(g.items).length, 0);
  return (
    <a href={href} className="dr-door" data-state={state} style={{ "--k": k } as CSSProperties} onClick={onOpen}>
      <span className="dr-frame" aria-hidden><span className="dr-inside"><i /></span><span className="dr-swing"><span className="dr-wood"><i /><i /><i /><i /><b className="dr-plate">{s.title}</b><b className="dr-knob" /></span></span></span>
      <span className="dr-mat"><b>{s.title}</b>{n > 0 && <small>{n} {n === 1 ? "entry" : "entries"}</small>}</span>
    </a>
  );
}

/** the year of the entry you are reading, on wheels that roll */
function Years({ year }: { year: string }) {
  return <div className="dr-year" aria-hidden>{(year || "    ").split("").map((d, i) => <span key={i} className="dr-digit"><span style={{ transform: `translateY(${/\d/.test(d) ? -Number(d) * 10 : 0}%)` }}>{Array.from({ length: 10 }, (_, x) => <i key={x}>{x}</i>)}</span></span>)}</div>;
}
function Past({ secs }: { secs: PSection[] }) {
  const a = useAnchor(), box = useRef<HTMLDivElement>(null), e = useEdit(), rows = secs.flatMap((s) => visible(s.items)), yearOf = (i: number) => { const x = rows[i]; return x ? (x.end === "present" ? String(new Date().getFullYear()) : (x.end ?? x.start ?? "").slice(0, 4)) : ""; }, [at, setAt] = useState(0), key = rows.map((r) => r.id).join();
  useEffect(() => {
    const el = box.current; if (!el || e) return; let id = 0; const look = () => { id = 0; const li = [...el.querySelectorAll<HTMLElement>(".pf-row, .pf-compact > li")], line = innerHeight * 0.42; let k = 0; li.forEach((x, i) => { if (x.getBoundingClientRect().top < line) k = i; }); setAt(k); }, on = () => { if (!id) id = requestAnimationFrame(look); };
    look(); addEventListener("scroll", on, { passive: true, capture: true }); return () => { removeEventListener("scroll", on, { capture: true }); cancelAnimationFrame(id); };
  }, [key, e]);
  return (
    <div className="dr-past" ref={box}>
      <div className="dr-when"><p>Going back in time</p><Years year={yearOf(Math.min(at, rows.length - 1))} /><div className="dr-far" aria-hidden><i style={{ transform: `scaleX(${rows.length > 1 ? at / (rows.length - 1) : 1})` }} /></div></div>
      <div className="dr-jobs"><SortSections ids={secs.map((s) => s.id)}>{secs.map((s) => <section key={s.id} id={a(s.id)} className={s.hidden ? "pf-ed-hidden" : undefined}><SecTitle s={s} as="h2" className="dr-h" /><Body s={s} /></section>)}</SortSections></div>
    </div>
  );
}

/** what is behind a door. Projects are cards that stack up as you scroll; everything else keeps its usual shape */
function Room({ s, accent }: { s: PSection; accent: string }) {
  const e = useEdit(); if (s.kind !== "projects" || e) return <Body s={s} />;
  return <div className="dr-stack">{visible(s.items).map((it, i) => (
    <article key={it.id} className="dr-card" style={{ "--i": i } as CSSProperties}>
      <div><h3>{it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{it.title}<span className="pf-arrow" aria-hidden>↗</span></a> : it.title}</h3>{it.value && <p className="dr-value">{it.value}</p>}{it.description && <p className="pf-muted">{it.description}</p>}<Points it={it} lead={3} />{it.tags.length > 0 && <div className="pf-tags">{it.tags.map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}<Strip it={it} /></div>
      <Cover it={it} accent={accent} />
    </article>
  ))}{visible(s.subsections).map((g) => <div key={g.id}><h3 className="dr-h">{g.title}</h3><Body s={g} /></div>)}</div>;
}

export default function Doors({ c, footer, embedded, still, dark, onMode }: { c: PortfolioContent; footer?: ReactNode; embedded?: boolean; still?: boolean; dark: boolean; onMode?: () => void }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), about = secs.filter((s) => s.kind === "about"), past = secs.filter((s) => s.kind === "experience" || s.kind === "education"), rooms = secs.filter((s) => !about.includes(s) && !past.includes(s)), roles = rolesOf(c);
  const [open, setOpen] = useState<string | null>(null), [opening, setOpening] = useState<string | null>(null), root = useRef<HTMLDivElement>(null), from = useRef(0), timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const scroller = useCallback((): { scrollTop: number } => { let p = root.current?.parentElement ?? null; while (p) { const o = getComputedStyle(p).overflowY; if ((o === "auto" || o === "scroll") && p.scrollHeight > p.clientHeight) return p; p = p.parentElement; } return document.scrollingElement as HTMLElement; }, []);
  const leave = useCallback(() => { clearTimeout(timer.current); setOpening(null); setOpen(null); requestAnimationFrame(() => { scroller().scrollTop = from.current; }); }, [scroller]);
  const enter = (id: string, el?: HTMLElement) => {
    if (open === null) from.current = scroller().scrollTop; const go = () => { setOpening(null); setOpen(id); if (!embedded) history[(history.state as { room?: string } | null)?.room ? "replaceState" : "pushState"]({ room: id }, "", `#${encodeURIComponent(secs.find((s) => s.id === id)?.title.toLowerCase().replace(/\s+/g, "-") ?? id)}`); requestAnimationFrame(() => { scroller().scrollTop = 0; root.current?.querySelector<HTMLElement>(".dr-room h2")?.focus({ preventScroll: true }); }); };
    if (still || !el || matchMedia("(prefers-reduced-motion: reduce)").matches) return go(); // the corridor grows from the middle of this door, so that you walk through it
    const hall = root.current!.querySelector<HTMLElement>(".dr-home")!, h = hall.getBoundingClientRect(), d = el.querySelector(".dr-frame")!.getBoundingClientRect(); hall.style.transformOrigin = `${d.left + d.width / 2 - h.left}px ${d.top + d.height * 0.6 - h.top}px`; setOpening(id); timer.current = setTimeout(go, 820);
  };
  // the router redraws the page while Back is being handled, so this listener has to stay the same one throughout
  const moved = useEffectEvent(() => { const id = (history.state as { room?: string } | null)?.room; if (id && id === open) return; /* a preview closed in the same room */ if (id && secs.some((s) => s.id === id)) { setOpen(id); requestAnimationFrame(() => { scroller().scrollTop = 0; }); } else if (open || opening) leave(); });
  useEffect(() => { if (embedded) return; const pop = () => moved(); addEventListener("popstate", pop); return () => removeEventListener("popstate", pop); }, [embedded]);
  useEffect(() => () => clearTimeout(timer.current), []);
  // a link straight to a room
  useEffect(() => { if (embedded || !location.hash) return; const want = decodeURIComponent(location.hash.slice(1)), s = rooms.find((r) => r.title.toLowerCase().replace(/\s+/g, "-") === want); if (s) { const id = requestAnimationFrame(() => setOpen(s.id)); return () => cancelAnimationFrame(id); } }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const back = () => { if (!embedded && (history.state as { room?: string } | null)?.room) history.back(); else leave(); }, k = rooms.findIndex((s) => s.id === open), next = k >= 0 && rooms.length > 1 ? rooms[(k + 1) % rooms.length] : null, tint = (i: number) => ({ "--k": i }) as CSSProperties;
  const esc = useEffectEvent((x: KeyboardEvent) => { if (x.key === "Escape" && open && !document.querySelector("dialog[open]")) back(); }); useEffect(() => { const key = (x: KeyboardEvent) => esc(x); addEventListener("keydown", key); return () => removeEventListener("keydown", key); }, []);
  return (
    <div className="dr" ref={root} data-open={open ? "" : undefined} data-going={opening ? "" : undefined} data-editing={e ? "" : undefined}>
      <div className="dr-home">
        {onMode && !embedded && <button type="button" className="dr-cord" onClick={onMode} aria-label={dark ? "Switch the light on" : "Switch the light off"}><i /><b /></button>}
        <header className="dr-hero" data-me="">
          <div className="dr-hi"><h1 style={{ "--n": longest(c.name) } as CSSProperties}><span>Hi, I&rsquo;m</span> <Name c={c} /></h1>{e ? <Headline c={c} className="dr-role" /> : roles.length > 0 && <div className="dr-role"><span>{/^[aeiou]/i.test(roles[0]) && roles.length === 1 ? "I am an" : "I am a"}</span><Calendar roles={roles} still={still} /></div>}<Pitch c={c} /><Socials c={c} /></div>
          <Stats c={c} /><div className="dr-me" aria-hidden><Person look={personOf(c.theme.person)} accent="var(--accent)" wave /></div>
        </header>
        {about.map((s) => <section key={s.id} id={a(s.id)} className={`dr-about${s.hidden ? " pf-ed-hidden" : ""}`}><SecTitle s={s} as="h2" className="dr-h" /><Body s={s} /></section>)}
        {rooms.length > 0 && !e && <nav className="dr-hall" aria-label="Sections"><h2>Pick a door</h2><div className="dr-doors">{rooms.map((s, i) => <Door key={s.id} s={s} k={i} href={`#${a(s.id)}`} state={opening === s.id ? "opening" : undefined} onOpen={(x) => { x.preventDefault(); if (!opening) enter(s.id, x.currentTarget); }} />)}</div></nav>}
        {past.length > 0 && <Past secs={past} />}
        {(c.email || c.socials.length > 0) && !e && <section className="dr-knock"><h2>Knock any time.</h2>{c.email && <a href={`mailto:${c.email}`} className="dr-mail">{c.email}</a>}</section>}
      </div>
      <SortSections ids={rooms.map((s) => s.id)}>
        {rooms.map((s, i) => (
          <section key={s.id} id={a(s.id)} className={`dr-room${s.hidden ? " pf-ed-hidden" : ""}`} data-on={open === s.id ? "" : undefined} style={tint(i)}>
            {!e && <button type="button" className="dr-back" onClick={back}>← Back to the doors</button>}{open === s.id && !e && <Scene />}
            <SecTitle s={s} as="h2" className="dr-title" /><div className="dr-floor"><Room s={s} accent={c.theme.accent} /></div>
            {!e && next && open === s.id && <button type="button" className="dr-next" style={tint((i + 1) % rooms.length)} onClick={() => enter(next.id)}><small>Next door</small>{next.title}</button>}
          </section>
        ))}
      </SortSections>
      {footer && <div className="dr-foot" style={tint(Math.max(0, k))}>{footer}</div>}
    </div>
  );
}
