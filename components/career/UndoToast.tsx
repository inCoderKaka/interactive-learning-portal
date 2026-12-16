"use client";
// The Career area's one toast (req8): what just happened, with Undo for 10 seconds.
import { AnimatePresence, motion } from "motion/react";
import { Undo2, X } from "lucide-react";
import { dropToast, useToast } from "@/lib/career/apply/actions";

export function UndoToast() {
  const t = useToast((s) => s.t);
  return (
    <div aria-live="polite" className="pointer-events-none fixed inset-x-0 bottom-5 z-[60] flex justify-center px-4">
      <AnimatePresence>
        {t && (
          <motion.div key={t.id} initial={{ y: 20, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }}
            className="pointer-events-auto flex items-center gap-3 rounded-xl border border-line bg-panel2 px-4 py-2.5 text-[13px] shadow-2xl">
            <span>{t.text}</span>
            {t.undo && <button onClick={() => { t.undo!(); dropToast(); }} className="inline-flex items-center gap-1 font-medium text-accent hover:underline"><Undo2 size={13} />Undo</button>}
            <button aria-label="Close" onClick={dropToast} className="rounded p-0.5 text-faint hover:text-text"><X size={13} /></button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
