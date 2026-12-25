"use client";
// A data model one table at a time: the table in the middle with its fields, the tables it points at on the left, and the
// ones that point at it on the right. Choosing one of them moves there.
import { useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import type { Flow } from "@/lib/portfolio/shows/mermaid";
import { inWords } from "@/lib/portfolio/shows/mermaid";
import { flatten, relationsOf } from "@/lib/portfolio/shows/drawings";
import type { Plain } from "./Calls";
import { hue } from "./roles";

export function Focus({ d, title, bare }: Plain<Flow>) {
  const rel = useMemo(() => relationsOf(d), [d]), most = useMemo(() => [...d.nodes].sort((a, b) => rel.filter((r) => r.from === b.id || r.to === b.id).length - rel.filter((r) => r.from === a.id || r.to === a.id).length)[0].id, [d, rel]), [pickd, setAt] = useState(most), at = d.nodes.some((n) => n.id === pickd) ? pickd : most, t = d.nodes.find((n) => n.id === at)!, color = new Map(d.nodes.map((n, i) => [n.id, hue((i % 8) + 1)])), name = (id: string) => flatten(d.nodes.find((n) => n.id === id)!.label);
  const out = rel.filter((r) => r.from === at), into = rel.filter((r) => r.to === at && r.from !== at), box = useRef<HTMLDivElement>(null), [lines, setLines] = useState<{ w: number; h: number; l: { d: string; c: string }[] }>({ w: 0, h: 0, l: [] });
  // the lines between the cards follow wherever the cards end up
  useLayoutEffect(() => {
    const el = box.current; if (!el) return;
    const draw = () => { const W = el.offsetWidth, H = el.offsetHeight, k = el.getBoundingClientRect().width / W || 1, o = el.getBoundingClientRect(), of = (q: string) => { const e = el.querySelector(q); if (!e) return null; const r = e.getBoundingClientRect(); return { l: (r.left - o.left) / k, r: (r.right - o.left) / k, t: (r.top - o.top) / k, y: (r.top + r.height / 2 - o.top) / k }; }, mid = of(".dw-main"); if (!mid) return; const flatOut = of("[data-side]") && (of("[data-side=out]")?.r ?? 0) > mid.l + 10;
      const wire = (r: (typeof rel)[number], side: "out" | "in") => { const c = of(`[data-rel="${r.i}"]`), f = of(`[data-field="${side === "out" ? r.field : r.key}"]`) ?? { y: mid.t + 20 }; if (!c) return []; const x1 = side === "out" ? c.r : mid.r, x2 = side === "out" ? mid.l : c.l, y1 = side === "out" ? c.y : f.y, y2 = side === "out" ? f.y : c.y, m = (x1 + x2) / 2; return [{ d: `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`, c: color.get(side === "out" ? r.to : r.from)! }]; };
      setLines({ w: W, h: H, l: flatOut ? [] : [...out.filter((r) => r.to !== at).flatMap((r) => wire(r, "out")), ...into.flatMap((r) => wire(r, "in"))] }); };
    draw(); const ro = new ResizeObserver(draw); ro.observe(el); return () => ro.disconnect();
  }, [at, d]); // eslint-disable-line react-hooks/exhaustive-deps -- out, into and color all come from these two
  const card = (id: string, i: number, say: string, count: string) => <button key={i} type="button" data-rel={i} tabIndex={bare ? -1 : 0} disabled={id === at} style={{ "--c": color.get(id) } as CSSProperties} onClick={() => setAt(id)}><b>{name(id)}</b><span>{[say, count].filter(Boolean).join(" · ")}</span></button>;
  const howMany = (r: (typeof rel)[number]) => (r.ends[0] === "many" && r.ends[1] === "many" ? "many to many" : r.ends[0] === "many" ? "many to one" : "one to one");
  return <figure className="dg-fig" data-look="focus">
    <div className="dg-pane dw-focus" role="group" aria-label={`${title ?? "Data model"}. ${inWords(d)}`}>
      <div className="dw-tables" role="group" aria-label="Tables">{d.nodes.map((n) => <button key={n.id} type="button" tabIndex={bare ? -1 : 0} aria-pressed={n.id === at} style={{ "--c": color.get(n.id) } as CSSProperties} onClick={() => setAt(n.id)}><i />{flatten(n.label)}</button>)}</div>
      <div className="dw-near" ref={box}>
        <svg width={lines.w} height={lines.h} aria-hidden>{lines.l.map((l, i) => <path key={i} d={l.d} style={{ stroke: l.c }} />)}</svg>
        <div data-side="out"><small>Points at</small>{out.length ? out.map((r) => card(r.to, r.i, r.label, r.to === at ? "itself" : howMany(r))) : <p>Nothing</p>}</div>
        <div className="dw-main" key={bare ? "b" : at} style={{ "--c": color.get(at) } as CSSProperties} aria-live="polite"><h5>{flatten(t.label)}</h5>{t.fields?.length ? <dl>{t.fields.map((f, k) => <div key={k} data-field={k} data-key={f[2] || undefined}><dt>{f[0]}{f[2] && <em>{f[2]}</em>}</dt><dd>{f[1]}</dd></div>)}</dl> : <p>Its fields aren&apos;t listed.</p>}</div>
        <div data-side="in"><small>Used by</small>{into.length ? into.map((r) => card(r.from, r.i, r.label, howMany(r))) : <p>Nothing</p>}</div>
      </div>
    </div>
    {!bare && <div className="dg-bar"><p><span>{d.nodes.length} tables. Choose one to see what it is tied to.</span></p></div>}
    {title && <figcaption>{title}</figcaption>}
  </figure>;
}
