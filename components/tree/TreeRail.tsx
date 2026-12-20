"use client";
import { useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ListTree, X } from "lucide-react";
import { TopicTree } from "./TopicTree";
import { cn } from "../ui";
import { ChapterTrail } from "@/components/landscape/ChapterTrail";

/**
 * Lesson pages: an opening over the mountain, then the lesson with its chapter's stretch of trail beside it. The whole
 * contents open in a drawer. Wide pages (questions) take the full width.
 */
export function TreeLayout({ current, children, wide = false, opening }: { current?: string; children: ReactNode; wide?: boolean; opening?: ReactNode }) {
  const [drawer, setDrawer] = useState(false);

  return (
    <div className="relative">
      {opening}
      <div className={cn(!wide && "xl:grid xl:grid-cols-[230px_minmax(0,1fr)] xl:gap-9")}>
        {!wide && <aside data-read-skip className="hidden xl:block"><div className="sticky top-24 max-h-[calc(100dvh-7.5rem)] overflow-y-auto rounded-2xl pb-4 [scrollbar-width:none]"><ChapterTrail current={current} onAll={() => setDrawer(true)} /></div></aside>}
        <div className={cn("min-w-0", !wide && "w-full max-w-[860px]")}>
          <button data-read-skip data-sky onClick={() => setDrawer(true)} className={cn("mb-4 flex items-center gap-1.5 rounded-xl border border-line bg-panel px-3 py-2 text-[14px] text-mute hover:text-text", !wide && "xl:hidden")}><ListTree size={15} />Contents</button>
          {children}
        </div>
      </div>

      <AnimatePresence>
        {drawer && (
          <motion.div data-read-skip initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-[70] bg-black/50 backdrop-blur-sm" onClick={() => setDrawer(false)}>
            <motion.div initial={{ x: -24 }} animate={{ x: 0 }} exit={{ x: -24 }} onClick={(e) => e.stopPropagation()} className="absolute inset-y-0 left-0 flex w-[min(400px,92vw)] flex-col border-r border-line bg-panel pt-4">
              <TopicTree current={current} scroll onNavigate={() => setDrawer(false)} heading={<h2 className="display px-4 pb-3 text-[21px] font-semibold">Contents</h2>}
                actions={<button onClick={() => setDrawer(false)} aria-label="Close contents" className="icon-b shrink-0"><X size={18} /></button>} />
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
