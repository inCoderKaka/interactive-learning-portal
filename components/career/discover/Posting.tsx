"use client";
// A job's description, as text you can read: headings, lists and paragraphs, with its keywords marked. Green ones are in
// your resume, amber ones are missing from it. The text comes from other sites, so nothing in it is ever run as HTML.
import { Fragment, memo, useMemo, type ReactNode } from "react";
import { spansOf, type Keyword } from "@/lib/career/keywords/extract";
import "./discover.css";

type Block = { h: string } | { p: string } | { li: string[] };
const clean = (x: string) => x.replace(/!?\[([^\]]*)\]\([^)]*\)/g, "$1").replace(/\*\*|__|`/g, "").replace(/\\([\\`*_{}[\]()#+.!-])/g, "$1").trim();
export function blocksOf(text: string): Block[] {
  const out: Block[] = [];
  for (const raw of text.split("\n")) {
    const l = raw.trim(); if (!l || /^([-*_] ?){3,}$/.test(l)) continue;
    const h = l.match(/^#{1,6}\s+(.+)$/)?.[1] ?? l.match(/^\*\*([^*]{2,90})\*\*:?$/)?.[1], li = l.match(/^(?:[-*•·▪●]|\d{1,2}[.)])\s+(.+)$/)?.[1], last = out.at(-1);
    if (h) out.push({ h: clean(h).replace(/:$/, "") }); else if (li) { if (last && "li" in last) last.li.push(clean(li)); else out.push({ li: [clean(li)] }); } else if (clean(l)) out.push({ p: clean(l) });
  }
  return out.filter((b, i) => !("h" in b) || (i < out.length - 1 && b.h));
}

/** the words this posting asks for, and which of them your resume has */
export interface Marks { kws: Pick<Keyword, "term" | "aliases">[]; has: Set<string>; /** what to say about a missing one */ on?: (term: string) => void }
export const Posting = memo(function Posting({ text, marks }: { text: string; marks?: Marks }) {
  const blocks = useMemo(() => blocksOf(text), [text]);
  const words = (x: string): ReactNode => {
    if (!marks?.kws.length) return x; const out: ReactNode[] = []; let at = 0;
    for (const s of spansOf(x, marks.kws)) { out.push(x.slice(at, s.from)); const has = marks.has.has(s.term); out.push(<mark key={s.from} className={has ? "has" : "no"} title={has ? "In your resume" : "Not in your resume"}>{x.slice(s.from, s.to)}</mark>); at = s.to; }
    out.push(x.slice(at)); return out;
  };
  return <div className="post">{blocks.map((b, i) => <Fragment key={i}>{"h" in b ? <h4>{b.h}</h4> : "p" in b ? <p>{words(b.p)}</p> : <ul>{b.li.map((l, k) => <li key={k}>{words(l)}</li>)}</ul>}</Fragment>)}</div>;
});
