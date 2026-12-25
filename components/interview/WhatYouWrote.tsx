"use client";
// The work itself, right in the debrief: the final code and notes of the round, exactly as they stood when it ended.
import { useMemo, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui";
import { stateAt } from "@/lib/interview/core/replay";
import type { SessionRecord } from "@/lib/interview/results";

function Work({ title, text, mono }: { title: string; text: string; mono?: boolean }) {
  const [copied, setCopied] = useState(false);
  return (
    <div>
      <div className="mb-2 flex items-center justify-between gap-3"><h3 className="text-[14px] font-semibold">{title}</h3><Button size="sm" variant="ghost" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setCopied(true); setTimeout(() => setCopied(false), 1500); }); }}>{copied ? <Check size={14} /> : <Copy size={14} />}{copied ? "Copied" : "Copy"}</Button></div>
      <pre className={mono ? "code max-h-[480px] overflow-auto text-[12.5px]" : "max-h-[360px] overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-bg/60 p-4 text-[14px] leading-relaxed"}>{text}</pre>
    </div>
  );
}

export function WhatYouWrote({ record }: { record: SessionRecord }) {
  const end = useMemo(() => stateAt(record.log, Infinity), [record.log]);
  if (!end.code.trim() && !end.notes.trim()) return null;
  return (
    <section className="card space-y-5 p-5" aria-labelledby="wrote">
      <h2 id="wrote" className="display text-[20px] font-semibold">What you wrote</h2>
      {end.code.trim() && <Work title="Your code when the round ended" text={end.code} mono />}
      {end.notes.trim() && <Work title="Your notes" text={end.notes} />}
    </section>
  );
}
