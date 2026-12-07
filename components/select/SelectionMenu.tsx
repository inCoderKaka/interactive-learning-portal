"use client";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleHelp, Flag, Headphones, NotebookPen, Sparkles } from "lucide-react";
import { openFeedback } from "@/lib/feedback";
import { useNotes, textBlock } from "@/lib/notes/store";
import { pageInfo } from "@/lib/notes/hierarchy";
import { captureSelection, flashRange, resolveSelection, type SelectionRef } from "@/lib/notes/selection";
import { uid } from "@/lib/notes/types";
import { readOnly } from "@/lib/reader/narrator";
import { startChat } from "@/lib/chat/start";
import { cn } from "@/components/ui";

/** Routes whose content gets the selection menu (req4: learn pages incl. Revise sheets, problems, designs). */
const ON = /^\/(learn|problem|design)\/./;
const SKIP = "input, textarea, select, [contenteditable], .cm-editor, .excalidraw, [data-notes-layer], [data-select-menu], [data-select-skip], nav";

export interface Picked { text: string; ref: SelectionRef | null; rect: DOMRect; range: Range }

type MenuAction = { id: string; label: string; icon: ReactNode; run: (p: Picked) => void };

/**
 * The menu that appears when you select text on a content page: Explain, Doubt about this, Save to my notes and Read
 * this. Saving stores the exact passage (lib/notes/selection.ts) and leaves no highlight behind; Explain and Doubt open
 * the chat panel (components/chat/ChatPanel.tsx).
 */
