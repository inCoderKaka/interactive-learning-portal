"use client";
// Every mistake your imported notes own up to, the ones made on most questions first.
import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { problemById } from "@/content";
import { SIGNATURES } from "@/content/mistakes";
import { useStore } from "@/lib/store";
import { useNotes } from "@/lib/notes/store";
import { slipsOf, type Slip } from "@/lib/notes/filed";
import { cn } from "@/components/ui";

const sigs = new Map(SIGNATURES.map((s) => [s.id, s]));
export function useSlips() { const all = useNotes((s) => s.notes); return useMemo(() => slipsOf(Object.values(all), (id) => sigs.get(id)?.name), [all]); }

function Row({ s, max, first }: { s: Slip; max: number; first: boolean }) {
  const [open, setOpen] = useState(first), custom = useStore((x) => x.custom), sig = s.sig ? sigs.get(s.sig) : undefined, title = (id: string) => problemById.get(id)?.title ?? custom.find((p) => p.id === id)?.title ?? "A question";
  return (
    <li className="plate">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full items-center gap-4 px-4 py-3 text-left">
        <span className="min-w-0 flex-1"><span className="block text-[14px] font-medium">{s.name}</span>
          <span className="bar mt-2 block h-1.5 w-full max-w-sm"><span className="block h-full rounded-full bg-warn" style={{ width: `${Math.max(4, (s.questions / max) * 100)}%` }} /></span></span>
        <span className="num shrink-0 text-[12.5px] text-mute">{s.questions} question{s.questions === 1 ? "" : "s"}</span>
        <ChevronDown size={15} className={cn("shrink-0 text-faint transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-3 border-t border-line px-4 py-3.5 text-[13px]">
          {sig && <p className="max-w-2xl text-mute"><span className="font-medium text-text">Next time: </span>{sig.avoid}</p>}
          <ul className="space-y-2">{s.seen.map((x, i) => <li key={i} className="flex flex-wrap gap-x-3 gap-y-0.5"><span className="min-w-0 flex-1 basis-64">{x.text}</span>{x.question ? <Link href={`/problem/${x.question}`} className="text-accent hover:underline">{title(x.question)}</Link> : <span className="text-faint">General notes</span>}</li>)}</ul>
          {sig?.lesson && <Link href={`/learn/${sig.lesson}`} className="chip inline-flex items-center gap-1 px-2.5 py-1 text-[12.5px]">Read the lesson<ArrowRight size={12} /></Link>}
        </div>
      )}
    </li>
  );
}

export function MistakeBoard() {
  const slips = useSlips(), [all, setAll] = useState(false), often = slips.filter((s) => s.questions > 1), rest = slips.filter((s) => s.questions === 1), max = slips[0]?.questions ?? 1;
  if (!slips.length) return <p className="drop px-6 py-12 text-center text-[13.5px] text-faint">No mistakes found in your notes yet.</p>;
  return (
    <div className="max-w-4xl space-y-8">
      <section>
        <h2 className="display text-xl font-semibold">{often.length ? "The ones that keep coming back" : "Mistakes in your notes"}</h2>
        <p className="mb-4 mt-1 text-[13.5px] text-mute">From your own notes, most frequent first. Fix the top one and you fix it on {max} question{max === 1 ? "" : "s"}. Mistakes you make here in Ascent are on <Link href="/profile?tab=mistakes" className="text-accent hover:underline">your profile</Link>, with these counted in.</p>
        <ul className="space-y-2">{(often.length ? often : rest).map((s, i) => <Row key={s.key} s={s} max={max} first={i === 0} />)}</ul>
      </section>
      {often.length > 0 && rest.length > 0 && (
        <section>
          <h3 className="mb-3 text-[13px] font-semibold text-mute">Seen once<span className="num ml-1.5 font-normal text-faint">{rest.length}</span></h3>
          <ul className="space-y-2">{(all ? rest : rest.slice(0, 8)).map((s) => <Row key={s.key} s={s} max={max} first={false} />)}</ul>
          {!all && rest.length > 8 && <button onClick={() => setAll(true)} className="chip mt-3 px-3 py-1.5 text-[12.5px]">Show all {rest.length}</button>}
        </section>
      )}
    </div>
  );
}
