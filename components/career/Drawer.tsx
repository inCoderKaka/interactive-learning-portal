"use client";
// The Career area's one side drawer (req5 §2.1 "one drawer rule"): extra panels open here, one at a time, so the screen
// never has more than two working panes. Anything can open it with `openDrawer(title, content)`.

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { X } from "lucide-react";
import { create } from "zustand";

interface DrawerState { open: { title: string; node: ReactNode; wide?: boolean } | null }
export const useDrawer = create<DrawerState>(() => ({ open: null }));
export const openDrawer = (title: string, node: ReactNode, wide = false) => useDrawer.setState({ open: { title, node, wide } });
export const closeDrawer = () => useDrawer.setState({ open: null });

export function CareerDrawer() {
  const open = useDrawer((s) => s.open);
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => { if (e.key === "Escape") closeDrawer(); };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [open]);
  useEffect(() => () => closeDrawer(), []);
  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="scrim" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={closeDrawer} className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px]" />
          <motion.aside key="drawer" role="dialog" aria-modal="true" aria-label={open.title}
            initial={{ x: "100%" }} animate={{ x: 0 }} exit={{ x: "100%" }} transition={{ type: "spring", damping: 32, stiffness: 320 }}
            className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-line bg-panel shadow-2xl ${open.wide ? "sm:w-[640px]" : "sm:w-[460px]"}`}>
            <header className="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
              <h2 className="display text-lg font-semibold">{open.title}</h2>
              <button onClick={closeDrawer} aria-label="Close" className="rounded-lg p-1.5 text-mute hover:bg-white/5 hover:text-text"><X size={18} /></button>
            </header>
            <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{open.node}</div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
