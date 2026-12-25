"use client";
// The row of small previews under a project, in every design. Each one is a real miniature of what opens.
import { useContext } from "react";
import type { PItem } from "@/lib/portfolio/model";
import { firstDrawing, nameOf, showsOf, type Show } from "@/lib/portfolio/shows/model";
import { embedOf } from "@/lib/portfolio/shows/video";
import { useEdit } from "../Editable";
import { ShowsCtx } from "./ctx";
import { MiniDiagram } from "./Diagram";
import { LooksCtx } from "./draw/ctx";
import { Thumb } from "./draw/Picker";
import { parse } from "@/lib/portfolio/shows/mermaid";
import { kindOf, type Looks } from "@/lib/portfolio/shows/drawings";
import { MiniPlot } from "./Plot";
import "./shows.css";

const host = (u: string) => { try { return new URL(u).host.replace(/^www\./, ""); } catch { return u; } };
const Pic = ({ src }: { src: string }) => (
  // eslint-disable-next-line @next/next/no-img-element -- the owner's own picture
  <img src={src} alt="" loading="lazy" decoding="async" />
);
function MiniDrawing({ code, looks }: { code: string; looks?: Looks }) { const all = useContext(LooksCtx), d = parse(code), k = d && kindOf(d), l = (k && (looks?.[k] ?? all[k])) || "plain"; return l === "plain" ? <MiniDiagram code={code} /> : <Thumb code={code} look={l} />; }
export function Mini({ s }: { s: Show }) {
  switch (s.kind) {
    case "screens": { const x = s.shots.find((y) => y.frame !== "phone") ?? s.shots[0]; return <><Pic src={x.src} />{s.shots.length > 1 && <em>{s.shots.length}</em>}</>; }
    case "live": return s.poster ? <><Pic src={s.poster} /><em>Live</em></> : <span className="pm-host"><i /><i /><i /><b>{host(s.url)}</b></span>;
    case "api": { const c = s.calls[0]; return <span className="pm-mono"><b>{c.method} {c.path}</b>{c.saved && <u>{c.saved.status} · {c.saved.ms} ms</u>}<s>{(c.saved?.body ?? "").replace(/\s+/g, " ").slice(0, 110)}</s></span>; }
    case "results": return s.charts[0] ? <MiniPlot c={s.charts[0]} /> : s.tiles[0] ? <span className="pm-big"><b>{s.tiles[0].value}</b><u>{s.tiles[0].label}</u></span> : <span className="pm-rows">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</span>;
    case "design": case "ai": { const d = firstDrawing(s.pages); return d ? <MiniDrawing code={d} looks={s.looks} /> : <span className="pm-rows">{[0, 1, 2, 3, 4].map((i) => <i key={i} />)}</span>; }
    case "example": { const p = s.pairs[0]; return p.after.type === "image" ? <Pic src={p.after.value} /> : <span className="pm-pair"><u>{p.before.type === "audio" ? "Recording" : p.before.value.slice(0, 60)}</u><b>{p.after.type === "audio" ? "Recording" : p.after.value.slice(0, 80)}</b></span>; }
    case "terminal": return <span className="pm-mono" data-dark="">{s.runs.slice(0, 2).map((r, i) => <span key={i}><b>$ {r.cmd}</b><s>{r.out.split("\n")[0].slice(0, 60)}</s></span>)}</span>;
    case "video": { const src = s.poster ?? embedOf(s.url).poster; return <>{src && <Pic src={src} />}<span className="pm-play" /></>; }
  }
}

export function Strip({ it, max = 6 }: { it: PItem; max?: number }) {
  const e = useEdit(), { open, manage } = useContext(ShowsCtx), all = showsOf(it), add = e && manage && it.kind === "project"; if (!all.length && !add) return null;
  return <div className="pv-strip" role="group" aria-label={`Previews of ${it.title}`}>
    {all.slice(0, max).map((s) => <button key={s.id} type="button" className="pv-mini" data-kind={s.kind} onClick={(ev) => { ev.preventDefault(); ev.stopPropagation(); open?.(it, s.id); }}><span className="pv-pic"><Mini s={s} /></span><span className="pv-cap">{nameOf(s)}</span></button>)}
    {all.length > max && <button type="button" className="pv-more" onClick={() => open?.(it)}>{all.length - max} more</button>}
    {add && <button type="button" className="pv-more" onClick={(ev) => { ev.stopPropagation(); manage(it.id); }}>{it.shows?.length ? "Change previews" : "+ Add previews"}</button>}
  </div>;
}
