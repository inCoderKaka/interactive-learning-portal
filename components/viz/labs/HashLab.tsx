"use client";
/** A hash table as a row of lockers. Six short stages, each with one idea and one thing to press. */
import { useId, useMemo, useState, type ReactNode } from "react";
import { LayoutGroup, motion } from "motion/react";
import { averageLook, clean, FEW, hashOf, letterValue, lockersFor, MANY, MAX_LOAD, SEVEN, type Rule } from "@/lib/hash-lab";
import { Chips, Frame, Slider } from "../ai-kit";
import { Code, skin } from "../parts";
import type { S } from "../types";
import { cn } from "../../ui";

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
const CODE = `
def locker(name):
    total = add up the letters   #@hash
    return total % len(lockers)  #@mod
def put(name):
    lockers[locker(name)].append(name)  #@put
    if names / lockers > 0.75:   #@check
        double the lockers       #@grow
def find(name):
    for n in lockers[locker(name)]:  #@find
        if n == name: return True`;
const STAGES = ["Hash", "Find", "Collision", "Load factor", "Grow", "Bad hash"] as const;
const WORDS: [string, string][] = [
  ["Hash function", "the rule that turns a key (here a name) into a number. A bucket is one locker."],
  ["Lookup", "finding a key again. It costs about the same whether you store ten names or ten million."],
  ["Collision", "two different keys in the same bucket. Keeping them in a small list there is called chaining."],
  ["Load factor", "how full the table is: names divided by lockers."],
  ["Resizing and rehashing", "making more lockers, then working out every key's locker again."],
  ["Hash quality", "a good rule spreads the keys evenly. A bad one turns the table back into a list."],
];

