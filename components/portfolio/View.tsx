"use client";
// The portfolio renderer (req6 P2, P3, P9, P14): one component for the editor preview, the layout gallery and the
// public page, so what you edit is what visitors get. Four layouts share the same section renderers.
import { PortfolioCat } from "@/components/cat/PortfolioCat";
import "./portfolio.css";
import { Newsreader } from "next/font/google";
import { createContext, useContext, useEffect, useId, useMemo, useState, type CSSProperties, type ReactNode } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useDroppable } from "@dnd-kit/core";
import { dateRange, DEFAULT_ACCENT, type Layout, type PItem, type PortfolioContent, type PSection } from "@/lib/portfolio/model";
import { Ambience } from "./Ambience";
import { AddHere, EditCtx, EditDnd, EdItem, SectionTools, SortList, SortSections, T, updateItem, updateSection, useEdit, type EditApi } from "./Editable";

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
  edit?: EditApi;               // the editor: edit in place (P4)
  thumb?: boolean;              // a small preview: no ambience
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
// Every piece reads the edit context: on the public page it is null and the text is plain; in the editor each text is
// editable in place, rows and sections get hover tools, and lists are sortable (components/portfolio/Editable.tsx).
const useUp = () => { const e = useEdit(); return { e, up: (id: string, p: Partial<PItem>) => e?.set(updateItem(e.c, id, p)) }; };
const shown = <T extends { hidden?: boolean }>(xs: T[], editing: boolean) => (editing ? xs : visible(xs));

