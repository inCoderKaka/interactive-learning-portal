"use client";
// The same run as the message chart, seen from above: the machines where they stand, and the message on its way.
import { motion, useReducedMotion } from "motion/react";
import type { Scenario, Step, Variant } from "./Seq";

export type Kind = "person" | "store" | "queue" | "machine";
const kindOf = (l: string): Kind => (/user|client|browser|you\b|marie|phone|customer|viewer|screen/i.test(l) ? "person" : /queue|topic|log\b|broker|kafka|stream|partition/i.test(l) ? "queue" : /cache|redis|\bdb\b|database|storage|store\b|disk|table|memory|pool|ledger|replica|warehouse/i.test(l) ? "store" : "machine");
const F = "var(--color-panel2)", L = "var(--color-line2)";

/** one machine, standing at 0,0 */
export function Thing({ kind, on }: { kind: Kind; on?: string }) {
  const p = { fill: F, stroke: on ?? "var(--color-mute)", strokeWidth: on ? 2 : 1.5, strokeLinejoin: "round" as const, strokeLinecap: "round" as const, style: { transition: "stroke .25s" } }, d = { ...p, fill: "none", stroke: L, strokeWidth: 1.2, style: undefined };
  if (kind === "person") return <g><path {...p} d="M-17 -27L15 -33Q18 -33.500 18 -30.500V-9L-14 -3Q-17 -2.500 -17 -5.500Z" /><path {...d} d="M-13 -23.500L14 -28.600V-12L-13 -7Z" /><path {...p} d="M-17 -2.500L18 -9L25 2Q26 4 23.500 4.500L-7 10.500Q-9.500 11 -11 9Z" /><path {...d} d="M-10 2L18 -3.200M-7 5.500L20 .500" /></g>;
  if (kind === "store") return <g><path {...p} d="M-19 -28V3C-19 9 -10 12 0 12S19 9 19 3V-28" /><path {...d} d="M-19 -17.500C-19 -11.500 -10 -8.500 0 -8.500S19 -11.500 19 -17.500M-19 -7C-19 -1 -10 2 0 2S19 -1 19 -7" /><ellipse {...p} cx="0" cy="-28" rx="19" ry="8" /></g>;
  if (kind === "queue") return <g>{[2, 1, 0].map((i) => <g key={i} transform={`translate(${(1 - i) * 17} ${(1 - i) * 7 - 4})`}><path {...p} d="M-11 -19L1 -24L11 -20V5L-1 10L-11 6Z" /><path {...d} d="M-11 -19L-1 -15L11 -20M-1 -15V10" /></g>).reverse()}</g>;
  return <g><path {...p} d="M-17 -30L0 -38L17 -30V4L0 12L-17 4Z" /><path {...d} d="M-17 -30L0 -22L17 -30M0 -22V12M-13 -19.500L-4 -15.300M-13 -11.500L-4 -7.300M-13 -3.500L-4 .700" /><circle cx="12.500" cy="-3" r="1.500" fill={on ?? L} /></g>;
}

const cut = (s: string, n: number) => (s.length > n ? s.slice(0, n - 1).trimEnd() + "…" : s);

