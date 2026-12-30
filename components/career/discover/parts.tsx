"use client";
// Pieces of a job that look the same wherever it is shown: its mark, its match, its line, and the way out to the real posting.
import { useEffect, useRef, useState, type ReactNode } from "react";
import Link from "next/link";
import { Bookmark, ExternalLink, Send, Star, X } from "lucide-react";
import { create } from "zustand";
import { useAsk } from "@/lib/ask";
import { applyTo } from "@/lib/career/apply/send";
import { useApplications, type Application } from "@/lib/career/apply/store";
import { dayOf } from "@/lib/career/apply/states";
import { applyItem, isNewSince, saveItem, skipItem, type Item } from "@/lib/career/find/open";
import { agoLabel, postedLabel } from "@/lib/career/find/picks";
import { Button, cn } from "@/components/ui";
import { Mono } from "../apply/Moves";
import "./discover.css";

export const matchTone = (pct: number) => (pct >= 60 ? "text-ok" : pct >= 35 ? "text-warn" : "text-mute");
export function Pct({ pct, className }: { pct?: number; className?: string }) { return pct === undefined ? null : <span title="How much of what this posting asks for your best resume already shows" className={cn("num font-semibold", matchTone(pct), className)}>{pct}%</span>; }
const places = (i: Item) => { const l = i.location.split("; ").filter(Boolean); return l.length > 2 ? `${l[0]} and ${l.length - 1} more places` : l.join(" or "); };
export const whereAt = (i: Item) => [i.company, places(i)].filter(Boolean).join(", ");
export const jobHref = (i: Item) => `/career/discover/all?job=${encodeURIComponent(i.key)}`;

// ---------------------------------------------------------------- going to the posting, and what happened there

type Went = { item: Item } | { job: Application };
const useWent = create<{ w: Went | null; at: number }>(() => ({ w: null, at: 0 }));
/** opens the real posting in a new tab, and remembers that you went */
export function PostingLink({ of, href, className, children }: { of: Went; href?: string; className?: string; children?: ReactNode }) {
  const to = href ?? ("item" in of ? of.item.link : of.job.link); if (!to) return null;
  return <a href={to} target="_blank" rel="noreferrer" onClick={() => useWent.setState({ w: of, at: Date.now() })} className={className ?? "btn btn-soft h-10 px-[18px] text-sm"}>{children ?? <><ExternalLink size={14} />Open posting</>}</a>;
}
/** Back from a posting: did you apply? Asked once, and only if you were away long enough to have done something. */
export function DidYouApply() {
  const [w, setW] = useState<Went | null>(null), box = useRef<HTMLDivElement>(null), asking = useAsk((s) => !!s.q);
  useEffect(() => {
    const back = () => { const s = useWent.getState(); if (document.hidden || !s.w || Date.now() - s.at < 8000) return; useWent.setState({ w: null }); const j = "job" in s.w ? useApplications.getState().rows[s.w.job.id] : undefined; if ("job" in s.w && (!j || j.deleted || j.appliedOn)) return; setW(j ? { job: j } : s.w); };
    document.addEventListener("visibilitychange", back); addEventListener("focus", back); return () => { document.removeEventListener("visibilitychange", back); removeEventListener("focus", back); };
  }, []);
  if (!w || asking) return null;
  const j = "job" in w ? w.job : w.item, done = () => setW(null);
  return (
    <div ref={box} role="dialog" aria-label="Did you apply?" className="pop fixed inset-x-4 bottom-[134px] z-[93] mx-auto grid max-w-[420px] animate-rise gap-3.5 p-5 lg:bottom-6">
      <div className="flex items-start gap-3"><Mono text={j.company || j.role || "J"} /><div className="min-w-0 flex-1"><h2 className="display text-[19px] font-semibold leading-6">Did you apply?</h2><p className="mt-1 text-[14.5px] leading-5 text-mute">{[j.role, j.company].filter(Boolean).join(" at ")}</p></div><button aria-label="Close" onClick={done} className="icn -mr-1 -mt-1 p-1.5 text-mute hover:text-text"><X size={16} /></button></div>
      <div className="flex flex-wrap gap-2">
        <Button variant="primary" onClick={() => { if ("job" in w) applyTo(w.job, { box: box.current }); else applyItem(w.item, box.current); done(); }}><Send size={14} />I&apos;ve applied</Button>
        {"item" in w ? <Button onClick={() => { saveItem(w.item); done(); }}><Bookmark size={14} />Save it for later</Button> : <Button onClick={done}>Not yet</Button>}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- one job

/** one of today's three, on the mountain */
export function PickCard({ i, last }: { i: Item; last: number }) {
  const label = postedLabel(i.postedAt, dayOf(Date.now()));
  return (
    <article className="card grid content-between gap-4 p-5">
      <div className="grid gap-1">
        <div className="flex items-center gap-2 text-[13.5px] text-mute">{isNewSince(i, last) && <span className="badge bg-accent/15 px-2 py-px text-[12px] font-semibold text-accent">New</span>}<span>{label || "Open now"}</span>{i.companyRank !== undefined && <Star size={13} fill="currentColor" className="text-warn" aria-label="One of your favourites" />}<Pct pct={i.fitPct} className="ml-auto text-[15px]" /></div>
        <h3 className="display text-[19px] font-semibold leading-[25px]"><Link href={jobHref(i)} className="hover:text-accent">{i.role}</Link></h3>
        <p className="text-[14.5px] leading-5 text-mute">{whereAt(i)}</p>
        {i.contactName ? <p className="text-[13.5px] text-ok">{i.contactName.split(" ")[0]} could refer you</p> : null}
      </div>
      <div className="flex gap-2"><Button variant="primary" onClick={() => saveItem(i)}><Bookmark size={14} />Save</Button><Button onClick={() => skipItem(i)}>Skip</Button></div>
    </article>
  );
}
/** a line in a list of jobs */
export function JobLine({ i, last, end, current, onOpen }: { i: Item; last: number; end?: ReactNode; current?: boolean; onOpen?: () => void }) {
  const ago = agoLabel(i.postedAt, dayOf(Date.now())), text = <><span className="flex items-center gap-2"><b className="truncate text-[16px] font-semibold leading-[22px]">{i.role}</b>{isNewSince(i, last) && <span aria-label="New" className="h-2 w-2 flex-none rounded-full bg-accent" />}</span><span className="block truncate text-[14.5px] leading-5 text-mute">{whereAt(i)}</span></>;
  return (
    <li className={cn("flex items-center gap-3.5 border-t border-line px-5 py-3 first:border-0", current && "bg-accent/10")}>
      <Mono text={i.company} />
      {onOpen ? <button data-row={i.key} onClick={onOpen} aria-current={current ? "true" : undefined} className="min-w-0 flex-1 text-left hover:text-accent">{text}</button> : <Link href={jobHref(i)} className="min-w-0 flex-1 hover:text-accent">{text}</Link>}
      <span className="grid flex-none justify-items-end gap-0.5"><Pct pct={i.fitPct} className="text-[15px] leading-[22px]" />{ago && <span title={i.postedAt && `Posted ${new Date(`${i.postedAt}T12:00`).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`} className="whitespace-nowrap text-[13px] leading-5 text-mute first-letter:uppercase">{ago}</span>}</span>{end}
    </li>
  );
}
