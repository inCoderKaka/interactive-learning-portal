"use client";
// The Folders and crowd design: the role in giant letters that slide apart as you scroll, projects as folders with papers in
// them, experience along one winding line, and at the end a drawn crowd walking past the owner, who stands still.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PItem, PortfolioContent, PSection } from "@/lib/portfolio/model";
import { coverOf } from "@/lib/portfolio/shows/model";
import { passer, personOf } from "@/lib/portfolio/person";
import { SortSections, useEdit } from "../Editable";
import { Person } from "../Person";
import { Body, Headline, longest, Name, Pitch, Points, Scene, sectionsOf, SecTitle, Socials, Stats, useAnchor, visible, soft } from "../Pieces";
import { Strip } from "../shows/Strip";
import "./folders.css";

/** the role in two lines of about the same length, or three when it is long */
export function rows(s: string): string[] {
  const w = s.trim().split(/\s+/), n = Math.min(w.length, s.trim().length > 28 ? 3 : 2); let best = [s.trim()], wide = 1e9;
  const cut = (from: number, left: number, got: string[]) => { if (left === 1) { const all = [...got, w.slice(from).join(" ")], m = Math.max(...all.map((x) => x.length)); if (m < wide) { wide = m; best = all; } return; } for (let i = from + 1; i <= w.length - left + 1; i++) cut(i, left - 1, [...got, w.slice(from, i).join(" ")]); };
  cut(0, n, []); return best;
}

/** 0 at the top of `ref`, 1 once it has scrolled past; written to --p, so nothing renders again while scrolling */
function useProgress(still?: boolean, from = 0, to = 1) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { const el = ref.current; if (!el) return; if (still || matchMedia("(prefers-reduced-motion: reduce)").matches) { el.style.setProperty("--p", from ? "1" : "0"); return; } let id = 0; const look = () => { id = 0; const r = el.getBoundingClientRect(); el.style.setProperty("--p", Math.min(1, Math.max(0, (from * innerHeight - r.top) / (r.height * to))).toFixed(4)); }, on = () => { if (!id) id = requestAnimationFrame(look); }; look(); addEventListener("scroll", on, { passive: true, capture: true }); addEventListener("resize", on); return () => { removeEventListener("scroll", on, { capture: true }); removeEventListener("resize", on); cancelAnimationFrame(id); }; }, [still, from, to]);
  return ref;
}

