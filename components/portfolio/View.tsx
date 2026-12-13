"use client";
// The portfolio renderer (req6 P2, P3, P9, P14): one component for the editor preview, the layout gallery and the
// public page, so what you edit is what visitors get. Four layouts share the same section renderers.
import "./portfolio.css";
import { Newsreader } from "next/font/google";
import { createContext, useContext, useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { dateRange, DEFAULT_ACCENT, type Layout, type PItem, type PortfolioContent, type PSection } from "@/lib/portfolio/model";

const serif = Newsreader({ subsets: ["latin"], variable: "--pf-serif", style: ["normal", "italic"], weight: ["300", "400", "500"] });

type Mode = "light" | "dark";
export interface ViewProps {
  content: PortfolioContent;
  layout?: Layout;              // override (gallery page, picker)
  mode?: Mode;                  // fixed mode (gallery); otherwise the theme's mode / the visitor's device
  embedded?: boolean;           // inside the editor or gallery: no fixed chrome, nav scrolls the container
  showToggle?: boolean;
  footer?: ReactNode;
  motion?: boolean;
}

const LEVEL_DOTS = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 } as const;
const visible = <T extends { hidden?: boolean }>(xs: T[]) => xs.filter((x) => !x.hidden);
const host = (u?: string) => (u ? u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : "");

