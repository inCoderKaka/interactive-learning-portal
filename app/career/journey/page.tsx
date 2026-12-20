"use client";
// Your journey through the job hunt: the Career mountain as a map to explore, with every step beside it. Four sides, one per
// part of the job hunt, with the offer at the top. Steps tick themselves from what you have already saved.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Beside, JourneyTop, MountainMap, useSight } from "@/components/landscape/MountainMap";
import { TrailTree, type Twig } from "@/components/tree/TrailTree";
import { CAMP_COUNT, CAREER, SIDES, type Side } from "@/lib/landscape/career";
import { useLandscape, useStage, type Flag, type Scene } from "@/lib/landscape/store";

const ORDER: Side[] = ["details", "resumes", "jobs", "portfolio"]; // the order it makes sense to start in
const isSide = (id: string): id is Side => id in CAREER;

export default function CareerJourneyPage() {
  const reached = useLandscape((s) => s.reached), sight = useSight("career"), [picked, setPicked] = useState<Side | null>(null), [n, setN] = useState(0), [open, setOpen] = useState<Set<string> | null>(null);
  useEffect(() => { const read = () => { const h = location.hash.slice(1); setPicked(isSide(h) ? h : null); }; read(); addEventListener("hashchange", read); return () => removeEventListener("hashchange", read); }, []);
  const pick = useCallback((id: string | null) => { const s = id && isSide(id) ? id : null; history.replaceState(null, "", s ? "#" + s : location.pathname); setPicked(s); setN((x) => x + 1); }, []);
  const rows = useMemo(() => ORDER.map((id) => { const got = reached?.[id] ?? CAREER[id].camps.map(() => false); return { id, ...CAREER[id], got, n: got.filter(Boolean).length, next: got.indexOf(false) }; }), [reached]);
  const total = rows.reduce((s, r) => s + r.n, 0), lead = rows.find((r) => r.next >= 0), long = Math.max(...SIDES.map((s) => CAREER[s].camps.length));
  const items = useMemo(() => rows.map((r): Twig => ({ id: r.id, kind: "side", label: r.name, state: r.next < 0 ? "done" : r.n ? "doing" : "todo", of: [r.n, r.camps.length], ridge: r.got, beads: true, scale: 0.34 + (0.66 * r.camps.length) / long, children: r.camps.map((c, i): Twig => ({ id: `${r.id}:${c.id}`, kind: "page", label: r.got[i] ? c.label : c.todo, href: c.href, state: r.got[i] ? "done" : "todo", next: i === r.next })) })), [rows, long]);
  const scene = useMemo<Scene>(() => (picked ? { kind: "face", trail: picked, free: true, n } : { kind: "whole", from: 96, free: true, n }), [picked, n]);
  const side = sight ? (sight.level ? (sight.trail as Side) : null) : picked;
  const flags = useMemo<Flag[]>(() => {
    const camp = (r: (typeof rows)[number], i: number, o: Partial<Flag> = {}): Flag => { const c = r.camps[i]; return { key: `${r.id}:${c.id}`, trail: r.id, t: c.t, label: c.label, sub: i === r.next ? "Next" : undefined, state: r.got[i] ? "done" : i === r.next ? "next" : "todo", href: c.href, pri: i === r.next ? 60 : 20 - i, ...o }; };
    return rows.flatMap((r): Flag[] => (side === r.id ? r.camps.map((_, i) => camp(r, i)) : [{ key: r.id, trail: r.id, t: 0.42, label: r.name, sub: `${r.n} of ${r.camps.length} steps`, state: r.next < 0 ? "done" : r.n ? "now" : "todo", onClick: () => pick(r.id), pri: side ? 5 : 100 + r.camps.length }, ...r.camps.map((c, i) => camp(r, i, c.id === "offer" ? { label: "The offer", sub: undefined, pri: 200 } : { dotOnly: true, sub: undefined }))]));
  }, [rows, side, pick]);
  useStage(flags, scene);
  // the first part that still has something to do starts open
  useEffect(() => { if (reached && !open) setOpen(new Set([picked ?? lead?.id ?? "details"])); }, [reached]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <>
      <MountainMap label="The Career mountain" crumbs={[{ label: "Journey", go: () => pick(null) }, ...(side ? [{ label: CAREER[side].name, go: () => pick(side) }] : [])]} onHome={() => pick(null)} away={!!picked || !!sight} />
      <Beside>
        <JourneyTop done={total} of={CAMP_COUNT} what="steps, with the offer at the top" next={lead && { href: lead.camps[lead.next].href, label: lead.camps[lead.next].todo, sub: `Next in ${lead.name.toLowerCase()}` }} />
        <TrailTree items={items} label="The job hunt, step by step" open={open ?? new Set()} setOpen={setOpen} picked={picked ?? undefined} lit={side ?? undefined} onPick={pick} className="min-h-0 flex-1 px-2 pb-4 lg:overflow-y-auto lg:overscroll-contain" />
      </Beside>
    </>
  );
}
