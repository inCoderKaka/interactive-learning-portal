"use client";
// Day or night: chosen outright, taken from the device, or following the sun where you are. Everything that draws asks
// useTheme() for the answer; only the choice itself is saved and synced.
import { create } from "zustand";
import { useEffect, useRef } from "react";
import { useStore } from "@/lib/store";
import { useDefault } from "@/lib/looks";
import { CATALOGUE } from "@/lib/looks/catalogue";
import type { Accent } from "@/lib/looks/palettes";
import { sunNow, type SunNow } from "./sun";

export type Theme = "dark" | "light";
export type ThemeChoice = Theme | "device" | "sun";
/** where the sun is judged from. A guess from the time zone, until you share your position. It stays on this device */
export interface SunAt { lat: number; lng: number; exact: boolean }
const AT = "ascent:sun-at", LOOK = "ascent:look";

interface S { theme: Theme; sun: SunNow | null; at: SunAt | null }
export const useLight = create<S>(() => ({ theme: "dark", sun: null, at: null }));
export const useTheme = () => useLight((s) => s.theme);
/** the colour of the light: yours, or the default for people who never chose */
export function useAccent(): Accent { const own = useStore((s) => s.settings.ui?.accent), first = useDefault("site-palette") as Accent; return own ?? first; }
/** the site look: yours, or the default. One that this version doesn't know looks like the default */
export function useSiteLook(): string { const own = useStore((s) => s.settings.ui?.look), first = useDefault("site-look"); return CATALOGUE["site-look"].some((c) => c.id === own) ? own! : first; }
/** how buttons, cards and fields are made: yours, or the default */
export function useFinish(): string { const own = useStore((s) => s.settings.ui?.finish), first = useDefault("site-finish"); return CATALOGUE["site-finish"].some((c) => c.id === own) ? own! : first; }

async function position(): Promise<SunAt> {
  try { const x = JSON.parse(localStorage.getItem(AT) ?? "null") as SunAt | null; if (x) return x; } catch { /* unreadable: guess again */ }
  const zones = (await import("./zones.gen.json")).default as unknown as Record<string, [number, number]>, z = zones[Intl.DateTimeFormat().resolvedOptions().timeZone];
  return z ? { lat: z[0], lng: z[1], exact: false } : { lat: 20, lng: -new Date().getTimezoneOffset() / 4, exact: false };
}
/** ask the browser where you are, to the nearest 10 km or so. Throws a plain sentence when it can't say */
export async function sharePosition(): Promise<void> {
  const p = await new Promise<GeolocationPosition>((ok, no) => (navigator.geolocation ? navigator.geolocation.getCurrentPosition(ok, (e) => no(new Error(e.code === 1 ? "Your browser blocked the location. The estimate stays in use." : "Your location couldn't be found. The estimate stays in use.")), { maximumAge: 864e5, timeout: 15000 }) : no(new Error("This browser can't share a location. The estimate stays in use."))));
  const at: SunAt = { lat: Math.round(p.coords.latitude * 10) / 10, lng: Math.round(p.coords.longitude * 10) / 10, exact: true }; localStorage.setItem(AT, JSON.stringify(at)); useLight.setState({ at });
}

/** works out day or night from the saved choice and keeps it right while the page is open */
function useResolve() {
  const choice = useStore((s) => s.settings.ui?.theme ?? "dark") as ThemeChoice, ready = useStore((s) => s.ready), at = useLight((s) => s.at);
  useEffect(() => {
    if (!ready) return; const set = (theme: Theme, sun: SunNow | null = null) => useLight.setState({ theme, sun });
    if (choice === "device") { const q = matchMedia("(prefers-color-scheme: light)"), f = () => set(q.matches ? "light" : "dark"); f(); q.addEventListener("change", f); return () => q.removeEventListener("change", f); }
    if (choice !== "sun") return set(choice);
    if (!at) { let on = true; void position().then((p) => { if (on) useLight.setState({ at: p }); }); return () => { on = false; }; }
    let id: ReturnType<typeof setTimeout>; // once a minute is enough: the light near the horizon changes slowly
    const tick = () => { clearTimeout(id); const s = sunNow(Date.now(), at.lat, at.lng); set(s.light ? "light" : "dark", s); id = setTimeout(tick, Math.min(60e3, Math.max(1000, s.next - Date.now() + 500))); }, back = () => { if (!document.hidden) tick(); };
    tick(); document.addEventListener("visibilitychange", back); return () => { clearTimeout(id); document.removeEventListener("visibilitychange", back); };
  }, [choice, ready, at]);
  return { choice, ready };
}

const mins = (ms: number | null) => { if (ms === null) return null; const d = new Date(ms); return d.getHours() * 60 + d.getMinutes(); };
/** keeps the page in step with the saved look, and fades between looks. plain: a public portfolio, which has a design of its own */
export function useLook(plain = false) {
  const { choice, ready } = useResolve(), ui = useStore((s) => s.settings.ui), theme = useTheme(), sun = useLight((s) => s.sun), first = useRef(true), accent = useAccent(), own = useSiteLook(), look = plain ? "mountain" : own, made = useFinish(), finish = plain ? "soft" : made, pane = ui?.pane ?? "open", rise = mins(sun?.rise ?? null), set = mins(sun?.set ?? null);
  const settled = ready && (choice === "sun" ? !!sun : choice === "device" || choice === theme);
  useEffect(() => {
    if (!settled) return; const e = document.documentElement, same = e.dataset.theme === theme && e.dataset.accent === accent && e.dataset.look === look; let t: ReturnType<typeof setTimeout> | undefined;
    if (!first.current && !same && !matchMedia("(prefers-reduced-motion: reduce)").matches) { e.classList.add("relight"); t = setTimeout(() => e.classList.remove("relight"), 1050); }
    first.current = false; e.dataset.theme = theme; e.dataset.accent = accent; e.dataset.look = look; e.dataset.finish = finish; e.dataset.pane = pane;
    return () => clearTimeout(t);
  }, [settled, theme, accent, look, finish, pane]);
  // read by the script in app/layout.tsx before the first paint of the next visit
  useEffect(() => { if (settled) try { localStorage.setItem(LOOK, JSON.stringify({ theme: choice, accent, look: own, finish: made, pane, sun: rise !== null && set !== null ? [rise, set] : undefined, now: theme })); } catch { /* private mode */ } }, [settled, choice, accent, own, made, pane, rise, set, theme]);
}
