"use client";
/** The pictures a step player is made of. Colours come from the theme, so every shape works in light and dark. */
import { Fragment } from "react";
import { AnimatePresence, motion } from "motion/react";
import { cn } from "../ui";
import { codeLines, type Bars as B, type GEdge, type GNode, type Hold as H, type Hops as HP, type Row, type S, type Spans as SP, type Step } from "./types";

const tone: Record<S, string> = { cur: "var(--color-lime)", hit: "var(--color-lime)", done: "var(--color-dsa)", front: "var(--color-lld)", bad: "var(--color-bad)", dim: "var(--color-track)" };
const mix = (c: string, p: number, to = "transparent") => `color-mix(in srgb, ${c} ${p}%, ${to})`;
export const skin = (s?: S) =>
  !s ? { bg: "var(--color-panel2)", bd: "var(--color-line2)", fg: "var(--color-text)" }
  : s === "dim" ? { bg: "var(--color-panel)", bd: "var(--color-track)", fg: mix("var(--color-faint)", 65) }
  : s === "hit" ? { bg: tone.hit, bd: tone.hit, fg: "var(--color-bg)" }
  : { bg: mix(tone[s], 18, "var(--color-panel)"), bd: tone[s], fg: mix("var(--color-text)", 72, tone[s]) };
const line = (s?: S) => (!s ? "var(--color-line2)" : tone[s]);
const ease = { duration: 0.28 };

/** Pointers that sit on the same box share one flag. */
const flags = (ptr: Record<string, number> | undefined, i: number) => Object.entries(ptr ?? {}).filter(([, v]) => v === i).map(([n]) => n).join(" ");
const Flag = ({ children }: { children: string }) => (
  <motion.div layout="position" className="flex flex-col items-center leading-none text-accent">
    <span className="text-[8px]">▲</span><span className="whitespace-nowrap rounded bg-accent/15 px-1 py-0.5 font-mono text-[10.5px] font-semibold">{children}</span>
  </motion.div>
);

export function Rows({ rows }: { rows: Row[] }) {
  const labels = rows.some((r) => r.label);
  return (
    <div className="overflow-x-auto pb-1">
      <div className="mx-auto flex w-max flex-col gap-2.5 px-1.5">
      {rows.map((row, ri) => {
        const len = Math.max(...row.cells.map((c) => String(c).length), 1);
        const w = len > 3 ? Math.min(92, 22 + len * 7.6) : 42;
        const under = row.ptr && Object.keys(row.ptr).length > 0;
        return (
          <div key={ri} className="flex items-start gap-3">
            {labels && <div className="w-[68px] shrink-0 pt-3 text-right text-[12px] leading-tight text-faint">{row.label}</div>}
            <div className={cn("relative flex gap-1.5 pt-1.5", under && "pb-1")}>
              {row.range && row.range[1] >= row.range[0] && (
                <motion.div className="absolute top-0 h-[52px] rounded-xl border-2 border-accent/60 bg-accent/[0.07]" initial={false}
                  animate={{ left: row.range[0] * (w + 6) - 5, width: (row.range[1] - row.range[0] + 1) * (w + 6) + 4 }} transition={{ type: "spring", stiffness: 260, damping: 30 }} />
              )}
              {row.cells.map((c, i) => {
                const k = skin(row.hi?.[i]), f = flags(row.ptr, i);
                return (
                  <div key={i} className="relative flex flex-col items-center gap-0.5" style={{ width: w }}>
                    <motion.div initial={false} animate={{ backgroundColor: k.bg, borderColor: k.bd, color: k.fg }} transition={ease}
                      className="grid h-10 w-full place-items-center rounded-lg border font-mono text-[13.5px] font-semibold">{c}</motion.div>
                    {row.idx && <div className="font-mono text-[10px] text-faint">{i}</div>}
                    {under && <div className="h-6">{f && <Flag>{f}</Flag>}</div>}
                  </div>
                );
              })}
            </div>
          </div>
        );
      })}
      </div>
    </div>
  );
}

