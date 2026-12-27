"use client";
// The panels around a page load right after it, so the page itself is there sooner. What you open meanwhile opens when they arrive.
import { useEffect, useState, type ComponentProps } from "react";
import { loadDesign } from "@/lib/designs";
import type { Panels as P } from "./Panels";

let got: typeof P | undefined;
export function Later(props: ComponentProps<typeof P>) {
  const [Panels, set] = useState<typeof P | undefined>(() => got);
  useEffect(() => {
    if (got) return;
    let live = true, t: ReturnType<typeof setTimeout> | undefined, wait = 2000;
    // without them the page still works, so a failed load is only tried again
    const load = () => import("./Panels").then((m) => { got = m.Panels; if (live) set(() => got); }, () => { if (live) t = setTimeout(load, (wait = Math.min(wait * 2, 60_000))); });
    void load();
    return () => { live = false; clearTimeout(t); };
  }, []);
  // a design question's text starts loading when you point at a link to it, not once you've clicked
  useEffect(() => {
    const near = (e: Event) => { const id = e.target instanceof Element && e.target.closest('a[href^="/design/"]')?.getAttribute("href")?.split(/[/?#]/)[2]; if (id) void loadDesign(decodeURIComponent(id)).catch(() => {}); };
    const on = ["pointerover", "focusin", "touchstart"] as const; on.forEach((k) => addEventListener(k, near, { passive: true }));
    return () => on.forEach((k) => removeEventListener(k, near));
  }, []);
  return Panels ? <Panels {...props} /> : null;
}
