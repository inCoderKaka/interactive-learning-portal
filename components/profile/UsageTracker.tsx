"use client";
// Counts active minutes per feature while Settings → Usage insights is on (lib/profile/usage.ts). "Active" means the
// tab is visible and there was a key press, click, scroll or pointer move in the last minute. Also notes lesson pages
// left early (scrolled under 70% after 20+ seconds) for the drop-off list.
import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useStore } from "@/lib/store";
import { featureOf, flush, noteDropoff, noteMinutes, noteOpen, useDays } from "@/lib/profile/usage";

const TICK = 15_000;

export function UsageTracker() {
  const path = usePathname();
  const on = useStore((s) => s.settings.profile?.usage ?? true);
  const progress = useStore((s) => s.progress);
  const last = useRef(Date.now());
  const page = useRef<{ path: string; start: number; depth: number } | null>(null);

  useEffect(() => { if (on) useDays.getState().init(); }, [on]);

  useEffect(() => {
    if (!on) return;
    const bump = () => { last.current = Date.now(); };
    const scroll = () => {
      bump();
      const p = page.current;
      if (p) { const h = document.documentElement; p.depth = Math.max(p.depth, (h.scrollTop + window.innerHeight) / Math.max(1, h.scrollHeight)); }
    };
    const evs = ["keydown", "pointerdown", "pointermove", "wheel", "touchstart"] as const;
    evs.forEach((e) => window.addEventListener(e, bump, { passive: true }));
    window.addEventListener("scroll", scroll, { passive: true });
    const phone = window.matchMedia("(max-width: 700px)").matches || /Mobi|Android/i.test(navigator.userAgent);
    const t = setInterval(() => {
      if (document.visibilityState === "visible" && Date.now() - last.current < 60_000) noteMinutes(featureOf(window.location.pathname), TICK / 60_000, phone);
    }, TICK);
    const hide = () => { if (document.hidden) flush(); };
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", flush);
    return () => { evs.forEach((e) => window.removeEventListener(e, bump)); window.removeEventListener("scroll", scroll); clearInterval(t); document.removeEventListener("visibilitychange", hide); window.removeEventListener("pagehide", flush); flush(); };
  }, [on]);

  useEffect(() => {
    if (!on) return;
    noteOpen(featureOf(path));
    const prev = page.current;
    if (prev && prev.path !== path) {
      const id = prev.path.split("/")[2];
      const sec = (Date.now() - prev.start) / 1000;
      if (id && sec > 20 && prev.depth < 0.7 && progress[`t-${id}`]?.status !== "done") noteDropoff(id, prev.depth, sec);
    }
    page.current = /^\/learn\/(?!(today|settings)$)/.test(path) ? { path, start: Date.now(), depth: 0 } : null;
    // progress is read at navigation time only
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [path, on]);
  return null;
}
