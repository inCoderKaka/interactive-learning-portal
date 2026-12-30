"use client";
// Discover → other sites: ready-made searches on LinkedIn, Naukri, Google, Indeed and startup boards for your roles and
// places. A job you find there comes back here by pasting its link.
import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, Check, ExternalLink, Plus, X } from "lucide-react";
import { cleanRoles, MAX_ROLES } from "@/lib/career/config";
import { setFind, useYears } from "@/lib/career/find/open";
import { BOARDS, defaultRoles, PLACES, type PlaceId, type SearchQuery } from "@/lib/career/find/search";
import { useCareerConfig } from "@/lib/career/useConfig";
import { toast } from "@/lib/toast";
import { Button, cn } from "@/components/ui";
import { NumberField } from "@/components/NumberField";
import { inputClass } from "../FactForm";
import { openAddJob } from "../apply/JobForm";
import { useJobsStage } from "../apply/stage";

function Chips({ items, on, off, label }: { items: { id: string; label: string; on: boolean }[]; on: (id: string) => void; off: (id: string) => void; label: string }) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={label}>
      {items.map((x) => (
        <button key={x.id} aria-pressed={x.on} onClick={() => (x.on ? off(x.id) : on(x.id))} className={cn("chip px-2.5 py-1 text-[13.5px]", x.on ? "is-on text-text" : "text-mute hover:text-text")}>
          {x.on && <Check size={11} className="mr-1 inline" />}{x.label}
        </button>
      ))}
    </div>
  );
}

