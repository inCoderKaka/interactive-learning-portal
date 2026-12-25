"use client";
// Two more looks for a call flow. Stage shows one message at a time, large, between the parts it passes. Trace lists every
// call with a bar from the step it was made to the step it was answered, one inside the other.
import { useEffect, useId, useMemo, useRef, type CSSProperties } from "react";
import { ArrowRight, CornerDownLeft } from "lucide-react";
import type { Sequence } from "@/lib/portfolio/shows/mermaid";
import { inWords } from "@/lib/portfolio/shows/mermaid";
import { flatten, roleOf, traceOf } from "@/lib/portfolio/shows/drawings";
import { hue, ROLE_ICON } from "./roles";
import { Bar, Packet, useWalk, useWidth } from "./walk";

export interface Plain<D> { d: D; title?: string; /** a small still picture: no controls */ bare?: boolean }
const nameOf = (d: Sequence) => new Map(d.actors.map((a) => [a.id, flatten(a.label)]));

export function Stage({ d, title, bare }: Plain<Sequence>) {
  const [box, width] = useWidth<HTMLDivElement>(), names = useMemo(() => nameOf(d), [d]), w = useWalk(d.steps.length, (i) => d.steps[i].label, bare ? Math.min(2, d.steps.length - 1) : 0), at = w.at ?? 0, s = d.steps[at], n = d.actors.length, W = Math.max(width || 640, n * 82), col = W / n, uid = useId().replace(/[^a-zA-Z0-9]/g, ""), x = (id: string) => (d.actors.findIndex((a) => a.id === id) + 0.5) * col, pane = useRef<HTMLDivElement>(null);
  const deep = (k: number) => 36 + Math.min(k, 4) * 15, far = Math.max(1, ...d.steps.filter((q) => !q.note).map((q) => Math.abs(d.actors.findIndex((a) => a.id === q.from) - d.actors.findIndex((a) => a.id === q.to)))), H = deep(far) + 16, bend = (a: string, b: string) => { const p = x(a), q = x(b), k = Math.round(Math.abs(p - q) / col); return k ? `M${p} 8Q${(p + q) / 2} ${deep(k) * 2} ${q} 12` : `M${p - 9} 8C${p - 34} 62 ${p + 34} 62 ${p + 10} 13`; };
  const past = [...new Map(d.steps.slice(0, at).filter((q) => !q.note).map((q) => [[q.from, q.to].sort().join("|"), bend(q.from, q.to)])).values()], line = s.note ? null : bend(s.from, s.to), longest = Math.max(...d.steps.map((q) => q.label.length));
  useEffect(() => { const el = pane.current; if (!el || el.scrollWidth <= el.clientWidth + 1) return; el.scrollTo({ left: (x(s.from) + x(s.to)) / 2 - el.clientWidth / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" }); }); // on a phone, the two parts talking are kept in view
  return <figure className="dg-fig" data-look="stage">
    <div className="dg-pane dw-stage" role="group" aria-label={`${title ?? "Call flow"}. ${inWords(d)}`}>
      <div ref={box}><div className="dw-scroll" ref={pane}><div style={{ width: W }}>
        <ol className="dw-cast" style={{ gridTemplateColumns: `repeat(${n}, minmax(0, 1fr))` }}>{d.actors.map((a) => { const I = ROLE_ICON[roleOf(a)]; return <li key={a.id} data-on={a.id === s.from || a.id === s.to ? "" : undefined} data-from={a.id === s.from && !s.note ? "" : undefined}><span><I size={21} strokeWidth={1.7} aria-hidden /></span><b>{flatten(a.label)}</b></li>; })}</ol>
        <svg width={W} height={H} viewBox={`0 0 ${W} ${H}`} aria-hidden><defs><marker id={`${uid}-t`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="9" markerHeight="9" markerUnits="userSpaceOnUse" orient="auto"><path d="M1 1L9 5L1 9Z" className="dw-tip" data-reply={s.reply ? "" : undefined} /></marker></defs>{past.map((p) => <path key={p} d={p} className="dw-past" />)}{line && <><path d={line} className="dw-now" data-reply={s.reply ? "" : undefined} markerEnd={`url(#${uid}-t)`} />{!bare && <Packet key={at} path={line} reply={s.reply} />}</>}</svg>
      </div></div></div>
      <div className="dw-message" style={{ minHeight: longest > 60 ? 150 : 122 }} aria-live={w.playing ? "off" : "polite"} key={bare ? "b" : at}>{s.inside && <em>{s.inside}</em>}<small>{s.note ? "Note" : s.from === s.to ? `${names.get(s.from)}, on its own` : <>{names.get(s.from)}<ArrowRight size={14} aria-label="to" />{names.get(s.to)}</>}</small><p data-long={s.label.length > 60 ? "" : undefined}>{flatten(s.label)}</p></div>
      <div className="dw-steps" role="group" aria-label="Steps">{d.steps.map((q, i) => <button key={i} type="button" tabIndex={bare ? -1 : 0} aria-label={`Step ${i + 1}: ${flatten(q.label)}`} aria-current={i === at ? "step" : undefined} data-done={i <= at ? "" : undefined} onClick={() => w.go(i)}><i /></button>)}</div>
    </div>
    {!bare && <Bar w={w} steps={d.steps.length} stop={false} said={<span>{d.steps.length} steps between {n} parts. Choose any mark to jump to it.</span>} />}
    {title && <figcaption>{title}</figcaption>}
  </figure>;
}

export function Trace({ d, title, bare }: Plain<Sequence>) {
  const rows = useMemo(() => traceOf(d), [d]), names = useMemo(() => nameOf(d), [d]), N = d.steps.length, w = useWalk(N, (i) => d.steps[i].label), of = new Map(d.actors.map((a, i) => [a.id, (i % 8) + 1])), at = w.at, called = d.actors.filter((a) => rows.some((r) => r.kind !== "note" && r.to === a.id)), list = useRef<HTMLOListElement>(null), live = (r: (typeof rows)[number]) => at !== null && (r.i === at || r.answered === at);
  useEffect(() => { if (at === null) return; const el = list.current?.querySelector<HTMLElement>("[data-on]"), host = el?.closest<HTMLElement>(".dg-pane"); if (!el || !host) return; const a = el.getBoundingClientRect(), b = host.getBoundingClientRect(); if (a.top < b.top || a.bottom > b.bottom) host.scrollBy({ top: a.top - b.top - b.height / 3 }); }, [at]);
  const step = at === null ? null : d.steps[at];
  return <figure className="dg-fig" data-look="trace">
    <div className="dg-pane dw-trace" role="group" aria-label={`${title ?? "Call flow"}, as a trace`} style={{ "--n": N } as CSSProperties}>
      <header><span>Call</span><span><i>Step 1</i><i>Step {N}</i></span></header>
      <ol ref={list}>{rows.map((r, k) => { const c = { "--c": hue(of.get(r.kind === "note" ? r.from : r.to) ?? 1), "--in": r.depth } as CSSProperties, span = r.end - r.start + 1; return <li key={r.i} style={c} data-kind={r.kind} data-on={live(r) ? "" : undefined} data-dim={at !== null && !live(r) ? "" : undefined}>
        {r.inside && <em>{r.inside}</em>}
        <button type="button" tabIndex={bare ? -1 : 0} aria-label={`${r.kind === "note" ? "Note" : `${names.get(r.from)} to ${names.get(r.to)}`}: ${flatten(r.label)}${r.answer ? `. Answer: ${flatten(r.answer)}` : ""}`} onClick={() => w.go(r.i)}>
          <span className="dw-call">{r.kind === "note" ? <u>{flatten(r.label)}</u> : <><b>{names.get(r.to)}</b><u>{flatten(r.label)}</u></>}</span>
          <span className="dw-lane">{r.kind !== "note" && <i style={{ left: `${(r.start / N) * 100}%`, width: `${(span / N) * 100}%`, animationDelay: `${k * 45}ms` }} />}{r.answer && <s style={r.end > N * 0.55 ? { right: `${((N - r.end - 1) / N) * 100}%` } : { left: `${(r.start / N) * 100}%` }}><CornerDownLeft size={12} aria-hidden />{flatten(r.answer)}</s>}</span>
        </button>
      </li>; })}</ol>
      {at !== null && <div className="dw-head-line" aria-hidden><i style={{ left: `${((at + 0.5) / N) * 100}%` }} /></div>}
      <ul className="dw-legend" aria-label="Parts">{called.map((a) => <li key={a.id} style={{ "--c": hue(of.get(a.id)!) } as CSSProperties}><i />{flatten(a.label)}</li>)}</ul>
    </div>
    {!bare && <Bar w={w} steps={N} said={step ? <><b>{names.get(step.from)}{step.from !== step.to && <> <span aria-label="to">→</span> {names.get(step.to)}</>}</b><span>{flatten(step.label)}</span></> : <span>Bars show the order of the steps, not how long they took.</span>} />}
    {title && <figcaption>{title}</figcaption>}
  </figure>;
}
