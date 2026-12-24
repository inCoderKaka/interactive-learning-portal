"use client";
// Charts for a project's results: training curves and comparisons. One axis, thin marks, the numbers on hover and as a table.
import { useMemo, useState, type KeyboardEvent, type PointerEvent } from "react";
import type { Chart, Grid } from "@/lib/portfolio/shows/model";
import { useWidth } from "./Diagram";

export const show = (n: number) => { const a = Math.abs(n); return a >= 1e6 ? `${+(n / 1e6).toFixed(2)}M` : a >= 1e4 ? `${+(n / 1e3).toFixed(1)}K` : a >= 1000 ? Math.round(n).toLocaleString("en-US") : a >= 100 ? String(+n.toFixed(1)) : a >= 1 || a === 0 ? String(+n.toFixed(2)) : String(+n.toPrecision(2)); };
/** about n round steps from lo to hi */
export function ticks(lo: number, hi: number, n = 4): number[] { if (hi <= lo) return [lo]; const raw = (hi - lo) / n, mag = 10 ** Math.floor(Math.log10(raw)), step = [1, 2, 2.5, 5, 10].map((k) => k * mag).find((s) => s >= raw * 0.999)!, out: number[] = []; for (let v = Math.ceil(lo / step - 1e-9) * step; v <= hi + step * 1e-6; v += step) out.push(+v.toPrecision(12)); return out; }

function table(c: Chart): Grid { const xs = [...new Set(c.series.flatMap((s) => s.points.map((p) => p[0])))].sort((a, b) => a - b); return { title: c.title, cols: [c.kind === "bar" ? c.x ?? "" : c.x ?? "x", ...c.series.map((s) => s.name)], rows: xs.map((x) => [c.kind === "bar" ? c.names?.[x] ?? show(x) : show(x), ...c.series.map((s) => { const p = s.points.find((q) => q[0] === x); return p ? show(p[1]) : ""; })]) }; }

export function GridView({ g, plain }: { g: Grid; plain?: boolean }) {
  // columns of numbers line up on the right
  const numeric = g.cols.map((_, i) => i > 0 && g.rows.filter((r) => r[i]).every((r) => /^[~<>≈±+−-]?\s*[$€₹]?\s*[\d.,]+\s*\S{0,6}(\s*\(.*\))?$/.test(r[i])));
  return <div className="pv-table" tabIndex={0} role="group" aria-label={g.title || "Table"}><table>{g.title && !plain && <caption>{g.title}</caption>}<thead><tr>{g.cols.map((c, i) => <th key={i} scope="col" data-num={numeric[i] ? "" : undefined}>{c}</th>)}</tr></thead><tbody>{g.rows.map((r, k) => <tr key={k} data-best={g.best === k ? "" : undefined}>{r.map((v, i) => (i ? <td key={i} data-num={numeric[i] ? "" : undefined}>{v}</td> : <th key={i} scope="row">{v}</th>))}</tr>)}</tbody></table></div>;
}