export function Bars({ b }: { b: B }) {
  const n = b.vals.length, base = b.base ?? 0, neg = Math.min(0, ...b.vals), top = Math.max(...b.vals), Hh = 170;
  const unit = Hh / Math.max(1, top - base - neg), zero = (top - base) * unit;
  const y = (v: number) => (v >= 0 ? (top - v) * unit : zero), h = (v: number) => Math.max(3, v >= 0 ? (v - base) * unit : -v * unit);
  return (
    <div className="overflow-x-auto">
      <div className="mx-auto" style={{ minWidth: Math.min(n * 34, 420), maxWidth: n * 64 }}>
        <div className="grid items-end" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
          {b.vals.map((_, i) => <div key={i} className="h-5 text-center font-mono text-[11.5px] font-semibold text-mute">{b.top?.[i] ?? ""}</div>)}
        </div>
        <div className="relative" style={{ height: Hh }}>
          {b.vals.map((v, i) => {
            const k = skin(b.hi?.[i]);
            return (
              <motion.div key={i} initial={false} animate={{ backgroundColor: k.bg, borderColor: k.bd, color: k.fg, top: y(v), height: h(v) }} transition={ease}
                className={cn("absolute flex justify-center border-[1.5px] font-mono text-[12.5px] font-semibold", v >= 0 ? "items-start rounded-t-lg pt-1" : "items-end rounded-b-lg pb-1")} style={{ left: `calc(${(i / n) * 100}% + 3px)`, width: `calc(${100 / n}% - 6px)` }}>
                <span className={cn(h(v) < 22 && (v >= 0 ? "-translate-y-5 text-text" : "translate-y-[22px] text-text"))}>{v}</span>
              </motion.div>
            );
          })}
          {b.box?.map((x, i) => {
            const c = x.s ? tone[x.s] : "var(--color-hld)", hh = x.h === undefined ? Hh : (x.h - base) * unit, a = x.mid ? 0.5 : 0;
            return (
              <motion.div key={i} initial={false} animate={{ left: `${((x.from + a) / n) * 100}%`, width: `${((x.to - x.from + 1 - 2 * a) / n) * 100}%`, height: hh, top: zero - hh }} transition={{ type: "spring", stiffness: 220, damping: 28 }}
                className="absolute grid place-items-center rounded-md border-2" style={{ borderColor: c, background: mix(c, 26) }}>
                {x.label && <span className="rounded-md bg-bg/85 px-1.5 py-0.5 text-center font-mono text-[12px] font-semibold">{x.label}</span>}
              </motion.div>
            );
          })}
          {b.level && <div className="absolute inset-x-0 border-t-2 border-dashed border-accent" style={{ top: (top - b.level.y) * unit }}><span className="absolute -top-5 right-0 rounded bg-bg/85 px-1 font-mono text-[11px] font-semibold text-accent">{b.level.label}</span></div>}
          <div className="absolute inset-x-0 border-t-2 border-line2" style={{ top: zero }} />
        </div>
        <div className="grid pt-1" style={{ gridTemplateColumns: `repeat(${n}, minmax(0,1fr))` }}>
          {b.vals.map((_, i) => { const f = flags(b.ptr, i); return <div key={i} className="flex flex-col items-center gap-0.5"><span className="font-mono text-[10.5px] text-faint">{b.below?.[i] ?? i}</span>{b.ptr && <div className="h-6">{f && <Flag>{f}</Flag>}</div>}</div>; })}
        </div>
      </div>
    </div>
  );
}

