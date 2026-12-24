"use client";
// The Old computer design: a desktop from around 2001, with our own colours, icons and wallpaper. Every section is a window;
// "Everything on one page" is the whole portfolio as a document, for people in a hurry and for printing.
import { useContext, useEffect, useMemo, useRef, useState, type CSSProperties, type PointerEvent as Drag, type ReactNode } from "react";
import type { PItem, PortfolioContent, PSection } from "@/lib/portfolio/model";
import { coverOf, eachItem } from "@/lib/portfolio/shows/model";
import { dig, flag, MINES, newField, W, type Field } from "@/lib/portfolio/mines";
import { personOf } from "@/lib/portfolio/person";
import { SortSections, useEdit } from "../Editable";
import { Person } from "../Person";
import { Body, Headline, longest, Name, Pitch, Points, Roomy, Scene, sectionsOf, SecTitle, Socials, Stats, useAnchor, visible } from "../Pieces";
import { ShowsCtx } from "../shows/ctx";
import { ShowPanel } from "../shows/Panel";
import { Strip } from "../shows/Strip";
import "./computer.css";

// ---- icons: little pictures on a 16 × 16 grid, as blocks of [x, y, width, height, colour]
type Block = [number, number, number, number, string];
const K = "#22201c", P = "#f7f4ea", Y = "#f0c04c", G = "#8d8a80", A = "var(--accent)", ICON: Record<string, Block[]> = {
  about: [[2, 1, 11, 14, K], [3, 2, 9, 12, P], [4, 4, 7, 1, A], [4, 6, 6, 1, G], [4, 8, 7, 1, G], [4, 10, 5, 1, G], [4, 12, 6, 1, G]],
  projects: [[1, 3, 6, 2, K], [1, 5, 14, 9, K], [2, 4, 4, 1, Y], [2, 6, 12, 7, Y], [2, 6, 12, 1, "#fbe19a"]],
  experience: [[5, 2, 6, 3, K], [6, 3, 4, 2, P], [1, 5, 14, 9, K], [2, 6, 12, 7, "#a4683a"], [2, 9, 12, 1, K], [7, 8, 2, 3, Y]],
  skills: [[3, 3, 10, 10, K], [4, 4, 8, 8, "#3f7a59"], [6, 6, 4, 4, P], [1, 4, 2, 1, G], [1, 7, 2, 1, G], [1, 10, 2, 1, G], [13, 4, 2, 1, G], [13, 7, 2, 1, G], [13, 10, 2, 1, G], [5, 1, 1, 2, G], [8, 1, 1, 2, G], [10, 13, 1, 2, G], [6, 13, 1, 2, G]],
  education: [[7, 2, 2, 1, K], [4, 3, 8, 1, K], [1, 4, 14, 2, K], [4, 6, 8, 1, K], [4, 7, 8, 4, A], [4, 11, 8, 1, K], [14, 6, 1, 5, Y], [13, 11, 2, 2, Y]],
  certifications: [[4, 1, 8, 8, K], [5, 2, 6, 6, Y], [7, 3, 2, 4, "#fff1c0"], [4, 9, 3, 6, A], [9, 9, 3, 6, A]],
  achievements: [[4, 1, 8, 7, K], [5, 2, 6, 5, Y], [2, 2, 2, 4, K], [12, 2, 2, 4, K], [3, 3, 1, 2, Y], [12, 3, 1, 2, Y], [6, 2, 1, 4, "#fff1c0"], [6, 8, 4, 1, K], [7, 9, 2, 3, K], [4, 12, 8, 3, K], [5, 13, 6, 1, A]],
  publications: [[1, 2, 14, 12, K], [2, 3, 5, 10, P], [9, 3, 5, 10, P], [7, 3, 2, 10, "#d9d4c4"], [3, 5, 3, 1, G], [3, 7, 3, 1, G], [3, 9, 3, 1, G], [10, 5, 3, 1, A], [10, 7, 3, 1, G], [10, 9, 3, 1, G]],
  links: [[4, 1, 8, 1, K], [2, 2, 12, 12, K], [1, 4, 14, 8, K], [4, 14, 8, 1, K], [3, 3, 10, 10, "#5fa3d8"], [4, 4, 4, 3, "#63a35c"], [8, 8, 4, 4, "#63a35c"], [5, 9, 2, 3, "#63a35c"]],
  custom: [[2, 2, 12, 12, K], [3, 3, 10, 10, P], [3, 3, 10, 2, A], [5, 7, 6, 1, G], [5, 9, 6, 1, G], [5, 11, 4, 1, G]],
  doc: [[2, 1, 11, 14, K], [3, 2, 9, 12, P], [4, 3, 3, 3, A], [8, 3, 3, 1, G], [8, 5, 3, 1, G], [4, 8, 7, 1, G], [4, 10, 7, 1, G], [4, 12, 7, 1, G]],
  mines: [[7, 1, 2, 14, "#70757e"], [1, 7, 14, 2, "#70757e"], [3, 3, 10, 10, "#70757e"], [4, 4, 8, 8, "#565b64"], [5, 5, 2, 2, P]], mail: [[1, 3, 14, 10, K], [2, 4, 12, 8, P], [3, 5, 2, 1, G], [5, 6, 2, 1, G], [7, 7, 2, 1, G], [9, 6, 2, 1, G], [11, 5, 2, 1, G]],
  preview: [[1, 2, 14, 12, K], [2, 3, 12, 2, A], [2, 5, 12, 8, P], [3, 6, 5, 4, G], [9, 6, 4, 1, G], [9, 8, 4, 1, G], [3, 11, 10, 1, G]],
  welcome: [[1, 1, 14, 10, K], [2, 2, 12, 8, "#cfc9b8"], [3, 3, 10, 6, A], [6, 11, 4, 2, G], [4, 13, 8, 2, K]],
};
const Icon = ({ of, size = 32 }: { of: string; size?: number }) => <svg viewBox="0 0 16 16" width={size} height={size} shapeRendering="crispEdges" aria-hidden>{(ICON[of] ?? ICON.custom).map(([x, y, w, h, c], i) => <rect key={i} x={x} y={y} width={w} height={h} fill={c} />)}</svg>;

