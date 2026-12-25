"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Frame } from "../ai-kit";
import { skin } from "../parts";
import { cn } from "../../ui";

const W = [128, 64, 32, 16, 8, 4, 2, 1], bits = (v: number) => W.map((w) => (v & w ? 1 : 0));
const OPS: { id: string; label: string; what: string; b?: (x: number) => number; bn?: string; f: (x: number) => number; say: (x: number, y: number) => string }[] = [
  { id: "and1", label: "x & 1", what: "Is it odd?", b: () => 1, bn: "1", f: (x) => x & 1, say: (x) => `AND keeps a switch only where both rows are on. Only the last switch can survive, and it is ${x & 1 ? "on: the number is odd" : "off: the number is even"}.` },
  { id: "shl", label: "x << 1", what: "Double it", f: (x) => (x << 1) & 255, say: (x, y) => `Every switch moves one place to the left, where it is worth twice as much: ${x} becomes ${y}.${x > 127 ? " The switch worth 128 fell off the edge, because we only have 8 places." : ""}` },
  { id: "shr", label: "x >> 1", what: "Halve it", f: (x) => x >> 1, say: (x, y) => `Every switch moves one place to the right: ${x} becomes ${y}.${x & 1 ? " The last 1 falls off, so the half is rounded down." : ""}` },
  { id: "drop", label: "x & (x − 1)", what: "Remove the lowest 1", b: (x) => (x - 1) & 255, bn: "x − 1", f: (x) => x & (x - 1), say: (x, y) => (x ? `Taking 1 away flips the lowest 1 and all zeros after it. AND keeps the rest, so exactly one 1 disappears: ${x} becomes ${y}.${y ? "" : " Nothing is left, so the number was a power of two."}` : "There is no 1 to remove.") },
  { id: "low", label: "x & −x", what: "Keep only the lowest 1", b: (x) => -x & 255, bn: "−x", f: (x) => x & -x & 255, say: (x, y) => (x ? `−x is x with every switch flipped, plus 1. The two rows agree in one place only: the lowest 1, worth ${y}.` : "There is no 1 to keep.") },
  { id: "xor", label: "x ^ 15", what: "Flip the last four", b: () => 15, bn: "15", f: (x) => x ^ 15, say: () => "XOR flips a switch wherever the second row has a 1 and leaves the others alone. Do it twice and you are back where you started." },
  { id: "or", label: "x | 8", what: "Switch one on", b: () => 8, bn: "8", f: (x) => x | 8, say: (x) => `OR turns a switch on if either row has it on. The switch worth 8 is on now${x & 8 ? ", as it was before" : ""}. The others do not change.` },
];

type RowP = { v: number; name: string; on?: (i: number) => void; tone?: "hit" };
const Row = ({ v, name, on, tone }: RowP) => (
  <div className="contents">
    <div className="pr-1 text-right font-mono text-[13px] text-mute">{name}</div>
    {bits(v).map((t, i) => { const k = skin(t ? (tone ?? "done") : undefined); return on
      ? <motion.button key={i} onClick={() => on(i)} aria-pressed={!!t} aria-label={`Switch worth ${W[i]}`} animate={{ backgroundColor: k.bg, borderColor: k.bd, color: k.fg }} className="h-10 cursor-pointer rounded-lg border-2 font-mono text-[15px] font-semibold">{t}</motion.button>
      : <motion.div key={i} initial={false} animate={{ backgroundColor: k.bg, borderColor: k.bd, color: k.fg }} className="grid h-10 place-items-center rounded-lg border font-mono text-[15px] font-semibold">{t}</motion.div>; })}
    <div className="pl-1 font-mono text-[15px] font-semibold tabular-nums">{v}</div>
  </div>
);

export default function Bits() {
  const [x, setX] = useState(44), [op, setOp] = useState("drop"), o = OPS.find((p) => p.id === op)!, y = o.f(x), b = o.b?.(x);
  return (
    <Frame title="A number is a row of switches" about="Each switch is worth twice as much as the one on its right. Add up the ones that are on and you have the number. Press switches in the row x to change it, then try an operation." tone="var(--color-dsa)"
      drive={(_, $) => OPS.slice(0, 5).map((p) => ({ say: `${p.what}. ${p.say(44, p.f(44))}`, act: () => { setX(44); setOp(p.id); }, focus: () => $("[data-bits]") }))}>
      <div className="flex flex-wrap justify-center gap-1.5">{OPS.map((p) => <button key={p.id} onClick={() => setOp(p.id)} aria-pressed={op === p.id} className={cn("rounded-xl border px-3 py-1.5 text-left transition", op === p.id ? "border-dsa bg-dsa/15" : "border-line hover:border-line2")}><span className="block font-mono text-[13px] font-semibold">{p.label}</span><span className="block text-[11.5px] text-mute">{p.what}</span></button>)}</div>
      <div data-bits className="mx-auto mt-5 grid max-w-xl grid-cols-[44px_repeat(8,minmax(0,1fr))_40px] items-center gap-1.5">
        <div />{W.map((w) => <div key={w} className="text-center font-mono text-[11.5px] text-faint">{w}</div>)}<div />
        <Row v={x} name="x" on={(i) => setX((v) => v ^ W[i])} />
        {b !== undefined && <Row v={b} name={o.bn!} />}
        <div className="col-span-10 border-t border-line2" />
        <Row v={y} name="result" tone="hit" />
      </div>
      <p className="mx-auto mt-4 min-h-[66px] max-w-xl text-[14.5px] leading-relaxed" aria-live="polite">{o.say(x, y)}{o.id === "low" && x ? " (The row −x shows how it is stored; read as a plain number it says something else.)" : ""}</p>
    </Frame>
  );
}
