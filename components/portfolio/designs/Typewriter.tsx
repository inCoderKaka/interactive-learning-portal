"use client";
// The Typewriter design: a machine stands at the bottom of the window and the page is the paper that comes out of it, so
// scrolling is ordinary scrolling and the words are ordinary words. At the end the visitor types a letter of their own.
import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { SortSections, useEdit } from "../Editable";
import { Body, Headline, longest, Name, Pitch, Scene, SecTitle, sectionsOf, Socials, Stats, useAnchor } from "../Pieces";
import "./typewriter.css";

const ROWS = ["1234567890-", "QWERTYUIOP", "ASDFGHJKL;", "ZXCVBNM,.?"], KEYS = ROWS.flatMap((r, y) => [...r].map((k, i) => ({ k, x: 450 + (i - (r.length - 1) / 2) * (51 + y * 3.2) + (y - 1.5) * 7, y: 206 + y * 43, r: 18.5 + y * 1.1 })));
export const letterLink = (to: string, text: string) => `mailto:${to}?subject=${encodeURIComponent("A letter from your portfolio")}&body=${encodeURIComponent(text)}`;

let ears: AudioContext | null = null, hiss: AudioBuffer | null = null;
/** a key hitting the paper, or the bell at the end of a line; made on the spot, so there is nothing to download */
function clack(bell?: boolean) {
  try { ears ??= new AudioContext(); const t = ears.currentTime, g = ears.createGain(); g.connect(ears.destination);
    if (bell) { const o = ears.createOscillator(); o.type = "sine"; o.frequency.value = 2100; g.gain.setValueAtTime(0.07, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); o.connect(g); o.start(t); o.stop(t + 0.9); return; }
    if (!hiss) { hiss = ears.createBuffer(1, ears.sampleRate * 0.05, ears.sampleRate); const d = hiss.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 6; }
    const s = ears.createBufferSource(), f = ears.createBiquadFilter(); s.buffer = hiss; f.type = "bandpass"; f.frequency.value = 1500 + Math.random() * 900; f.Q.value = 0.8; g.gain.value = 0.3; s.connect(f).connect(g); s.start(t);
  } catch { /* no sound here */ }
}

