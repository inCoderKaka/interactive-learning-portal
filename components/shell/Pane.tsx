"use client";
// The menu. Pinned, it stays open. Unpinned, it tucks away to one dot per page at the left edge: come near and the
// names appear, go all the way to the edge and the whole menu slides in.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { Briefcase, Dumbbell, FileText, Globe, Moon, Mountain, Palette, Pin, Route, Settings as Cog, SlidersHorizontal, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useStore, selectXp } from "@/lib/store";
import { levelOf } from "@/lib/gamify";
import { REVIEW_SESSION, useDue } from "@/lib/hooks";
import { SETTINGS, SITE, navOf, type NavPage, type Place } from "@/lib/sitemap";
import { usePlace } from "@/lib/landscape/here";
import { MiniMap } from "@/components/landscape/MiniMap";
import { LightMenu } from "./Light";
import { useTheme } from "@/lib/look";
import { cn } from "@/components/ui";

const ICON: Record<NavPage["icon"], LucideIcon> = { sun: Sun, mountain: Mountain, dumbbell: Dumbbell, route: Route, briefcase: Briefcase, file: FileText, globe: Globe, user: UserRound };
const ROW = 54;
const lastKey = (p: Place) => `ascent:last:${p}`;

/** remembers the last page opened in each place, so switching brings you back to it */
function useLast(path: string, place: Place) {
  const [last, setLast] = useState<Record<Place, string>>({ learn: "/", career: "/career/applications" });
  useEffect(() => { if (navOf(path)) sessionStorage.setItem(lastKey(place), path); setLast({ learn: sessionStorage.getItem(lastKey("learn")) ?? "/", career: sessionStorage.getItem(lastKey("career")) ?? "/career/applications" }); }, [path, place]);
  return last;
}

