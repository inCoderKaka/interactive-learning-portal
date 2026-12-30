"use client";
// The menu. Pinned, it stays open. Unpinned, only its icons stay, and they stay exactly where they are when it is open: it is
// the same menu with the rest faded out, so nothing moves under the pointer. Point at an icon and the names appear, with a way
// to the other place (Learn or Career) above them. The rest opens left of the icons, beside them, after a while on one, or
// from the button at the top. Home is above both places and in neither: on it, the menu lists the two instead of the pages of one.
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeftRight, Briefcase, CalendarCheck2, Compass, Dumbbell, FileText, Globe, GraduationCap, House, Menu, Moon, Mountain, NotebookPen, Palette, Pin, Route, Settings as Cog, SlidersHorizontal, Sun, UserRound, type LucideIcon } from "lucide-react";
import { useStore, selectXp } from "@/lib/store";
import { levelOf } from "@/lib/gamify";
import { REVIEW_SESSION, useDue } from "@/lib/hooks";
import { HOME, SETTINGS, SITE, TODAY, navOf, type NavPage, type Place } from "@/lib/sitemap";
import { useMenu } from "@/lib/career/menu";
import { usePlace } from "@/lib/landscape/here";
import { MiniMap } from "@/components/landscape/MiniMap";
import { LightMenu } from "./Light";
import { useTheme } from "@/lib/look";
import { cn } from "@/components/ui";

export const ICON: Record<NavPage["icon"], LucideIcon> = { home: House, today: CalendarCheck2, mountain: Mountain, dumbbell: Dumbbell, route: Route, briefcase: Briefcase, file: FileText, globe: Globe, user: UserRound, notes: NotebookPen, compass: Compass };
const ROW = 54;
const lastKey = (p: Place) => `ascent:last:${p}`;

/** remembers the last page opened in each place, so switching brings you back to it */
function useLast(path: string, place: Place) {
  const [last, setLast] = useState<Record<Place, string>>(TODAY);
  useEffect(() => { if (navOf(path)) sessionStorage.setItem(lastKey(place), path); setLast({ learn: sessionStorage.getItem(lastKey("learn")) ?? TODAY.learn, career: sessionStorage.getItem(lastKey("career")) ?? TODAY.career }); }, [path, place]);
  return last;
}

const NAME: Record<Place, string> = { learn: "Learn", career: "Career" }, PLACES = ["learn", "career"] as const;
/** Learn or Career. On Home you are in neither, so none is marked and each opens on its own Today page */
export function PlaceSwitch({ place, path }: { place: Place; path: string }) {
  const last = useLast(path, place), home = path === HOME.href;
  return <div className="pane-sw" data-at={home ? "none" : place}><span />{PLACES.map((p) => <Link key={p} href={home || p === place ? TODAY[p] : last[p]} aria-current={!home && p === place ? "true" : undefined}>{NAME[p]}</Link>)}</div>;
}
/** what the menu lists on Home */
const DOORS = [{ href: TODAY.learn, label: NAME.learn, I: GraduationCap }, { href: TODAY.career, label: NAME.career, I: Briefcase }];
/** the other place in one click, for when the menu is tucked away */
function Swap({ place, path }: { place: Place; path: string }) {
  const last = useLast(path, place), to = place === "learn" ? "career" : "learn";
  return <Link href={last[to]} aria-label={`Go to ${NAME[to]}`} data-in="swap" className="pane-swap"><b className="pane-cap" /><i><ArrowLeftRight size={18} strokeWidth={1.9} /></i><span className="lbl">Go to {NAME[to]}</span></Link>;
}