function Machine({ box, onKey }: { box: React.RefObject<SVGSVGElement | null>; onKey: (k: string) => void }) {
  return (
    <svg ref={box} viewBox="0 0 900 400" className="tw-svg" aria-hidden>
      <defs><linearGradient id="tw-roll" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0f0f10" /><stop offset=".28" stopColor="#4d4c4b" /><stop offset=".55" stopColor="#1f1f20" /><stop offset="1" stopColor="#090909" /></linearGradient><linearGradient id="tw-steel" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f5f3ec" /><stop offset=".5" stopColor="#a9a69d" /><stop offset="1" stopColor="#6c6a64" /></linearGradient><linearGradient id="tw-body" x1="0" y1="0" x2="0" y2="1"><stop offset="0" className="tw-b1" /><stop offset=".5" className="tw-b2" /><stop offset="1" className="tw-b3" /></linearGradient><radialGradient id="tw-cap" cx=".42" cy=".3" r=".8"><stop offset="0" stopColor="#fffdf4" /><stop offset=".7" stopColor="#efe7d2" /><stop offset="1" stopColor="#cfc4a6" /></radialGradient></defs>
      <path d="M92 60L58 28L46 40L84 78Z" fill="url(#tw-steel)" /><circle cx="50" cy="32" r="11" fill="#1c1c1d" />
      <rect x="66" y="50" width="768" height="46" rx="8" fill="url(#tw-roll)" /><rect x="30" y="54" width="40" height="38" rx="7" fill="#1c1c1d" /><rect x="830" y="54" width="40" height="38" rx="7" fill="#1c1c1d" />{[36, 43, 50, 57].map((x) => <g key={x} stroke="#4a4948" strokeWidth="2"><path d={`M${x} 57V89M${x + 800} 57V89`} /></g>)}
      <g className="tw-bail"><rect x="92" y="38" width="716" height="6" rx="3" fill="url(#tw-steel)" /><rect x="222" y="31" width="34" height="20" rx="6" fill="#262627" /><rect x="644" y="31" width="34" height="20" rx="6" fill="#262627" /><path d="M96 41V72M804 41V72" stroke="url(#tw-steel)" strokeWidth="7" strokeLinecap="round" /></g>
      <path d="M104 92H796C822 92 834 108 838 132L874 400H26L62 132C66 108 78 92 104 92Z" fill="url(#tw-body)" /><path d="M104 92H796C822 92 834 108 838 132H62C66 108 78 92 104 92Z" fill="#fff" opacity=".10" />
      <path d="M232 108H668C684 108 690 118 686 130L672 172C668 182 660 186 650 186H250C240 186 232 182 228 172L214 130C210 118 216 108 232 108Z" fill="#141415" /><g className="tw-spool">{[292, 608].map((x) => <g key={x} style={{ transformOrigin: `${x}px 146px` }}><circle cx={x} cy="146" r="31" fill="#2b2b2c" /><circle cx={x} cy="146" r="22" fill="#3b1512" /><circle cx={x} cy="146" r="9" fill="url(#tw-steel)" /><path d={`M${x} 118V137M${x - 25} 158L${x - 8} 150M${x + 25} 158L${x + 8} 150`} stroke="#bdbab0" strokeWidth="3" /></g>)}</g><path d="M314 124Q450 98 586 124" fill="none" stroke="#8e241d" strokeWidth="6" />
      <g stroke="#8b8982" strokeWidth="2.5">{Array.from({ length: 21 }, (_, i) => { const a = (i - 10) * 0.105; return <path key={i} d={`M${450 + Math.sin(a) * 34} ${182 - Math.cos(a) * 8}L${450 + Math.sin(a) * 96} ${196 - Math.cos(a) * 62}`} />; })}</g><path className="tw-hammer" d="M450 178V112" stroke="#d9d6cc" strokeWidth="5" strokeLinecap="round" />
      <path d="M92 184H808L838 400H62Z" fill="#000" opacity=".22" />
      {KEYS.map(({ k, x, y, r }) => <g key={k} data-k={k} className="tw-key" onPointerDown={() => onKey(k)}><path d={`M${x} ${y + 8}V${y + 24}`} stroke="#111" strokeWidth="7" opacity=".55" /><g><circle cx={x} cy={y + 3} r={r + 1.5} fill="#0c0c0d" opacity=".6" /><circle cx={x} cy={y} r={r} fill="url(#tw-steel)" /><circle cx={x} cy={y} r={r - 3} fill="url(#tw-cap)" /><text x={x} y={y + 5.8} textAnchor="middle">{k}</text></g></g>)}
      <g data-k=" " className="tw-key" onPointerDown={() => onKey(" ")}><g><rect x="262" y="372" width="376" height="26" rx="13" fill="#0c0c0d" opacity=".6" /><rect x="264" y="368" width="372" height="26" rx="13" fill="url(#tw-cap)" stroke="#8b877b" strokeWidth="2" /></g></g>
    </svg>
  );
}

