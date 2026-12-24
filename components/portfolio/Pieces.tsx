"use client";
// What every portfolio design is made of (req6): rows, skills, numbers, headings and links, editable in place in the
// editor. The designs in View.tsx and designs/ only decide where these go.
import { createContext, useContext, type ReactNode } from "react";
import { useDroppable } from "@dnd-kit/core";
import { dateRange, type Ambience as AmbienceKind, type PItem, type PortfolioContent, type PSection } from "@/lib/portfolio/model";
import { coverOf } from "@/lib/portfolio/shows/model";
import { Ambience } from "./Ambience";
import { AddHere, EdItem, SectionTools, SortList, T, updateItem, updateSection, useEdit } from "./Editable";
import { Strip } from "./shows/Strip";

const LEVEL_DOTS = { beginner: 1, intermediate: 2, advanced: 3, expert: 4 } as const;
export const visible = <T extends { hidden?: boolean }>(xs: T[]) => xs.filter((x) => !x.hidden);
const host = (u?: string) => (u ? u.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, "") : "");

// ---------------------------------------------------------------- pieces shared by every layout
// Every piece reads the edit context: on the public page it is null and the text is plain; in the editor each text is
// editable in place, rows and sections get hover tools, and lists are sortable (components/portfolio/Editable.tsx).
export const useUp = () => { const e = useEdit(); return { e, up: (id: string, p: Partial<PItem>) => e?.set(updateItem(e.c, id, p)) }; };
export const shown = <T extends { hidden?: boolean }>(xs: T[], editing: boolean) => (editing ? xs : visible(xs));

/** The points of an entry, without the one its first line already says. */
export const pointsOf = (it: PItem) => it.bullets.filter((b) => !it.description || !b.startsWith(it.description.slice(0, 40)));
/** True where there is room for every point, such as a window that fills the screen: nothing is folded away. */
export const Roomy = createContext(false);
/** The first few points, and the rest behind "3 more". One leftover is shown, not folded. */
export function Points({ it, lead }: { it: PItem; lead?: number }) {
  const roomy = useContext(Roomy), all = pointsOf(it), few = lead ?? (it.kind === "experience" ? (it.end === "present" ? 5 : 3) : it.kind === "project" ? 2 : 3), n = roomy || all.length <= few + 1 ? all.length : few; if (!all.length) return null;
  const li = (xs: string[]) => <ul className="pf-points">{xs.map((b, i) => <li key={i}>{b}</li>)}</ul>;
  return <>{li(all.slice(0, n))}{all.length > n && <details className="pf-more"><summary>{all.length - n} more</summary>{li(all.slice(n))}</details>}</>;
}

/** The ambience inside a design's own scenery, where the layer behind the page would be painted over. */
export const AmbCtx = createContext<{ kind: AmbienceKind; accent: string; dark: boolean; still: boolean } | null>(null);
export function Scene({ over, dark }: { over?: boolean; dark?: boolean }) { const a = useContext(AmbCtx); return a && a.kind !== "none" ? <Ambience kind={a.kind} accent={a.accent} dark={dark ?? a.dark} motion={!a.still} inside over={over} /> : null; }

export function Row({ it, dateCol = true, lead }: { it: PItem; dateCol?: boolean; lead?: number }) {
  const { e, up } = useUp();
  const date = dateRange(it);
  const title = <><T v={it.title} on={(v) => up(it.id, { title: v })} placeholder="Title" />{(it.subtitle || e) && <span className="pf-row-sub"> · <T v={it.subtitle} on={(v) => up(it.id, { subtitle: v || undefined })} placeholder="Where" /></span>}</>;
  return (
    <EdItem id={it.id} className="pf-row" hidden={it.hidden}>
      {dateCol && <div className="pf-row-date">{e ? <><T v={it.start} on={(v) => up(it.id, { start: v || undefined })} placeholder="from" /> — <T v={it.end} on={(v) => up(it.id, { end: v || undefined })} placeholder="to" /></> : date}</div>}
      <div>
        <h3 className="pf-row-title">
          {it.url && !e ? <a href={it.url} target="_blank" rel="noreferrer" className="pf-link">{title}<span className="pf-arrow" aria-hidden>↗</span></a> : title}
          {(it.value || e) && <span className="pf-row-value"><T v={it.value} on={(v) => up(it.id, { value: v || undefined })} placeholder="note" /></span>}
        </h3>
        {(it.description || e) && <p className="pf-row-line"><T v={it.description} on={(v) => up(it.id, { description: v || undefined })} placeholder="One line: what it was and the result." multiline /></p>}
        {!e && <Points it={it} lead={lead} />}
        {e ? <div className="pf-tags"><span className="pf-tag"><T v={it.tags.join(", ")} on={(v) => up(it.id, { tags: v.split(",").map((x) => x.trim()).filter(Boolean) })} placeholder="tags, comma-separated" /></span></div>
          : it.tags.length > 0 && <div className="pf-tags">{it.tags.map((t) => <span key={t} className="pf-tag">{t}</span>)}</div>}
        {e ? <ul className="pf-points pf-ed-points">{[...it.bullets, ""].map((b, i) => <li key={`${i}:${b}`} data-new={b ? undefined : ""}><T as="div" v={b} on={(v) => up(it.id, { bullets: [...it.bullets.slice(0, i), ...v.split("\n").map((x) => x.trim()), ...it.bullets.slice(i + 1)].filter(Boolean) })} placeholder="Add a point" /></li>)}</ul> : null}
        <Strip it={it} />
      </div>
    </EdItem>
  );
}