function useSystemMode(): Mode {
  const [m, setM] = useState<Mode>("light");
  useEffect(() => {
    const q = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setM(q.matches ? "dark" : "light");
    on(); q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return m;
}

// ---------------------------------------------------------------- pieces shared by every layout
function Row({ it, dateCol = true }: { it: PItem; dateCol?: boolean }) {
  const date = dateRange(it);
  const title = <>{it.title}{it.subtitle && <span className="pf-row-sub"> · {it.subtitle}</span>}</>;
  return (
    <li className="pf-row">
      {dateCol && <div className="pf-row-date">{date}</div>}
      <div>
        <h3 className="pf-row-title">
          {it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{title}<span className="pf-arrow" aria-hidden>↗</span></a> : title}
          {it.value && <span className="pf-row-value">{it.value}</span>}
        </h3>
        {it.description && <p className="pf-row-line">{it.description}</p>}
        {it.tags.length > 0 && <div className="pf-tags">{it.tags.map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
        {it.bullets.length > (it.description && it.bullets[0]?.startsWith(it.description.slice(0, 30)) ? 1 : 0) && (
          <details className="pf-more"><summary>more</summary><ul>{it.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul></details>
        )}
      </div>
    </li>
  );
}

function Skills({ s }: { s: PSection }) {
  const pill = (it: PItem) => (
    <span key={it.id} className="pf-skill" title={it.level ? `${it.title}: ${it.level}` : it.title}>
      <span className="pf-skill-name">{it.title}</span>
      {it.level && <span className="pf-dots" aria-label={it.level}>{[1, 2, 3, 4].map((n) => <i key={n} className={n <= LEVEL_DOTS[it.level!] ? "on" : ""} />)}</span>}
    </span>
  );
  const groups = visible(s.subsections);
  return (
    <div>
      {visible(s.items).length > 0 && <div className="pf-skills">{visible(s.items).map(pill)}</div>}
      {groups.map((g) => <div key={g.id} className="pf-skillgroup"><div className="pf-label">{g.title}</div><div className="pf-skills">{visible(g.items).map(pill)}</div></div>)}
    </div>
  );
}

function Compact({ items }: { items: PItem[] }) {
  return (
    <ul className="pf-compact">
      {items.map((it) => (
        <li key={it.id}>
          <span>{it.url ? <a className="pf-link" href={it.url} target="_blank" rel="noreferrer">{it.title || host(it.url)}</a> : it.title}{it.subtitle && <span className="pf-muted"> · {it.subtitle}</span>}{it.description && <span className="pf-faint"> · {it.description}</span>}</span>
          <span className="pf-faint">{dateRange(it)}</span>
        </li>
      ))}
    </ul>
  );
}

function Body({ s, dateCol = true }: { s: PSection; dateCol?: boolean }) {
  const items = visible(s.items);
  if (s.kind === "about") return <div className="pf-about">{items.map((it) => <p key={it.id}>{it.description}</p>)}</div>;
  if (s.kind === "skills") return <Skills s={s} />;
  if (s.kind === "education" || s.kind === "certifications" || s.kind === "links") return <Compact items={items} />;
  if (items.every((i) => i.kind === "text")) return <div className="pf-about">{items.map((it) => <p key={it.id}>{it.title && <b>{it.title}. </b>}{it.description}</p>)}</div>;
  return (
    <>
      <ul className="pf-list">{items.map((it) => <Row key={it.id} it={it} dateCol={dateCol} />)}</ul>
      {visible(s.subsections).map((sub) => <div key={sub.id} style={{ marginTop: 28 }}><div className="pf-label" style={{ marginBottom: 8 }}>{sub.title}</div><Body s={sub} dateCol={dateCol} /></div>)}
    </>
  );
}

function Stats({ c }: { c: PortfolioContent }) {
  if (!c.stats.length) return null;
  return <div className="pf-stats">{c.stats.map((x, i) => <div key={i} className="pf-stat"><b>{x.value}</b><span>{x.label}</span></div>)}</div>;
}

function Socials({ c }: { c: PortfolioContent }) {
  const all = [...c.socials, ...(c.email ? [{ label: "Email", url: `mailto:${c.email}` }] : [])];
  if (!all.length && !c.location) return null;
  return (
    <div className="pf-socials">
      {all.map((s) => <a key={s.url} href={s.url} target={s.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" className="pf-link">{s.label}<span className="pf-arrow" aria-hidden>↗</span></a>)}
      {c.location && <span className="pf-faint">{c.location}</span>}
    </div>
  );
}

/** Section anchor ids are unique per rendered portfolio (the gallery shows several at once). */
const Uid = createContext("pf");
const useAnchor = () => { const u = useContext(Uid); return (id: string) => `${u}-${id}`; };

const sectionsOf = (c: PortfolioContent) => visible(c.sections).filter((s) => visible(s.items).length || visible(s.subsections).length);

// ---------------------------------------------------------------- layouts
function Split({ c, embedded }: { c: PortfolioContent; embedded?: boolean }) {
  const secs = sectionsOf(c);
  const a = useAnchor();
  const [active, setActive] = useState<string | undefined>(secs[0]?.id);
  useEffect(() => {
    const els = secs.map((s) => document.getElementById(a(s.id))).filter(Boolean) as HTMLElement[];
    const io = new IntersectionObserver((es) => { const v = es.filter((e) => e.isIntersecting).sort((x, y) => x.boundingClientRect.top - y.boundingClientRect.top)[0]; if (v) setActive((v.target as HTMLElement).dataset.sec); }, { rootMargin: "-20% 0px -60% 0px" });
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [secs.map((s) => s.id).join()]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="pf-split">
      <aside className="pf-split-aside">
        <h1>{c.name}</h1>
        {c.headline && <div className="pf-headline">{c.headline}</div>}
        {c.pitch && <p className="pf-pitch">{c.pitch}</p>}
        <nav className="pf-nav" aria-label="Sections">
          {secs.map((s) => <a key={s.id} href={`#${a(s.id)}`} aria-current={active === s.id} onClick={embedded ? (e) => { e.preventDefault(); document.getElementById(a(s.id))?.scrollIntoView({ behavior: "smooth", block: "start" }); } : undefined}>{s.title}</a>)}
        </nav>
        <Socials c={c} />
      </aside>
      <main className="pf-split-main">
        {c.stats.length > 0 && <Stats c={c} />}
        {secs.map((s) => <section key={s.id} id={a(s.id)} data-sec={s.id} aria-label={s.title} className="pf-reveal"><h2 className="pf-sechead pf-label">{s.title}</h2><Body s={s} /></section>)}
      </main>
    </div>
  );
}

function Column({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  return (
    <div className="pf-column">
      <header className="pf-reveal">
        <h1>{c.name}</h1>
        {c.headline && <div className="pf-headline">{c.headline}</div>}
        {c.pitch && <p className="pf-pitch">{c.pitch}</p>}
        <div style={{ marginTop: 18 }}><Socials c={c} /></div>
        <Stats c={c} />
      </header>
      {sectionsOf(c).map((s) => <section key={s.id} id={a(s.id)} className="pf-reveal"><span className="pf-label">{s.title}</span><Body s={s} /></section>)}
      {footer && <footer>{footer}</footer>}
    </div>
  );
}

function Editorial({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  return (
    <div className="pf-editorial">
      <header className="pf-reveal">
        <h1>{c.name}</h1>
        {c.headline && <div className="pf-headline">{c.headline}</div>}
        {c.pitch && <p className="pf-pitch">{c.pitch}</p>}
        <div className="pf-meta"><Socials c={c} /></div>
      </header>
      {c.stats.length > 0 && <Stats c={c} />}
      {sectionsOf(c).map((s, i) => (
        <section key={s.id} id={a(s.id)} className="pf-ed-section pf-reveal">
          <div className="pf-ed-label"><span className="pf-ed-num">{String(i + 1).padStart(2, "0")}</span><h2 className="pf-ed-title">{s.title}</h2></div>
          <div><Body s={s} /></div>
        </section>
      ))}
      {footer && <div style={{ paddingTop: 40 }}>{footer}</div>}
    </div>
  );
}

const hue = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
function Cover({ it, accent }: { it: PItem; accent: string }) {
  if (it.image) return (
    <div className="pf-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- any image URL the owner pastes; next/image would need every host configured */}
      <img src={it.image} alt="" loading="lazy" />
    </div>
  );
  // a quiet generated cover: soft duotone from the accent and a hue from the title, a faint grid, the name and stack
  const h = hue(it.title);
  const bg = `radial-gradient(90% 120% at 100% 0%, color-mix(in oklab, ${accent} 26%, var(--soft)) 0%, transparent 70%), linear-gradient(160deg, color-mix(in oklab, hsl(${h} 40% 55%) 14%, var(--soft)), var(--soft))`;
  return <div className="pf-cover"><div className="pf-cover-gen" style={{ background: bg }}><em>{it.tags.slice(0, 3).join(" · ")}</em><span>{it.title}</span></div></div>;
}

function Gallery({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  const secs = sectionsOf(c);
  const projects = secs.find((s) => s.kind === "projects");
  const rest = secs.filter((s) => s !== projects);
  const left = rest.filter((s) => ["experience", "about", "custom"].includes(s.kind));
  const right = rest.filter((s) => !left.includes(s));
  return (
    <div className="pf-gallery">
      <header className="pf-reveal">
        <div><h1>{c.name}</h1>{c.headline && <div className="pf-headline">{c.headline}</div>}</div>
        <div style={{ display: "grid", gap: 16 }}>{c.pitch && <p className="pf-pitch">{c.pitch}</p>}<Socials c={c} /></div>
      </header>
      {c.stats.length > 0 && <Stats c={c} />}
      {projects && (
        <section id={a(projects.id)}>
          <span className="pf-label">{projects.title}</span>
          <div className="pf-grid">
            {visible(projects.items).map((it, i) => (
              <article key={it.id} className={`pf-card pf-reveal${i === 0 ? " wide" : ""}`}>
                <Cover it={it} accent={c.theme.accent} />
                <div className="pf-card-body">
                  <h3>{it.url ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{it.title}<span className="pf-arrow" aria-hidden>↗</span></a> : it.title}{it.value && <span className="pf-row-value">{it.value}</span>}</h3>
                  {it.description && <p className="pf-muted" style={{ fontSize: 14 }}>{it.description}</p>}
                  {it.tags.length > 0 && <div className="pf-tags">{it.tags.slice(0, 4).map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
                </div>
              </article>
            ))}
          </div>
        </section>
      )}
      <section className="pf-two">
        <div style={{ display: "grid", gap: 56, alignContent: "start" }}>{left.map((s) => <div key={s.id} id={a(s.id)}><span className="pf-label" style={{ display: "block", marginBottom: 14 }}>{s.title}</span><Body s={s} /></div>)}</div>
        <div style={{ display: "grid", gap: 56, alignContent: "start" }}>{right.map((s) => <div key={s.id} id={a(s.id)}><span className="pf-label" style={{ display: "block", marginBottom: 14 }}>{s.title}</span><Body s={s} /></div>)}</div>
      </section>
      {footer && <div style={{ marginTop: 80 }}>{footer}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- the frame
export function PortfolioView({ content: c, layout, mode, embedded, showToggle, footer, motion = true }: ViewProps) {
  const sys = useSystemMode();
  const [pick, setPick] = useState<"system" | Mode | null>(null);
  const themeMode = pick ?? c.theme.mode;
  const m: Mode = mode ?? (themeMode === "system" ? sys : themeMode);
  const lay = layout ?? c.theme.layout ?? "split";
  useEffect(() => {
    const open = () => document.querySelectorAll<HTMLDetailsElement>(".pf details").forEach((d) => { d.open = true; });
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  const style = useMemo(() => ({ "--accent": c.theme.accent || DEFAULT_ACCENT } as CSSProperties), [c.theme.accent]);
  const empty = !sectionsOf(c).length && !c.pitch;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <Uid.Provider value={`pf${uid}`}>
    <div className={`pf ${serif.variable}${embedded ? " pf-embedded" : ""}`} data-mode={m} data-layout={lay} data-type={c.theme.typography} data-motion={motion ? "on" : "off"} style={style}>
      {showToggle && (
        <div className="pf-toggle" role="group" aria-label="Colour theme">
          {([["light", Sun], ["system", Monitor], ["dark", Moon]] as const).map(([k, I]) => <button key={k} aria-pressed={(pick ?? c.theme.mode) === k} aria-label={`${k} theme`} title={k === "system" ? "Match my device" : `${k[0].toUpperCase()}${k.slice(1)}`} onClick={() => setPick(k)}><I size={14} /></button>)}
        </div>
      )}
      <div className="pf-c">
      {empty ? (
        <div className="pf-empty"><div><h1 style={{ fontSize: 28 }}>{c.name}</h1><p className="pf-muted" style={{ marginTop: 10 }}>This portfolio is still being written. Check back soon.</p></div></div>
      ) : lay === "column" ? <Column c={c} footer={footer} /> : lay === "editorial" ? <Editorial c={c} footer={footer} /> : lay === "gallery" ? <Gallery c={c} footer={footer} /> : (
        <><Split c={c} embedded={embedded} />{footer && <div style={{ maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 5vw, 64px) 48px" }}>{footer}</div>}</>
      )}
      </div>
    </div>
    </Uid.Provider>
  );
}

export const LAYOUTS: { id: Layout; name: string; hint: string }[] = [
  { id: "split", name: "Split", hint: "A fixed column with your name and sections; content scrolls beside it. Calm even with a lot to show." },
  { id: "column", name: "Column", hint: "One narrow column, text first, one line per entry. Minimal." },
  { id: "editorial", name: "Editorial", hint: "A large serif name, numbered sections, wide margins. A magazine feel." },
  { id: "gallery", name: "Gallery", hint: "Projects first, as a grid of cards. For project-heavy and design-minded work." },
];