/** pines along the bottom of the wallpaper: where, how low, how tall */
const TREES = [[60, 842, 150], [128, 860, 112], [214, 850, 176], [300, 866, 120], [1010, 868, 118], [1096, 852, 160], [1178, 866, 104], [1290, 860, 188], [1372, 872, 126], [1452, 858, 166], [1540, 870, 136]];

/** a short sound made on the spot: nothing to download, and off until the visitor asks for it */
let ears: AudioContext | null = null;
function beep(...notes: number[]) { try { ears ??= new AudioContext(); const t = ears.currentTime; notes.forEach((f, i) => { const o = ears!.createOscillator(), g = ears!.createGain(); o.type = "triangle"; o.frequency.value = f; g.gain.setValueAtTime(0.05, t + i * 0.08); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.08 + 0.16); o.connect(g).connect(ears!.destination); o.start(t + i * 0.08); o.stop(t + i * 0.08 + 0.18); }); } catch { /* no sound here */ } }

function Mines({ say }: { say: (...n: number[]) => void }) {
  const [f, setF] = useState<Field>(newField), [flags, setFlags] = useState(false), [secs, setSecs] = useState(0), left = MINES - f.cells.filter((c) => c.flag).length, on = f.laid && !f.over;
  useEffect(() => { if (!on) return; const id = setInterval(() => setSecs((s) => Math.min(999, s + 1)), 1000); return () => clearInterval(id); }, [on]);
  const hit = (i: number, mark: boolean) => { const n = mark ? flag(f, i) : dig(f, i); if (n === f) return; setF(n); say(...(n.over === "won" ? [523, 659, 784, 1047] : n.over === "lost" ? [196, 147] : [440])); };
  return (
    <div className="pc-mines"><div className="pc-count"><b aria-label={`${left} mines left`}>{String(left).padStart(3, "0")}</b><button type="button" onClick={() => { setF(newField()); setSecs(0); }}>{f.over === "won" ? "You won. Again?" : f.over === "lost" ? "Try again" : "New game"}</button><b aria-label={`${secs} seconds`}>{String(secs).padStart(3, "0")}</b></div>
      <div className="pc-field" style={{ gridTemplateColumns: `repeat(${W}, 1fr)` }}>{f.cells.map((c, i) => <button key={i} type="button" data-open={c.open ? "" : undefined} data-n={c.open && !c.mine ? c.near : undefined} aria-label={`Row ${Math.floor(i / W) + 1}, column ${(i % W) + 1}: ${c.open ? (c.mine ? "mine" : c.near || "empty") : c.flag ? "flag" : "closed"}`} onClick={() => hit(i, flags)} onContextMenu={(e) => { e.preventDefault(); hit(i, true); }}>{c.open ? (c.mine ? <Icon of="mines" size={15} /> : c.near || "") : c.flag ? <i className="pc-flag" /> : ""}</button>)}</div>
      <label><input type="checkbox" checked={flags} onChange={(e) => setFlags(e.target.checked)} /> Put down flags (or right-click)</label>
    </div>
  );
}