export function Spans({ p }: { p: SP }) {
  const W = p.max - p.min, pos = (x: number) => ((x - p.min) / W) * 100;
  const every = W > 24 ? 5 : W > 12 ? 2 : 1, ticks = Array.from({ length: Math.floor(W / every) + 1 }, (_, i) => p.min + i * every);
  const lab = p.lanes.some((l) => l.label);
  return (
    <div className="relative">
      {p.lanes.map((l, i) => (
        <div key={i} className="flex items-center gap-3">
          {lab && <div className="w-[68px] shrink-0 text-right text-[12px] leading-tight text-faint">{l.label}</div>}
          <div className="relative h-9 flex-1 border-b border-line/60">
            <AnimatePresence initial={false}>
              {l.items.map((x, k) => {
                const c = skin(x.s);
                return (
                  <motion.div key={k} initial={{ opacity: 0, scaleX: 0.6 }} animate={{ opacity: 1, scaleX: 1, left: `${pos(x.a)}%`, width: `${pos(x.b) - pos(x.a)}%`, backgroundColor: c.bg, borderColor: c.bd, color: c.fg }} exit={{ opacity: 0 }} transition={ease}
                    className="absolute top-1.5 flex h-6 items-center justify-center overflow-visible whitespace-nowrap rounded-md border-[1.5px] font-mono text-[11.5px] font-semibold">{x.label ?? `${x.a}–${x.b}`}</motion.div>
                );
              })}
            </AnimatePresence>
            {p.at && <motion.div initial={false} animate={{ left: `${pos(p.at.x)}%` }} transition={ease} className="absolute inset-y-0 border-l-2 border-accent" />}
          </div>
        </div>
      ))}
      <div className="flex gap-3">
        {lab && <div className="w-[68px] shrink-0" />}
        <div className="relative h-9 flex-1">
          {ticks.map((t) => <span key={t} className="absolute top-1 -translate-x-1/2 font-mono text-[10.5px] text-faint" style={{ left: `${pos(t)}%` }}>{t}</span>)}
          {p.at && <motion.span initial={false} animate={{ left: `${Math.min(92, Math.max(8, pos(p.at.x)))}%` }} transition={ease} className="absolute top-4 -translate-x-1/2 whitespace-nowrap rounded bg-accent/15 px-1 py-0.5 font-mono text-[10.5px] font-semibold text-accent">{p.at.label}</motion.span>}
        </div>
      </div>
    </div>
  );
}

const Item = ({ v, s, className }: { v: string | number; s?: S; className?: string }) => {
  const k = skin(s);
  return <motion.div layout initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0, backgroundColor: k.bg, borderColor: k.bd, color: k.fg }} exit={{ opacity: 0, y: -10 }} transition={ease} className={cn("grid h-7 min-w-8 place-items-center whitespace-nowrap rounded-md border px-2 font-mono text-[12.5px] font-semibold", className)}>{v}</motion.div>;
};
/** lone: the only container on show, so there is room to say how a stack works. */
export function Hold({ h, lone }: { h: H; lone?: boolean }) {
  const empty = <span className="px-1 text-[12px] text-faint">empty</span>;
  const items = <AnimatePresence initial={false} mode="popLayout">{h.items.map((x, i) => <Item key={`${i}-${x.v}`} {...x} className={h.kind === "stack" ? "w-full" : undefined} />)}</AnimatePresence>;
  return (
    <div className="min-w-0">
      <div className="mb-1 text-[12px] text-faint"><span className="font-semibold text-mute">{h.name}</span>{h.hint && ` · ${h.hint}`}</div>
      {h.kind === "stack" ? (
        <div className="flex items-start gap-1.5">
          <div className="flex min-h-[76px] w-max min-w-[92px] flex-col-reverse gap-1 rounded-b-xl border-x-2 border-b-2 border-line2 p-1.5">{h.items.length ? items : empty}</div>
          {lone && h.items.length > 0 && <span className="self-start pt-2 text-[10.5px] text-faint">← only the top<br />can be taken</span>}
        </div>
      ) : h.kind === "queue" ? (
        <div className="flex max-w-full items-center gap-1.5">
          <span className="shrink-0 text-[11px] text-faint">out ←</span>
          <div className="flex min-h-10 min-w-0 flex-wrap items-center gap-1 border-y-2 border-line2 px-1.5 py-1">{h.items.length ? items : empty}</div>
          <span className="shrink-0 text-[11px] text-faint">← in</span>
        </div>
      ) : (
        <div className={cn("flex min-h-10 flex-wrap items-center gap-1 px-2 py-1.5", h.kind === "bag" ? "rounded-2xl border-2 border-dashed border-line2" : "rounded-lg border border-line2 bg-bg")}>{h.items.length ? items : empty}</div>
      )}
    </div>
  );
}

