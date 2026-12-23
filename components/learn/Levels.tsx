"use client";
// The same answer at three levels, opened one at a time so the learner says their own first.
import { useState } from "react";
import { Eye } from "lucide-react";
import { LEVELS } from "@/content/levels";
import { Button, cn } from "@/components/ui";

const NAMES = ["A first try", "A solid answer", "A senior answer"];

export function Levels({ id, className }: { id: string; className?: string }) {
  const x = LEVELS[id], [shown, setShown] = useState(0);
  if (!x) return null;
  const text = [x.first, x.solid, x.senior];
  return (
    <section className={cn("card p-5 sm:p-6", className)} aria-label="One question, three answers">
      <div className="eyebrow">One question, three answers</div>
      <h2 className="display mt-1 text-xl font-semibold leading-snug">{x.q}</h2>
      {!shown && <p className="mt-1.5 text-[14.5px] text-mute">Say your own answer out loud first. Then see how far it gets.</p>}
      <ol className="mt-4">
        {text.slice(0, shown).map((t, i) => (
          <li key={i} className="animate-rise relative pb-5 pl-9 last:pb-0">
            {i < shown - 1 && <span aria-hidden className="absolute bottom-0 left-[10px] top-6 w-0.5 bg-line2/60" />}
            {/* a summit that rises with the level */}
            <svg aria-hidden width="22" height="22" viewBox="0 0 22 22" className="absolute left-0 top-0.5"><path d={["M2 19L11 13L20 19Z", "M2 19L11 8L20 19Z", "M2 19L11 3L20 19Z"][i]} fill={`color-mix(in srgb, var(--color-accent) ${[12, 40, 100][i]}%, transparent)`} stroke="var(--color-accent)" strokeWidth="1.6" strokeLinejoin="round" /></svg>
            <h3 className="text-[14px] font-semibold">{NAMES[i]}</h3>
            <p className="mt-1 max-w-[68ch] text-[15px] leading-[25px]">{t}</p>
            {i > 0 && <p className="mt-1.5 max-w-[68ch] text-[13.5px] leading-[21px] text-mute"><span className="font-medium text-accent">What it adds:</span> {x.up[i - 1]}</p>}
          </li>))}
      </ol>
      {shown < 3 && <Button className={cn(shown > 0 && "mt-1")} onClick={() => setShown(shown + 1)}><Eye size={15} />{["Show a first try", "Show a solid answer", "Show a senior answer"][shown]}</Button>}
    </section>
  );
}