export function PlaceSwitch({ place, path }: { place: Place; path: string }) {
  const last = useLast(path, place);
  return <div className="pane-sw" data-at={place}><span />{(["learn", "career"] as const).map((p) => <Link key={p} href={p === place ? SITE[p][0].href : last[p]} aria-current={p === place ? "true" : undefined}>{p === "learn" ? "Learn" : "Career"}</Link>)}</div>;
}
export function Pane() {
  const path = usePathname(), nav = navOf(path), place = usePlace(path), ui = useStore((s) => s.settings.ui), setSettings = useStore((s) => s.setSettings), auto = ui?.pane === "auto", user = useStore((s) => s.user), name = useStore((s) => s.settings.name), xp = useStore(selectXp), due = useDue(), lvl = useMemo(() => levelOf(xp), [xp]);
  const [near, setNear] = useState(false), [peek, setPeek] = useState(false), [light, setLight] = useState(false), dark = useTheme() === "dark", timer = useRef<ReturnType<typeof setTimeout>>(undefined), pane = useRef<HTMLElement>(null);
  const later = (f: () => void, ms: number) => { clearTimeout(timer.current); timer.current = setTimeout(f, ms); };
  const inside = () => !!pane.current?.contains(document.activeElement) && !!document.activeElement?.matches(":focus-visible");
  const close = (ms = 260) => later(() => { if (!inside()) { setPeek(false); setNear(false); setLight(false); } }, ms);
  useEffect(() => () => clearTimeout(timer.current), []);
  const items = SITE[place], idx = items.findIndex((x) => x === nav?.page), count = Math.min(REVIEW_SESSION, due.length), toggle = () => { setSettings({ ui: { ...ui, pane: auto ? "open" : "auto" } }); setPeek(false); setNear(false); };
  const wave = items.map((_, i) => 27 + i * ROW), d = wave.reduce((s, y, i) => s + (i ? `S${i % 2 ? 14 : 34} ${(y + wave[i - 1]) / 2} 24 ${y}` : `M24 ${y}`), "");
  return (
    <>
      <nav aria-label="Pages" className={cn("edge", near && "is-near", peek && "is-off")}
        onPointerEnter={(e) => { if (e.pointerType !== "touch") later(() => setNear(true), 40); }} onPointerLeave={() => close(200)}
        onPointerMove={(e) => { if (e.pointerType !== "touch" && e.clientX <= 8 && !peek) later(() => setPeek(true), 60); }}>
        <ol>{items.map((x) => <li key={x.href}><Link href={x.href} aria-label={x.label} aria-current={x === nav?.page ? "page" : undefined} onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNear(true)} onBlur={() => close(80)}><i /><span>{x.label}</span></Link></li>)}</ol>
      </nav>
      <aside ref={pane} className={cn("pane glass", peek && "is-peek")} aria-label="Menu" inert={auto && !peek} onPointerEnter={() => clearTimeout(timer.current)} onPointerLeave={() => auto && close()}>
        <div className="mb-4 flex h-9 items-center pl-2">
          <Link href="/" className="display text-[21px] font-semibold" style={{ fontStretch: "112%" }}>Ascent</Link>
          <button onClick={toggle} aria-pressed={!auto} title={auto ? "Pin it open" : "Let it tuck away"} aria-label={auto ? "Pin the menu open" : "Let the menu tuck away"} className="icon-b ml-auto"><Pin size={18} className={cn("transition-transform duration-300", auto ? "rotate-45" : "text-accent")} fill={auto ? "none" : "currentColor"} /></button>
        </div>
        <PlaceSwitch place={place} path={path} />
        <div key={place} className="pane-nav mt-4 animate-rise">
          <svg className="tr" width="48" viewBox={`0 0 48 ${items.length * ROW}`} preserveAspectRatio="none" style={{ height: `calc(var(--row) * ${items.length})` }} aria-hidden><path d={d} fill="none" stroke="var(--color-line2)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" /></svg>
          <span className="pane-disc" style={{ transform: `translateY(calc(var(--row) * ${Math.max(0, idx)}))`, opacity: idx < 0 ? 0 : 1 }} />
          {items.map((x) => { const I = ICON[x.icon]; return <Link key={x.href} href={x.href} aria-current={x === nav?.page ? "page" : undefined}><i><I size={19} strokeWidth={1.9} /></i>{x.label}{x.href === "/practice" && count > 0 && <span title={`${count} cards to review today`} className="num ml-auto mr-1 rounded-full bg-text/8 px-2 text-[13px] leading-6">{count}</span>}</Link>; })}
        </div>
        <Link href={SETTINGS[place].href} aria-current={path === SETTINGS[place].href ? "page" : undefined} className="pane-set"><SlidersHorizontal size={17} />{SETTINGS[place].label}</Link>
        <div className="mt-auto pt-3"><MiniMap place={place} /></div>
        <div className="mt-3 flex items-center gap-0.5 pl-1">
          <Link href={user ? "/profile" : "/login"} title={`Level ${lvl.level}, ${lvl.rank}. ${xp} XP, ${lvl.next - xp} to the next level`} className="mr-auto flex min-w-0 items-center gap-2.5 py-1"><span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-accent text-[13px] font-bold text-ink">{lvl.level}</span><span className="min-w-0 truncate text-[14.5px] font-semibold">{user ? name || lvl.rank : "Sign in"}</span></Link>
          <button onClick={() => setSettings({ ui: { ...ui, theme: dark ? "light" : "dark" } })} title={dark ? "Switch to day" : "Switch to night"} aria-label={dark ? "Switch to day" : "Switch to night"} className="icon-b">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button onClick={() => setLight((x) => !x)} title="Light and colour" aria-label="Light and colour" aria-expanded={light} className="icon-b"><Palette size={18} /></button>
          <Link href="/settings" title="Settings: you, the look, your AI key, privacy and account" aria-label="Settings" aria-current={path === "/settings" ? "page" : undefined} className="icon-b aria-[current]:text-accent"><Cog size={18} /></Link>
        </div>
        <LightMenu open={light} onClose={() => setLight(false)} className="bottom-[62px] left-3" />
      </aside>
    </>
  );
}
