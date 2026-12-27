"use client";
// Fields that keep exactly what you type while you type. What you typed is only tidied when you leave the field, and only
// something valid is saved on the way. (Correcting on every key turned "800" into "10000", "14" into "114", and ate the
// comma or the new line that starts the next item of a list.)
import { useState, type InputHTMLAttributes } from "react";
import { settleNumber, typedNumber } from "@/lib/number-field";

type Base = Omit<InputHTMLAttributes<HTMLInputElement>, "value" | "onChange" | "min" | "max" | "type">;
type Limits = { min?: number; max?: number; /** allow 0.35, not only whole numbers */ decimal?: boolean };

/** A number. Outside the limits moves to the nearest one when you leave; an empty field goes back to what was saved. */
export function NumberField({ value, onChange, ...p }: Base & Limits & { value: number; onChange: (n: number) => void }) {
  return <Num {...p} value={value} onChange={(n) => n !== undefined && onChange(n)} />;
}
/** A number you can also leave out: an empty field saves "none". */
export function OptionalNumber({ value, onChange, ...p }: Base & Limits & { value: number | undefined; onChange: (n: number | undefined) => void }) {
  return <Num {...p} optional value={value} onChange={onChange} />;
}

function Num({ value, min = -Infinity, max = Infinity, decimal, optional, onChange, onBlur, onKeyDown, ...p }: Base & Limits & { optional?: boolean; value: number | undefined; onChange: (n: number | undefined) => void }) {
  const [draft, setDraft] = useState<string | null>(null), limit = (n: number) => (Number.isFinite(n) ? n : undefined);
  return (
    <input {...p} type="number" min={limit(min)} max={limit(max)} value={draft ?? String(value ?? "")}
      onChange={(e) => { setDraft(e.target.value); const n = typedNumber(e.target.value, min, max, decimal); if (n !== null && n !== value) onChange(n); }}
      onKeyDown={(e) => { if (e.key === "Enter") e.currentTarget.blur(); onKeyDown?.(e); }}
      onBlur={(e) => {
        if (draft !== null) {
          const n = settleNumber(draft, min, max, decimal); setDraft(null);
          if (n !== null) { if (n !== value) onChange(n); } else if (optional && value !== undefined && !e.target.validity.badInput) onChange(undefined);
        }
        onBlur?.(e);
      }} />
  );
}

/** A list typed as text: one item a line (lines), or separated by commas. Hands over the tidy list as you type. */
export function ListInput({ value, onChange, lines, rows = 3, ...p }: { value: string[]; onChange: (l: string[]) => void; lines?: boolean; rows?: number; className?: string; disabled?: boolean; placeholder?: string; "aria-label"?: string }) {
  const [own, setOwn] = useState<string | null>(null), split = (s: string) => s.split(lines ? "\n" : ",").map((x) => x.trim()).filter(Boolean);
  // your own text stays while it still means the saved list; when the list changes elsewhere (Undo), the list wins
  const text = own !== null && split(own).join("\n") === value.join("\n") ? own : value.join(lines ? "\n" : ", ");
  const f = { ...p, value: text, onChange: (e: { target: { value: string } }) => { setOwn(e.target.value); onChange(split(e.target.value)); }, onBlur: () => setOwn(null) };
  return lines ? <textarea rows={rows} {...f} /> : <input {...f} />;
}
