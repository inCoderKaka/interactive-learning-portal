"use client";
// The portfolio renderer (req6 P2, P3, P9, P14): one component for the editor preview, the layout gallery and the
// public page, so what you edit is what visitors get. Four layouts share the same section renderers.
import { PortfolioCat } from "@/components/cat/PortfolioCat";
import "./portfolio.css";
import { Newsreader } from "next/font/google";
import dynamic from "next/dynamic";
import { useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { CATALOGUE } from "@/lib/looks/catalogue";
import { DEFAULT_ACCENT, type Layout, type PortfolioContent } from "@/lib/portfolio/model";
import { Ambience } from "./Ambience";
import { AddHere, EditCtx, EditDnd, EdItem, SortList, SortSections, T, useEdit, type EditApi } from "./Editable";
import { AmbCtx, Body, Cover, Headline, Name, Pitch, Points, SecTitle, sectionsOf, shown, Socials, Stats, Uid, useAnchor, useUp, Verified } from "./Pieces";
import { ShowsHost } from "./shows/Panel";
import type { Source } from "./shows/run";
import { Strip } from "./shows/Strip";

// the bigger designs come with their own code, fetched only by the portfolios that use them
const Doors = dynamic(() => import("./designs/Doors")), Folders = dynamic(() => import("./designs/Folders")), Computer = dynamic(() => import("./designs/Computer")), Meet = dynamic(() => import("./designs/Meet")), Typewriter = dynamic(() => import("./designs/Typewriter")), Planets = dynamic(() => import("./designs/Planets")), Journey = dynamic(() => import("./designs/Journey")), Room = dynamic(() => import("./designs/Room"));

const serif = Newsreader({ subsets: ["latin"], variable: "--pf-serif", style: ["normal", "italic"], weight: ["300", "400", "500"] });

type Mode = "light" | "dark";
/** designs whose picture is a night one: they open dark unless the owner or the visitor chooses light */
/** designs with scenery of their own from edge to edge: the ambience goes inside it (Pieces: Scene) */
export const SCENIC = new Set<Layout>(["journey", "planets", "room", "computer", "typewriter", "meet"]);
const NIGHT = new Set<Layout>(["planets", "doors", "folders"]);
export interface ViewProps {
  content: PortfolioContent;
  layout?: Layout;              // override (gallery page, picker)
  mode?: Mode;                  // fixed mode (gallery); otherwise the theme's mode / the visitor's device
  embedded?: boolean;           // inside the editor or gallery: no fixed chrome, nav scrolls the container
  showToggle?: boolean;
  footer?: ReactNode;
  motion?: boolean;
  edit?: EditApi;               // the editor: edit in place (P4)
  thumb?: boolean;              // a small preview: no ambience
  source?: Source;              // the shared page this is, so that API previews can be run by visitors
  manage?: (itemId: string) => void; // the editor: add or change a project's previews
}


export function useSystemMode(): Mode {
  const [m, setM] = useState<Mode>("light");
  useEffect(() => {
    const q = window.matchMedia("(prefers-color-scheme: dark)");
    const on = () => setM(q.matches ? "dark" : "light");
    on(); q.addEventListener("change", on);
    return () => q.removeEventListener("change", on);
  }, []);
  return m;
}

// ---------------------------------------------------------------- layouts
function Split({ c, embedded }: { c: PortfolioContent; embedded?: boolean }) {
  const secs = sectionsOf(c, !!useEdit());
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
        <h1><Name c={c} /></h1>
        <Headline c={c} />
        <Pitch c={c} />
        <nav className="pf-nav" aria-label="Sections">
          {secs.map((s) => <a key={s.id} href={`#${a(s.id)}`} aria-current={active === s.id} onClick={embedded ? (e) => { e.preventDefault(); document.getElementById(a(s.id))?.scrollIntoView({ behavior: "smooth", block: "start" }); } : undefined}>{s.title}</a>)}
        </nav>
        <Socials c={c} />
      </aside>
      <main className="pf-split-main">
        <Stats c={c} />
        <SortSections ids={secs.map((s) => s.id)}>
          {secs.map((s) => <section key={s.id} id={a(s.id)} data-sec={s.id} aria-label={s.title} className={`pf-reveal${s.hidden ? " pf-ed-hidden" : ""}`}><SecTitle s={s} as="h2" className="pf-sechead pf-label" /><Body s={s} /></section>)}
        </SortSections>
      </main>
    </div>
  );
}

