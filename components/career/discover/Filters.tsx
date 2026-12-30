"use client";
// Which jobs you see and in what order. Every company is on until you switch it off, and what is chosen is written on the
// button, so a short list never looks like a lack of jobs. Each option says how many jobs it would leave.
import { useState, type ReactNode } from "react";
import { ArrowUpDown, Check, ChevronDown, ExternalLink, Plus, Search, Star, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { LEVELS } from "@/lib/career/find/feeds";
import { PLACES, type PlaceId } from "@/lib/career/find/search";
import { FED, usePosts } from "@/lib/career/find/posts";
import { countIf, filtering, MATCH, ONLY, POSTED, SORTS, wanted, type Ctx, type Sort, type Wants } from "@/lib/career/find/list";
import { setFind, switchCompany, type Item } from "@/lib/career/find/open";
import { clearFilters, setView } from "@/lib/career/find/view";
import { CAT_LABEL, COMPANIES, type CompanyCat, type CompanySource } from "@/content/career/sources";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import { openDrawer } from "../Drawer";
import { Menu } from "../apply/State";
import { openAddJob } from "../apply/JobForm";
import "./discover.css";

const ANY: Wants = { levels: [], cities: [], posted: 0, match: 0, only: [] };

const Row = ({ role, on, label, what, count, onClick }: { role: "menuitemcheckbox" | "menuitemradio"; on: boolean; label: string; what?: string; count?: number; onClick: () => void }) => <button role={role} aria-checked={on} onClick={onClick} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[14.5px]"><span className="w-4 flex-none">{on && <Check size={15} className="text-accent" />}</span><span className="flex-1">{label}{what && <small className="block text-[13px] text-mute">{what}</small>}</span>{count !== undefined && <span className="num pl-3 text-[13px] text-mute">{count}</span>}</button>;
const chip = (on: boolean, label: ReactNode) => function Chip(open: boolean) { return <span className={cn("chip inline-flex h-10 items-center gap-1.5 whitespace-nowrap px-4 text-[14.5px] font-medium", on && "is-on")}>{label}<ChevronDown size={14} className={cn("flex-none text-mute transition", open && "rotate-180")} /></span>; };
/** any number of them */
function Choice<T extends string>({ name, all, options, on, count, set }: { name: string; all: string; options: { id: T; label: string; what?: string }[]; on: T[]; count: (id: T) => number; set: (l: T[]) => void }) {
  const said = on.length ? options.filter((o) => on.includes(o.id)).map((o) => o.label) : [], label = said.length > 2 ? `${name}: ${said.length}` : said.length ? said.join(", ") : name;
  return (
    <Menu label={`${name}. ${said.length ? said.join(", ") : all}`} button={chip(on.length > 0, label)}>
      {() => <>
        <Row role="menuitemcheckbox" on={!on.length} label={all} onClick={() => set([])} />
        {options.map((o) => { const is = on.includes(o.id); return <Row key={o.id} role="menuitemcheckbox" on={is} label={o.label} what={o.what} count={count(o.id)} onClick={() => set(is ? on.filter((x) => x !== o.id) : [...on, o.id])} />; })}
      </>}
    </Menu>
  );
}
/** one of them, or any */
function One({ name, all, options, on, count, set }: { name: string; all: string; options: { id: number; label: string }[]; on: number; count: (id: number) => number; set: (id: number) => void }) {
  const said = options.find((o) => o.id === on)?.label;
  return <Menu label={`${name}. ${said ?? all}`} button={chip(!!said, said ? `${name}: ${said.toLowerCase()}` : name)}>{(close) => <><Row role="menuitemradio" on={!said} label={all} onClick={() => { set(0); close(); }} />{options.map((o) => <Row key={o.id} role="menuitemradio" on={o.id === on} label={o.label} count={count(o.id)} onClick={() => { set(o.id); close(); }} />)}</>}</Menu>;
}
/** the order of a list; what it is in is written on the button */
export function SortMenu<T extends string>({ options, on, set }: { options: { id: T; label: string; what?: string }[]; on: T; set: (id: T) => void }) {
  const said = options.find((o) => o.id === on)?.label;
  return <Menu align="right" label={`Sort by. ${said}`} button={chip(false, <><ArrowUpDown size={14} className="flex-none text-mute" />{said}</>)}>{(close) => options.map((o) => <Row key={o.id} role="menuitemradio" on={o.id === on} label={o.label} what={o.what} onClick={() => { set(o.id); close(); }} />)}</Menu>;
}
/** the orders on offer: with no resume there is no match to sort by */
export function JobSort({ on, fits, onChange }: { on: Sort; fits: boolean; onChange?: () => void }) { return <SortMenu options={fits ? SORTS : SORTS.filter((s) => s.id !== "fit")} on={on} set={(sort) => { setView({ sort }); onChange?.(); }} />; }

export function Filters({ all, wants, ctx, onChange }: { all: Item[]; wants: Wants; ctx: Ctx; /** you changed one */ onChange?: () => void }) {
  const { off } = useCareerConfig().find, fed = FED.filter((c) => !off.includes(c.id)).length, n = (p: Partial<Wants>) => countIf(all, wants, ctx, p), did = (f: () => void) => { f(); onChange?.(); };
  // only what could leave something: no favourites yet, no favourites filter
  const only = ONLY.filter((o) => wants.only.includes(o.id) || all.some((i) => wanted(i, { ...ANY, only: [o.id] }, ctx)));
  return (
    <div data-sky className="flex min-w-0 max-w-full items-center gap-2">
      <div className="dc-strip" role="group" aria-label="Filters">
        <Choice name="Level" all="Every level" options={LEVELS} on={wants.levels} count={(x) => n({ levels: [x] })} set={(levels) => did(() => setFind({ levels }))} />
        <Choice name="City" all="Anywhere in India" options={PLACES.map((p) => ({ id: p.id as string, label: p.label }))} on={wants.cities} count={(x) => n({ cities: [x] })} set={(x) => did(() => setFind({ cities: x as PlaceId[] }))} />
        <One name="Posted" all="Any time" options={POSTED} on={wants.posted} count={(x) => n({ posted: x })} set={(posted) => did(() => setView({ posted }))} />
        {ctx.fits && <One name="Match" all="Any match" options={MATCH} on={wants.match} count={(x) => n({ match: x })} set={(match) => did(() => setView({ match }))} />}
        {only.length > 0 && <Choice name="Show only" all="Everything" options={only} on={wants.only} count={(x) => n({ only: [...new Set([...wants.only, x])] })} set={(x) => did(() => setView({ only: x }))} />}
        <button onClick={openCompanies} className={cn("chip inline-flex h-10 items-center whitespace-nowrap px-4 text-[14.5px] font-medium", off.length > 0 && "is-on")}>Companies: {fed === FED.length ? "all" : `${fed} of ${FED.length}`}</button>
        {filtering(wants, ctx) && <button onClick={() => did(clearFilters)} className="chip inline-flex h-10 items-center gap-1.5 whitespace-nowrap px-4 text-[14.5px] font-medium"><X size={14} />Clear filters</button>}
      </div>
      <button onClick={openAddJob} aria-label="Add a job" className="chip inline-flex h-10 flex-none items-center gap-1.5 self-start whitespace-nowrap px-4 text-[14.5px] font-medium max-sm:px-3"><Plus size={15} /><span className="max-sm:hidden">Add a job</span></button>
    </div>
  );
}

export const openCompanies = () => openDrawer("Companies", <Companies />, true);
function Companies() {
  const { off, follow } = useCareerConfig().find, by = usePosts((s) => s.by), focus = useStore((s) => s.settings.companies), [q, setQ] = useState("");
  const hit = (c: CompanySource) => !q || `${c.name} ${c.cities.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()), fed = FED.filter(hit), rest = COMPANIES.filter((c) => !c.board && hit(c)), on = FED.length - FED.filter((c) => off.includes(c.id)).length;
  const star = (id: string) => setFind({ follow: follow.includes(id) ? follow.filter((x) => x !== id) : [...follow, id] }), mine = COMPANIES.filter((c) => c.registry && focus?.includes(c.registry) && !follow.includes(c.id)).map((c) => c.id);
  const fav = (c: CompanySource) => { const is = follow.includes(c.id); return <button aria-pressed={is} aria-label={is ? `${c.name} is a favourite. Remove it` : `Make ${c.name} a favourite`} title="Favourites lead in Recommended and in today’s jobs" onClick={() => star(c.id)} className={cn("icn grid h-9 w-9 flex-none place-items-center", is ? "text-warn" : "text-faint hover:text-text")}><Star size={16} fill={is ? "currentColor" : "none"} /></button>; };
  return (
    <div className="grid gap-5">
      <p className="text-[14.5px] leading-[21px] text-mute">Every company is on. Switch one off to stop seeing its jobs, or star the ones you want most: their jobs lead in Recommended and in today’s jobs.</p>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-[200px] flex-1"><Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" /><input aria-label="Find a company" className={cn(inputClass, "pl-9")} placeholder="Find a company or city" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Button size="sm" onClick={() => setFind({ off: on === FED.length ? FED.map((c) => c.id) : [] })}>{on === FED.length ? "Switch all off" : "Switch all on"}</Button>
      </div>
      {mine.length > 0 && <button onClick={() => setFind({ follow: [...follow, ...mine] })} className="w-fit text-[14px] font-medium text-accent hover:underline">Star the {mine.length} {mine.length === 1 ? "company" : "companies"} you practise for in Learn</button>}
      {fed.length > 0 && <section><h3 className="font-semibold">Jobs come in by themselves</h3><ul className="mt-1.5">
        {fed.map((c) => { const is = !off.includes(c.id), b = by[c.id], n = b?.posts.length; return <li key={c.id} className="flex items-center gap-2 border-t border-line py-2 first:border-0">{fav(c)}<span className={cn("min-w-0 flex-1", !is && "opacity-55")}><b className="block truncate text-[15px] font-medium">{c.name}</b><small className="block truncate text-[13.5px] text-mute">{!is ? "Off" : b && !b.ok && !n ? "Its job page didn’t answer. Tried again later" : n !== undefined ? (n ? `${n} open in India` : "Nothing open in India now") : c.cities.join(", ")}</small></span><button type="button" role="switch" aria-checked={is} aria-label={`Show jobs at ${c.name}`} onClick={() => switchCompany(c.id, !is)} className="switch"><i /></button></li>; })}
      </ul></section>}
      {rest.length > 0 && <section><h3 className="font-semibold">Look on their own site</h3><p className="mt-0.5 text-[13.5px] text-mute">These don&apos;t share their jobs in a way Ascent can read.</p>
        {(Object.keys(CAT_LABEL) as CompanyCat[]).map((k) => { const l = rest.filter((c) => c.cat === k); return l.length ? <div key={k} className="mt-3"><h4 className="text-[13.5px] font-medium text-mute">{CAT_LABEL[k]}</h4><ul className="mt-1 flex flex-wrap gap-2">{l.map((c) => <li key={c.id}><a href={c.careers} target="_blank" rel="noreferrer" className="chip inline-flex h-9 items-center gap-1.5 px-3 text-[14px]">{c.name}<ExternalLink size={12} className="text-mute" /></a></li>)}</ul></div> : null; })}
      </section>}
      {!fed.length && !rest.length && <p className="text-[14.5px] text-mute">No company matches “{q}”. If you know its careers page, add the job by its link.</p>}
    </div>
  );
}
