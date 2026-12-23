"use client";
// Day or night, and the colour of the light on the mountain.
import Link from "next/link";
import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { useStore } from "@/lib/store";
import { lookOf } from "@/lib/looks/palettes";
import { useAccent, useLight, useSiteLook, sharePosition, useTheme, type ThemeChoice } from "@/lib/look";
import { useChoices } from "@/lib/looks";
import { cn } from "@/components/ui";

/** a small picture of the mountain. own: a palette's page colour, its far land and its one loud colour, shown as the sun */
export const Peak = ({ c, dark, id, own }: { c: string; dark: boolean | "half" | "sun"; id?: string; own?: { sky?: string; far?: string; fill: string } }) => {
  const sky = own?.sky ? own.sky : dark === true ? "#0e171a" : dark === "sun" ? "#f3a877" : "#cfe0e4", far = own?.far ? own.far : dark === true ? "#27363b" : dark === "sun" ? "#6d5a6b" : "#8ba3ab";
  return (
    <svg viewBox="0 0 80 46" preserveAspectRatio="xMidYMid slice" className="h-11 w-full rounded-[11px]" aria-hidden>
      {dark === "sun" && <linearGradient id={`dusk${id}`} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3d4a6b" /><stop offset=".55" stopColor="#c9838a" /><stop offset="1" stopColor="#ffc48a" /></linearGradient>}
      <rect width="80" height="46" fill={dark === "sun" ? `url(#dusk${id})` : sky} />{dark === "sun" && <circle cx="22" cy="23" r="6" fill="#ffe3b3" />}{own?.sky && <circle cx="13" cy="19" r="5.5" fill={own.fill} />}
      <path d="M-4 46L22 20L34 32L46 8L58 26L66 20L88 46Z" fill={far} /><path d="M46 8L58 26L66 20L88 46H52L49 30Z" fill={c} /><path d="M22 20L34 32L40 46H24Z" fill={c} opacity=".7" />
      {dark === "half" && <g clipPath={`url(#half${id})`}><clipPath id={`half${id}`}><path d="M46 0H80V46H34Z" /></clipPath><rect width="80" height="46" fill="#0e171a" /><path d="M-4 46L22 20L34 32L46 8L58 26L66 20L88 46Z" fill="#27363b" /><path d="M46 8L58 26L66 20L88 46H52L49 30Z" fill={c} /></g>}
    </svg>
  );
};
/** a small picture of a site look, in the colours it would have now */
export function LookPicture({ look, accent, theme }: { look: string; accent: string; theme: "dark" | "light" }) {
  const l = lookOf(accent, theme, look), p = l.paper;
  if (look === "blueprint" && p) return (
    <svg viewBox="0 0 80 46" preserveAspectRatio="xMidYMid slice" className="h-11 w-full rounded-[11px]" aria-hidden>
      <rect width="80" height="46" fill={p.gnd} /><path d="M-6 34L34 57M-6 22L54 57M-6 10L74 57M-6 -2L86 52M10 -4L86 40M30 -4L86 28M50 -4L86 17M86 34L46 57M86 22L26 57M86 10L6 57M86 -2L-6 52M70 -4L-6 40M50 -4L-6 28M30 -4L-6 17" stroke={p.line} strokeWidth=".4" opacity=".55" fill="none" />
      <path d="M9 35C17 34 20 25 27 22C32 19 34 8 41 7C48 7 49 17 55 21C61 25 63 33 72 35C62 43 20 43 9 35Z" fill={p.high} stroke={p.ink} strokeWidth=".9" /><path d="M16 33C28 39 54 39 66 32M22 28C32 34 51 34 60 27M27 23C35 28 48 28 55 22M31 18C37 22 46 22 51 17M34 13C38 16 44 16 48 12.5" stroke={p.ink} strokeWidth=".6" opacity=".7" fill="none" /><path d="M20 38C30 33 42 35 45 28S37 22 41 7" stroke={l.accent} strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
  if (look === "desk" && p) return (
    <svg viewBox="0 0 80 46" preserveAspectRatio="xMidYMid slice" className="h-11 w-full rounded-[11px]" aria-hidden>
      <rect width="80" height="46" fill={theme === "dark" ? "#3a2614" : "#c0935f"} />{Array.from({ length: 70 }, (_, i) => <circle key={i} cx={(i * 37.7) % 80} cy={(i * 17.3) % 46} r={0.5 + (i % 4) * 0.28} fill={i % 3 ? "#8a5c33" : "#dcb583"} opacity={theme === "dark" ? 0.35 : 0.7} />)}
      <g transform="rotate(-3 40 24)"><rect x="17.5" y="6.5" width="47" height="37" fill="#000" opacity=".28" /><rect x="16" y="5" width="47" height="37" fill={p.high} /><path d="M27.75 5V42M39.5 5V42M51.25 5V42M16 23.5H63" stroke={p.ink} strokeWidth=".35" opacity=".28" /><path d="M24 30C22 20 32 11 42 13C54 14 58 23 54 31C48 39 28 39 24 30ZM29 28C28 21 34 16 42 17C50 18 52 24 49 29C44 34 32 34 29 28ZM34 26C34 22 38 20 42 21C46 22 46 25 44 27C41 29 35 29 34 26Z" fill="none" stroke={p.line} strokeWidth=".8" /><path d="M22 39C28 34 27 30 33 30S36 25 40 24" stroke={l.accent} strokeWidth="1.7" fill="none" strokeLinecap="round" /><circle cx="39.5" cy="7.5" r="2.5" fill={l.fill} /><circle cx="38.7" cy="6.7" r=".7" fill="#fff" opacity=".8" /></g>
    </svg>
  );
  if (look === "train" && p) { const k = theme === "dark" ? "#050609" : "#17181c"; return (
    <svg viewBox="0 0 80 46" preserveAspectRatio="xMidYMid slice" className="h-11 w-full rounded-[11px]" aria-hidden>
      <rect width="80" height="46" fill={p.gnd} />{[34, 25, 17].map((r, i) => <circle key={r} cx="55" cy="16" r={r} fill={l.fill} opacity={0.16 + i * 0.1} />)}<circle cx="55" cy="16" r="8.5" fill={theme === "dark" ? "#f5f2ea" : l.fill} />
      <path d="M0 36L12 27L21 32L36 14L44 24L52 19L66 33L80 27V46H0Z" fill={k} /><path d="M36 14L44 24L40.5 25L38 21.5L35 27L33 21L29 23Z" fill="#f5f2ea" /><path d="M6 41H72" stroke={l.fill} strokeWidth="1.1" />{[22, 31, 40, 49].map((x) => <g key={x}><rect x={x} y="36.6" width="8" height="3.9" rx=".6" fill="#000" /><path d={`M${x + 1.2} 38.3H${x + 6.8}`} stroke="#ffd58a" strokeWidth="1.3" strokeDasharray="1.1 .7" /></g>)}
    </svg>
  ); }
  if (look === "village" && p) { const d = theme === "dark", home = (x: number, y: number, s: number, on: boolean) => <g key={x} transform={`translate(${x} ${y}) scale(${s})`}><rect x="-5" y="-6" width="10" height="9" fill={d ? "#5d7680" : "#fbf1dc"} /><path d="M-6.5-5.5L0-12L6.5-5.5Z" fill={d ? "#6b4a44" : l.fill} /><rect x="-3.5" y="-4" width="2.5" height="3" fill={on ? "#ffd07a" : d ? "#1a3040" : "#7d9aa3"} /><rect x="1" y="-4" width="2.5" height="3" fill={on ? "#ffd07a" : d ? "#1a3040" : "#7d9aa3"} /></g>; return (
    <svg viewBox="0 0 80 46" preserveAspectRatio="xMidYMid slice" className="h-11 w-full rounded-[11px]" aria-hidden>
      <rect width="80" height="46" fill={d ? "#1a3b50" : "#c3e2ea"} /><circle cx="63" cy="11" r="5" fill={d ? "#fff6df" : "#fff7dc"} /><path d="M0 30Q18 12 36 24T80 20V46H0Z" fill={d ? "#1f474f" : "#86b585"} /><path d="M0 38Q24 26 46 34T80 31V46H0Z" fill={d ? "#2c5b5b" : "#b5d48f"} />
      <path d="M8 45Q26 41 34 37T62 28" stroke={l.fill} strokeWidth="1.6" fill="none" strokeLinecap="round" />{home(19, 35, 0.95, true)}{home(37, 31, 0.8, true)}{home(56, 26, 0.65, false)}
    </svg>
  ); }
  return <Peak c={l.accent} dark={theme === "dark"} own={p && l} />;
}
const LIGHTS: { id: ThemeChoice; name: string; dark: boolean | "half" | "sun" }[] = [{ id: "light", name: "Day", dark: false }, { id: "dark", name: "Night", dark: true }, { id: "device", name: "Same as device", dark: "half" }, { id: "sun", name: "Sunrise to sunset", dark: "sun" }];
const clock = (ms: number) => new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

/** what an automatic choice is doing right now, in words */
function Why({ choice }: { choice: ThemeChoice }) {
  const { theme, sun, at } = useLight(), [said, setSaid] = useState("");
  if (choice === "device") return <p className="mt-2 text-[13.5px] leading-[19px] text-mute">Follows your device, which is set to {theme} now.</p>;
  if (choice !== "sun" || !sun) return null;
  return (
    <p className="mt-2 text-[13.5px] leading-[19px] text-mute">
      {sun.rise !== null && sun.set !== null ? <>Day from <span className="num">{clock(sun.rise)}</span> to <span className="num">{clock(sun.set)}</span>, night after that. </> : <>The sun {theme === "light" ? "doesn't set" : "doesn't rise"} where you are today. </>}
      {said || (at?.exact ? "Worked out from your location, which stays on this device." : <>Estimated from your time zone. <button onClick={() => sharePosition().catch((e: Error) => setSaid(e.message))} className="font-medium text-accent underline underline-offset-2">Use my location</button></>)}
    </p>
  );
}

/** day, night or automatic, and the accent: in the menu and on the settings page */
export function LookChoices({ className }: { className?: string }) {
  const ui = useStore((s) => s.settings.ui), set = useStore((s) => s.setSettings), choice = (ui?.theme ?? "dark") as ThemeChoice, dark = useTheme() === "dark", accent = useAccent(), look = useSiteLook(), looks = useChoices("site-look", look), offered = useChoices("site-palette", accent), id = useId(), theme = dark ? "dark" : "light", whole = offered.filter((o) => lookOf(o.id, theme).paper), hidden = [...offered, ...looks].some((o) => !o.on), star = (on: boolean) => !on && <span className="text-mute" title="Not offered to others"> *</span>;
  const tile = (on: boolean) => cn("rounded-2xl border-2 p-1 pb-1.5 text-center text-[13.5px] font-medium leading-[18px]", on ? "border-accent bg-text/5" : "border-transparent hover:bg-text/5");
  return (
    <div className={className}>
      {looks.length > 1 && (
        <div role="group" aria-label="Site look" className="mb-4">
          <div className="font-semibold">Look</div>
          <div className="mt-2 grid grid-cols-2 gap-2">{looks.map((o) => <button key={o.id} aria-pressed={look === o.id} title={o.hint} onClick={() => set({ ui: { ...ui, look: o.id } })} className={tile(look === o.id)}><LookPicture look={o.id} accent={accent} theme={theme} /><span className="mt-1 block">{o.name}{star(o.on)}</span></button>)}</div>
        </div>
      )}
      <div className="font-semibold">Light</div>
      <div className="mt-2 grid grid-cols-2 gap-2">{LIGHTS.map((l) => <button key={l.id} aria-pressed={choice === l.id} onClick={() => set({ ui: { ...ui, theme: l.id } })} className={tile(choice === l.id)}><Peak id={id + l.id} c={lookOf(accent, l.dark === false ? "light" : "dark").accent} dark={l.dark} /><span className="mt-1 block">{l.name}</span></button>)}</div>
      <Why choice={choice} />
      {[{ name: "Colour", list: offered.filter((o) => !whole.includes(o)) }, { name: "Palette", list: whole }].filter((g) => g.list.length).map((g) => (
        <div key={g.name} role="group" aria-label={g.name}>
          <div className="mt-4 font-semibold">{g.name}</div>
          <div className="mt-2 grid grid-cols-3 gap-2">{g.list.map((o) => { const l = lookOf(o.id, theme, look); return <button key={o.id} aria-pressed={accent === l.id} title={o.hint} onClick={() => set({ ui: { ...ui, accent: l.id } })} className={tile(accent === l.id)}><Peak c={l.accent} dark={dark} own={l.paper && l} /><span className="mt-1 block">{o.name}{star(o.on)}</span></button>; })}</div>
        </div>
      ))}
      {hidden && <p className="mt-2 text-[13.5px] leading-[19px] text-mute">* Only admins see these. Offer them to everyone on the <Link href="/admin" className="font-medium text-accent underline underline-offset-2">admin page</Link>.</p>}
    </div>
  );
}

export function LightMenu({ open, onClose, className, children }: { open: boolean; onClose: () => void; className?: string; children?: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node) && !(e.target as HTMLElement).closest("[aria-expanded]")) onClose(); }, esc = (e: KeyboardEvent) => e.key === "Escape" && onClose(); addEventListener("pointerdown", out); addEventListener("keydown", esc); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); }; }, [open, onClose]);
  return (
    <div ref={box} role="dialog" aria-label="Light and colour" inert={!open} className={cn("absolute z-50 max-h-[calc(100dvh-100px)] w-[296px] overflow-y-auto origin-bottom rounded-[22px] border border-line bg-panel p-4 transition-[transform,opacity] duration-200 ease-[cubic-bezier(.23,1,.32,1)]", open ? "opacity-100" : "pointer-events-none scale-95 opacity-0", className)} style={{ boxShadow: "var(--lift)" }}>
      <LookChoices />
      {children}
    </div>
  );
}
