"use client";
// The Board (req8 feature 0): one column per state, a card per job; drag a card to move it (through the same engine as
// the buttons, so it's saved with "you" and can be undone). Closed states sit together at the end, folded by default.

import { useMemo, useState } from "react";
import Link from "next/link";
import { DndContext, PointerSensor, KeyboardSensor, useDraggable, useDroppable, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { ChevronRight } from "lucide-react";
import { useCareerConfig } from "@/lib/career/useConfig";
import { currentState } from "@/lib/career/apply/states";
import { moveJob } from "@/lib/career/apply/actions";
import type { Application } from "@/lib/career/apply/types";
import type { StateDef } from "@/lib/career/config";
import { cn } from "@/components/ui";
import { NextChip } from "./Steps";

function Card({ j }: { j: Application }) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({ id: j.id });
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} style={transform ? { transform: `translate(${transform.x}px, ${transform.y}px)` } : undefined}
      className={cn("grid cursor-grab touch-none gap-1 rounded-lg border border-line bg-panel2 px-2.5 py-2 text-[12.5px] active:cursor-grabbing", isDragging && "z-50 opacity-80 shadow-2xl")}>
      <Link href={`/career/applications?job=${j.id}`} onPointerDown={(e) => e.stopPropagation()} className="truncate font-medium hover:text-accent">{j.company || j.role || "Untitled job"}</Link>
      {j.company && j.role && <span className="truncate text-mute">{j.role}</span>}
      <div onPointerDown={(e) => e.stopPropagation()}><NextChip j={j} empty="" /></div>
    </div>
  );
}

function Column({ s, jobs, folded, onFold }: { s: StateDef; jobs: Application[]; folded?: boolean; onFold?: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: s.id });
  return (
    <div ref={setNodeRef} className={cn("flex w-56 shrink-0 flex-col rounded-xl border bg-panel transition", isOver ? "border-accent/60" : "border-line", folded && "w-auto")}>
      <button type="button" onClick={onFold} disabled={!onFold} className="flex items-center gap-2 px-3 py-2 text-left text-[12.5px] font-medium">
        <span className="h-2 w-2 rounded-full" style={{ background: s.color }} />
        <span className={cn(folded && "[writing-mode:vertical-rl]")}>{s.group === "saved" ? "Not applied yet" : s.label}</span>
        <span className="num text-faint">{jobs.length}</span>
        {onFold && <ChevronRight size={12} className={cn("ml-auto text-faint transition", !folded && "rotate-90")} />}
      </button>
      {!folded && <div className="grid content-start gap-1.5 px-2 pb-2">{jobs.map((j) => <Card key={j.id} j={j} />)}{!jobs.length && <div className="rounded-lg border border-dashed border-line py-4 text-center text-[11.5px] text-faint">Drop here</div>}</div>}
    </div>
  );
}

export function Board({ jobs }: { jobs: Application[] }) {
  const cfg = useCareerConfig();
  const [openClosed, setOpenClosed] = useState<Record<string, boolean>>({});
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), useSensor(KeyboardSensor));
  const by = useMemo(() => {
    const m = new Map<string, Application[]>();
    for (const j of jobs) { const s = currentState(j, cfg.states); m.set(s, [...(m.get(s) ?? []), j]); }
    return m;
  }, [jobs, cfg.states]);
  const cols = cfg.states.filter((s) => !s.archived);
  const end = (e: DragEndEvent) => {
    const j = jobs.find((x) => x.id === e.active.id), to = e.over?.id as string | undefined;
    if (j && to && to !== currentState(j, cfg.states)) moveJob(j, to);
  };
  return (
    <DndContext sensors={sensors} onDragEnd={end}>
      <div className="flex gap-2.5 overflow-x-auto pb-2">
        {cols.map((s) => {
          const closed = s.group === "closed";
          return <Column key={s.id} s={s} jobs={by.get(s.id) ?? []} folded={closed && !openClosed[s.id]} onFold={closed ? () => setOpenClosed({ ...openClosed, [s.id]: !openClosed[s.id] }) : undefined} />;
        })}
      </div>
      <p className="mt-1 text-[12px] text-faint">Drag a card to move it. Closed columns are folded: click one to open it.</p>
    </DndContext>
  );
}