/** projects open like a folder: names on the left, the chosen one on the right */
function Files({ s }: { s: PSection }) {
  const items = [...visible(s.items), ...visible(s.subsections).flatMap((g) => visible(g.items))], [at, setAt] = useState(items[0]?.id), it = items.find((x) => x.id === at) ?? items[0]; if (!it) return null;
  return <div className="pc-files"><ul>{items.map((x) => <li key={x.id}><button type="button" aria-pressed={x === it} onClick={() => setAt(x.id)}><Icon of="projects" size={22} />{x.title}</button></li>)}</ul><div className="pc-file">{coverOf(it) && (
    // eslint-disable-next-line @next/next/no-img-element -- any image URL the owner pastes
    <img src={coverOf(it)} alt="" loading="lazy" />
  )}<h3>{it.title}</h3>{it.value && <p className="pc-value">{it.value}</p>}{it.description && <p>{it.description}</p>}<Strip it={it} /><Points it={it} lead={5} />{it.tags.length > 0 && <p className="pf-muted">Made with {it.tags.join(", ")}</p>}{it.url && <a href={it.url} target="_blank" rel="noreferrer" className="pc-btn">Open the project</a>}</div></div>;
}

interface Win { id: string; x: number; y: number; z: number; min?: boolean; full?: boolean }
export default function Computer({ c, footer, embedded, still, dark, onMode }: { c: PortfolioContent; footer?: ReactNode; embedded?: boolean; still?: boolean; dark: boolean; onMode?: () => void }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), first = c.name.trim().split(/\s+/)[0], desk = useRef<HTMLDivElement>(null), menu = useRef<HTMLDivElement>(null);
  const [wins, setWins] = useState<Win[]>([{ id: "welcome", x: 0, y: 0, z: 1 }]), [start, setStart] = useState(false), [off, setOff] = useState(false), [sound, setSound] = useState(false), [tab, setTab] = useState<Record<string, string | undefined>>({}), openRef = useRef<(id: string) => void>(() => {}), [time, setTime] = useState(""), top = Math.max(0, ...wins.filter((w) => !w.min).map((w) => w.z)), say = (...n: number[]) => { if (sound) beep(...n); };
  useEffect(() => { const now = () => setTime(new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })); now(); const id = setInterval(now, 10000); return () => clearInterval(id); }, []);
  useEffect(() => { if (!start) return; const out = (x: PointerEvent) => { if (!menu.current?.contains(x.target as Node)) setStart(false); }, esc = (x: KeyboardEvent) => { if (x.key === "Escape") setStart(false); }; addEventListener("pointerdown", out); addEventListener("keydown", esc); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); }; }, [start]);
  const front = (id: string) => setWins((ws) => { const z = Math.max(0, ...ws.map((w) => w.z)) + 1, w = ws.find((x) => x.id === id); return w ? ws.map((x) => (x.id === id ? { ...x, z, min: false } : x)) : [...ws, { id, x: ((ws.length * 34) % 170), y: ((ws.length * 30) % 150), z }]; });
  const open = (id: string) => { front(id); setStart(false); say(660, 880); requestAnimationFrame(() => desk.current?.querySelector<HTMLElement>(`[data-win="${id}"]`)?.focus({ preventScroll: true })); }, shut = (id: string) => { setWins((ws) => ws.filter((w) => w.id !== id)); say(520, 390); }, put = (id: string, p: Partial<Win>) => setWins((ws) => ws.map((w) => (w.id === id ? { ...w, ...p } : w)));
  const drag = (id: string) => (d: Drag<HTMLElement>) => {
    if (d.button || (d.target as HTMLElement).closest("button")) return; const bar = d.currentTarget, el = bar.parentElement!, box = desk.current!, zoom = box.getBoundingClientRect().width / box.offsetWidth || 1, w = wins.find((x) => x.id === id); if (!w || w.full || box.offsetWidth < 700) return;
    const [sx, sy] = [d.clientX, d.clientY], left = el.offsetLeft, up = el.offsetTop; bar.setPointerCapture(d.pointerId);
    const move = (m: PointerEvent) => put(id, { x: Math.min(box.offsetWidth - 90 - left, Math.max(90 - el.offsetWidth - left, w.x + (m.clientX - sx) / zoom)), y: Math.min(box.offsetHeight - 90 - up, Math.max(-up, w.y + (m.clientY - sy) / zoom)) }), end = () => { bar.removeEventListener("pointermove", move); bar.removeEventListener("pointerup", end); bar.removeEventListener("pointercancel", end); };
    bar.addEventListener("pointermove", move); bar.addEventListener("pointerup", end); bar.addEventListener("pointercancel", end);
  };
  const apps: { id: string; name: string; icon: string; s?: PSection; body: ReactNode }[] = [
    { id: "welcome", name: e ? "Welcome" : `Welcome to ${first}’s computer`, icon: "welcome", body: <div className="pc-hello"><div className="pc-face" aria-hidden><Person look={personOf(c.theme.person)} accent="var(--accent)" wave={!still} /></div><div><h1 style={{ "--n": longest(c.name) } as CSSProperties}><Name c={c} /></h1><Headline c={c} /><Pitch c={c} /><Stats c={c} /><Socials c={c} />{!e && <div className="pc-row">{secs[0] && <button type="button" className="pc-btn" onClick={() => open(secs.find((s) => s.kind === "projects")?.id ?? secs[0].id)}>Look around</button>}<button type="button" className="pc-btn" onClick={() => open("doc")}>In a hurry? See it all on one page</button></div>}</div></div> },
    ...secs.map((s) => ({ id: s.id, name: s.title, icon: s.kind === "highlights" ? "achievements" : s.kind, s, body: s.kind === "projects" && !e ? <Files s={s} /> : <Body s={s} /> })),
    ...(e ? [] : [
      { id: "doc", name: "Everything on one page", icon: "doc", body: <article className="pc-paper"><button type="button" className="pc-btn pc-print" onClick={() => window.print()}>Print</button><h2 className="pc-big">{c.name}</h2>{c.headline && <p>{c.headline}</p>}{c.pitch && <p className="pf-muted">{c.pitch}</p>}<Socials c={c} />{secs.map((s) => <section key={s.id}><h3>{s.title}</h3><Body s={s} /></section>)}{footer}</article> },
      { id: "mines", name: "Mines", icon: "mines", body: <Mines say={say} /> },
    ]),
  ];
  // a project's previews open as a window of their own, so several can be open side by side
  const things = useMemo(() => { const m = new Map<string, PItem>(); eachItem(c, (it) => { if (it.shows?.length) m.set(`p:${it.id}`, it); }); return m; }, [c]);
  const previews: typeof apps = wins.flatMap((w) => { const it = things.get(w.id); return it ? [{ id: w.id, name: it.title, icon: "preview", body: <ShowPanel it={it} first={tab[w.id]} /> }] : []; });
  const host = useContext(ShowsCtx), shows = useMemo(() => (e ? host : { ...host, open: (it: PItem, show?: string) => { setTab((t) => ({ ...t, [`p:${it.id}`]: show })); openRef.current(`p:${it.id}`); } }), [host, e]);
  useEffect(() => { openRef.current = open; });
  const window_ = (p: (typeof apps)[number]) => {
    const w = wins.find((x) => x.id === p.id);
    return (
      <section key={p.id} id={p.s ? a(p.s.id) : undefined} data-win={p.id} tabIndex={-1} aria-label={p.name} className={`pc-win${p.s?.hidden ? " pf-ed-hidden" : ""}`} data-kind={p.icon === "preview" ? "preview" : p.id === "welcome" || p.id === "doc" || p.id === "mines" ? p.id : p.icon} data-shut={w && !w.min ? undefined : ""} data-front={w?.z === top ? "" : undefined} data-full={w?.full ? "" : undefined} style={w && !e ? { transform: w.full ? undefined : `translate(${w.x}px, ${w.y}px)`, zIndex: w.z } : undefined} onPointerDown={() => { if (w && w.z !== top) front(p.id); }} onKeyDown={(k) => { if (k.key === "Escape" && !document.querySelector("dialog[open]")) shut(p.id); }}>
        <header onPointerDown={e ? undefined : drag(p.id)} onDoubleClick={() => put(p.id, { full: !w?.full })}><Icon of={p.icon} size={16} />{p.s && e ? <SecTitle s={p.s} as="h2" /> : <h2>{p.name}</h2>}{!e && <span><button type="button" aria-label={`Put ${p.name} away`} onClick={() => put(p.id, { min: true })}><i className="pc-min" /></button><button type="button" aria-label={w?.full ? `Make ${p.name} smaller` : `Make ${p.name} fill the screen`} className="pc-grow" onClick={() => put(p.id, { full: !w?.full })}><i className="pc-max" /></button><button type="button" aria-label={`Close ${p.name}`} className="pc-x" onClick={() => shut(p.id)}><i /></button></span>}</header>
        <div className="pc-in"><Roomy.Provider value={!!w?.full}>{p.body}</Roomy.Provider></div>
      </section>
    );
  };
  if (off) return <div className="pc-off" data-in={embedded ? "" : undefined}><p>It is now safe to close this tab.</p><button type="button" onClick={() => { setOff(false); say(392, 523, 659); }}>Switch it back on</button></div>;
  return (
    <ShowsCtx.Provider value={shows}><div className="pc" ref={desk} data-in={embedded ? "" : undefined} data-editing={e ? "" : undefined}>
      <svg className="pc-wall" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMax slice" aria-hidden><rect width="1600" height="900" className="w-sky" /><circle cx="1230" cy="300" r="104" className="w-sun" /><path d="M0 610L170 500L300 560L470 420L640 540L800 460L980 590L1180 480L1370 580L1600 500V900H0Z" className="w-back" /><path d="M260 900L700 300L770 372L842 268L1290 900Z" className="w-peak" /><path d="M842 268L770 372L700 300L596 442L664 424L704 470L762 432L806 486L858 424L914 470L974 454Z" className="w-snow" /><path d="M842 268L858 424L914 470L974 454L1290 900H900L806 486Z" className="w-shade" /><path d="M0 700L260 610L520 720L800 640L1120 730L1380 640L1600 700V900H0Z" className="w-mid" /><path d="M0 800L330 730L700 810L1080 750L1600 820V900H0Z" className="w-near" />{TREES.map(([x, y, h]) => <path key={x} className="w-tree" d={`M${x} ${y - h}L${x - h * 0.2} ${y - h * 0.56}H${x - h * 0.1}L${x - h * 0.29} ${y - h * 0.24}H${x - h * 0.14}L${x - h * 0.36} ${y}H${x + h * 0.36}L${x + h * 0.14} ${y - h * 0.24}H${x + h * 0.29}L${x + h * 0.1} ${y - h * 0.56}H${x + h * 0.2}Z`} />)}</svg><Scene />
      {!e && <ul className="pc-icons">{apps.map((p) => <li key={p.id}><button type="button" onClick={() => open(p.id)}><Icon of={p.icon} size={40} /><span>{p.id === "welcome" ? "Welcome" : p.name}</span></button></li>)}{c.email && <li><a href={`mailto:${c.email}`}><Icon of="mail" size={40} /><span>Write to me</span></a></li>}</ul>}
      <SortSections ids={secs.map((s) => s.id)}>{[...apps, ...previews].map(window_)}</SortSections>
      {!e && <div className="pc-bar">
        <div ref={menu}><button type="button" className="pc-start" aria-expanded={start} onClick={() => setStart(!start)}><svg viewBox="0 0 16 16" width="17" height="17" aria-hidden><path d="M1 14L6 4L9 9L11 6L15 14Z" fill="currentColor" /></svg>Start</button>
          {start && <div className="pc-menu"><div className="pc-who"><span><Person look={personOf(c.theme.person)} accent="var(--accent)" /></span><b>{c.name}</b></div><ul>{apps.map((p) => <li key={p.id}><button type="button" onClick={() => open(p.id)}><Icon of={p.icon} size={22} />{p.id === "welcome" ? "Welcome" : p.name}</button></li>)}</ul><div className="pc-end">{footer}<button type="button" onClick={() => { setStart(false); setOff(true); say(659, 523, 392); }}>Switch off</button></div></div>}</div>
        <div className="pc-tasks">{wins.map((w) => { const p = [...apps, ...previews].find((x) => x.id === w.id); return p && <button key={w.id} type="button" aria-pressed={!w.min && w.z === top} onClick={() => (!w.min && w.z === top ? put(w.id, { min: true }) : front(w.id))}><Icon of={p.icon} size={16} /><span>{p.name}</span></button>; })}</div>
        <div className="pc-tray"><button type="button" aria-pressed={sound} aria-label={sound ? "Turn sounds off" : "Turn sounds on"} title={sound ? "Sounds on" : "Sounds off"} onClick={() => { setSound(!sound); if (!sound) beep(660, 880); }}><svg viewBox="0 0 16 16" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden><path d="M2 6H5L9 3V13L5 10H2Z" fill="currentColor" />{sound ? <path d="M11 6Q12.5 8 11 10M13 4Q16 8 13 12" /> : <path d="M11.5 6L15 10M15 6L11.5 10" />}</svg></button>{onMode && <button type="button" aria-label={dark ? "Switch to day" : "Switch to night"} onClick={onMode}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden>{dark ? <path d="M12.5 10.5A5.5 5.5 0 0 1 6 3A5.5 5.5 0 1 0 12.5 10.5Z" fill="currentColor" /> : <><circle cx="8" cy="8" r="3.4" fill="currentColor" /><path d="M8 1V3M8 13V15M1 8H3M13 8H15M3 3L4.5 4.5M11.5 11.5L13 13M13 3L11.5 4.5M4.5 11.5L3 13" stroke="currentColor" strokeWidth="1.5" /></>}</svg></button>}<time suppressHydrationWarning>{time}</time></div>
      </div>}
    </div></ShowsCtx.Provider>
  );
}