export function Skills({ s }: { s: PSection }) {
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

export function Compact({ s }: { s: PSection }) {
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

export function Body({ s, dateCol = true }: { s: PSection; dateCol?: boolean }) {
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
      <AddHere section={s.id} label={s.kind === "experience" ? "role" : s.kind === "projects" ? "project" : s.kind === "achievements" ? "achievement" : s.kind === "publications" ? "paper" : "item"} />
      {shown(s.subsections, !!e).map((sub) => <div key={sub.id} style={{ marginTop: 28 }}><div className="pf-label" style={{ marginBottom: 8 }}><T v={sub.title} on={(v) => e?.set(updateSection(e.c, sub.id, { title: v }))} /></div><Body s={sub} dateCol={dateCol} /></div>)}
    </>
  );
}

export function Stats({ c }: { c: PortfolioContent }) {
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

/** the longest word of a name, so that big type can shrink to fit it */
export const longest = (s: string) => Math.max(8, ...s.split(/\s+/).map((w) => w.length));

/** Name, role and pitch: editable in place in the editor. */
export function Name({ c }: { c: PortfolioContent }) { const e = useEdit(); return <T v={c.name} on={(v) => e?.set({ ...e.c, name: v })} placeholder="Your name" />; }
export function Headline({ c, className }: { c: PortfolioContent; className?: string }) { const e = useEdit(); return c.headline || e ? <div className={className ?? "pf-headline"}><T v={c.headline} on={(v) => e?.set({ ...e.c, headline: v })} placeholder="Your role" /></div> : null; }
export function Pitch({ c }: { c: PortfolioContent }) { const e = useEdit(); return c.pitch || e ? <p className="pf-pitch"><T v={c.pitch} on={(v) => e?.set({ ...e.c, pitch: v })} placeholder="One line about you" multiline /></p> : null; }

/** A section heading with its editor tools. */
export function SecTitle({ s, className, as = "span" }: { s: PSection; className?: string; as?: "span" | "h2" }) {
  const e = useEdit();
  const Tag = as;
  return <Tag className={className}><T v={s.title} on={(v) => e?.set(updateSection(e.c, s.id, { title: v }))} placeholder="Section" />{e && <SectionTools id={s.id} hidden={s.hidden} folded={e.folded?.has(s.id)} onFold={e.fold ? () => e.fold!(s.id) : undefined} />}</Tag>;
}

export function Group({ id, children }: { id: string; children: ReactNode }) {
  const e = useEdit();
  const d = useDroppable({ id: `g:${id}`, disabled: !e });
  return e ? <div ref={d.setNodeRef} className={d.isOver ? "pf-ed-over" : undefined}>{children}</div> : <>{children}</>;
}

export function Socials({ c }: { c: PortfolioContent }) {
  const all = [...c.socials, ...(c.email ? [{ label: "Email", url: `mailto:${c.email}` }] : [])];
  if (!all.length && !c.location) return null;
  return (
    <div className="pf-socials">
      {all.map((s) => <a key={s.url} href={s.url} target={s.url.startsWith("mailto:") ? undefined : "_blank"} rel="noreferrer" className="pf-link">{s.label}<span className="pf-arrow" aria-hidden>↗</span></a>)}
      {c.email && <span className="pf-onpaper">{c.email}</span>}
      {c.location && <span className="pf-faint">{c.location}</span>}
    </div>
  );
}

/** Practice-verified marks on or off for the whole portfolio (theme.verified). */
export const Verified = createContext(true);

/** Section anchor ids are unique per rendered portfolio (the gallery shows several at once). */
export const Uid = createContext("pf");
export const useAnchor = () => { const u = useContext(Uid); return (id: string) => `${u}-${id}`; };

export const sectionsOf = (c: PortfolioContent, editing = false) => (editing ? c.sections : visible(c.sections).filter((s) => visible(s.items).length || visible(s.subsections).length));

export const hue = (s: string) => { let h = 0; for (const ch of s) h = (h * 31 + ch.charCodeAt(0)) % 360; return h; };
/** A name like "languageIdentification" may break where its words meet, so it never runs off a card. */
export const soft = (s: string) => s.split(/(?<=[a-z])(?=[A-Z])|(?<=[-_/])/).flatMap((w, i) => (i ? [<wbr key={i} />, w] : [w]));
export function Cover({ it, accent }: { it: PItem; accent: string }) {
  const picture = coverOf(it); if (picture) return (
    <div className="pf-cover">
      {/* eslint-disable-next-line @next/next/no-img-element -- any image URL the owner pastes; next/image would need every host configured */}
      <img src={picture} alt="" loading="lazy" />
    </div>
  );
  // a quiet generated cover: soft duotone from the accent and a hue from the title, a faint grid, the name and stack
  const h = hue(it.title);
  const bg = `radial-gradient(90% 120% at 100% 0%, color-mix(in oklab, ${accent} 26%, var(--soft)) 0%, transparent 70%), linear-gradient(160deg, color-mix(in oklab, hsl(${h} 40% 55%) 14%, var(--soft)), var(--soft))`;
  return <div className="pf-cover"><div className="pf-cover-gen" style={{ background: bg }}><em>{it.tags.slice(0, 3).join(" · ")}</em><span style={{ "--n": Math.max(6, ...it.title.split(/\s+|(?<=[a-z])(?=[A-Z])|(?<=[-_/])/).map((w) => w.length)) } as React.CSSProperties}>{soft(it.title)}</span></div></div>;
}