function Column({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  const secs = sectionsOf(c, !!useEdit());
  return (
    <div className="pf-column">
      <header className="pf-reveal">
        <h1><Name c={c} /></h1>
        <Headline c={c} />
        <Pitch c={c} />
        <div style={{ marginTop: 18 }}><Socials c={c} /></div>
        <Stats c={c} />
      </header>
      <SortSections ids={secs.map((s) => s.id)}>
        {secs.map((s) => <section key={s.id} id={a(s.id)} className={`pf-reveal${s.hidden ? " pf-ed-hidden" : ""}`}><SecTitle s={s} className="pf-label" /><Body s={s} /></section>)}
      </SortSections>
      {footer && <footer>{footer}</footer>}
    </div>
  );
}

function Editorial({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  const editing = !!useEdit();
  const secs = sectionsOf(c, editing);
  return (
    <div className="pf-editorial">
      <header className="pf-reveal">
        <h1><Name c={c} /></h1>
        <Headline c={c} />
        <Pitch c={c} />
        <div className="pf-meta"><Socials c={c} /></div>
      </header>
      {(c.stats.length > 0 || editing) && <Stats c={c} />}
      <SortSections ids={secs.map((s) => s.id)}>
        {secs.map((s, i) => (
          <section key={s.id} id={a(s.id)} className={`pf-ed-section pf-reveal${s.hidden ? " pf-ed-hidden" : ""}`}>
            <div className="pf-ed-label"><span className="pf-ed-num">{String(i + 1).padStart(2, "0")}</span><SecTitle s={s} as="h2" className="pf-ed-title" /></div>
            <div><Body s={s} /></div>
          </section>
        ))}
      </SortSections>
      {footer && <div style={{ paddingTop: 40 }}>{footer}</div>}
    </div>
  );
}

function Gallery({ c, footer }: { c: PortfolioContent; footer?: ReactNode }) {
  const a = useAnchor();
  const { e, up } = useUp();
  const secs = sectionsOf(c, !!e);
  const projects = secs.find((s) => s.kind === "projects");
  const rest = secs.filter((s) => s !== projects);
  const left = rest.filter((s) => ["experience", "about", "achievements", "publications", "custom"].includes(s.kind));
  const right = rest.filter((s) => !left.includes(s));
  return (
    <div className="pf-gallery">
      <header className="pf-reveal">
        <div><h1><Name c={c} /></h1><Headline c={c} /></div>
        <div style={{ display: "grid", gap: 16 }}><Pitch c={c} /><Socials c={c} /></div>
      </header>
      <Stats c={c} />
      {projects && (
        <section id={a(projects.id)}>
          <SecTitle s={projects} className="pf-label" />
          <SortList ids={shown(projects.items, !!e).map((x) => x.id)} grid>
          <div className="pf-grid">
            {shown(projects.items, !!e).map((it, i) => (
              <EdItem key={it.id} id={it.id} as="article" hidden={it.hidden} className={`pf-card pf-reveal${i === 0 ? " wide" : ""}`}>
                <Cover it={it} accent={c.theme.accent} />
                <div className="pf-card-body">
                  <h3>{it.url && !e ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{it.title}<span className="pf-arrow" aria-hidden>↗</span></a> : <T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Project" />}{(it.value || e) && <span className="pf-row-value"><T v={it.value} on={(v) => up(it.id, { value: v || undefined })} placeholder="note" /></span>}</h3>
                  {(it.description || e) && <p className="pf-muted" style={{ fontSize: 14 }}><T v={it.description} on={(v) => up(it.id, { description: v || undefined })} placeholder="One line about it." multiline /></p>}
                  {e ? <div className="pf-tags"><span className="pf-tag"><T v={it.tags.join(", ")} on={(v) => up(it.id, { tags: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="tags" /></span></div> : it.tags.length > 0 && <div className="pf-tags">{it.tags.slice(0, 5).map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
                  {!e && <Points it={it} lead={i === 0 ? 3 : 1} />}
                  <Strip it={it} />
                </div>
              </EdItem>
            ))}
          </div>
          </SortList>
          <AddHere section={projects.id} label="project" />
        </section>
      )}
      <section className="pf-two">
        {[left, right].map((col, k) => (
          <SortSections key={k} ids={col.map((s) => s.id)}>
            <div style={{ display: "grid", gap: 56, alignContent: "start" }}>{col.map((s) => <div key={s.id} id={a(s.id)} className={s.hidden ? "pf-ed-hidden" : undefined}><SecTitle s={s} className="pf-label pf-label-block" /><Body s={s} /></div>)}</div>
          </SortSections>
        ))}
      </section>
      {footer && <div style={{ marginTop: 80 }}>{footer}</div>}
    </div>
  );
}

// ---------------------------------------------------------------- the frame
export function PortfolioView({ content: c, layout, mode, embedded, showToggle, footer, motion = true, edit, thumb, source, manage }: ViewProps) {
  const sys = useSystemMode();
  const [pick, setPick] = useState<"system" | Mode | null>(null);
  const themeMode = pick ?? c.theme.mode;
  const lay = layout ?? c.theme.layout ?? "split";
  const m: Mode = mode ?? (themeMode !== "system" ? themeMode : pick === null && NIGHT.has(lay) ? "dark" : sys);
  useEffect(() => {
    const open = () => document.querySelectorAll<HTMLDetailsElement>(".pf details").forEach((d) => { d.open = true; });
    window.addEventListener("beforeprint", open);
    return () => window.removeEventListener("beforeprint", open);
  }, []);
  const amb = thumb ? "none" as const : c.theme.ambience, scene = useMemo(() => (edit || amb === "none" ? null : { kind: amb, accent: c.theme.accent || DEFAULT_ACCENT, dark: m === "dark", still: !motion }), [edit, amb, c.theme.accent, m, motion]);
  const style = useMemo(() => ({ "--accent": c.theme.accent || DEFAULT_ACCENT } as CSSProperties), [c.theme.accent]);
  const empty = !edit && !sectionsOf(c).length && !c.pitch;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <EditCtx.Provider value={edit ?? null}>
    <EditDnd>
    <Verified.Provider value={c.theme.verified}>
    <Uid.Provider value={`pf${uid}`}>
    <div className={`pf ${serif.variable}${embedded ? " pf-embedded" : ""}`} data-thumb={thumb ? "" : undefined} data-mode={m} data-layout={lay} data-type={c.theme.typography} data-motion={motion ? "on" : "off"} style={style}>
      {showToggle && (
        <div className="pf-toggle" role="group" aria-label="Colour theme">
          {([["light", Sun], ["system", Monitor], ["dark", Moon]] as const).map(([k, I]) => <button key={k} aria-pressed={(pick ?? c.theme.mode) === k} aria-label={`${k} theme`} title={k === "system" ? "Match my device" : `${k[0].toUpperCase()}${k.slice(1)}`} onClick={() => setPick(k)}><I size={14} /></button>)}
        </div>
      )}
      {/* the cat walks along the bottom of the window on the full page (not in the editor, thumbnails or the gallery) */}
      {!embedded && !thumb && motion && <PortfolioCat key={c.theme.layout} cat={c.theme.cat} dark={m === "dark"} />}
      <Ambience kind={!edit && SCENIC.has(lay) ? "none" : amb} dark={m === "dark"} accent={c.theme.accent || DEFAULT_ACCENT} embedded={embedded} motion={motion} parallax={c.theme.parallax} />
      <ShowsHost c={c} source={source} manage={manage} embedded={embedded}><AmbCtx.Provider value={scene}><div className="pf-c">
      {empty ? (
        <div className="pf-empty"><div><h1 style={{ fontSize: 28 }}>{c.name}</h1><p className="pf-muted" style={{ marginTop: 10 }}>This portfolio is still being written. Check back soon.</p></div></div>
      ) : lay === "doors" ? <Doors c={c} footer={footer} embedded={embedded} still={!motion} dark={m === "dark"} onMode={showToggle ? () => setPick(m === "dark" ? "light" : "dark") : undefined} /> : lay === "computer" ? <Computer c={c} footer={footer} embedded={embedded} still={!motion} dark={m === "dark"} onMode={showToggle ? () => setPick(m === "dark" ? "light" : "dark") : undefined} /> : lay === "meet" ? <Meet c={c} footer={footer} still={!motion} /> : lay === "typewriter" ? <Typewriter c={c} footer={footer} still={!motion} /> : lay === "planets" ? <Planets c={c} footer={footer} still={!motion} dark={m === "dark"} thumb={thumb} /> : lay === "journey" ? <Journey c={c} footer={footer} still={!motion} dark={m === "dark"} thumb={thumb} /> : lay === "room" ? <Room c={c} footer={footer} still={!motion} dark={m === "dark"} thumb={thumb} onMode={showToggle ? () => setPick(m === "dark" ? "light" : "dark") : undefined} /> : lay === "folders" ? <Folders c={c} footer={footer} still={!motion} /> : lay === "column" ? <Column c={c} footer={footer} /> : lay === "editorial" ? <Editorial c={c} footer={footer} /> : lay === "gallery" ? <Gallery c={c} footer={footer} /> : (
        <><Split c={c} embedded={embedded} />{footer && <div style={{ maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 5vw, 64px) 48px" }}>{footer}</div>}</>
      )}
      </div></AmbCtx.Provider></ShowsHost>
    </div>
    </Uid.Provider>
    </Verified.Provider>
    </EditDnd>
    </EditCtx.Provider>
  );
}

/** every design, whether or not it is offered to everyone (lib/looks decides that) */
export const LAYOUTS = CATALOGUE["portfolio-design"] as { id: Layout; name: string; hint: string }[];
