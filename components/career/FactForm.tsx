"use client";
// A small form for one fact (add or edit), driven by lib/career/forms.ts.

import { useState } from "react";
import { FORMS, type FormField, type ListSection } from "@/lib/career/forms";
import type { SectionData } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";

const toText = (f: FormField, v: unknown) => (Array.isArray(v) ? v.join(f.kind === "lines" ? "\n" : ", ") : String(v ?? ""));
const fromText = (f: FormField, t: string) => (f.kind === "lines" ? t.split("\n").map((x) => x.trim()).filter(Boolean) : f.kind === "tags" ? t.split(",").map((x) => x.trim()).filter(Boolean) : t.trim());

export const inputClass = "w-full rounded-lg border border-line bg-panel2 px-3 py-2 text-sm outline-none transition placeholder:text-faint focus:border-accent/50";

export function FactForm<S extends ListSection>({ section, initial, onSave, onCancel, saveLabel = "Save" }: {
  section: S; initial: SectionData[S]; onSave: (d: SectionData[S]) => void; onCancel: () => void; saveLabel?: string;
}) {
  const fields = FORMS[section];
  const [vals, setVals] = useState<Record<string, string>>(() => Object.fromEntries(fields.map((f) => [f.key, toText(f, (initial as unknown as Record<string, unknown>)[f.key])])));
  const missing = fields.filter((f) => f.required && !vals[f.key]?.trim());
  const save = () => {
    if (missing.length) return;
    const out: Record<string, unknown> = { ...(initial as unknown as Record<string, unknown>) };
    for (const f of fields) { const v = fromText(f, vals[f.key] ?? ""); out[f.key] = v === "" && !f.required ? undefined : v; }
    onSave(out as unknown as SectionData[S]);
  };
  return (
    <form className="grid gap-3 sm:grid-cols-2" onSubmit={(e) => { e.preventDefault(); save(); }}>
      {fields.map((f) => (
        <label key={f.key} className={cn("grid gap-1 text-[12.5px] text-mute", (f.kind === "area" || f.kind === "lines" || f.kind === "tags") && "sm:col-span-2")}>
          {f.label}{f.required && <span className="sr-only"> (required)</span>}
          {f.kind === "area" || f.kind === "lines"
            ? <textarea rows={f.kind === "lines" ? 4 : 3} className={inputClass} placeholder={f.placeholder} value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />
            : <input className={inputClass} placeholder={f.placeholder} value={vals[f.key]} onChange={(e) => setVals({ ...vals, [f.key]: e.target.value })} />}
        </label>
      ))}
      <div className="flex gap-2 sm:col-span-2">
        <Button type="submit" variant="primary" size="sm" disabled={missing.length > 0}>{saveLabel}</Button>
        <Button type="button" variant="ghost" size="sm" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
