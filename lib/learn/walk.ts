"use client";
// Where you are on the page you're reading: its headings are camps along a trail, and scrolling walks it.
import { useEffect } from "react";
import { motionValue } from "motion/react";
import { create } from "zustand";

export type Camp = { title: string; el: Element };
/** `at` is the last camp reached (-1 before the first), `far` the furthest one on this visit */
export const useWalk = create<{ page: string; camps: Camp[]; at: number; far: number }>(() => ({ page: "", camps: [], at: -1, far: -1 }));
/** the same position without steps: 2.5 is halfway between the third camp and the fourth */
export const walked = motionValue(0);
/** seconds this page has been open and in view on this visit */
export const clock = { page: "", sec: 0 };

const titleOf = (e: Element) => (e.getAttribute("data-camp") ?? e.textContent ?? "").replace(/^\d+[.)]\s*/, "").trim();

/** Keep the walk up to date for one lesson page. Runs once per page, inside the article. */
export function useWalking(page: string, on: boolean) {
  useEffect(() => {
    if (!on) { useWalk.setState({ page: "", camps: [], at: -1, far: -1 }); return; }
    if (clock.page !== page) { clock.page = page; clock.sec = 0; }
    const root = document.querySelector("[data-walk]"); if (!root) return;
    let raf = 0, wait: ReturnType<typeof setTimeout>;
    const place = () => {
      raf = 0; const { camps, at, far } = useWalk.getState(), n = camps.length; if (!n) return;
      const H = innerHeight, run = document.documentElement.scrollHeight - H, p = run > 0 ? Math.min(1, scrollY / run) : 1;
      // the line that counts as "here" is a third of the way down, and reaches the bottom of the window as the page ends
      const line = H * (0.34 + 0.66 * p ** 6), top = camps.map((c) => c.el.getBoundingClientRect().top), end = root.getBoundingClientRect().bottom;
      let i = -1; while (i + 1 < n && top[i + 1] <= line) i++;
      const a = i < 0 ? top[0] - H * 0.5 : top[i], b = i + 1 < n ? top[i + 1] : end, f = Math.max(0, Math.min(1, (line - a) / Math.max(1, b - a)));
      walked.set(Math.max(0, i + f)); if (i !== at) useWalk.setState({ at: i, far: Math.max(far, i) });
    };
    const soon = () => { raf ||= requestAnimationFrame(place); };
    const find = () => {
      const camps = [...root.querySelectorAll("[data-camp], .md h2")].filter((e) => !e.parentElement?.closest("[data-camp]") && !e.closest("[aria-hidden=true]")).map((el) => ({ el, title: titleOf(el) })).filter((c) => c.title), was = useWalk.getState();
      if (was.page !== page || was.camps.length !== camps.length || was.camps.some((c, i) => c.el !== camps[i].el)) useWalk.setState({ page, camps, ...(was.page === page ? {} : { at: -1, far: -1 }) });
      soon();
    };
    find();
    // demos and videos arrive late and push everything below them down
    const later = () => { clearTimeout(wait); wait = setTimeout(find, 200); }, seen = new MutationObserver(later), grown = new ResizeObserver(soon); seen.observe(root, { childList: true, subtree: true }); grown.observe(root);
    const tick = setInterval(() => { if (!document.hidden) clock.sec++; }, 1000);
    addEventListener("scroll", soon, { passive: true }); addEventListener("resize", soon);
    return () => { cancelAnimationFrame(raf); clearTimeout(wait); clearInterval(tick); seen.disconnect(); grown.disconnect(); removeEventListener("scroll", soon); removeEventListener("resize", soon); };
  }, [page, on]);
}

export function goTo(c: Camp) {
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  window.scrollTo({ top: c.el.getBoundingClientRect().top + scrollY - 92, behavior: calm ? "auto" : "smooth" });
}