export default function Typewriter({ c, footer, still }: { c: PortfolioContent; footer?: ReactNode; still?: boolean }) {
  const e = useEdit(), a = useAnchor(), secs = sectionsOf(c, !!e), first = c.name.trim().split(/\s+/)[0], root = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), pad = useRef<HTMLTextAreaElement>(null), [at, setAt] = useState(-1), [sound, setSound] = useState(false), [text, setText] = useState(""), loud = useRef(false), titles = [c.name, ...secs.map((s) => s.title), ...(c.email && !e ? ["Write back"] : [])], now = titles[Math.min(at + 1, titles.length - 1)];
  const press = useCallback((k?: string) => { const box = svg.current; if (!box) return; const all = box.querySelectorAll<SVGGElement>(".tw-key"), el = k === undefined ? all[Math.floor(Math.random() * all.length)] : [...all].find((x) => x.dataset.k === k.toUpperCase()); if (!el) return; el.classList.remove("down"); void el.getBoundingClientRect(); el.classList.add("down"); box.classList.toggle("hit"); if (loud.current) clack(); }, []);
  useEffect(() => {
    const el = root.current; if (!el || e) return; const calm = still || matchMedia("(prefers-reduced-motion: reduce)").matches; let id = 0, last: number | null = null, far = 0, was = -1;
    const look = () => { id = 0; const top = el.getBoundingClientRect().top; if (last !== null && !calm) { far += Math.abs(top - last); if (far > 26) { far = 0; press(); el.style.setProperty("--turn", `${-top * 0.35}deg`); } } last = top; const m = el.querySelector(".tw-machine")!.getBoundingClientRect().top; let k = -1; el.querySelectorAll<HTMLElement>("[data-part]").forEach((x, i) => { if (x.getBoundingClientRect().top < m - 90) k = i; }); if (k !== was) { was = k; setAt(k); if (loud.current && k >= 0) clack(true); } }, on = () => { if (!id) id = requestAnimationFrame(look); };
    look(); addEventListener("scroll", on, { passive: true, capture: true }); addEventListener("resize", on); return () => { removeEventListener("scroll", on, { capture: true }); removeEventListener("resize", on); cancelAnimationFrame(id); };
  }, [e, still, press]);
  const tap = (k: string) => { press(k); const p = pad.current; if (p && p.getBoundingClientRect().top < innerHeight) setText((t) => (t + (/[.?!\n]\s*$|^$/.test(t) ? k : k.toLowerCase())).slice(0, 1500)); };
  return (
    <div className="tw" ref={root} data-editing={e ? "" : undefined}>
      <div className="tw-room" aria-hidden><i /><b /><Scene over /></div>
      <div className="tw-side" aria-hidden>{!e && <div key={now}><p style={{ "--n": longest(now) } as CSSProperties}>{now}</p>{at < 0 && c.headline && <span>{c.headline}</span>}</div>}</div>
      <div className="tw-paper">
        <header><h1><Name c={c} /></h1><Headline c={c} /><Pitch c={c} /><Socials c={c} /><Stats c={c} /></header>
        <SortSections ids={secs.map((s) => s.id)}>{secs.map((s) => <section key={s.id} id={a(s.id)} data-part className={s.hidden ? "pf-ed-hidden" : undefined}><SecTitle s={s} as="h2" className="tw-h" /><Body s={s} /></section>)}</SortSections>
        {c.email && !e && <section data-part className="tw-letter"><h2 className="tw-h">Write back</h2><p>Dear {first},</p><textarea ref={pad} rows={7} maxLength={1500} value={text} aria-label={`Your letter to ${first}`} placeholder="Type here, or press the keys below…" onChange={(x) => setText(x.target.value)} onKeyDown={(x) => { if (x.key.length === 1) press(x.key); }} /><div><a href={letterLink(c.email, `Dear ${first},\n\n${text}`)} className="tw-send" data-empty={text.trim() ? undefined : ""} onClick={(x) => { if (!text.trim()) { x.preventDefault(); pad.current?.focus(); } else if (loud.current) clack(true); }}>Send the letter</a><small>It opens in your own mail app, addressed to {c.email}.</small></div></section>}
        {footer && <div className="tw-foot">{footer}</div>}
      </div>
      {!e && <button type="button" className="tw-sound" aria-pressed={sound} onClick={() => { loud.current = !sound; setSound(!sound); if (!sound) clack(true); }}>{sound ? "Sound is on" : "Turn on the sound"}</button>}
      <div className="tw-machine"><Machine box={svg} onKey={tap} /></div>
    </div>
  );
}
