"use client";
// The whole system you can break. How it behaves is in lib/learn/whole.ts.
import { useEffect, useRef, useState } from "react";
import { RotateCcw, Zap } from "lucide-react";
import { BROKEN, MAX, QMAX, SPOT, START, fresh, run, why, type Broken, type Knobs, type St } from "@/lib/learn/whole";
import { useReadable } from "@/lib/reader/registry";
import { cn } from "../../ui";
import { Btn, Frame, Predict, SimControls, Slider, Spark, Stat, ms, useSim } from "./kit";
import { Thing } from "./SeqMap";

export function WholeSystem() {
  const [k, setK] = useState(START), [b, setB] = useState(BROKEN), set = (p: Partial<Knobs>) => setK((x) => ({ ...x, ...p })), hurt = (p: Partial<Broken>) => setB((x) => ({ ...x, ...p }));
  const sim = useSim<St>(fresh, (s) => run(s, k, b), [], 1), s = sim.s, [line, tone] = why(s, k, b), good = (100 * s.ok) / Math.max(1, s.ok + s.bad), c = (x: "ok" | "warn" | "bad") => `var(--color-${x})`;
  const kill = (i: number) => { hurt({ down: b.down.map((d, j) => (j === i ? !d : d)) }); sim.setPlaying(true); }, reset = () => { setK(START); setB(BROKEN); sim.setPlaying(false); sim.reset(); };
  const readRef = useReadable<HTMLElement>((ctx) => {
    const intro = { say: "Here's a small website you can break: people, a load balancer, servers, a cache and a database.", act: reset };
    if (!ctx.interact) return [intro, { say: "Change the traffic, then click a part to break it, and watch what gives way first." }];
    const see = () => sim.setPlaying(true);
    return [intro, { say: "With nine hundred requests a second it's comfortable.", act: see, pause: 900 }, { say: "Now one server crashes. For a few seconds people get errors, until the load balancer notices.", act: () => hurt({ down: BROKEN.down.map((_, i) => i === 0) }), pause: 1800 }, { say: "Next the cache goes down. Every request now reaches the database, and it can't keep up. The servers look busy, but they're only waiting.", act: () => hurt({ down: BROKEN.down, cache: true }), pause: 2200 }, { say: "Your turn. Bring it back, and find the traffic that breaks it.", act: reset }];
  });
  // narrow screens get the same system standing upright: people and the load balancer on top, storage at the bottom
  const box = useRef<HTMLDivElement>(null), [tall, setTall] = useState(false);
  useEffect(() => { const o = new ResizeObserver(([e]) => setTall(e.contentRect.width < 480)); o.observe(box.current!); return () => o.disconnect(); }, []);
  const n = k.servers, [VW, VH] = tall ? [340, 392] : [612, 300], step = tall ? Math.min(76, 304 / n) : Math.min(78, 270 / n), sv = (i: number): [number, number] => { const o = (i - (n - 1) / 2) * step; return tall ? [170 + o, 186] : [350, 150 + o]; };
  const at = tall ? { people: [82, 58], lb: [246, 58], cache: [88, 336], db: [250, 336] } : { people: [58, 150], lb: [200, 150], cache: [548, 92], db: [548, 230] };
  const way = (a: number[], b: number[]) => (tall ? `M${a}C${a[0]} ${(a[1] + b[1]) / 2} ${b[0]} ${(a[1] + b[1]) / 2} ${b}` : `M${a}C${a[0] + (b[0] - a[0]) * 0.45} ${a[1]} ${a[0] + (b[0] - a[0]) * 0.45} ${b[1]} ${b}`), inn = (i: number) => { const [x, y] = sv(i); return tall ? [x, y - 34] : [x - 24, y]; }, out = (i: number) => { const [x, y] = sv(i); return tall ? [x, y + 26] : [x + 24, y]; }, from = tall ? [at.lb[0], at.lb[1] + 38] : [224, 150], to = (q: number[]) => (tall ? [q[0], q[1] - 46] : [q[0] - 28, q[1] - 8]);
  const small = n > 5 ? 0.68 : n > 3 ? 0.9 : 1.15, live = sim.playing, speed = Math.max(0.35, 2.2 - (k.rate * (b.spike ? 3 : 1)) / 2200);
  const flow = (d: string, on: boolean, col: string, key: string) => <path key={key} d={d} fill="none" stroke={on ? col : "var(--color-line2)"} strokeWidth={on ? 2.2 : 1.3} strokeDasharray={on ? "3 9" : "2 6"} strokeLinecap="round" className={cn(on && live && "whole-flow")} style={{ animationDuration: `${speed}s` }} />;
  const part = (x: number, y: number, name: string, broken: boolean, onClick: () => void, body: React.ReactNode, sub?: string, tint?: string) => (
    <g role="button" tabIndex={0} aria-pressed={broken} aria-label={`${name}: ${broken ? "broken, click to mend it" : "working, click to break it"}`} transform={`translate(${x} ${y})`} className="whole-part cursor-pointer outline-none" onClick={onClick} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onClick(); } }}>
      <rect x="-42" y="-46" width="84" height="98" rx="12" fill="transparent" className="whole-hit" /><g opacity={broken ? 0.4 : 1}>{body}</g>{broken && <path d="M-11 -23L11 -1M11 -23L-11 -1" stroke="var(--color-bad)" strokeWidth="3.500" strokeLinecap="round" />}
      <text y="29" textAnchor="middle" className="fill-text text-[12px] font-semibold">{name}</text>{sub && <text y="43" textAnchor="middle" className="font-mono text-[10.5px]" fill={tint ?? "var(--color-mute)"}>{sub}</text>}
    </g>);
  return (
    <Frame title="Break a whole system" q="What gives way first, and why does adding servers sometimes change nothing?" about="Set the traffic, then click any server, the cache or the database to break it. Click again to mend it." readRef={readRef}>
      <div className="space-y-3">
        <Predict q="The cache goes down at 2,000 requests a second. The database can do 600. What helps?" options={["Add more servers", "Turn some people away early", "Restart the load balancer"]} answer={1} why="More servers only bring more waiting to the same database. Until the cache is back, answering some people well beats answering everyone too late." />
        <div ref={box} className="rounded-xl border border-line bg-code">
          <svg viewBox={`0 0 ${VW} ${VH}`} className="block w-full" role="group" aria-label="People, load balancer, servers, cache and database">
            {flow(`M${at.people[0] + 30} ${at.people[1]}H${at.lb[0] - 24}`, true, c(tone), "a")}
            {Array.from({ length: k.servers }, (_, i) => <g key={i}>{flow(way(from, inn(i)), s.gone[i] < SPOT, b.down[i] ? c("bad") : "var(--color-hld)", "l")}{flow(way(out(i), to(at.cache)), !b.down[i] && !b.cache, "var(--color-dsa)", "c")}{flow(way(out(i), to(at.db)), !b.down[i], s.dbUse > 0.95 ? c("bad") : "var(--color-hld)", "d")}</g>)}
            <g transform={`translate(${at.people})`}><Thing kind="person" /><text y="29" textAnchor="middle" className="fill-text text-[12px] font-semibold">People</text><text y="43" textAnchor="middle" className="fill-mute font-mono text-[10.5px]">{k.rate * (b.spike ? 3 : 1)}/s</text></g>
            <g transform={`translate(${at.lb})`}><Thing kind="machine" /><text y="29" textAnchor="middle" className="fill-text text-[12px] font-semibold">Load balancer</text></g>
            {Array.from({ length: k.servers }, (_, i) => { const full = Math.min(1, s.q[i] / QMAX), busy = b.down[i] ? 0 : s.use[i], col = full > 0.3 ? c("bad") : busy > 0.8 ? c("warn") : c("ok"); return (
              <g key={i} role="button" tabIndex={0} aria-pressed={b.down[i]} aria-label={`Server ${i + 1}: ${b.down[i] ? "crashed, click to restart it" : "running, click to crash it"}`} transform={`translate(${sv(i)})`} className="whole-part cursor-pointer outline-none" onClick={() => kill(i)} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); kill(i); } }}>
                <rect x={tall ? -step / 2 + 1 : -30} y={tall ? -34 : -step / 2 + 1} width={tall ? step - 2 : 68} height={tall ? 62 : step - 2} rx="9" fill="transparent" className="whole-hit" />
                <g transform={`translate(0 ${11 * small}) scale(${small * 0.82})`} opacity={b.down[i] ? 0.4 : 1}><Thing kind="machine" on={b.down[i] ? undefined : col} /></g>
                {b.down[i] ? <path d="M-8 -8L8 8M8 -8L-8 8" stroke="var(--color-bad)" strokeWidth="3" strokeLinecap="round" /> : <g transform={tall && n > 5 ? "translate(-3 17) scale(1 .5)" : "translate(21 -11)"}><rect width="6" height="22" rx="3" fill="var(--color-track)" /><rect y={22 - 22 * Math.max(busy, full)} width="6" height={22 * Math.max(busy, full)} rx="3" fill={col} /></g>}
              </g>); })}
            {part(at.cache[0], at.cache[1], "Cache", b.cache, () => { hurt({ cache: !b.cache }); sim.setPlaying(true); }, <Thing kind="store" on={b.cache ? undefined : "var(--color-dsa)"} />, b.cache ? "down" : `answers ${Math.round(k.hit * 100)}%`)}
            {part(at.db[0], at.db[1], "Database", b.slow, () => { hurt({ slow: !b.slow }); sim.setPlaying(true); }, <Thing kind="store" on={s.dbUse > 0.95 ? c("bad") : s.dbUse > 0.8 ? c("warn") : undefined} />, `${b.slow ? "slow, " : ""}${Math.round(s.dbUse * 100)}% busy`, s.dbUse > 0.95 ? c("bad") : undefined)}
          </svg>
        </div>
        <p aria-live="polite" className="flex min-h-[52px] items-center gap-2.5 rounded-xl border border-line bg-bg px-3.5 py-2.5 text-[14.5px] leading-relaxed"><i className="h-2 w-2 shrink-0 rounded-full" style={{ background: c(tone) }} />{line}</p>
        <div className="flex flex-wrap items-center gap-1.5">
          <SimControls sim={{ ...sim, reset }} stepLabel="Half a second" stepN={10} />
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[12px] text-faint">Break it</span>
          <Btn tone="bad" on={b.down[0]} onClick={() => kill(0)}>Crash a server</Btn><Btn tone="bad" on={b.cache} onClick={() => { hurt({ cache: !b.cache }); sim.setPlaying(true); }}>Lose the cache</Btn><Btn tone="bad" on={b.slow} onClick={() => { hurt({ slow: !b.slow }); sim.setPlaying(true); }}>Slow the database</Btn><Btn tone="bad" on={b.spike} onClick={() => { hurt({ spike: !b.spike }); sim.setPlaying(true); }}><Zap size={13} />Three times the traffic</Btn>
          {(b.cache || b.slow || b.spike || b.down.some(Boolean)) && <Btn tone="ok" onClick={() => setB(BROKEN)}><RotateCcw size={13} />Mend everything</Btn>}
        </div>
        <div className="grid gap-x-5 gap-y-3 sm:grid-cols-2">
          <Slider label="Traffic" value={k.rate} min={100} max={4000} step={100} onChange={(rate) => set({ rate })} fmt={(v) => `${v} requests a second`} />
          <Slider label="Servers" value={k.servers} min={1} max={MAX} onChange={(servers) => set({ servers })} />
          <Slider label="Answered by the cache" value={k.hit} min={0} max={0.95} step={0.05} onChange={(hit) => set({ hit })} fmt={(v) => `${Math.round(v * 100)}%`} />
          <Slider label="Database speed" value={k.db} min={200} max={3000} step={100} onChange={(db) => set({ db })} fmt={(v) => `${v} reads a second`} />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div><Stat k="People served" v={s.n ? `${good.toFixed(good > 99.94 ? 0 : 1)}%` : "–"} tone={s.n ? (good > 99.5 ? c("ok") : good > 95 ? c("warn") : c("bad")) : undefined} /><Spark data={s.okS} max={100} label="Share of people served over time" color="var(--color-ok)" /></div>
          <div><Stat k="Typical wait" v={s.n ? ms(s.lat * 1000) : "–"} tone={s.n && s.lat > 1 ? c("bad") : undefined} /><Spark data={s.latS} max={Math.max(200, ...s.latS)} label="Typical wait over time" color="var(--color-hld)" /></div>
        </div>
      </div>
    </Frame>
  );
}