export function SelectionMenu() {
  const path = usePathname();
  const router = useRouter();
  const [p, setP] = useState<Picked | null>(null);
  const [saved, setSaved] = useState<string | null>(null);
  const [note, setNote] = useState("");
  const holdRef = useRef(false);
  const on = ON.test(path);

  useEffect(() => {
    if (!on) return;
    const onSel = () => {
      if (holdRef.current) return;
      const s = window.getSelection();
      const main = document.querySelector("main");
      if (!s || s.isCollapsed || !s.rangeCount || !main) { setP(null); return; }
      const range = s.getRangeAt(0);
      const host = range.commonAncestorContainer.nodeType === 3 ? range.commonAncestorContainer.parentElement : (range.commonAncestorContainer as Element);
      const text = range.toString();
      if (!host || !main.contains(host) || host.closest(SKIP) || text.trim().length < 1) { setP(null); return; }
      setSaved(null);
      setP({ text, ref: captureSelection(range, main), rect: range.getBoundingClientRect(), range: range.cloneRange() });
    };
    let t: ReturnType<typeof setTimeout>;
    const deb = () => { clearTimeout(t); t = setTimeout(onSel, 180); };
    document.addEventListener("selectionchange", deb);
    const hide = () => { if (!holdRef.current) setP(null); };
    window.addEventListener("scroll", hide, { passive: true });
    return () => { document.removeEventListener("selectionchange", deb); window.removeEventListener("scroll", hide); clearTimeout(t); };
  }, [on]);
  useEffect(() => { setP(null); setSaved(null); }, [path]);

  const close = () => { holdRef.current = false; setP(null); setSaved(null); setNote(""); window.getSelection()?.removeAllRanges(); };

  const save = (x: Picked) => {
    const id = uid(), now = Date.now();
    useNotes.getState().upsert({ id, kind: "selection", page: path, topic: pageInfo(path).topic, blocks: [textBlock("")], color: "amber", sel: x.ref ?? { block: { i: -1, h: 0 }, start: 0, end: x.text.length, text: x.text, prefix: "", suffix: "", occurrence: 0 }, created: now, updated: now });
    holdRef.current = true;
    window.getSelection()?.removeAllRanges(); // saved: nothing stays highlighted
    setSaved(id);
    setNote("");
  };
  const keepNote = () => {
    if (saved && note.trim()) { const n = useNotes.getState().notes[saved]; if (n) useNotes.getState().patch(saved, { blocks: [{ ...textBlock(note.trim()), id: n.blocks[0]?.id ?? uid() }] }); }
    close();
  };

  if (!on) return <FocusPassage />;
  const top = p ? Math.max(8, p.rect.top - 48) : 0;
  const left = p ? Math.min(Math.max(8, p.rect.left + p.rect.width / 2 - 275), window.innerWidth - 560) : 0;
  const actions: MenuAction[] = [
    { id: "explain", label: "Explain", icon: <Sparkles size={14} />, run: (x) => { startChat("explain", x.text, x.ref, x.range, path); close(); } },
    { id: "doubt", label: "Doubt about this", icon: <CircleHelp size={14} />, run: (x) => { startChat("doubt", x.text, x.ref, x.range, path); close(); } },
    { id: "save", label: "Save to my notes", icon: <NotebookPen size={14} />, run: save },
    { id: "read", label: "Read this", icon: <Headphones size={14} />, run: (x) => { readOnly(x.text); close(); } },
    // product feedback on the passage (wrong, unclear, typo); separate from rating AI answers in the chat panel
    { id: "feedback", label: "Feedback", icon: <Flag size={13} />, run: (x) => { openFeedback({ kind: "content", selectedText: x.text, sel: x.ref }); close(); } },
  ];
  return (
    <>
      <FocusPassage />
      <AnimatePresence>
        {p && (
          <motion.div key="menu" data-select-menu initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.12 }}
            onMouseDown={(e) => { if (!(e.target as Element).closest("textarea")) e.preventDefault(); }}
            className="fixed z-[70] rounded-2xl border border-line bg-panel/95 p-1 shadow-2xl backdrop-blur" style={{ top: saved ? Math.max(8, p.rect.top - 140) : top, left }}>
            {saved ? (
              <div className="w-[300px] space-y-2 p-2">
                <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ok"><Check size={14} />Saved to your notes</div>
                <textarea autoFocus value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) keepNote(); if (e.key === "Escape") close(); }} rows={2} placeholder="Add a note (optional)"
                  className="block w-full resize-none rounded-lg border border-line bg-bg px-2.5 py-1.5 text-[13px] outline-none focus:border-accent/60" />
                <div className="flex items-center justify-between text-[12px]">
                  <button onClick={() => { close(); router.push("/notes"); }} className="text-faint hover:text-text">Open Notes</button>
                  <button onClick={keepNote} className="h-7 rounded-lg bg-accent px-3 font-semibold text-ink">{note.trim() ? "Save note" : "Done"}</button>
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-0.5" role="toolbar" aria-label="Selected text">
                {actions.map((a) => (
                  <button key={a.id} onClick={() => a.run(p)} className={cn("flex h-8 items-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 text-[12.5px] font-medium text-mute transition hover:bg-white/[0.06] hover:text-text")}>{a.icon}{a.label}</button>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

/**
 * Opened from the Notes tab: find a selection note's passage on this page and flash it. Also re-checks this page's
 * selection notes and marks the ones whose passage can't be found as "passage changed" (and clears it when found).
 */
function FocusPassage() {
  const path = usePathname();
  const focus = useNotes((s) => s.focus);
  const notes = useNotes((s) => s.notes);
  useEffect(() => {
    const mine = Object.values(notes).filter((n) => n.kind === "selection" && !n.deleted && n.page === path && n.sel);
    if (!mine.length) return;
    const t = setTimeout(() => {
      const main = document.querySelector("main");
      if (!main || (main.textContent ?? "").length < 400) return; // content not rendered yet
      const { patch, setFocus } = useNotes.getState();
      for (const n of mine) {
        const hit = resolveSelection(n.sel!, main);
        if (!hit !== !!n.sel!.changed) patch(n.id, { sel: { ...n.sel!, changed: !hit } });
        if (n.id === focus) { if (hit) flashRange(hit.range); setFocus(null); }
      }
    }, 1800);
    return () => clearTimeout(t);
  }, [path, focus, notes]);
  return <style>{"::highlight(note-flash){background-color:rgb(255 180 84 / .35)}"}</style>;
}