function Lockers({ lockers, id, hot, tone = "cur", mark }: { lockers: string[][]; id: string; hot?: number; tone?: S; mark?: (n: string) => S | undefined }) {
  const deep = (row: number) => Math.max(2, ...lockers.slice(row * 8, row * 8 + 8).map((l) => l.length));
  return (
    <div className="@container">
      <div className="mx-auto grid max-w-[640px] grid-cols-8 gap-1 @md:gap-1.5" role="img" aria-label={lockers.map((l, i) => `Locker ${i}: ${l.map(cap).join(" and ") || "empty"}`).join(". ")}>
        {lockers.map((l, i) => {
          const on = hot === i, k = skin(on ? tone : undefined);
          return (
            <motion.div key={i} layout="position" initial={{ opacity: 0 }} animate={{ opacity: 1, borderColor: k.bd, backgroundColor: on ? k.bg : "var(--color-bg)" }} className="flex min-w-0 flex-col rounded-lg border-2">
              <div className={cn("flex items-center justify-between rounded-t-md px-1 py-1 font-mono text-[12px] @md:px-1.5 font-semibold", on ? "text-text" : "text-faint")} style={{ background: "color-mix(in srgb, var(--color-text) 7%, transparent)" }}>{i}<span aria-hidden className="h-1.5 w-1.5 rounded-full" style={{ background: l.length ? "var(--color-dsa)" : "var(--color-track)" }} /></div>
              <div className="flex flex-col gap-1 p-0.5 @md:p-1" style={{ minHeight: deep(Math.floor(i / 8)) * 28 + 6 }}>
                {l.map((n) => { const c = skin(mark?.(n) ?? "done"); return <motion.div key={n} layoutId={`${id}-${n}`} transition={{ type: "spring", stiffness: 210, damping: 26 }} className="h-6 truncate rounded-md border text-center text-[11.5px] font-semibold leading-[22px] @md:text-[12px]" style={{ background: c.bg, borderColor: c.bd, color: c.fg }}>{cap(n)}</motion.div>; })}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

/** Letters → numbers → total → remainder → locker, so the hash can be checked by hand. */
function Sum({ name, m }: { name: string; m: number }) {
  const t = hashOf(name);
  return (
    <div className="flex flex-wrap items-center justify-center gap-x-2 gap-y-2 font-mono text-[14px]">
      {[...name].map((c, i) => (
        <span key={i} className="flex items-center gap-2">{i > 0 && <span className="text-faint">+</span>}
          <span className="overflow-hidden rounded-lg border border-line2 text-center"><span className="block bg-text/5 px-2.5 py-0.5 font-semibold">{c.toUpperCase()}</span><span className="block px-2.5 py-0.5 text-mute">{letterValue(c)}</span></span>
        </span>
      ))}
      <span className="text-faint">=</span><b className="text-[17px]">{t}</b>
      <span className="text-[13px] text-mute">÷ {m} lockers leaves</span>
      <motion.b key={`${name}${m}`} initial={{ scale: 0.6 }} animate={{ scale: 1 }} className="rounded-lg px-2.5 py-1 text-[17px]" style={{ background: "var(--color-lime)", color: "var(--color-bg)" }}>{t % m}</motion.b>
    </div>
  );
}
const Go = ({ children, onClick, soft, disabled }: { children: ReactNode; onClick: () => void; soft?: boolean; disabled?: boolean }) => (
  <button onClick={onClick} disabled={disabled} className={cn("rounded-xl px-4 py-2 text-[13.5px] font-semibold transition disabled:opacity-40", soft ? "border border-line text-mute hover:text-text" : "bg-fill text-onfill")}>{children}</button>
);
const Num = ({ k, v, bad }: { k: string; v: ReactNode; bad?: boolean }) => <div className="rounded-xl border border-line bg-bg px-3 py-2"><div className="text-[12px] text-faint">{k}</div><div className="display text-lg font-semibold tabular-nums" style={{ color: bad ? "var(--color-bad)" : undefined }}>{v}</div></div>;

export default function HashLab() {
  const id = useId();
  const [stage, setStage] = useState(0);
  // 1: put names away
  const [name, setName] = useState("ben"), [stored, setStored] = useState<string[]>([]);
  // 2: find one again
  const [seek, setSeek] = useState<string | null>(null);
  // 3: two in one locker
  const [met, setMet] = useState(0);
  const [n, setN] = useState(4);
  // 5: 0 = six names, 1 = seven (too full), 2 = doubled
  const [grow, setGrow] = useState(0);
  const [rule, setRule] = useState<Rule>("length");
  const open = (k: number) => { setStage(k); setSeek(null); setMet(0); setGrow(0); };

  let body: ReactNode, say: ReactNode, at: string[] = [];
  const full = useMemo(() => lockersFor(MANY.slice(0, n), 8), [n]);
  if (stage === 0) {
    const here = stored.includes(name), slot = name ? hashOf(name) % 8 : -1;
    at = here ? ["put"] : ["hash", "mod"];
    say = here ? <>{cap(name)} is in locker {slot}. We never looked at the other lockers. Try another name, or your own.</> : <>Eight lockers, numbered 0 to 7. Which one is for {cap(name) || "…"}? Give every letter its place in the alphabet (A = 1, B = 2 …) and add them up. Divide by 8: the remainder is always between 0 and 7, so it names a locker.</>;
    body = <>
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Chips value={name} options={[...FEW, "rob"].map((x) => ({ id: x, label: cap(x) }))} onChange={setName} tone="var(--color-dsa)" label="Name" />
        <input value={cap(name)} onChange={(e) => setName(clean(e.target.value))} aria-label="Your own name" placeholder="your name" className="w-28 rounded-full border border-line bg-bg px-3 py-1 text-[13px]" />
      </div>
      {name && <Sum name={name} m={8} />}
      <Lockers id={id} lockers={lockersFor(stored, 8)} hot={slot} mark={(x) => (x === name ? "hit" : undefined)} />
      <div className="flex justify-center gap-2"><Go disabled={!name || here} onClick={() => setStored((s) => [...s, name].slice(-12))}>{here ? "Put away" : `Put ${cap(name)} in locker ${slot < 0 ? "?" : slot}`}</Go>{stored.length > 0 && <Go soft onClick={() => setStored([])}>Empty the lockers</Go>}</div>
    </>;
  } else if (stage === 1) {
    const l = lockersFor(FEW, 8), s = seek ? hashOf(seek) % 8 : undefined, inside = s === undefined ? [] : l[s], found = !!seek && inside.includes(seek);
    at = seek ? ["hash", "mod", "find"] : ["find"];
    say = !seek ? <>Four names are stored. Pick one to look for. Watch how many lockers we open.</>
      : found ? <>Same name, same sum, same locker: {s}. We open only that one and {cap(seek)} is there. One name compared.</>
      : inside.length ? <>{cap(seek)} would have to be in locker {s}. We open it and find {cap(inside[0])}: not the name we want. So {cap(seek)} is nowhere in the table, and we are sure of it after comparing one name.</>
      : <>{cap(seek)} would have to be in locker {s}. It is empty, so {cap(seek)} was never stored. No names compared at all.</>;
    body = <>
      <div className="flex justify-center"><Chips value={seek ?? ""} options={[...FEW, "zoe", "hal"].map((x) => ({ id: x, label: cap(x) }))} onChange={setSeek} tone="var(--color-dsa)" label="Look for" /></div>
      {seek && <Sum name={seek} m={8} />}
      <Lockers id={id} lockers={l} hot={s} tone={seek && !found ? "bad" : "cur"} mark={(x) => (x === seek ? "hit" : undefined)} />
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2"><Num k="Names compared here" v={seek ? inside.length : "–"} /><Num k="In a plain list, up to" v={FEW.length} /></div>
    </>;
  } else if (stage === 2) {
    const names = met ? [...FEW, "amy"] : FEW, s = hashOf("amy") % 8;
    at = met === 0 ? ["hash", "mod"] : met === 1 ? ["put"] : ["find"];
    say = met === 0 ? <>Amy arrives. Her sum is 39, and 39 ÷ 8 leaves 7. But Gus is already in locker 7: his sum is 47, which leaves 7 too. That is a collision.</>
      : met === 1 ? <>It is not an error. The locker simply holds both, one below the other. With more possible names than lockers, sharing cannot be avoided.</>
      : <>To find Amy we open locker 7 and compare: Gus? No. Amy? Yes. Two names instead of one. So a shared locker still works, it is only a little slower. The longer the pile, the slower.</>;
    body = <>
      <Sum name="amy" m={8} />
      <Lockers id={id} lockers={lockersFor(names, 8)} hot={s} tone={met ? "cur" : "bad"} mark={(x) => (met === 2 ? (x === "amy" ? "hit" : x === "gus" ? "bad" : undefined) : x === "amy" ? "hit" : undefined)} />
      <div className="flex justify-center gap-2"><Go onClick={() => setMet((x) => (x + 1) % 3)}>{["Put Amy in as well", "Now find Amy", "Again"][met]}</Go></div>
    </>;
  } else if (stage === 3) {
    const load = n / 8, avg = averageLook(full), over = load > MAX_LOAD;
    at = ["check"];
    say = n === 0 ? <>No names yet. Move the slider.</> : <>{n} {n === 1 ? "name" : "names"} in 8 lockers: {n} ÷ 8 = {load.toFixed(2)}. {over ? <>Above 0.75 the lockers fill up with piles, and finding a name takes {avg.toFixed(1)} comparisons on average. With 8 lockers for ever, 8,000 names would mean piles of 1,000.</> : <>Below 0.75 most lockers hold one name or none, so finding one takes about one comparison.</>}</>;
    body = <>
      <div className="mx-auto max-w-md"><Slider label="Names stored (always 8 lockers)" min={0} max={24} value={n} onChange={setN} /></div>
      <Lockers id={`${id}f`} lockers={full} mark={(x) => (full.find((l) => l.includes(x))!.length > 2 ? "bad" : undefined)} />
      <div className="mx-auto max-w-md">
        <div className="relative mb-6 mt-1 h-4 rounded-full bg-track"><motion.div className="h-full rounded-full" animate={{ width: `${Math.min(100, (load / 3) * 100)}%`, backgroundColor: over ? "var(--color-bad)" : "var(--color-dsa)" }} /><div className="absolute -bottom-1 -top-1 border-l-2 border-text" style={{ left: `${(MAX_LOAD / 3) * 100}%` }}><span className="absolute left-0 top-6 -translate-x-1/2 whitespace-nowrap text-[11.5px] text-mute">limit 0.75</span></div></div>
        <div className="grid grid-cols-3 gap-2"><Num k="Load factor" v={load.toFixed(2)} bad={over} /><Num k="Names compared, average" v={avg.toFixed(1)} bad={avg > 1.5} /><Num k="Longest pile" v={Math.max(...full.map((l) => l.length))} /></div>
      </div>
    </>;
  } else if (stage === 4) {
    const names = grow ? SEVEN : SEVEN.slice(0, 6), m = grow === 2 ? 16 : 8;
    at = grow === 0 ? ["put"] : grow === 1 ? ["check"] : ["grow", "mod"];
    say = grow === 0 ? <>Six names in 8 lockers: 6 ÷ 8 = 0.75, exactly at the limit. Amy and Gus share locker 7. Now Dee arrives.</>
      : grow === 1 ? <>Seven names: 7 ÷ 8 = 0.88. Too full. Time for twice as many lockers.</>
      : <>16 lockers. We now divide by 16, so remainders change and every name has to be worked out again. Gus: 47 ÷ 16 leaves 15. Amy: 39 ÷ 16 leaves 7. They no longer share. Moving everyone is slow, but it happens rarely: the next time is after 12 names.</>;
    body = <>
      <LayoutGroup id={`${id}g`}><Lockers id={`${id}g`} lockers={lockersFor(names, m)} mark={(x) => (x === "gus" || x === "amy" ? (grow === 2 ? "hit" : "front") : undefined)} /></LayoutGroup>
      <div className="flex justify-center gap-2"><Go onClick={() => setGrow((g) => (g + 1) % 3)}>{["Add Dee", "Double the lockers", "Back to 8 lockers"][grow]}</Go></div>
      <div className="overflow-x-auto"><table className="mx-auto text-center font-mono text-[12.5px]"><tbody>
        {([["name", (x: string) => cap(x)], ["sum", (x: string) => hashOf(x)], ["÷ 8 leaves", (x: string) => hashOf(x) % 8], ["÷ 16 leaves", (x: string) => (grow === 2 ? hashOf(x) % 16 : "")]] as [string, (x: string) => ReactNode][]).map(([h, f], i) => (
          <tr key={h} className={cn(i === 0 && "font-semibold", i > 1 && "border-t border-line")}><th className="pr-3 text-right text-[12px] font-normal text-faint">{h}</th>{names.map((x) => <td key={x} className="px-2 py-1" style={{ color: i === 3 && hashOf(x) % 16 !== hashOf(x) % 8 ? "var(--color-accent)" : undefined }}>{f(x)}</td>)}</tr>
        ))}
      </tbody></table></div>
    </>;
  } else {
    const names = MANY.slice(0, 12), l = lockersFor(names, 16, rule), avg = averageLook(l);
    at = ["hash"];
    say = rule === "length" ? <>Rule: count the letters. Nearly every name here has three, so nearly everyone lands in locker 3. There are 16 lockers, the load factor is fine, and still it is as slow as a plain list. More lockers would not help.</>
      : rule === "first" ? <>Rule: use the first letter only. Better, but names with the same first letter always share a locker, and some letters are far more common than others.</>
      : <>Rule: add up all the letters. The names spread out. Real hash functions mix much harder still, so that even similar keys such as &quot;user1&quot; and &quot;user2&quot; land far apart.</>;
    body = <>
      <div className="flex justify-center"><Chips value={rule} options={[{ id: "length", label: "Count the letters" }, { id: "first", label: "First letter" }, { id: "sum", label: "Add up all letters" }]} onChange={(r) => setRule(r)} tone="var(--color-dsa)" label="Rule" /></div>
      <Lockers id={`${id}b`} lockers={l} mark={(x) => (l.find((q) => q.includes(x))!.length > 2 ? "bad" : undefined)} />
      <div className="mx-auto grid max-w-md grid-cols-2 gap-2"><Num k="Names compared, average" v={avg.toFixed(1)} bad={avg > 2} /><Num k="Lockers in use" v={`${l.filter((q) => q.length).length} of 16`} /></div>
    </>;
  }

  return (
    <Frame title="A hash table is a row of lockers" about="Lots of names, and you want to find any of them at once. The trick: work out from the name itself where it belongs. Go through the six steps in order." tone="var(--color-dsa)"
      drive={(_, $) => STAGES.map((s, k) => ({ say: `Step ${k + 1}: ${s}. ${WORDS[k][0]}: ${WORDS[k][1]}`, act: () => open(k), focus: () => $("[data-stage]"), settle: 300 }))}>
      <div className="@container space-y-4">
        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Steps">
          {STAGES.map((s, k) => <button key={s} role="tab" aria-selected={stage === k} onClick={() => open(k)} className={cn("flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-[13px] font-semibold transition", stage === k ? "border-transparent bg-fill text-onfill" : "border-line text-mute hover:text-text")}><span className="text-[11.5px] opacity-70">{k + 1}</span>{s}</button>)}
        </div>
        <div data-stage className="space-y-4">
          <p className="min-h-[66px] text-[15px] leading-relaxed" aria-live="polite">{say}</p>
          <div key={stage} className="space-y-4">{body}</div>
        </div>
        <div className="grid gap-3 border-t border-line pt-4 @2xl:grid-cols-2">
          <div className="space-y-3">
            <p className="rounded-xl bg-text/[0.04] px-3.5 py-3 text-[13.5px] leading-relaxed"><b>{WORDS[stage][0]}:</b> {WORDS[stage][1]}</p>
            {stage < 5 ? <Go onClick={() => open(stage + 1)} soft>Next: {STAGES[stage + 1]}</Go> : <Go onClick={() => open(0)} soft>Back to the start</Go>}
          </div>
          <Code code={CODE} at={at} />
        </div>
      </div>
    </Frame>
  );
}