export function Plot({ c }: { c: Chart }) {
  const [box, w] = useWidth<HTMLDivElement>(), [at, setAt] = useState<number | null>(null), [asTable, setAsTable] = useState(false);
  const H = c.x ? 256 : 250, L = 46, R = c.kind === "line" ? 50 : 14, T = 20, B = c.x ? 40 : 34, W = Math.max(w, 260), bar = c.kind === "bar";
  const m = useMemo(() => {
    const all = c.series.flatMap((s) => s.points), xs = [...new Set(all.map((p) => p[0]))].sort((a, b) => a - b), ys = all.map((p) => p[1]), top = Math.max(...ys), low = Math.min(...ys);
    // bars start at zero; a curve that never comes near zero gets the room it needs
    const from = bar || low < (top - low) * 0.6 && low >= 0 ? Math.min(0, low) : low - (top - low) * 0.08, step = ticks(from, top + (top - from) * 0.06), lo = Math.min(from, step[0]), hi = Math.max(top + (top - from) * 0.06, step.at(-1)!);
    const y = (v: number) => T + (H - T - B) * (1 - (v - lo) / (hi - lo || 1)), band = (W - L - R) / xs.length, x = (v: number) => (bar ? L + band * (xs.indexOf(v) + 0.5) : L + (W - L - R) * ((v - xs[0]) / (xs.at(-1)! - xs[0] || 1)));
    return { xs, step, lo, y, x, band };
  }, [c, W, R, H, B, bar]);
  const near = (e: PointerEvent<SVGSVGElement>) => { const r = e.currentTarget.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * W; let best = 0; m.xs.forEach((v, i) => { if (Math.abs(m.x(v) - px) < Math.abs(m.x(m.xs[best]) - px)) best = i; }); setAt(best); };
  const key = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (d) { e.preventDefault(); setAt((a) => Math.min(m.xs.length - 1, Math.max(0, (a ?? (d > 0 ? -1 : m.xs.length)) + d))); } else if (e.key === "Escape" && at !== null) { e.preventDefault(); e.stopPropagation(); setAt(null); } };
  const bw = Math.min(24, (m.band * 0.72 - 2 * (c.series.length - 1)) / c.series.length), ends = c.series.map((s) => m.y(s.points.at(-1)![1])), clash = ends.some((a, i) => ends.some((b, k) => k !== i && Math.abs(a - b) < 14));
  const xt = bar ? m.xs : ticks(m.xs[0], m.xs.at(-1)!, Math.max(3, Math.min(7, Math.floor(W / 95)))), v = at === null ? null : m.xs[at], every = bar ? Math.ceil(m.xs.length / Math.max(1, Math.floor((W - L - R) / 62))) : 1;
  return (
    <figure className="pv-plot">
      <figcaption><b>{c.title}</b>{c.y && <span>{c.y}</span>}<button type="button" aria-pressed={asTable} onClick={() => setAsTable(!asTable)}>{asTable ? "Chart" : "Table"}</button></figcaption>
      {c.series.length > 1 && <ul className="pv-legend">{c.series.map((s, i) => <li key={i}><i style={{ background: `var(--v${i + 1})` }} />{s.name}</li>)}</ul>}
      <div ref={box} className="pv-plotbox">{asTable ? <GridView g={table(c)} plain /> : w > 0 && <>
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" height={H} role="img" tabIndex={0} aria-label={`${c.title}. ${c.series.map((s) => `${s.name}: from ${show(s.points[0][1])} to ${show(s.points.at(-1)![1])}`).join(". ")}. Use the arrow keys to read values.`} onPointerMove={near} onPointerDown={near} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)} onKeyDown={key}>
          {m.step.map((t) => <g key={t}><path d={`M${L} ${m.y(t)}H${W - R}`} className="pl-grid" /><text x={L - 8} y={m.y(t) + 4} textAnchor="end">{show(t)}</text></g>)}
          {xt.map((t, i) => i % every === 0 && <text key={t} x={m.x(t)} y={H - B + 18} textAnchor="middle">{bar ? (c.names?.[t] ?? show(t)).slice(0, Math.max(6, Math.floor((m.band * every) / 6.6))) : show(t)}</text>)}
          {c.x && <text x={(L + W - R) / 2} y={H - 5} textAnchor="middle" className="pl-axis">{c.x}</text>}
          {c.mark && !bar && <g className="pl-mark"><path d={`M${m.x(c.mark.x)} ${T - 4}V${H - B}`} /><text x={m.x(c.mark.x) + (m.x(c.mark.x) > W * 0.65 ? -6 : 6)} y={T + 4} textAnchor={m.x(c.mark.x) > W * 0.65 ? "end" : "start"}>{c.mark.label}</text></g>}
          {v !== null && !bar && <path d={`M${m.x(v)} ${T}V${H - B}`} className="pl-cross" />}
          {c.series.map((s, i) => bar ? s.points.map(([x, y]) => { const x0 = m.x(x) - (bw * c.series.length + 2 * (c.series.length - 1)) / 2 + i * (bw + 2), a = m.y(Math.max(0, m.lo)), b = m.y(y), h = Math.max(1, a - b), r = Math.min(4, h, bw / 2); return <g key={x} opacity={v === null || v === x ? 1 : 0.45}><path d={`M${x0} ${a}V${b + r}q0 ${-r} ${r} ${-r}h${bw - 2 * r}q${r} 0 ${r} ${r}V${a}Z`} fill={`var(--v${i + 1})`} />{c.series.length === 1 && m.xs.length <= 10 && <text x={x0 + bw / 2} y={b - 6} textAnchor="middle" className="pl-value">{show(y)}</text>}</g>; })
            : <g key={i}><path d={s.points.map((p, k) => `${k ? "L" : "M"}${m.x(p[0]).toFixed(1)} ${m.y(p[1]).toFixed(1)}`).join("")} className="pl-line" stroke={`var(--v${i + 1})`} /><circle cx={m.x(s.points.at(-1)![0])} cy={ends[i]} r={4} fill={`var(--v${i + 1})`} className="pl-dot" />{!clash && <text x={m.x(s.points.at(-1)![0]) + 9} y={ends[i] + 4} className="pl-value">{show(s.points.at(-1)![1])}</text>}{v !== null && s.points.filter((p) => p[0] === v).map((p) => <circle key="at" cx={m.x(v)} cy={m.y(p[1])} r={4.5} fill={`var(--v${i + 1})`} className="pl-dot" />)}</g>)}
        </svg>
        {v !== null && <div className="pl-tip" role="status" style={{ left: `${(m.x(v) / W) * 100}%`, transform: `translateX(${m.x(v) > W * 0.6 ? "calc(-100% - 12px)" : "12px"})` }}><b>{bar ? c.names?.[v] ?? show(v) : `${c.x ? `${c.x} ` : ""}${show(v)}`}</b>{c.series.map((s, i) => { const p = s.points.find((q) => q[0] === v); return p && <span key={i}><i style={{ background: `var(--v${i + 1})` }} />{s.name}<em>{show(p[1])}</em></span>; })}</div>}
      </>}</div>
    </figure>
  );
}

