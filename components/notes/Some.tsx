"use client";
// A long list, a few at a time: hundreds of notes with code in them are slow to draw all at once.
import { Children, useState, type ReactNode } from "react";

export function Some({ n, step = 30, className, children }: { n: number; step?: number; className?: string; children: ReactNode }) {
  const [shown, setShown] = useState(n), all = Children.toArray(children), more = all.length - shown;
  return <><div className={className}>{all.slice(0, shown)}</div>{more > 0 && <button onClick={() => setShown(shown + step)} className="chip mt-3 px-3 py-1.5 text-[12.5px] text-mute hover:text-text">Show {Math.min(step, more)} more{more > step && <span className="num text-faint"> of {more}</span>}</button>}</>;
}
