"use client";
// Editing on the live preview (req6 P4): click any text to edit it, hover a row or section for its tools, add items in
// place, and drag rows, skills (also between groups) and sections. Off on the public page: the renderer is the same
// component, and these pieces render plain text when there is no edit context.
import { createContext, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { closestCenter, DndContext, KeyboardSensor, PointerSensor, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy, rectSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { addItem, deleteItem, deleteSection, dropItem, dropSection, moveItem, moveSection, updateItem, updateSection } from "@/lib/portfolio/edit";
import type { PortfolioContent } from "@/lib/portfolio/model";
import { toast } from "@/lib/career/apply/actions";

export interface EditApi { c: PortfolioContent; set: (c: PortfolioContent) => void; folded?: Set<string>; fold?: (id: string) => void; zoom?: number }
export const EditCtx = createContext<EditApi | null>(null);
export const useEdit = () => useContext(EditCtx);

/** Inline text: plain text normally; contentEditable while editing. Enter commits (unless multiline), Esc reverts. */
export function T({ v, on, placeholder, multiline, className, as = "span" }: { v: string | undefined; on: (v: string) => void; placeholder?: string; multiline?: boolean; className?: string; as?: "span" | "div" }) {
  const e = useEdit();
  const ref = useRef<HTMLElement>(null);
  const [focus, setFocus] = useState(false);
  useEffect(() => { if (ref.current && !focus && ref.current.innerText !== (v ?? "")) ref.current.innerText = v ?? ""; }, [v, focus]);
  if (!e) return v ? <>{v}</> : null;
  const Tag = as;
  return (
    <Tag
      ref={ref as never}
      contentEditable="plaintext-only"
      suppressContentEditableWarning
      role="textbox"
      aria-label={placeholder ?? "Edit text"}
      data-placeholder={placeholder}
      className={`pf-ed-text${className ? ` ${className}` : ""}`}
      onFocus={() => setFocus(true)}
      onBlur={(ev) => { setFocus(false); const t = ev.currentTarget.innerText.replace(/ /g, " ").trim(); if (t !== (v ?? "").trim()) on(t); }}
      onKeyDown={(ev) => {
        if (ev.key === "Escape") { ev.currentTarget.innerText = v ?? ""; ev.currentTarget.blur(); }
        else if (ev.key === "Enter" && !multiline) { ev.preventDefault(); ev.currentTarget.blur(); }
      }}
      onClick={(ev) => { ev.stopPropagation(); ev.preventDefault(); }}
    />
  );
}

const Tool = ({ label, onClick, children, danger }: { label: string; onClick: () => void; children: ReactNode; danger?: boolean }) => (
  <button type="button" aria-label={label} title={label} onClick={(ev) => { ev.preventDefault(); ev.stopPropagation(); onClick(); }} className={`pf-ed-tool${danger ? " danger" : ""}`}>{children}</button>
);

/** A sortable row/skill with its hover toolbar. */
export function EdItem({ id, children, as = "li", className, hidden, tools = true }: { id: string; children: ReactNode; as?: "li" | "span" | "div" | "article"; className?: string; hidden?: boolean; tools?: boolean }) {
  const e = useEdit();
  const s = useSortable({ id: `i:${id}`, disabled: !e });
  const Tag = as;
  if (!e) return <Tag className={className}>{children}</Tag>;
  const { c, set } = e;
  // the desktop preview is scaled to fit: drag offsets are in screen pixels, so the item moves by offset ÷ scale
  // (only the visual; drop targets are measured on screen, so they stay right)
  const z = e.zoom ?? 1;
  const t = s.transform ? { ...s.transform, x: s.transform.x / z, y: s.transform.y / z } : null;
  return (
    <Tag ref={s.setNodeRef as never} style={{ transform: CSS.Translate.toString(t), transition: s.transition, zIndex: s.isDragging ? 5 : undefined }} className={`${className ?? ""} pf-ed-item${hidden ? " pf-ed-hidden" : ""}${s.isDragging ? " pf-ed-drag" : ""}`}>
      {children}
      {tools && (
        <span className="pf-ed-tools" onClick={(ev) => ev.stopPropagation()}>
          <span className="pf-ed-tool pf-ed-handle" title="Drag to move" aria-label="Drag to move" {...s.attributes} {...s.listeners}>⠿</span>
          <Tool label="Move up" onClick={() => set(moveItem(c, id, -1))}>↑</Tool>
          <Tool label="Move down" onClick={() => set(moveItem(c, id, 1))}>↓</Tool>
          <Tool label={hidden ? "Show" : "Hide"} onClick={() => set(updateItem(c, id, { hidden: !hidden }))}>{hidden ? "◌" : "◉"}</Tool>
          <Tool label="Delete" danger onClick={() => set(deleteItem(c, id))}>✕</Tool>
        </span>
      )}
    </Tag>
  );
}

/** A section's toolbar (drag, move, fold, hide, delete). */
export function SectionTools({ id, hidden, folded, onFold }: { id: string; hidden?: boolean; folded?: boolean; onFold?: () => void }) {
  const e = useEdit();
  const s = useSortable({ id: `s:${id}`, disabled: !e });
  if (!e) return null;
  const { c, set } = e;
  return (
    <span className="pf-ed-sectools" ref={s.setNodeRef as never}>
      <span className="pf-ed-tool pf-ed-handle" title="Drag to move the section" aria-label="Drag to move the section" {...s.attributes} {...s.listeners}>⠿</span>
      <Tool label="Move section up" onClick={() => set(moveSection(c, id, -1))}>↑</Tool>
      <Tool label="Move section down" onClick={() => set(moveSection(c, id, 1))}>↓</Tool>
      {onFold && <Tool label={folded ? "Unfold" : "Fold"} onClick={onFold}>{folded ? "▸" : "▾"}</Tool>}
      <Tool label={hidden ? "Show section" : "Hide section"} onClick={() => set(updateSection(c, id, { hidden: !hidden }))}>{hidden ? "◌" : "◉"}</Tool>
      <Tool label="Delete section" danger onClick={() => { set(deleteSection(c, id)); toast("Removed the section", () => set(c)); }}>✕</Tool>
    </span>
  );
}

export function AddHere({ section, label }: { section: string; label: string }) {
  const e = useEdit();
  if (!e) return null;
  return <button type="button" className="pf-ed-add" onClick={() => e.set(addItem(e.c, section).content)}>+ {label}</button>;
}

/** The list of sortable ids for a section's items. */
export function SortList({ ids, children, grid }: { ids: string[]; children: ReactNode; grid?: boolean }) {
  const e = useEdit();
  if (!e) return <>{children}</>;
  return <SortableContext items={ids.map((x) => `i:${x}`)} strategy={grid ? rectSortingStrategy : verticalListSortingStrategy}>{children}</SortableContext>;
}
export function SortSections({ ids, children }: { ids: string[]; children: ReactNode }) {
  const e = useEdit();
  if (!e) return <>{children}</>;
  return <SortableContext items={ids.map((x) => `s:${x}`)} strategy={verticalListSortingStrategy}>{children}</SortableContext>;
}

/** One drag-and-drop context for the whole preview. */
export function EditDnd({ children }: { children: ReactNode }) {
  const e = useEdit();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));
  if (!e) return <>{children}</>;
  const end = (ev: DragEndEvent) => {
    const a = String(ev.active.id), o = ev.over ? String(ev.over.id) : "";
    if (!o || a === o) return;
    if (a.startsWith("i:") && o.startsWith("i:")) e.set(dropItem(e.c, a.slice(2), { item: o.slice(2) }));
    else if (a.startsWith("i:") && o.startsWith("g:")) e.set(dropItem(e.c, a.slice(2), { section: o.slice(2) }));
    else if (a.startsWith("s:") && o.startsWith("s:")) e.set(dropSection(e.c, a.slice(2), o.slice(2)));
  };
  return <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={end}>{children}</DndContext>;
}

export { updateItem, updateSection };
