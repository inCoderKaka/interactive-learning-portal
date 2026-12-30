"use client";
// Every open job (req11): the list and the posting side by side. On a phone the posting is its own page, and Back returns to
// the same line of the list. Which job is open is in the address, so it can be shared, reloaded and gone back from.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, Bookmark, EyeOff, Search, Send, X } from "lucide-react";
import { dayOf } from "@/lib/career/apply/states";
import { applyItem, isNewSince, saveItem, setFind, skipItem, switchCompany, useDiscover, useHaves, useOpenJobs, useYears, type Item } from "@/lib/career/find/open";
import { postedLabel, ranked } from "@/lib/career/find/picks";
import { entryOf } from "@/lib/career/keywords/extract";
import { usePosts } from "@/lib/career/find/posts";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";
import { useJobsStage } from "../apply/stage";
import { useLastVisit } from "./Discover";
import { Filters } from "./Filters";
import { JobLine, matchTone, PostingLink } from "./parts";
import { Posting, type Marks } from "./Posting";

const PAGE = 40, WIDE = "(min-width: 1024px)";
type Sort = "best" | "new";
export function AllJobs() {
  useDiscover(); useJobsStage("/career/discover");
  const { all, items, ready, first } = useOpenJobs(), years = useYears(), last = useLastVisit(), router = useRouter(), params = useSearchParams(), key = params.get("job"), { done, of } = usePosts();
  const [q, setQ] = useState(""), [sort, setSort] = useState<Sort>("best"), [onlyNew, setOnlyNew] = useState(false), [shown, setShown] = useState(PAGE), today = dayOf(Date.now()), box = useRef<HTMLDivElement>(null), at = useRef(0), pushed = useRef(false);
  const list = useMemo(() => { const w = q.trim().toLowerCase(), l = ranked(items, today, years).filter((i) => (!onlyNew || isNewSince(i, last)) && (!w || `${i.role} ${i.company} ${i.location}`.toLowerCase().includes(w))); return sort === "new" ? l.sort((a, b) => (b.postedAt ?? "").localeCompare(a.postedAt ?? "")) : l; }, [items, q, sort, onlyNew, last, today, years]);
  const news = items.filter((i) => isNewSince(i, last)).length;
  // the job in the address; on a wide screen with none, the first of the list
  const open = key ? all.find((i) => i.key === key) : undefined, side = open ?? list[0];
  const go = (i: Item) => { const to = `/career/discover/all?job=${encodeURIComponent(i.key)}`; if (matchMedia(WIDE).matches) router.replace(to, { scroll: false }); else { at.current = scrollY; pushed.current = true; router.push(to, { scroll: false }); } };
  const close = () => { if (pushed.current) { pushed.current = false; router.back(); } else router.replace("/career/discover/all", { scroll: false }); };
  // on a phone the list keeps its place while a posting is open over it
  const phone = !!open; const was = useRef(phone);
  useLayoutEffect(() => { if (was.current === phone || matchMedia(WIDE).matches) { was.current = phone; return; } was.current = phone; window.scrollTo(0, phone ? Math.max(0, (box.current?.getBoundingClientRect().top ?? 0) + scrollY - 16) : at.current); }, [phone]);
  // once you've dealt with one, the next comes up in its place, except on a phone, where you're back in the list
  const act = (i: Item, f: () => void) => { const n = list[list.findIndex((x) => x.key === i.key) + 1] ?? list[list.findIndex((x) => x.key === i.key) - 1]; f(); if (matchMedia(WIDE).matches) router.replace(n ? `/career/discover/all?job=${encodeURIComponent(n.key)}` : "/career/discover/all", { scroll: false }); else close(); };
  const move = (e: React.KeyboardEvent) => { if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; const rows = [...e.currentTarget.querySelectorAll<HTMLElement>("[data-row]")], i = rows.indexOf(document.activeElement as HTMLElement); if (i < 0) return; e.preventDefault(); const n = rows[i + (e.key === "ArrowDown" ? 1 : -1)]; n?.focus(); if (n && matchMedia(WIDE).matches) n.click(); };
  return (
    <div ref={box} className="grid grid-cols-1 gap-4">
      <div className={cn("grid gap-3", phone && "max-lg:hidden")}>
        <div className="flex flex-wrap items-center gap-2"><Link href="/career/discover" className="chip inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium"><ArrowLeft size={15} />Discover</Link><Filters all={all} /></div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-[150px] flex-1 sm:max-w-72"><Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-faint" /><input aria-label="Search these jobs" className={cn(inputClass, "h-10 pl-10")} placeholder="Role, company or city" value={q} onChange={(e) => { setQ(e.target.value); setShown(PAGE); }} />{q && <button aria-label="Clear" onClick={() => setQ("")} className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-mute hover:text-text"><X size={14} /></button>}</div>
          <div className="seg flex gap-1 p-1" role="group" aria-label="Order">{([["best", "Best match"], ["new", "Newest"]] as const).map(([v, l]) => <button key={v} aria-pressed={sort === v} onClick={() => setSort(v)} className="px-3 py-1.5 text-[14px] max-sm:px-2">{l}</button>)}</div>
          {news > 0 && <button aria-pressed={onlyNew} onClick={() => setOnlyNew(!onlyNew)} className="chip h-10 px-4 text-[14.5px] font-medium">{news} new</button>}
        </div>
      </div>
      {!ready || (first && !items.length) ? <div role="status" className="card grid h-60 place-items-center text-[15px] text-mute"><span className="animate-pulse-soft">{of ? `Reading company job pages, ${done} of ${of}` : "Loading…"}</span></div> : (
        <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <section aria-label="Open jobs" className={cn("card overflow-hidden", phone && "max-lg:hidden")} onKeyDown={move}>
            {list.length ? <ul>{list.slice(0, shown).map((i) => <JobLine key={i.key} i={i} last={last} current={side?.key === i.key} onOpen={() => go(i)} />)}</ul>
              : <div className="grid justify-items-start gap-3 p-6"><h2 className="font-semibold">{all.length ? "No open job fits" : "You’ve seen them all"}</h2><p className="text-[14.5px] leading-[21px] text-mute">{all.length ? "Try fewer words, or show every level and city." : "New ones come in twice a day."}</p>{all.length > 0 && <Button onClick={() => { setQ(""); setOnlyNew(false); setFind({ levels: [], cities: [] }); }}>Show every job</Button>}</div>}
            {list.length > shown && <button onClick={() => setShown(shown + PAGE)} className="w-full border-t border-line py-4 text-[15px] font-semibold text-accent hover:bg-text/[0.03]">Show {Math.min(PAGE, list.length - shown)} more of {list.length - shown}</button>}
          </section>
          {side ? <div className={cn("lg:sticky lg:top-[84px]", !phone && "max-lg:hidden")}><button onClick={close} className="chip mb-3 inline-flex h-10 items-center gap-1.5 px-4 text-[14.5px] font-medium lg:hidden"><ArrowLeft size={15} />All jobs</button><One key={side.key} i={side} act={act} /></div>
            : null}
          {key && !open && ready && !first && <p className={cn("notice px-4 py-3 text-[14.5px] text-mute lg:hidden")}>That job isn&apos;t in the list any more: it was filled, or you&apos;ve already dealt with it.</p>}
        </div>
      )}
    </div>
  );
}

function One({ i, act }: { i: Item; act: (i: Item, f: () => void) => void }) {
  const box = useRef<HTMLElement>(null), haves = useHaves(), m = i.match, text = useRef<HTMLDivElement>(null);
  useEffect(() => { text.current?.scrollTo(0, 0); }, [i.key]);
  const marks = useMemo<Marks | undefined>(() => (m ? { kws: [...m.has, ...m.missing].map((t) => ({ term: t, aliases: entryOf(t)?.aliases ?? [t] })), has: new Set(m.has) } : undefined), [m]);
  const posted = postedLabel(i.postedAt, dayOf(Date.now())), list = (l: string[], n = 5) => (l.length > n ? `${l.slice(0, n).join(", ")} and ${l.length - n} more` : l.length > 1 ? `${l.slice(0, -1).join(", ")} and ${l.at(-1)}` : l[0]);
  return (
    <article ref={box} aria-label={`${i.role} at ${i.company}`} className="card flex flex-col overflow-hidden lg:max-h-[calc(100dvh-100px)]">
      <header className="grid gap-4 border-b border-line p-6 max-sm:p-5">
        <div><h2 className="display text-[24px] font-semibold leading-[30px]">{i.role}</h2><p className="mt-1.5 text-[15px] leading-[22px] text-mute">{[i.company, i.location, posted.replace(/^P/, "p")].filter(Boolean).join(", ")}</p>{i.contactName && <p className="mt-1 text-[14.5px] text-ok">{i.contactName} works there and could refer you</p>}</div>
        <div className="flex flex-wrap gap-2"><Button variant="primary" onClick={() => act(i, () => saveItem(i))}><Bookmark size={14} />Save</Button><Button onClick={() => act(i, () => skipItem(i))}>Skip</Button><PostingLink of={{ item: i }} /></div>
      </header>
      <div ref={text} tabIndex={0} className="min-h-0 flex-1 overflow-y-auto p-6 outline-none max-sm:p-5">
        {m ? <div className="plate mb-6 p-4 text-[14.5px] leading-[22px]"><p className={cn("text-[16px] font-semibold", matchTone(m.pct))}>{m.pct}% match with {haves.from === "details" ? "your details" : m.title}</p><p className="mt-0.5 text-mute">{m.has.length > 0 && <>You have {list(m.has)}. </>}{m.missing.length > 0 && <>Missing: {list(m.missing)}.</>}</p></div>
          : !haves.from ? <p className="plate mb-6 p-4 text-[14.5px]"><Link href="/career" className="font-medium text-accent hover:underline">Add your resume</Link> to see how well this fits you.</p> : null}
        {i.jd ? <Posting text={i.jd} marks={marks} /> : <p className="text-[15px] text-mute">The description is only on the company&apos;s own page.</p>}
        {i.links.length > 1 && <div className="mt-6"><h4 className="text-[15.5px] font-semibold">Open in {i.links.length} places</h4><div className="mt-2 flex flex-wrap gap-2">{i.links.map((l, k) => <PostingLink key={k} of={{ item: i }} href={l.url} className="chip inline-flex h-9 items-center px-3.5 text-[14px]">{l.place || "Posting"}</PostingLink>)}</div></div>}
        <div className="mt-7 flex flex-wrap gap-2 border-t border-line pt-5">
          <Button size="sm" onClick={() => act(i, () => applyItem(i, box.current))}><Send size={13} />I&apos;ve already applied</Button>
          {i.companyId && <Button size="sm" variant="ghost" onClick={() => act(i, () => switchCompany(i.companyId!, false, `No more jobs from ${i.company}`))}><EyeOff size={13} />Hide {i.company}</Button>}
        </div>
      </div>
    </article>
  );
}