function Row({ it, dateCol = true }: { it: PItem; dateCol?: boolean }) {
  const { e, up } = useUp();
  const date = dateRange(it);
  const title = <><T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Title" />{(it.subtitle || e) && <span className="pf-row-sub"> · <T v={it.subtitle} on={(v) => up(it.id, { subtitle: v || undefined })} placeholder="Where" /></span>}</>;
  const more = it.bullets.length > (it.description && it.bullets[0]?.startsWith(it.description.slice(0, 30)) ? 1 : 0);
  return (
    <EdItem id={it.id} className="pf-row" hidden={it.hidden}>
      {dateCol && <div className="pf-row-date">{e ? <><T v={it.start} on={(v) => up(it.id, { start: v || undefined })} placeholder="from" /> — <T v={it.end} on={(v) => up(it.id, { end: v || undefined })} placeholder="to" /></> : date}</div>}
      <div>
        <h3 className="pf-row-title">
          {it.url && !e ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{title}<span className="pf-arrow" aria-hidden>↗</span></a> : title}
          {(it.value || e) && <span className="pf-row-value"><T v={it.value} on={(v) => up(it.id, { value: v || undefined })} placeholder="note" /></span>}
        </h3>
        {(it.description || e) && <p className="pf-row-line"><T v={it.description} on={(v) => up(it.id, { description: v || undefined })} placeholder="One line: what it was and the result." multiline /></p>}
        {e ? <div className="pf-tags"><span className="pf-tag"><T v={it.tags.join(", ")} on={(v) => up(it.id, { tags: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="tags, comma-separated" /></span></div>
          : it.tags.length > 0 && <div className="pf-tags">{it.tags.map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
        {e ? <div className="pf-more"><T as="div" className="pf-ed-bullets" v={it.bullets.join("\n")} on={(v) => up(it.id, { bullets: v.split("\n").map((x) => x.trim()).filter(Boolean) })} placeholder="More: one point per line (folded under “more”)" multiline /></div>
          : more && <details className="pf-more"><summary>more</summary><ul>{it.bullets.map((b, i) => <li key={i}>{b}</li>)}</ul></details>}
      </div>
    </EdItem>
  );
}

function Skills({ s }: { s: PSection }) {
  const { e, up } = useUp();
  const verifiedOn = useContext(Verified);
  const showVerified = (it: PItem) => verifiedOn && !!it.verified && !it.noVerify;
  const pill = (it: PItem) => (
    <EdItem key={it.id} id={it.id} as="span" className="pf-skill" hidden={it.hidden}>
      <span className="pf-skill-name" title={it.level ? `${it.title}: ${it.level}` : it.title}><T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Skill" /></span>
      {(it.level || e) && (
        <span className="pf-dots" aria-label={it.level ?? "no level"} title={e ? "Click to change the level" : undefined}
          onClick={e ? (ev) => { ev.stopPropagation(); const order = [undefined, "beginner", "intermediate", "advanced", "expert"] as const; up(it.id, { level: order[(order.indexOf(it.level) + 1) % order.length] }); } : undefined}
          style={e ? { cursor: "pointer" } : undefined}>
          {[1, 2, 3, 4].map((n) => <i key={n} className={it.level && n <= LEVEL_DOTS[it.level] ? "on" : ""} />)}
        </span>
      )}
      {showVerified(it) && <span className="pf-check" title={it.verified}>✓</span>}
    </EdItem>
  );
  const list = (g: PSection) => <Group id={g.id}><SortList ids={shown(g.items, !!e).map((x) => x.id)} grid><div className="pf-skills">{shown(g.items, !!e).map(pill)}{e && <AddHere section={g.id} label="skill" />}</div></SortList></Group>;
  const groups = shown(s.subsections, !!e);
  return (
    <div>
      {(shown(s.items, !!e).length > 0 || (e && !groups.length)) && list(s)}
      {groups.map((g) => <div key={g.id} className="pf-skillgroup"><div className="pf-label"><T v={g.title} on={(v) => e?.set(updateSection(e.c, g.id, { title: v }))} placeholder="Group" /></div>{list(g)}</div>)}
    </div>
  );
}

function Compact({ s }: { s: PSection }) {
  const { e, up } = useUp();
  const items = shown(s.items, !!e);
  return (
    <SortList ids={items.map((x) => x.id)}>
      <ul className="pf-compact">
        {items.map((it) => (
          <EdItem key={it.id} id={it.id} hidden={it.hidden}>
            <span>
              {it.url && !e ? <a className="pf-link" href={it.url} target="_blank" rel="noreferrer">{it.title || host(it.url)}</a> : <T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Title" />}
              {(it.subtitle || e) && <span className="pf-muted"> · <T v={it.subtitle} on={(v) => up(it.id, { subtitle: v || undefined })} placeholder="Where" /></span>}
              {it.description && <span className="pf-faint"> · <T v={it.description} on={(v) => up(it.id, { description: v || undefined })} /></span>}
              {e && s.kind === "links" && <span className="pf-faint"> · <T v={it.url} on={(v) => up(it.id, { url: v || undefined })} placeholder="https://" /></span>}
            </span>
            <span className="pf-faint">{e ? <T v={it.end} on={(v) => up(it.id, { end: v || undefined })} placeholder="year" /> : dateRange(it)}</span>
          </EdItem>
        ))}
      </ul>
      <AddHere section={s.id} label="item" />
    </SortList>
  );
}

function Body({ s, dateCol = true }: { s: PSection; dateCol?: boolean }) {
  const { e, up } = useUp();
  if (e?.folded?.has(s.id)) return <p className="pf-faint" style={{ fontSize: 13 }}>Folded in the editor.</p>;
  const items = shown(s.items, !!e);
  if (s.kind === "about" || (items.length > 0 && items.every((i) => i.kind === "text"))) return (
    <SortList ids={items.map((x) => x.id)}>
      <div className="pf-about">{items.map((it) => <EdItem key={it.id} id={it.id} as="div" hidden={it.hidden}><p>{(it.title || (e && s.kind !== "about")) && <b><T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Heading" />{it.title ? ". " : " "}</b>}<T v={it.description} on={(v) => up(it.id, { description: v })} placeholder="Write a paragraph." multiline /></p></EdItem>)}</div>
      <AddHere section={s.id} label="paragraph" />
    </SortList>
  );
  if (s.kind === "skills") return <Skills s={s} />;
  if (s.kind === "education" || s.kind === "certifications" || s.kind === "links") return <Compact s={s} />;
  return (
    <>
      <SortList ids={items.map((x) => x.id)}><Group id={s.id}><ul className="pf-list">{items.map((it) => <Row key={it.id} it={it} dateCol={dateCol} />)}</ul></Group></SortList>
      <AddHere section={s.id} label={s.kind === "experience" ? "role" : s.kind === "projects" ? "project" : "item"} />
      {shown(s.subsections, !!e).map((sub) => <div key={sub.id} style={{ marginTop: 28 }}><div className="pf-label" style={{ marginBottom: 8 }}><T v={sub.title} on={(v) => e?.set(updateSection(e.c, sub.id, { title: v }))} /></div><Body s={sub} dateCol={dateCol} /></div>)}
    </>
  );
}

function Stats({ c }: { c: PortfolioContent }) {
  const e = useEdit();
  if (!c.stats.length && !e) return null;
  const setStat = (i: number, p: Partial<{ value: string; label: string }>) => e?.set({ ...e.c, stats: e.c.stats.map((x, k) => (k === i ? { ...x, ...p } : x)) });
  return (
    <div className="pf-stats">
      {c.stats.map((x, i) => <div key={i} className="pf-stat"><b><T v={x.value} on={(v) => setStat(i, { value: v })} placeholder="10k" /></b><span><T v={x.label} on={(v) => setStat(i, { label: v })} placeholder="what it counts" /></span></div>)}
      {e && c.stats.length < 4 && <button type="button" className="pf-ed-add" onClick={() => e.set({ ...e.c, stats: [...e.c.stats, { value: "", label: "" }] })}>+ number</button>}
    </div>
  );
}

/** Name, role and pitch: editable in place in the editor. */
function Name({ c }: { c: PortfolioContent }) { const e = useEdit(); return <T v={c.name} on={(v) => e?.set({ ...e.c, name: v })} placeholder="Your name" />; }
function Headline({ c, className }: { c: PortfolioContent; className?: string }) { const e = useEdit(); return c.headline || e ? <div className={className ?? "pf-headline"}><T v={c.headline} on={(v) => e?.set({ ...e.c, headline: v })} placeholder="Your role" /></div> : null; }
function Pitch({ c }: { c: PortfolioContent }) { const e = useEdit(); return c.pitch || e ? <p className="pf-pitch"><T v={c.pitch} on={(v) => e?.set({ ...e.c, pitch: v })} placeholder="One line about you" multiline /></p> : null; }

/** A section heading with its editor tools. */
function SecTitle({ s, className, as = "span" }: { s: PSection; className?: string; as?: "span" | "h2" }) {
  const e = useEdit();
  const Tag = as;
  return <Tag className={className}><T v={s.title} on={(v) => e?.set(updateSection(e.c, s.id, { title: v }))} placeholder="Section" />{e && <SectionTools id={s.id} hidden={s.hidden} folded={e.folded?.has(s.id)} onFold={e.fold ? () => e.fold!(s.id) : undefined} />}</Tag>;
}

function Group({ id, children }: { id: string; children: ReactNode }) {
  const e = useEdit();
  const d = useDroppable({ id: `g:${id}`, disabled: !e });
  return e ? <div ref={d.setNodeRef} className={d.isOver ? "pf-ed-over" : undefined}>{children}</div> : <>{children}</>;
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

/** Practice-verified marks on or off for the whole portfolio (theme.verified). */
const Verified = createContext(true);

/** Section anchor ids are unique per rendered portfolio (the gallery shows several at once). */
const Uid = createContext("pf");
const useAnchor = () => { const u = useContext(Uid); return (id: string) => `${u}-${id}`; };

const sectionsOf = (c: PortfolioContent, editing = false) => (editing ? c.sections : visible(c.sections).filter((s) => visible(s.items).length || visible(s.subsections).length));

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
  const { e, up } = useUp();
  const secs = sectionsOf(c, !!e);
  const projects = secs.find((s) => s.kind === "projects");
  const rest = secs.filter((s) => s !== projects);
  const left = rest.filter((s) => ["experience", "about", "custom"].includes(s.kind));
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
                  {e ? <div className="pf-tags"><span className="pf-tag"><T v={it.tags.join(", ")} on={(v) => up(it.id, { tags: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="tags" /></span></div> : it.tags.length > 0 && <div className="pf-tags">{it.tags.slice(0, 4).map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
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
export function PortfolioView({ content: c, layout, mode, embedded, showToggle, footer, motion = true, edit, thumb }: ViewProps) {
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
  const empty = !edit && !sectionsOf(c).length && !c.pitch;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  return (
    <EditCtx.Provider value={edit ?? null}>
    <EditDnd>
    <Verified.Provider value={c.theme.verified}>
    <Uid.Provider value={`pf${uid}`}>
    <div className={`pf ${serif.variable}${embedded ? " pf-embedded" : ""}`} data-mode={m} data-layout={lay} data-type={c.theme.typography} data-motion={motion ? "on" : "off"} style={style}>
      {showToggle && (
        <div className="pf-toggle" role="group" aria-label="Colour theme">
          {([["light", Sun], ["system", Monitor], ["dark", Moon]] as const).map(([k, I]) => <button key={k} aria-pressed={(pick ?? c.theme.mode) === k} aria-label={`${k} theme`} title={k === "system" ? "Match my device" : `${k[0].toUpperCase()}${k.slice(1)}`} onClick={() => setPick(k)}><I size={14} /></button>)}
        </div>
      )}
      {/* the cat walks along the bottom of the window on the full page (not in the editor, thumbnails or the gallery) */}
      {!embedded && !thumb && motion && <PortfolioCat cat={c.theme.cat} dark={m === "dark"} />}
      <Ambience kind={thumb ? "none" : c.theme.ambience} dark={m === "dark"} accent={c.theme.accent || DEFAULT_ACCENT} embedded={embedded} motion={motion} parallax={c.theme.parallax} />
      <div className="pf-c">
      {empty ? (
        <div className="pf-empty"><div><h1 style={{ fontSize: 28 }}>{c.name}</h1><p className="pf-muted" style={{ marginTop: 10 }}>This portfolio is still being written. Check back soon.</p></div></div>
      ) : lay === "column" ? <Column c={c} footer={footer} /> : lay === "editorial" ? <Editorial c={c} footer={footer} /> : lay === "gallery" ? <Gallery c={c} footer={footer} /> : (
        <><Split c={c} embedded={embedded} />{footer && <div style={{ maxWidth: 1180, margin: "0 auto", padding: "0 clamp(20px, 5vw, 64px) 48px" }}>{footer}</div>}</>
      )}
      </div>
    </div>
    </Uid.Provider>
    </Verified.Provider>
    </EditDnd>
    </EditCtx.Provider>
  );
}

export const LAYOUTS: { id: Layout; name: string; hint: string }[] = [
  { id: "split", name: "Split", hint: "A fixed column with your name and sections; content scrolls beside it. Calm even with a lot to show." },
  { id: "column", name: "Column", hint: "One narrow column, text first, one line per entry. Minimal." },
  { id: "editorial", name: "Editorial", hint: "A large serif name, numbered sections, wide margins. A magazine feel." },
  { id: "gallery", name: "Gallery", hint: "Projects first, as a grid of cards. For project-heavy and design-minded work." },
];