/** the shape of the first chart, for the preview strip */
export function MiniPlot({ c }: { c: Chart }) {
  const all = c.series.flatMap((s) => s.points), x0 = Math.min(...all.map((p) => p[0])), x1 = Math.max(...all.map((p) => p[0])), y1 = Math.max(...all.map((p) => p[1])), low = Math.min(...all.map((p) => p[1])), y0 = c.kind === "bar" ? Math.min(0, low) : low, X = (v: number) => 12 + (136 * (v - x0)) / (x1 - x0 || 1), Y = (v: number) => 84 - (66 * (v - y0)) / (y1 - y0 || 1), n = c.series[0].points.length;
  return <svg viewBox="0 0 160 100" preserveAspectRatio="xMidYMid slice" aria-hidden className="pv-miniplot">{[18, 40, 62, 84].map((y) => <path key={y} d={`M12 ${y}H148`} className="pl-grid" />)}{c.kind === "bar" ? c.series[0].points.map((p, i) => <path key={i} d={`M${16 + (132 / n) * i} 84V${Y(p[1])}h${Math.min(18, 132 / n - 6)}V84Z`} fill="var(--v1)" />) : c.series.slice(0, 3).map((s, i) => <path key={i} d={s.points.map((p, k) => `${k ? "L" : "M"}${X(p[0]).toFixed(1)} ${Y(p[1]).toFixed(1)}`).join("")} className="pl-line" stroke={`var(--v${i + 1})`} />)}</svg>;
}
