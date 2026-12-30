"use client";
// What the controls need once per page: the question dialog, the short message, the names of icons, and the light that
// follows the pointer. In the shell, so every part of Ascent asks and tells in the same way.
import { useEffect, useRef } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Undo2, X } from "lucide-react";
import { useAsk } from "@/lib/ask";
import { dropToast, holdToast, resumeToast, useToast } from "@/lib/toast";
import { btnClass, cn } from "@/components/ui";

function Ask() {
  const q = useAsk((s) => s.q), box = useRef<HTMLDialogElement>(null);
  // showModal keeps the keyboard inside, closes on Escape and gives the focus back afterwards
  useEffect(() => { if (q) box.current?.showModal(); }, [q]);
  if (!q) return null;
  const end = (yes: boolean) => { box.current?.close(); q.answer(yes); }; // close() is what hands the focus back
  return (
    <dialog key={q.id} ref={box} role="alertdialog" aria-labelledby="ask-t" aria-describedby={q.body ? "ask-b" : undefined} className="ask"
      onCancel={(e) => { e.preventDefault(); end(false); }} onClick={(e) => { if (e.target !== e.currentTarget) return; const r = e.currentTarget.getBoundingClientRect(); if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) end(false); }}>
      <h2 id="ask-t" className="display text-[20px] font-semibold leading-[26px]">{q.title}</h2>
      {q.body && <p id="ask-b" className="mt-2 text-[14.5px] leading-[21px] text-mute">{q.body}</p>}
      <div className="mt-6 flex justify-end gap-2.5 max-sm:grid max-sm:grid-cols-2">
        <button type="button" autoFocus={q.danger} onClick={() => end(false)} className={btnClass("soft")}>{q.no ?? "Cancel"}</button>
        <button type="button" autoFocus={!q.danger} onClick={() => end(true)} className={cn(btnClass("primary"), q.danger && "is-bad")}>{q.yes ?? "Yes"}</button>
      </div>
    </dialog>
  );
}

function Say() {
  const t = useToast((s) => s.t);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-[134px] z-[95] flex justify-center px-4 lg:bottom-6">
      <AnimatePresence mode="popLayout">
        {t && (
          <motion.div key={t.id} initial={{ y: 24, opacity: 0, scale: 0.96 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: 12, opacity: 0, scale: 0.98 }} transition={{ type: "spring", stiffness: 480, damping: 34 }}
            onPointerEnter={holdToast} onPointerLeave={resumeToast} onFocus={holdToast} onBlur={resumeToast}
            className="toast pop pointer-events-auto relative flex min-h-12 max-w-[min(520px,100%)] items-center gap-3 overflow-hidden py-2 pl-5 pr-2 text-[14.5px]">
            <span className="min-w-0">{t.text}</span>
            {t.open && <Link href={t.open.href} onClick={dropToast} className="chip inline-flex h-8 shrink-0 items-center px-3 text-[13.5px] font-semibold">{t.open.label}</Link>}
            {t.undo && <button onClick={() => { const u = t.undo!; dropToast(); u(); }} className="chip inline-flex h-8 shrink-0 items-center gap-1.5 px-3 text-[13.5px] font-semibold text-accent"><Undo2 size={14} />Undo</button>}
            <button aria-label="Close" onClick={dropToast} className="grid h-8 w-8 shrink-0 place-items-center rounded-full text-mute hover:bg-text/8 hover:text-text"><X size={15} /></button>
            <span aria-hidden className="toast-time absolute inset-x-0 bottom-0 h-[3px] bg-accent" style={{ ["--ms" as string]: `${t.ms}ms` }} />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const LIT = ".tile, .card-hover", OWN = ".pf, .pv-dialog, .excalidraw"; // portfolios and the whiteboard have designs of their own
/** tells the tile under the pointer where the light is. The styles decide what to do with it (app/controls.css) */
function Light() {
  useEffect(() => {
    if (!matchMedia("(hover: hover)").matches) return; let id = 0, last: PointerEvent;
    const put = () => { id = 0; const el = (last.target as Element | null)?.closest?.<HTMLElement>(LIT); if (!el) return; const r = el.getBoundingClientRect(); el.style.setProperty("--mx", `${Math.round(last.clientX - r.left)}px`); el.style.setProperty("--my", `${Math.round(last.clientY - r.top)}px`); };
    const move = (e: PointerEvent) => { last = e; if (!id) id = requestAnimationFrame(put); };
    addEventListener("pointermove", move, { passive: true }); return () => { removeEventListener("pointermove", move); cancelAnimationFrame(id); };
  }, []);
  return null;
}

/** shows every title="…" in our own style. The attribute is only lifted while the pointer is on it, so it stays the element's
 *  name for screen readers and for the next hover, and nothing has to change where titles are written */
function Names() {
  const tip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    let el: HTMLElement | null = null, text = "", timer: ReturnType<typeof setTimeout>, seen = 0; const box = tip.current!;
    const hide = () => { clearTimeout(timer); if (box.matches(":popover-open")) { box.hidePopover(); seen = Date.now(); } if (el && !el.hasAttribute("title")) el.setAttribute("title", text); el = null; };
    const show = () => {
      if (!el?.isConnected) return hide(); box.textContent = text; box.showPopover(); const r = el.getBoundingClientRect(), b = box.getBoundingClientRect(), below = r.bottom + 8 + b.height < innerHeight;
      box.style.left = `${Math.round(Math.max(8, Math.min(innerWidth - b.width - 8, r.left + r.width / 2 - b.width / 2)))}px`; box.style.top = `${Math.round(below ? r.bottom + 8 : Math.max(8, r.top - b.height - 8))}px`;
    };
    const over = (e: Event, wait: number) => {
      const to = (e.target as Element | null)?.closest?.<HTMLElement>("[title]"); if (el && (to === null || to === undefined) && el.contains(e.target as Node)) return; hide();
      if (!to || !(to instanceof HTMLElement) || to.closest(OWN) || to.tagName === "IFRAME" || !to.title.trim()) return;
      el = to; text = to.title; if (e.type === "pointerover") to.removeAttribute("title"); timer = setTimeout(show, Date.now() - seen < 300 ? 60 : wait); // moving along a row of icons, the next name comes at once
    };
    const point = (e: PointerEvent) => { if (e.pointerType === "mouse") over(e, 450); }, focus = (e: FocusEvent) => { if ((e.target as Element).matches?.(":focus-visible")) over(e, 250); };
    const o = { capture: true, passive: true } as const;
    document.addEventListener("pointerover", point, o); document.documentElement.addEventListener("pointerleave", hide); document.addEventListener("pointerdown", hide, o); document.addEventListener("focusin", focus); document.addEventListener("focusout", hide); document.addEventListener("scroll", hide, o); document.addEventListener("keydown", hide, o);
    return () => { hide(); document.removeEventListener("pointerover", point, o); document.documentElement.removeEventListener("pointerleave", hide); document.removeEventListener("pointerdown", hide, o); document.removeEventListener("focusin", focus); document.removeEventListener("focusout", hide); document.removeEventListener("scroll", hide, o); document.removeEventListener("keydown", hide, o); };
  }, []);
  return <div ref={tip} popover="manual" className="tip" aria-hidden />;
}

export function ControlsHost() { return <><Ask /><Say /><Light /><Names /></>; }
