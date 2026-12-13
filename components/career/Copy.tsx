"use client";
import { useState } from "react";
import { Check, Copy as CopyIcon } from "lucide-react";
import { cn } from "@/components/ui";

/** A copy-to-clipboard button that says "Copied" for a moment. */
export function CopyButton({ text, label = "Copy", className }: { text: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button type="button" onClick={() => { void navigator.clipboard?.writeText(text).then(() => { setDone(true); setTimeout(() => setDone(false), 1400); }); }}
      className={cn("inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-[11.5px] text-mute transition hover:text-text", done && "border-ok/40 text-ok", className)}>
      {done ? <Check size={11} /> : <CopyIcon size={11} />}{done ? "Copied" : label}
    </button>
  );
}