export function Hops({ p }: { p: HP }) {
  const gap = Math.min(56, 640 / p.n), W = (p.n - 1) * gap + 60, X = (i: number) => 30 + i * gap;
  const far = Math.max(1, ...p.hops.map((h) => Math.abs(h.b - h.a))), T = Math.min(96, 26 + far * 16) + 14;
  return (
    <div className="overflow-x-auto">
      <svg viewBox={`0 0 ${W} ${T + 70}`} className="mx-auto block" style={{ width: "100%", maxWidth: W * 1.15, minWidth: Math.min(W, 380) }} role="img" aria-label="Jumps along a line">
        <defs>{(["base", "cur", "hit", "done", "front", "bad", "dim"] as const).map((k) => <marker key={k} id={`hop-${k}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill={k === "base" ? line() : tone[k]} /></marker>)}</defs>
        {p.hops.map((h, i) => {
          const d = Math.abs(h.b - h.a), up = Math.min(96, 26 + d * 16), mid = (X(h.a) + X(h.b)) / 2;
          return (
            <motion.g key={`${h.a}-${h.b}-${i}`} initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
              <path d={`M${X(h.a)} ${T}Q${mid} ${T - up * 1.6} ${X(h.b)} ${T}`} fill="none" stroke={line(h.s)} strokeWidth={h.s === "cur" || h.s === "hit" ? 2.6 : 1.8} markerEnd={`url(#hop-${h.s ?? "base"})`} strokeDasharray={h.s === "dim" ? "4 4" : undefined} />
              {h.label && <text x={mid} y={T - up * 0.8 - 5} textAnchor="middle" className="fill-text font-mono text-[11.5px] font-semibold">{h.label}</text>}
            </motion.g>
          );
        })}
        {Array.from({ length: p.n }, (_, i) => {
          const k = skin(p.hi?.[i]), f = flags(p.ptr, i);
          return (
            <g key={i} transform={`translate(${X(i)} ${T + 18})`}>
              <motion.rect x={-gap / 2 + 3} y={-15} width={gap - 6} height={30} rx={7} initial={false} animate={{ fill: k.bg, stroke: k.bd }} strokeWidth={1.4} />
              <motion.text textAnchor="middle" y={4.5} initial={false} animate={{ fill: k.fg }} className="font-mono text-[12.5px] font-semibold">{p.cells?.[i] ?? i}</motion.text>
              {p.cells && <text textAnchor="middle" y={28} className="fill-faint font-mono text-[10px]">{i}</text>}
              {f && <text textAnchor="middle" y={42} className="fill-accent font-mono text-[11px] font-semibold">▲ {f}</text>}
            </g>
          );
        })}
      </svg>
    </div>
  );
}

