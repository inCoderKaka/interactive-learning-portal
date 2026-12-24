"use client";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

/** Where the menu opens, and whether it was opened from the keyboard (focus then goes back to the cat). */
export type Menu = { x: number; y: number; fromKey: boolean };

/** The right-click menu: arrow keys move, Enter picks, Escape closes; it closes on any click outside or scroll. */
export function CatMenu({ at, items, onClose }: { at: Menu; items: { label: string; act: () => void; sep?: boolean }[]; onClose: (refocus: boolean) => void }) {
  const box = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);
  useLayoutEffect(() => {
    const b = box.current!.getBoundingClientRect();
    setPos({ left: Math.max(8, Math.min(at.x, innerWidth - b.width - 8)), top: Math.max(8, at.y + b.height > innerHeight - 8 ? at.y - b.height : at.y) });
  }, [at]);
  // focus the first item once the menu is visible (a hidden element can't take focus)
  useEffect(() => { if (pos) box.current?.querySelector<HTMLButtonElement>("button")?.focus(); }, [pos]);
  useEffect(() => {
    const down = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) onClose(false); };
    const scroll = () => onClose(false);
    window.addEventListener("pointerdown", down, true); window.addEventListener("scroll", scroll, true); window.addEventListener("resize", scroll);
    return () => { window.removeEventListener("pointerdown", down, true); window.removeEventListener("scroll", scroll, true); window.removeEventListener("resize", scroll); };
  }, [onClose]);
  const key = (e: React.KeyboardEvent) => {
    const bs = Array.from(box.current!.querySelectorAll<HTMLButtonElement>("button")), i = bs.indexOf(document.activeElement as HTMLButtonElement);
    const go = (j: number) => { e.preventDefault(); bs[(j + bs.length) % bs.length]?.focus(); };
    if (e.key === "ArrowDown") go(i + 1); else if (e.key === "ArrowUp") go(i - 1); else if (e.key === "Home") go(0); else if (e.key === "End") go(bs.length - 1);
    else if (e.key === "Escape" || e.key === "Tab") { e.preventDefault(); onClose(true); }
  };
  return createPortal(
    <div ref={box} role="menu" aria-label="The cat" onKeyDown={key}
      style={{ position: "fixed", left: pos?.left ?? at.x, top: pos?.top ?? at.y, visibility: pos ? "visible" : "hidden", zIndex: 1000, minWidth: 180, padding: 4, borderRadius: 10,
        background: "#1b1d24", color: "#ecebe8", border: "1px solid #343846", boxShadow: "0 10px 30px rgba(0,0,0,.35)", font: "13px/1.2 system-ui, sans-serif" }}>
      {items.map((it) => (
        <div key={it.label}>
          {it.sep && <div role="separator" style={{ height: 1, margin: "4px 6px", background: "#343846" }} />}
          <button role="menuitem" type="button" onClick={() => { it.act(); onClose(at.fromKey); }}
            style={{ display: "block", width: "100%", textAlign: "left", padding: "6px 10px", borderRadius: 6, background: "none", border: 0, color: "inherit", cursor: "pointer" }}
            onMouseEnter={(e) => e.currentTarget.focus()}
            onFocus={(e) => { e.currentTarget.style.background = "#2c3040"; }} onBlur={(e) => { e.currentTarget.style.background = "none"; }}>
            {it.label}
          </button>
        </div>
      ))}
    </div>,
    document.body,
  );
}
