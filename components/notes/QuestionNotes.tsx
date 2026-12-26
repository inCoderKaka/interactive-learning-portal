"use client";
// A question's page: what your imported notes say about it, by kind. Past mistakes are kept folded until you ask, so that
// you can try to remember them first.
import { useMemo, useState } from "react";
import { ChevronDown, Lightbulb } from "lucide-react";
import { useNotes } from "@/lib/notes/store";
import { onQuestion } from "@/lib/notes/filed";
import { PIECE_KINDS, type PieceKind } from "@/lib/notes/import/sort";
import { cn } from "@/components/ui";
import { NoteCard } from "./NoteCard";

export function useQuestionNotes(id: string) {
  const all = useNotes((s) => s.notes), notes = useMemo(() => onQuestion(all, id), [all, id]);
  return { notes, mistakes: useMemo(() => notes.flatMap((n) => n.mistakes ?? []), [notes]) };
}

/** Under the statement: you've met this question before, and what went wrong */
export function BeenHere({ id, onOpen }: { id: string; onOpen: () => void }) {
  const { notes, mistakes } = useQuestionNotes(id), [show, setShow] = useState(false);
  if (!notes.length) return null;
  const tries = notes.filter((n) => n.piece === "attempt").length, n = mistakes.length;
  return (
    <div className="notice mt-4 px-3.5 py-3 text-[13px]">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <Lightbulb size={15} className="shrink-0 text-warn" />
        <span className="min-w-0 flex-1">{n ? <>You wrote down {n === 1 ? "a mistake" : `${n} mistakes`} here{tries ? " after an attempt that failed" : ""}. Can you remember {n === 1 ? "it" : "them"} before you look?</> : <>You have notes on this question. Try it once without them.</>}</span>
        {n > 0 && <button onClick={() => setShow(!show)} aria-expanded={show} className="chip inline-flex items-center gap-1 px-2.5 py-1 text-[12.5px]">{show ? "Hide" : n === 1 ? "Show it" : "Show them"}<ChevronDown size={13} className={cn("transition", show && "rotate-180")} /></button>}
        <button onClick={onOpen} className="chip px-2.5 py-1 text-[12.5px] text-mute hover:text-text">My notes</button>
      </div>
      {show && <ul className="mt-2.5 list-disc space-y-1 pl-9 text-mute">{mistakes.map((m, i) => <li key={i}>{m.text}</li>)}</ul>}
    </div>
  );
}

export function QuestionNotes({ id }: { id: string }) {
  const { notes } = useQuestionNotes(id);
  if (!notes.length) return null;
  return (
    <div className="mb-5 space-y-5">
      {[...PIECE_KINDS.map((k) => [k.id, k.name] as [PieceKind, string])].map(([k, name]) => {
        const list = notes.filter((n) => (n.piece ?? "other") === k); if (!list.length) return null;
        return (
          <section key={k}>
            <h3 className={cn("mb-2 text-[13px] font-semibold", k === "mistake" ? "text-warn" : "text-mute")}>{name}{list.length > 1 && <span className="num ml-1.5 font-normal text-faint">{list.length}</span>}</h3>
            <div className="space-y-2">{list.map((n) => <NoteCard key={n.id} n={n} showWhere={false} collapsible defaultOpen={k !== "solution" && k !== "attempt" && k !== "reference"} />)}</div>
          </section>
        );
      })}
    </div>
  );
}