export function SeqMap({ sc, v, cur, state, tone }: { sc: Scenario; v: Variant; cur: number; state: Record<string, string>; tone: (s: Step) => string }) {
  const calm = useReducedMotion(), n = sc.actors.length, gap = n > 2 ? 112 : 190, W = Math.max(330, (n - 1) * gap + 132), H = n > 2 ? 268 : 150, at = (id: string) => { const i = Math.max(0, sc.actors.findIndex((a) => a.id === id)); return { x: (W - (n - 1) * gap) / 2 + i * gap, y: n > 2 ? (i % 2 ? 82 : 184) : 80 }; };
  const now = cur >= 0 ? v.steps[cur] : null, pairs = [...new Map(v.steps.filter((s) => s.from !== s.to).map((s) => [[s.from, s.to].sort().join(), s])).values()];
  const a = now && at(now.from), b = now && at(now.to), here = !!now && now.from === now.to, drop = now?.kind === "drop", c = now ? tone(now) : undefined, m = 14;
  // the message rides just above the line between the two machines
  const go = a && b && !here ? { x0: a.x, y0: a.y - m, x1: a.x + (b.x - a.x) * (drop ? 0.55 : 1), y1: a.y - m + (b.y - a.y) * (drop ? 0.55 : 1), w: Math.min(170, 16 + Math.min(26, now.label.length) * 6.1) } : null;
  return (
    <div className="overflow-x-auto rounded-xl border border-line bg-code">
      <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", minWidth: n > 3 ? Math.min(W, 460) : undefined, maxHeight: 310 }} role="img" aria-label={`The machines in this run${now ? `. ${sc.actors.find((q) => q.id === now.from)?.label}${here ? "" : ` to ${sc.actors.find((q) => q.id === now.to)?.label}`}: ${now.label}` : ""}`}>
        {pairs.map((s) => { const p = at(s.from), q = at(s.to), on = !!now && !here && [now.from, now.to].includes(s.from) && [now.from, now.to].includes(s.to); return <line key={s.from + s.to} x1={p.x} y1={p.y - 8} x2={q.x} y2={q.y - 8} stroke={on ? c : L} strokeWidth={on ? 2 : 1.3} strokeDasharray={on ? undefined : "2 5"} strokeLinecap="round" style={{ transition: "stroke .25s" }} opacity={on ? 0.75 : 1} />; })}
        {sc.actors.map((q, i) => { const up = n > 2 && i % 2 === 1, s = state[q.id], p = at(q.id), on = now && (now.to === q.id || now.from === q.id) ? c : undefined; return (
          <g key={q.id} transform={`translate(${p.x} ${p.y})`}>
            <ellipse cx="0" cy="9" rx="27" ry="9" fill="var(--color-text)" opacity=".06" />
            <Thing kind={kindOf(q.label)} on={on} />
            {/* names of the upper row go above, clear of the lines */}
            <text y={up ? (s ? -60 : -47) : 29} textAnchor="middle" className="fill-text text-[12px] font-semibold">{cut(q.label, 24)}</text>
            {s && <text y={up ? -46 : 43} textAnchor="middle" className="fill-accent font-mono text-[10px]">{cut(s, 22)}</text>}
          </g>); })}
        {now && here && a && <motion.g key={`h${v.key}${cur}`} initial={{ opacity: calm ? 1 : 0 }} animate={{ opacity: 1 }}><Tag x={Math.max(80, Math.min(W - 80, a.x))} y={n > 2 ? H - 18 : a.y - 50} text={now.label} c={c!} /></motion.g>}
        {go && <motion.g key={`g${v.key}${cur}`} initial={calm ? false : { x: go.x0, y: go.y0, opacity: 0 }} animate={{ x: calm ? (go.x0 + go.x1) / 2 : go.x1, y: calm ? (go.y0 + go.y1) / 2 : go.y1, opacity: calm ? 1 : [0, 1, 1, drop ? 1 : 0] }} transition={{ duration: 1.05, ease: [0.45, 0, 0.25, 1], opacity: { duration: 1.05, times: [0, 0.12, 0.86, 1] } }}>
          <circle r="5" fill={c} />{drop && <text x="10" y="5" className="fill-bad text-[15px] font-bold">✕</text>}</motion.g>}
        {/* with several machines a label on the line would cover their names, so it gets the bottom row */}
        {go && a && b && <Tag x={Math.max(go.w / 2 + 4, Math.min(W - go.w / 2 - 4, (a.x + b.x) / 2))} y={n > 2 ? H - 18 : a.y - 30} text={now!.label} c={c!} />}
      </svg>
    </div>
  );
}

function Tag({ x, y, text, c }: { x: number; y: number; text: string; c: string }) {
  const t = cut(text, 26), w = 16 + t.length * 6.1;
  return <g transform={`translate(${x} ${y})`}><rect x={-w / 2} y="-10.500" width={w} height="21" rx="6" fill="var(--color-panel)" stroke={c} strokeWidth="1.2" /><text y="3.800" textAnchor="middle" className="fill-text font-mono text-[10.5px]">{t}</text></g>;
}