/** how long the pointer rests in each part of the left edge before the whole menu opens: left of the icons, beside them, on them */
const OPEN_AFTER = { edge: 90, gap: 450, page: 3000 } as const, EDGE = 36;
export function Pane() {
  const path = usePathname(), nav = navOf(path), at0 = useMenu((s) => s.at), sent = useMenu((s) => s.applied), landed = useMenu((s) => s.landed), place = usePlace(path), ui = useStore((s) => s.settings.ui), setSettings = useStore((s) => s.setSettings), auto = ui?.pane === "auto", user = useStore((s) => s.user), name = useStore((s) => s.settings.name), xp = useStore(selectXp), due = useDue(), lvl = useMemo(() => levelOf(xp), [xp]);
  const [near, setNear] = useState(false), [peek, setPeek] = useState(false), [light, setLight] = useState(false), dark = useTheme() === "dark", box = useRef<HTMLDivElement>(null), pin = useRef<HTMLButtonElement>(null), more = useRef<HTMLButtonElement>(null);
  const timers = useRef<Partial<Record<"near" | "open" | "shut", ReturnType<typeof setTimeout>>>>({}), at = useRef(""), clicked = useRef<[number, number] | null>(null), touch = useRef(false), over = useRef(false), tucked = auto && !peek;
  const drop = (...k: ("near" | "open" | "shut")[]) => k.forEach((x) => clearTimeout(timers.current[x])), wait = (k: "near" | "open" | "shut", f: () => void, ms: number) => { drop(k); timers.current[k] = setTimeout(f, ms); };
  const show = () => { drop("near", "open", "shut"); setPeek(true); setNear(true); };
  const hide = () => { drop("near", "open", "shut"); at.current = ""; setPeek(false); setNear(false); setLight(false); };
  const shut = (ms: number) => wait("shut", () => { const f = document.activeElement; if (!(box.current?.contains(f) && f?.matches(":focus-visible"))) hide(); }, ms);
  useEffect(() => { const t = timers.current; return () => Object.values(t).forEach(clearTimeout); }, []);
  // opened without a mouse, it closes on Escape or a tap outside
  useEffect(() => {
    if (!auto || !peek) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) hide(); }, esc = (e: KeyboardEvent) => { if (e.key !== "Escape") return; const back = box.current?.contains(document.activeElement); hide(); if (back) setTimeout(() => more.current?.focus()); };
    addEventListener("pointerdown", out); addEventListener("keydown", esc); return () => { removeEventListener("pointerdown", out); removeEventListener("keydown", esc); };
  }, [auto, peek]); // eslint-disable-line react-hooks/exhaustive-deps
  const move = (e: React.PointerEvent) => {
    if (!tucked || e.pointerType === "touch" || e.buttons) return; const c = clicked.current; if (c) { if (Math.hypot(e.clientX - c[0], e.clientY - c[1]) < 8) return; clicked.current = null; at.current = ""; } // just went somewhere: don't open over the new page
    const part = e.clientX <= EDGE ? "edge" : (e.target as Element).closest<HTMLElement>("[data-in]")?.dataset.in ?? "gap"; if (part === at.current) return; at.current = part; drop("open"); if (part in OPEN_AFTER) wait("open", show, OPEN_AFTER[part as keyof typeof OPEN_AFTER]);
  };
  const home = path === HOME.href, items = home ? DOORS : SITE[place].map((x) => ({ href: x.href, label: x.label, I: ICON[x.icon] })), idx = items.findIndex((x) => x.href === (at0 ?? nav?.page.href)), count = Math.min(REVIEW_SESSION, due.length), toggle = () => { setSettings({ ui: { ...ui, pane: auto ? "open" : "auto" } }); hide(); };
  const wave = items.map((_, i) => 27 + i * ROW), d = wave.reduce((s, y, i) => s + (i ? `S${i % 2 ? 14 : 34} ${(y + wave[i - 1]) / 2} 24 ${y}` : `M24 ${y}`), "");
  return (
    <div ref={box} onPointerEnter={(e) => { over.current = e.pointerType !== "touch"; if (!auto || e.pointerType === "touch") return; drop("shut"); if (!e.buttons && !peek) wait("near", () => setNear(true), 40); }} onPointerLeave={(e) => { over.current = false; if (!auto || e.pointerType === "touch") return; drop("near", "open"); at.current = ""; clicked.current = null; shut(peek ? 280 : 200); }} onPointerMove={move}
      onPointerDown={(e) => { touch.current = e.pointerType === "touch"; }} onClick={(e) => { if (!auto || !(e.target as Element).closest("a")) return; drop("open"); clicked.current = [e.clientX, e.clientY]; if (touch.current) hide(); }}
      onFocus={(e) => { if (auto && e.target.matches(":focus-visible")) { drop("shut"); setNear(true); } }} onBlur={() => { if (auto && !peek && !over.current) shut(80); }}>
      <div className="pane-zone" aria-hidden />
      <aside className={cn("pane", near && "is-near", peek && "is-peek")} data-at={home ? "home" : place} style={{ "--rows": items.length } as React.CSSProperties} aria-label="Menu">
        <div className="pane-bg glass" aria-hidden />
        <div className="relative mb-4 h-9">
          <div className="pane-part flex h-full items-center pl-2" inert={tucked}>
            <Link href="/" className="display text-[21px] font-semibold" style={{ fontStretch: "112%" }}>Ascent</Link>
            <button ref={pin} onClick={toggle} aria-pressed={!auto} title={auto ? "Pin it open" : "Let it tuck away"} aria-label={auto ? "Pin the menu open" : "Let the menu tuck away"} className="icon-b ml-auto"><Pin size={18} className={cn("transition-transform duration-300", auto ? "rotate-45" : "text-accent")} fill={auto ? "none" : "currentColor"} /></button>
          </div>
          <button ref={more} onClick={() => { show(); setTimeout(() => pin.current?.focus()); }} inert={!tucked} data-in="swap" aria-label="Open the menu" title="Open the menu" aria-expanded={peek} className="pane-more"><Menu size={19} /></button>
        </div>
        <nav aria-label="Home" data-in="page" className="pane-nav pane-home">
          <b className="pane-cap" /><span className="pane-disc" style={{ opacity: home ? 1 : 0 }} />
          <Link href={HOME.href} aria-current={home ? "page" : undefined}><i><House size={19} strokeWidth={1.9} /></i><span className="lbl">{HOME.label}</span></Link>
        </nav>
        {!home && <div className="relative mt-3 h-[42px]"><div className="pane-part" inert={tucked}><PlaceSwitch place={place} path={path} /></div><div className="contents" inert={!tucked}><Swap place={place} path={path} /></div></div>}
        <nav key={home ? "home" : place} aria-label={home ? "Learn and Career" : "Pages"} data-in="page" className="pane-nav mt-4">
          <b className="pane-cap" />
          <svg className="tr" width="48" viewBox={`0 0 48 ${items.length * ROW}`} preserveAspectRatio="none" style={{ height: `calc(var(--row) * ${items.length})` }} aria-hidden><path d={d} fill="none" stroke="var(--color-line2)" strokeWidth="2" strokeDasharray="1 7" strokeLinecap="round" /></svg>
          <span className="pane-disc" style={{ transform: `translateY(calc(var(--row) * ${Math.max(0, idx)}))`, opacity: idx < 0 ? 0 : 1 }} />
          {items.map((x, i) => <Link key={x.href} href={x.href} aria-current={i === idx ? "page" : undefined}><i data-fly={x.href === "/career/applications" ? "applications" : undefined}><x.I key={x.href === "/career/applications" ? landed : 0} size={19} strokeWidth={1.9} className={x.href === "/career/applications" && landed ? "so-land" : undefined} /></i><span className="lbl">{x.label}</span>{x.href === "/career/applications" && sent > 0 && <span key={`n${landed}`} title={`${sent} sent`} className={cn("lbl num ml-auto mr-1 rounded-full bg-text/8 px-2 text-[13px] leading-6", landed > 0 && "so-land")}>{sent}</span>}{x.href === "/practice" && count > 0 && <span title={`${count} cards to review today`} className="lbl num ml-auto mr-1 rounded-full bg-text/8 px-2 text-[13px] leading-6">{count}</span>}</Link>)}
        </nav>
        <div className="pane-part flex min-h-0 flex-1 flex-col" inert={tucked}>
          {!home && <Link href={SETTINGS[place].href} aria-current={path === SETTINGS[place].href ? "page" : undefined} className="pane-set"><SlidersHorizontal size={17} />{SETTINGS[place].label}</Link>}
          {home ? <div className="is-both mt-auto grid gap-2.5 pt-3">{PLACES.map((p) => <MiniMap key={p} place={p} home />)}</div> : <div className="mt-auto pt-3"><MiniMap place={place} /></div>}
          <div className="mt-3 flex items-center gap-0.5 pl-1">
            <Link href={user ? "/profile" : "/login"} title={`Level ${lvl.level}, ${lvl.rank}. ${xp} XP, ${lvl.next - xp} to the next level`} className="mr-auto flex min-w-0 items-center gap-2.5 py-1"><span className="num grid h-8 w-8 shrink-0 place-items-center rounded-full bg-fill text-[13px] font-bold text-onfill">{lvl.level}</span><span className="min-w-0 truncate text-[14.5px] font-semibold">{user ? name || lvl.rank : "Sign in"}</span></Link>
            <button onClick={() => setSettings({ ui: { ...ui, theme: dark ? "light" : "dark" } })} title={dark ? "Switch to day" : "Switch to night"} aria-label={dark ? "Switch to day" : "Switch to night"} className="icon-b">{dark ? <Sun size={18} /> : <Moon size={18} />}</button>
            <button onClick={() => setLight((x) => !x)} title="Light and colour" aria-label="Light and colour" aria-expanded={light} className="icon-b"><Palette size={18} /></button>
            <Link href="/settings" title="Settings: you, the look, your AI key, privacy and account" aria-label="Settings" aria-current={path === "/settings" ? "page" : undefined} className="icon-b aria-[current]:text-accent"><Cog size={18} /></Link>
          </div>
        </div>
        <LightMenu open={light} onClose={() => setLight(false)} className="bottom-[62px] left-3" />
      </aside>
    </div>
  );
}