function Folder({ it, k }: { it: PItem; k: number }) {
  const [open, setOpen] = useState(false), lines = (it.bullets.length ? it.bullets : it.description ? [it.description] : []).slice(0, 2);
  return (
    <article className="fd-folder" data-open={open ? "" : undefined} style={{ "--k": k % 3 } as CSSProperties}>
      <button type="button" className="fd-case" aria-expanded={open} aria-label={`${it.title}: ${open ? "put the papers back" : "take the papers out"}`} onClick={() => setOpen(!open)}>
        <span className="fd-back" /><span className="fd-sheet fd-s1" /><span className="fd-sheet fd-s2">{coverOf(it) && (
          // eslint-disable-next-line @next/next/no-img-element -- any image URL the owner pastes
          <img src={coverOf(it)} alt="" loading="lazy" />
        )}</span><span className="fd-sheet fd-s3">{lines.map((l) => <span key={l}>{l}</span>)}</span><span className="fd-front"><b>{soft(it.title)}</b>{it.value && <em>{it.value}</em>}</span>
      </button>
      {it.description && <p>{it.description}</p>}<Points it={it} lead={1} />{it.tags.length > 0 && <p className="fd-tags">{it.tags.join(", ")}</p>}<Strip it={it} />{it.url && <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">Open {it.title}<span className="pf-arrow" aria-hidden>↗</span></a>}
    </article>
  );
}

/** one line that winds from job to job and is drawn as you scroll */
function Winding({ s, still }: { s: PSection; still?: boolean }) {
  const e = useEdit(), box = useProgress(still, 0.72, 0.92), [path, setPath] = useState<{ d: string; w: number; h: number } | null>(null), key = s.items.map((x) => x.id + x.title + x.hidden).join();
  useEffect(() => {
    const el = box.current; if (!el || e) return; const draw = () => { const r = el.getBoundingClientRect(), z = r.width / (el.offsetWidth || 1) || 1, at = [...el.querySelectorAll<HTMLElement>(".fd-dot")].map((d) => { const q = d.getBoundingClientRect(), s = d.parentElement!.getBoundingClientRect(); return [(q.left + q.width / 2 - r.left) / z, (s.top - r.top) / z, (s.bottom - r.top) / z]; }); if (!at.length) return;
      // down beside each job, and across only in the space between two of them, so that it never runs through words
      const d = at.map(([x, top, bottom], i) => { const [px, , py] = at[i - 1] ?? []; return `${i ? `C${px} ${py + (top - py) * 0.95} ${x} ${top - (top - py) * 0.95} ${x} ${top}` : `M${x} ${top + 28}`}V${i === at.length - 1 ? top + 40 : bottom}`; }).join(""); setPath({ d, w: el.offsetWidth, h: el.offsetHeight }); };
    draw(); const o = new ResizeObserver(draw); o.observe(el); return () => o.disconnect();
  }, [key, e, box]);
  if (e) return <Body s={s} />;
  return (
    <div className="fd-way" ref={box}>{path && <svg width={path.w} height={path.h} aria-hidden><path d={path.d} className="fd-faint" /><path d={path.d} pathLength={1} className="fd-ink" /></svg>}
      {visible(s.items).map((it) => <article key={it.id} className="fd-stop"><i className="fd-dot" /><div><Body s={{ ...s, items: [it], subsections: [] }} /></div></article>)}{visible(s.subsections).map((g) => <div key={g.id} className="fd-stop"><div><h3>{g.title}</h3><Body s={g} /></div></div>)}
    </div>
  );
}

/** the crowd: two rows walking both ways, and the owner standing still in front */
function Crowd({ c, still }: { c: PortfolioContent; still?: boolean }) {
  const box = useRef<HTMLDivElement>(null), [live, setLive] = useState(false), walkers = useMemo(() => Array.from({ length: 34 }, (_, i) => ({ look: passer(i + 1), row: i % 2, left: i % 4 < 2, time: 46 + ((i * 37) % 30), at: (Math.floor(i / 2) + ((i * 7) % 5) * 0.08) / 17, lift: ((i * 53) % 7) - 3 })), []);
  useEffect(() => { const el = box.current; if (!el || still) return; const io = new IntersectionObserver(([x]) => setLive(x.isIntersecting)); io.observe(el); return () => io.disconnect(); }, [still]);
  const first = c.name.trim().split(/\s+/)[0] || "Hello", row = (r: number) => walkers.filter((w) => w.row === r).map((w, i) => <span key={i} className="fd-walk" data-left={w.left ? "" : undefined} style={{ "--t": `${w.time}s`, "--at": w.left ? 1 - w.at : w.at, "--d": `${-w.at * w.time}s`, "--y": `${w.lift}px` } as CSSProperties}><span style={{ animationDelay: `${-i * 0.17}s` }}><Person look={w.look} line /></span></span>);
  return <div className="fd-crowd" ref={box} data-live={live ? "" : undefined} aria-hidden><b style={{ "--n": Math.max(4, first.length) } as CSSProperties}>{first}</b><div className="fd-row fd-r0">{row(0)}</div><div className="fd-row fd-r1">{row(1)}</div><div className="fd-me"><Person look={personOf(c.theme.person)} line accent="var(--accent)" /></div></div>;
}

export default function Folders({ c, footer, still }: { c: PortfolioContent; footer?: ReactNode; still?: boolean }) {
  const e = useEdit(), a = useAnchor(), hero = useProgress(still), secs = sectionsOf(c, !!e), big = rows(c.headline || c.name), first = c.name.trim().split(/\s+/)[0], reach = c.email || c.socials.length > 0;
  return (
    <div className="fd">
      <header className="fd-hero" ref={hero}>
        {e ? <Headline c={c} className="fd-edit" /> : <p className="fd-big" style={{ "--n": Math.max(...big.map((x) => x.length), 5) + 2, "--rows": big.length } as CSSProperties}>{big.map((x) => <span key={x}>{x}</span>)}</p>}
        <div className="fd-stand" aria-hidden><Person look={personOf(c.theme.person)} line accent="var(--accent)" /></div>
        <div className="fd-under">{c.location && <span>{c.location}</span>}<Socials c={{ ...c, location: undefined }} /></div>
      </header>
      <section className="fd-hi"><Scene /><h1 style={{ "--n": longest(first) } as CSSProperties}>{e ? <Name c={c} /> : <><span className="fd-name">{c.name}</span>Hi, I&rsquo;m {first}.</>}</h1><div><Pitch c={c} /><Stats c={c} /></div></section>
      <SortSections ids={secs.map((s) => s.id)}>
        {secs.map((s) => (
          <section key={s.id} id={a(s.id)} className={`fd-sec${s.hidden ? " pf-ed-hidden" : ""}`} data-kind={s.kind}>
            <SecTitle s={s} as="h2" className="fd-h" />
            {s.kind === "projects" && !e ? <div className="fd-folders">{visible(s.items).map((it, k) => <Folder key={it.id} it={it} k={k} />)}{visible(s.subsections).map((g) => <div key={g.id} className="fd-wide"><h3>{g.title}</h3><Body s={g} /></div>)}</div> : s.kind === "experience" ? <Winding s={s} still={still} /> : <div className="fd-body"><Body s={s} /></div>}
          </section>
        ))}
      </SortSections>
      {!e && <section className="fd-talk"><h2>{reach ? <>Let&rsquo;s talk.</> : <>See you around.</>}</h2><div>{c.email && <a href={`mailto:${c.email}`} className="fd-mail">{c.email}</a>}<Socials c={{ ...c, email: undefined }} />{footer}</div></section>}
      {!e && <Crowd c={c} still={still} />}
    </div>
  );
}