export function Elsewhere() {
  const f = useCareerConfig().find, set = setFind, years = useYears() ?? 3; useJobsStage("/career/discover");
  const roles = f.roles.length ? f.roles : defaultRoles(years);
  const [role, setRole] = useState("");
  const [add, setAdd] = useState("");
  const r = roles.includes(role) ? role : roles[0], full = roles.length >= MAX_ROLES;
  // the role you add is the one you want to search for now, so it's picked; one you already have is just picked
  const addRole = () => {
    const v = add.trim(), have = roles.find((x) => x.toLowerCase() === v.toLowerCase());
    if (!v || (full && !have)) return;
    if (!have) set({ roles: cleanRoles([...roles, v]) });
    setRole(have ?? v); setAdd("");
    if (have) toast(`${have} is already in your list`);
  };
  const places = PLACES.filter((p) => f.places.includes(p.id));
  const q = (place: PlaceId): SearchQuery => ({ role: r, place, years, days: f.days, easyApply: f.easyApply });
  return (
    <div className="grid grid-cols-1 gap-5">
      <div className="flex flex-wrap items-center gap-2"><Link href="/career/discover" className="chip inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium"><ArrowLeft size={15} />Discover</Link><Button onClick={openAddJob}><Plus size={14} />Add a job you found</Button></div>
      <section className="card grid grid-cols-1 gap-4 p-4">
        <div className="grid grid-cols-1 gap-1.5">
          <div className="text-[13.5px] font-medium text-mute">Roles you search for{!f.roles.length && <span className="font-normal text-faint"> (suggested from {years} years of experience; add your own)</span>}</div>
          <div className="flex flex-wrap items-center gap-1.5">
            {roles.map((x) => (
              <span key={x} className={cn("badge inline-flex items-center gap-1 px-2.5 py-1 text-[13.5px]", x === r ? "border-accent/60 bg-accent/10" : "border-line text-mute")}>
                <button aria-pressed={x === r} onClick={() => setRole(x)}>{x}</button>
                {f.roles.length > 0 && <button aria-label={`Remove ${x}`} onClick={() => set({ roles: f.roles.filter((y) => y !== x) })} className="text-faint hover:text-bad"><X size={11} /></button>}
              </span>
            ))}
            <form className="flex gap-1" onSubmit={(e) => { e.preventDefault(); addRole(); }}>
              <input aria-label="Add a role" className={cn(inputClass, "h-8 w-44 py-1 text-[13.5px]")} placeholder="Add a role (SDE 2…)" value={add} onChange={(e) => setAdd(e.target.value)} />
              <Button size="sm" type="submit" aria-label="Add this role" disabled={!add.trim() || full}><Plus size={13} /></Button>
            </form>
            {full && <span className="text-[13.5px] text-warn">{MAX_ROLES} roles is the most. Remove one to add another.</span>}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-1.5">
          <div className="text-[13.5px] font-medium text-mute">Places</div>
          <Chips label="Places" items={PLACES.map((p) => ({ id: p.id, label: p.label, on: f.places.includes(p.id) }))} on={(id) => set({ places: [...f.places, id as PlaceId] })} off={(id) => set({ places: f.places.filter((x) => x !== id) })} />
        </div>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13.5px] text-mute">
          <label className="flex items-center gap-1.5">Experience<NumberField min={0} max={40} className={cn(inputClass, "h-8 w-16 py-1 text-center")} value={Math.round(years)} onChange={(n) => set({ years: n })} />years</label>
          <div className="seg flex gap-1 p-1" role="radiogroup" aria-label="Posted within">
            {([[1, "Past 24 hours"], [7, "Past week"], [30, "Past month"]] as const).map(([d, l]) => <button key={d} role="radio" aria-checked={f.days === d} onClick={() => set({ days: d })} className="px-2 py-0.5">{l}</button>)}
          </div>
          <label className="flex items-center gap-1.5"><input type="checkbox" checked={f.easyApply} onChange={(e) => set({ easyApply: e.target.checked })} />LinkedIn Easy Apply only</label>
        </div>
      </section>

      {!places.length ? <p className="text-sm text-mute">Pick at least one place.</p> : (
        <section className="grid grid-cols-1 gap-2" aria-label="Search links">
          <p className="aside text-[13.5px] text-mute">Each link opens the site in a new tab, newest postings first. Tip: on LinkedIn and Naukri, save the search as a job alert to get new matches by email.</p>
          <div className="card overflow-x-auto">
            <table className="w-full min-w-[640px] text-[14.5px]">
              <thead><tr className="border-b border-line bg-panel text-left text-[13.5px] text-mute"><th className="px-3 py-2 font-medium">“{r}”</th>{places.map((p) => <th key={p.id} className="px-2 py-2 font-medium">{p.label}</th>)}</tr></thead>
              <tbody>
                {BOARDS.filter((b) => b.perPlace).map((b) => (
                  <tr key={b.id} className="border-b border-line/60 last:border-0">
                    <td className="px-3 py-2"><div className="font-medium">{b.name}</div><div className="max-w-[260px] text-[13.5px] text-faint">{b.what}</div></td>
                    {places.map((p) => { const u = b.url(q(p.id)); return <td key={p.id} className="px-2 py-2">{u ? <a href={u} target="_blank" rel="noreferrer" aria-label={`${b.name}: ${r} in ${p.label}`} className="chip inline-flex items-center gap-1 px-2 py-1 text-[13.5px] text-mute hover:text-text">Open<ExternalLink size={11} /></a> : <span className="text-faint">—</span>}</td>; })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
      <section className="grid grid-cols-1 gap-2">
        <h3 className="font-medium">More places to look</h3>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
          {BOARDS.filter((b) => !b.perPlace).map((b) => (
            <a key={b.id} href={b.url(q(places[0]?.id ?? "bengaluru"))} target="_blank" rel="noreferrer" className="card grid grid-cols-1 gap-1 p-3.5 hover:border-accent/40">
              <span className="inline-flex items-center gap-1.5 font-medium">{b.name}<ExternalLink size={12} className="text-faint" /></span>
              <span className="text-[13.5px] text-mute">{b.what}</span>
            </a>
          ))}
        </div>
      </section>
    </div>
  );
}
