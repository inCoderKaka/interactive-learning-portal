"use client";
// A project's previews, opened: one tab for each. ShowPanel is the inside; ShowsHost puts it in a panel over the page,
// which is what every design without a place of its own for it uses.
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import type { PItem, PortfolioContent } from "@/lib/portfolio/model";
import { eachItem, nameOf, showsOf } from "@/lib/portfolio/shows/model";
import { ShowsCtx, type ShowsApi } from "./ctx";
import { LooksCtx } from "./draw/ctx";
import type { Source } from "./run";
import { hostOf, ShowView } from "./Views";
import "./shows.css";

export function ShowPanel({ it, first }: { it: PItem; first?: string }) {
  const all = showsOf(it), [at, setAt] = useState(first), s = all.find((x) => x.id === at) ?? all[0], tabs = useRef<HTMLDivElement>(null), body = useRef<HTMLDivElement>(null), [seen, setSeen] = useState(first);
  if (first !== seen) { setSeen(first); setAt(first); } // opened again on another tab
  useEffect(() => { body.current?.scrollTo(0, 0); const f = requestAnimationFrame(() => tabs.current?.querySelector("[aria-selected=true]")?.scrollIntoView({ block: "nearest", inline: "nearest" })); return () => cancelAnimationFrame(f); }, [s?.id]); // a frame later: the panel around it opens after this runs
  if (!s) return null;
  const key = (e: KeyboardEvent) => { const d = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!d) return; e.preventDefault(); const n = all[(all.indexOf(s) + d + all.length) % all.length]; setAt(n.id); requestAnimationFrame(() => tabs.current?.querySelector<HTMLElement>("[aria-selected=true]")?.focus()); };
  return <div className="pv-panel">
    {all.length > 1 && <div className="pv-tabs" role="tablist" aria-label={`Previews of ${it.title}`} ref={tabs} onKeyDown={key}>{all.map((x) => <button key={x.id} type="button" role="tab" aria-selected={x === s} tabIndex={x === s ? 0 : -1} onClick={() => setAt(x.id)}>{nameOf(x)}</button>)}</div>}
    <div className="pv-body" role={all.length > 1 ? "tabpanel" : undefined} aria-label={nameOf(s)} ref={body}><ShowView key={s.id} s={s} item={it.id} /></div>
  </div>;
}

const NONE = {};
export function ShowsHost({ c, source, manage, children, embedded }: { c: PortfolioContent; source?: Source; manage?: (id: string) => void; children: ReactNode; embedded?: boolean }) {
  const [at, setAt] = useState<{ id: string; show?: string } | null>(null), box = useRef<HTMLDialogElement>(null), pushed = useRef(false);
  const open = useCallback((it: PItem, show?: string) => setAt({ id: it.id, show }), []), api = useMemo<ShowsApi>(() => ({ open, source, manage }), [open, source, manage]);
  const it = useMemo(() => { let hit: PItem | undefined; if (at) eachItem(c, (x) => { if (x.id === at.id) hit = x; }); return hit; }, [c, at]);
  useEffect(() => { const el = box.current; if (!it || !el || el.open) return; el.showModal(); }, [it]);
  // the phone's back button closes the panel instead of leaving the page
  useEffect(() => { if (!at || embedded) return; if (!pushed.current) { history.pushState({ ...history.state, pv: 1 }, ""); pushed.current = true; } const back = () => { pushed.current = false; box.current?.close(); }; addEventListener("popstate", back); return () => removeEventListener("popstate", back); }, [at, embedded]);
  const closed = () => { setAt(null); if (pushed.current) { pushed.current = false; history.back(); } };
  return <LooksCtx.Provider value={c.theme.drawings ?? NONE}><ShowsCtx.Provider value={api}>{children}
    {it && <dialog ref={box} className="pv-dialog" aria-label={it.title} onClose={(e) => { if (e.target === box.current) closed(); }} onClick={(e) => { if (e.target === box.current) box.current?.close(); }}>
      <div className="pv-sheet"><header><div><h3>{it.title}</h3>{it.description && <p>{it.description}</p>}</div>{it.url && <a href={it.url} target="_blank" rel="noreferrer">{/github\.com|gitlab\.com/.test(it.url) ? "See the code" : hostOf(it.url)} ↗</a>}<button type="button" aria-label="Close" onClick={() => box.current?.close()}><svg viewBox="0 0 16 16" width="16" height="16" aria-hidden><path d="M3 3L13 13M13 3L3 13" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" /></svg></button></header><ShowPanel it={it} first={at?.show} /></div>
    </dialog>}
  </ShowsCtx.Provider></LooksCtx.Provider>;
}