const nodeW = (l?: string) => { const n = l?.length ?? 0; return n > 3 ? Math.max(52, 16 + n * 7.6) : 0; };
/** The box around every node of every step, so the picture does not jump while it plays. */
export function graphBox(steps: Step[]): [number, number, number, number] {
  const ns = steps.flatMap((s) => s.graph?.nodes ?? []);
  if (!ns.length) return [0, 0, 1, 1];
  const half = (n: GNode) => Math.max(24, nodeW(n.label) / 2 + 4, ((n.sub?.length ?? 0) * 6.7 + 10) / 2), sub = ns.some((n) => n.sub) ? 44 : 26;
  const x0 = Math.min(...ns.map((n) => n.x - half(n))) - 6, y0 = Math.min(...ns.map((n) => n.y)) - 28;
  return [x0, y0, Math.max(...ns.map((n) => n.x + half(n))) + 6 - x0, Math.max(...ns.map((n) => n.y)) + sub - y0];
}
export function Graph({ nodes, edges, box }: { nodes: GNode[]; edges: GEdge[]; box: [number, number, number, number] }) {
  const byId = new Map(nodes.map((n) => [n.id, n])), both = new Set(edges.map((e) => e.a + ">" + e.b));
  const loud = (e: GEdge) => (e.s === "cur" || e.s === "hit" ? 2 : e.s && e.s !== "dim" ? 1 : 0);
  return (
    <div className="overflow-x-auto">
      <svg viewBox={box.join(" ")} className="mx-auto block" style={{ width: "100%", maxWidth: Math.max(260, box[2] * 1.1), minWidth: Math.min(box[2], 400) }} role="img" aria-label="Diagram of nodes and links">
        <defs>
          {(["base", "cur", "hit", "done", "front", "bad", "dim"] as const).map((k) => (
            <marker key={k} id={`arr-${k}`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill={k === "base" ? line() : tone[k]} /></marker>
          ))}
        </defs>
        {[...edges].sort((p, q) => loud(p) - loud(q)).map((e) => {
          const a = byId.get(e.a), b = byId.get(e.b);
          if (!a || !b) return null;
          const dx = b.x - a.x, dy = b.y - a.y, len = Math.hypot(dx, dy) || 1, ux = dx / len, uy = dy / len;
          const cut = (n: GNode) => { const w = nodeW(n.label); return w ? Math.min(w / 2 / Math.max(0.001, Math.abs(ux)), 17 / Math.max(0.001, Math.abs(uy))) + 2 : 21.5; };
          // two arrows between the same pair run side by side
          const off = e.dir && both.has(e.b + ">" + e.a) ? 7 : 0, ox = -uy * off, oy = ux * off;
          const x1 = a.x + ux * cut(a) + ox, y1 = a.y + uy * cut(a) + oy, x2 = b.x - ux * cut(b) + ox, y2 = b.y - uy * cut(b) + oy, stroke = line(e.s);
          const lx = (x1 + x2) / 2, ly = (y1 + y2) / 2, lw = String(e.w ?? "").length * 7 + 9;
          return (
            <g key={e.a + ">" + e.b}>
              <motion.line initial={false} animate={{ x1, y1, x2, y2, stroke }} strokeWidth={loud(e) ? 3 : 1.8} markerEnd={e.dir ? `url(#arr-${e.s ?? "base"})` : undefined} strokeDasharray={e.s === "dim" ? "4 5" : undefined} transition={{ duration: 0.35 }} />
              {e.w != null && e.w !== "" && <><rect x={lx - lw / 2} y={ly - 9} width={lw} height={18} rx={5} fill="var(--color-panel)" stroke={loud(e) ? stroke : "transparent"} /><text x={lx} y={ly + 4} textAnchor="middle" className="fill-text font-mono text-[11.5px] font-semibold">{e.w}</text></>}
            </g>
          );
        })}
        <AnimatePresence initial={false}>
          {nodes.map((n) => {
            const k = skin(n.s), w = nodeW(n.label), sw = (n.sub?.length ?? 0) * 6.7 + 10;
            return (
              <motion.g key={n.id} initial={{ opacity: 0, x: n.x, y: n.y }} animate={{ opacity: 1, x: n.x, y: n.y }} exit={{ opacity: 0 }} transition={{ type: "spring", stiffness: 220, damping: 26 }}>
                {w ? <motion.rect x={-w / 2} y={-17} width={w} height={34} rx={10} initial={false} animate={{ fill: k.bg, stroke: k.bd }} strokeWidth={1.8} /> : <motion.circle r={20} initial={false} animate={{ fill: k.bg, stroke: k.bd }} strokeWidth={1.8} />}
                <motion.text textAnchor="middle" dy={4.5} initial={false} animate={{ fill: k.fg }} className="font-mono text-[13px] font-semibold">{n.label}</motion.text>
                {n.sub && <><rect x={-sw / 2} y={18} width={sw} height={17} rx={5} fill="var(--color-panel)" stroke="var(--color-line)" /><text textAnchor="middle" y={30.5} className="fill-text font-mono text-[11px]">{n.sub}</text></>}
              </motion.g>
            );
          })}
        </AnimatePresence>
      </svg>
    </div>
  );
}

export function Grid({ g }: { g: NonNullable<Step["grid"]> }) {
  const C = Math.max(...g.cells.map((r) => r.length)), len = Math.max(...g.cells.flat().map((c) => String(c).length));
  const c = C > 9 ? 36 : 42, w = Math.max(c, len > 3 ? 14 + len * 8 : 0, ...(g.colH ?? []).map((h) => h.length * 7.4 + 2)), gap = 5, left = g.rowH ? Math.max(24, ...g.rowH.map((h) => h.length * 7.2 + 10)) : 0, top = g.colH ? 22 : 0;
  const cx = (j: number) => left + j * (w + gap) + w / 2, cy = (i: number) => top + i * (c + gap) + c / 2;
  const W = left + C * (w + gap), Hh = top + g.cells.length * (c + gap);
  return (
    <div className="overflow-x-auto">
      <div className="relative mx-auto font-mono text-[13.5px]" style={{ width: W, height: Hh }}>
        {g.colH?.map((h, j) => <div key={j} className="absolute top-0 text-center text-[12px] font-semibold text-mute" style={{ left: cx(j) - w / 2, width: w }}>{h}</div>)}
        {g.rowH?.map((h, i) => <div key={i} className="absolute whitespace-nowrap pr-2 text-right text-[12px] font-semibold text-mute" style={{ left: 0, width: left, top: cy(i) - 9 }}>{h}</div>)}
        {g.cells.map((r, i) => r.map((v, j) => {
          const s = g.s?.[i]?.[j], k = skin(s);
          return <motion.div key={`${i},${j}`} initial={false} animate={{ backgroundColor: k.bg, borderColor: k.bd, color: k.fg }} transition={ease} className="absolute grid place-items-center rounded-lg border font-semibold" style={{ left: cx(j) - w / 2, top: cy(i) - c / 2, width: w, height: c }}>{v}</motion.div>;
        }))}
        {!!g.arrows?.length && (
          <svg className="pointer-events-none absolute inset-0" width={W} height={Hh} aria-hidden>
            <defs><marker id="g-arr" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0 0L10 5L0 10z" fill="var(--color-lld)" /></marker></defs>
            {g.arrows.map(([[i, j], [p, q]], n) => {
              const x1 = cx(j), y1 = cy(i), x2 = cx(q), y2 = cy(p), L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L, r = 15;
              return <line key={n} x1={x1 + ux * r} y1={y1 + uy * r} x2={x2 - ux * r} y2={y2 - uy * r} stroke="var(--color-lld)" strokeWidth={2.4} markerEnd="url(#g-arr)" />;
            })}
          </svg>
        )}
      </div>
    </div>
  );
}

const WORDS = /(#.*$|"[^"]*"|'[^']*'|\b(?:def|for|while|if|elif|else|return|in|not|and|or|is|None|True|False|break|continue|from|import|lambda|class|yield|pass)\b)/g;
export function Code({ code, at }: { code: string; at?: string | string[] }) {
  const on = new Set(at === undefined ? [] : Array.isArray(at) ? at : [at]);
  return (
    <div data-read-skip className="min-w-0 overflow-x-auto rounded-xl border border-line bg-code py-2 font-mono text-[12.5px] leading-[1.7]" aria-label="Code, with the running line marked">
      <div>
        {codeLines(code).map((l, i) => {
          // a long line wraps under its own indent, so nothing is cut off
          const live = !!l.at && on.has(l.at), pad = /^ */.exec(l.text)![0].length, text = l.text.slice(pad).replace(/ {3,}/g, "  ");
          return (
            <div key={i} data-live={live || undefined} className={cn("flex border-l-[3px] pr-3 transition-colors duration-200", live ? "border-accent bg-accent/15" : "border-transparent")}>
              <span className="w-8 shrink-0 select-none pr-2.5 text-right text-faint">{i + 1}</span>
              <code className={cn("min-w-0 whitespace-pre-wrap [overflow-wrap:anywhere]", live ? "text-text" : "text-mute")} style={{ paddingLeft: `${pad * 0.9 + 1.5}ch`, textIndent: "-1.5ch" }}>{text.split(WORDS).map((t, k) => (k % 2 ? <span key={k} className={t[0] === "#" ? "text-faint" : /^["']/.test(t) ? "text-ok" : "text-ai"}>{t}</span> : <Fragment key={k}>{t}</Fragment>))}</code>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function Key({ items }: { items: [S, string][] }) {
  return (
    <div data-read-skip className="flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-mute">
      {items.map(([s, t]) => { const k = skin(s); return <span key={s} className="flex items-center gap-1.5"><span className={cn("h-3 w-3 rounded-[4px] border-[1.5px]", s === "dim" && "border-dashed")} style={{ background: k.bg, borderColor: s === "dim" ? "var(--color-line2)" : k.bd }} />{t}</span>; })}
    </div>
  );
}
