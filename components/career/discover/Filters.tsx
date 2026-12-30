"use client";
// Which jobs you see: levels, cities and companies. Every company is on until you switch it off, and what is chosen is
// written on the button, so a short list never looks like a lack of jobs.
import { useMemo, useState } from "react";
import { Check, ChevronDown, ExternalLink, Plus, Search, Star } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { LEVELS } from "@/lib/career/find/feeds";
import { PLACES } from "@/lib/career/find/search";
import { FED, usePosts } from "@/lib/career/find/posts";
import { CITY, setFind, switchCompany, type Item } from "@/lib/career/find/open";
import { CAT_LABEL, COMPANIES, type CompanyCat, type CompanySource } from "@/content/career/sources";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import { openDrawer } from "../Drawer";
import { Menu } from "../apply/State";
import { openAddJob } from "../apply/JobForm";

function Choice<T extends string>({ name, all, options, on, count, set }: { name: string; all: string; options: { id: T; label: string; what?: string }[]; on: T[]; count: (id: T) => number; set: (l: T[]) => void }) {
  const said = on.length ? options.filter((o) => on.includes(o.id)).map((o) => o.label) : [], label = said.length > 2 ? `${name}: ${said.length}` : said.length ? said.join(", ") : name;
  return (
    <Menu label={`${name}. ${said.length ? said.join(", ") : all}`} button={(open) => <span className={cn("chip inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium", on.length > 0 && "is-on")}>{label}<ChevronDown size={14} className={cn("text-mute transition", open && "rotate-180")} /></span>}>
      {() => <>
        <button role="menuitemcheckbox" aria-checked={!on.length} onClick={() => set([])} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[14.5px]"><span className="w-4">{!on.length && <Check size={15} className="text-accent" />}</span>{all}</button>
        {options.map((o) => { const is = on.includes(o.id); return <button key={o.id} role="menuitemcheckbox" aria-checked={is} onClick={() => set(is ? on.filter((x) => x !== o.id) : [...on, o.id])} className="flex w-full items-center gap-2.5 px-3 py-1.5 text-left text-[14.5px]"><span className="w-4">{is && <Check size={15} className="text-accent" />}</span><span className="flex-1">{o.label}{o.what && <small className="block text-[13px] text-mute">{o.what}</small>}</span><span className="num pl-3 text-[13px] text-mute">{count(o.id)}</span></button>; })}
      </>}
    </Menu>
  );
}

export function Filters({ all }: { all: Item[] }) {
  const { levels, cities, off } = useCareerConfig().find, fed = FED.filter((c) => !off.includes(c.id)).length;
  const n = useMemo(() => { const l: Record<string, number> = {}, c: Record<string, number> = {}; for (const i of all) { l[i.level] = (l[i.level] ?? 0) + 1; for (const p in CITY) if (CITY[p].test(i.location) || (p === "remote" && i.post?.remote)) c[p] = (c[p] ?? 0) + 1; } return { l, c }; }, [all]);
  return (
    <div data-sky className="flex flex-wrap items-center gap-2 max-sm:gap-1.5 max-sm:[&_.chip]:px-3">
      <Choice name="Level" all="Every level" options={LEVELS} on={levels} count={(x) => n.l[x] ?? 0} set={(x) => setFind({ levels: x })} />
      <Choice name="City" all="Anywhere in India" options={PLACES.map((p) => ({ id: p.id, label: p.label }))} on={cities} count={(x) => n.c[x] ?? 0} set={(x) => setFind({ cities: x })} />
      <button onClick={openCompanies} className={cn("chip inline-flex h-10 items-center px-4 text-[14.5px] font-medium", off.length > 0 && "is-on")}>Companies: {fed === FED.length ? "all" : `${fed} of ${FED.length}`}</button>
      <button onClick={openAddJob} aria-label="Add a job" className="chip inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium"><Plus size={15} /><span className="max-sm:hidden">Add a job</span></button>
    </div>
  );
}

export const openCompanies = () => openDrawer("Companies", <Companies />, true);
function Companies() {
  const { off, follow } = useCareerConfig().find, by = usePosts((s) => s.by), focus = useStore((s) => s.settings.companies), [q, setQ] = useState("");
  const hit = (c: CompanySource) => !q || `${c.name} ${c.cities.join(" ")}`.toLowerCase().includes(q.trim().toLowerCase()), fed = FED.filter(hit), rest = COMPANIES.filter((c) => !c.board && hit(c)), on = FED.length - FED.filter((c) => off.includes(c.id)).length;
  const star = (id: string) => setFind({ follow: follow.includes(id) ? follow.filter((x) => x !== id) : [...follow, id] }), mine = COMPANIES.filter((c) => c.registry && focus?.includes(c.registry) && !follow.includes(c.id)).map((c) => c.id);
  const fav = (c: CompanySource) => { const is = follow.includes(c.id); return <button aria-pressed={is} aria-label={is ? `${c.name} is a favourite. Remove it` : `Make ${c.name} a favourite`} title="Favourites come first" onClick={() => star(c.id)} className={cn("icn grid h-9 w-9 flex-none place-items-center", is ? "text-warn" : "text-faint hover:text-text")}><Star size={16} fill={is ? "currentColor" : "none"} /></button>; };
  return (
    <div className="grid gap-5">
      <p className="text-[14.5px] leading-[21px] text-mute">Every company is on. Switch one off to stop seeing its jobs, or star the ones you want most so theirs come first.</p>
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
