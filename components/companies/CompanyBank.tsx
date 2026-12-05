"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, Check, ChevronDown, ExternalLink, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { BUCKETS, BUCKET_COLOR, companyHref, companyName, lcCompanies, lcTarget, problemOfRef, reportsOf, useLc, type LcData } from "@/lib/companies";
import { companiesOnPage, type Company } from "@/content/companies/registry";
import { CO_QS, type CoQ, type QLabel } from "@/content/companies/questions";
import { designById } from "@/content";
import { focusCos, useFocus } from "@/lib/focus";
import { DIFF, Pill, Tabs, cn } from "@/components/ui";

const LABEL: Record<QLabel, { text: string; color: string; why: string }> = {
  reported: { text: "Candidate report", color: "var(--color-ok)", why: "A candidate's own account of their interview" },
  prep: { text: "Prep-site list", color: "var(--color-warn)", why: "A prep site's list of commonly asked questions, built from candidate reports" },
  official: { text: "Company source", color: "var(--color-accent)", why: "The company's own material" },
};

const host = (u: string) => { try { return new URL(u).hostname.replace(/^www\./, ""); } catch { return u; } };

/** "Asked at" chips for a problem or design: curated reports plus LeetCode company tags (problems). */
export function AskedAt({ refId, lc, className }: { refId: string; lc?: number; className?: string }) {
  const d = useLc();
  const focus = useFocus();
  const [open, setOpen] = useState(false);
  const rows = useMemo(() => {
    const m = new Map<string, { co: string; bucket?: number; reported: boolean }>();
    for (const r of reportsOf(refId)) m.set(r.co, { co: r.co, reported: true });
    if (lc && d) for (const x of lcCompanies(d, lc)) { const cur = m.get(x.co); m.set(x.co, { co: x.co, bucket: x.bucket, reported: !!cur?.reported }); }
    return focusCos([...m.values()], focus).sort((a, b) => Number(b.reported) - Number(a.reported) || (a.bucket ?? 9) - (b.bucket ?? 9));
  }, [d, refId, lc, focus]);
  if (!rows.length) return null;
  const shown = open ? rows : rows.slice(0, 8);
  return (
    <div data-read-skip className={cn("flex flex-wrap items-center gap-1.5 text-[12px]", className)}>
      <span className="inline-flex items-center gap-1 text-faint"><Building2 size={12} />Asked at</span>
      {shown.map((r) => (
        <Link key={r.co} href={companyHref(r.co)} title={r.reported ? "Reported in an interview" : r.bucket !== undefined ? `LeetCode company tag: ${BUCKETS[r.bucket]}` : ""}
          className="inline-flex items-center gap-1 rounded-full border border-line px-2 py-0.5 text-mute transition hover:border-accent/50 hover:text-text">
          {r.bucket !== undefined && <span className="h-1.5 w-1.5 rounded-full" style={{ background: BUCKET_COLOR[r.bucket] }} />}
          {companyName(r.co)}{r.reported && <Sparkles size={10} className="text-ok" />}
        </Link>
      ))}
      {rows.length > 8 && <button onClick={() => setOpen((o) => !o)} className="text-faint hover:text-text">{open ? "fewer" : `+${rows.length - 8} more`}</button>}
    </div>
  );
}

function Sources({ q }: { q: CoQ }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11.5px] text-faint">
      <span title={LABEL[q.label].why} className="rounded border px-1.5" style={{ color: LABEL[q.label].color, borderColor: `color-mix(in srgb, ${LABEL[q.label].color} 35%, transparent)` }}>{LABEL[q.label].text}</span>
      {q.level && <span>{q.level}</span>}{q.when && <span>· {q.when}</span>}
      {q.src.map((u) => <a key={u} href={u} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 hover:text-mute">{host(u)}<ExternalLink size={9} /></a>)}
    </span>
  );
}

function DesignRow({ q, progress }: { q: CoQ; progress: Record<string, { status?: string }> }) {
  const d = designById.get(q.ref);
  if (!d) return null;
  const done = progress[d.id]?.status === "done";
  return (
    <li className="flex gap-3 px-4 py-3">
      <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border", done ? "border-ok bg-ok text-ink" : "border-line")}>{done && <Check size={11} />}</span>
      <span className="min-w-0 flex-1 space-y-1">
        <Link href={`/design/${d.id}`} className="block text-[14px] font-medium leading-snug hover:text-accent">{d.title}{d.extra && <span className="ml-2 rounded border border-line px-1.5 text-[10.5px] font-normal text-faint">company question</span>}</Link>
        {q.as && <span className="block text-[12.5px] leading-snug text-mute">Asked as: “{q.as}”</span>}
        <Sources q={q} />
      </span>
    </li>
  );
}

function CodeReported({ list, d, progress }: { list: CoQ[]; d: LcData | null; progress: Record<string, { status?: string }> }) {
  return (
    <ul className="divide-y divide-line">
      {list.map((q, i) => {
        const p = problemOfRef(q.ref);
        const t = q.ref.startsWith("lc") ? lcTarget(d, +q.ref.slice(2)) : p ? { title: p.title, diff: p.diff, href: `/problem/${p.id}`, external: false, id: p.id } : null;
        if (!t) return null;
        const done = !!t.id && progress[t.id]?.status === "done";
        return (
          <li key={q.ref + i} className="flex gap-3 px-4 py-3">
            <span className={cn("mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full border", done ? "border-ok bg-ok text-ink" : "border-line")}>{done && <Check size={11} />}</span>
            <span className="min-w-0 flex-1 space-y-1">
              <Link href={t.href} target={t.external ? "_blank" : undefined} className="flex items-center gap-2 text-[14px] font-medium hover:text-accent">
                <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DIFF[t.diff].color }} />{q.ref.startsWith("lc") && <span className="num text-faint">{q.ref.slice(2)}.</span>}{t.title}{t.external && <ExternalLink size={11} className="text-faint" />}
              </Link>
              {q.as && <span className="block text-[12.5px] text-mute">Asked as: “{q.as}”</span>}
              <Sources q={q} />
            </span>
          </li>
        );
      })}
    </ul>
  );
}

function LcTable({ co, d, progress }: { co: string; d: LcData | null; progress: Record<string, { status?: string }> }) {
  const [bucket, setBucket] = useState<number>(2);
  const [diff, setDiff] = useState<"all" | "E" | "M" | "H">("all");
  const [n, setN] = useState(40);
  if (!d) return <div className="px-4 py-6 text-[13px] text-faint animate-pulse-soft">Loading LeetCode company tags…</div>;
  const rows = d.co[co] ?? [];
  if (!rows.length) return <p className="px-4 py-4 text-[13px] text-faint">No LeetCode company tags for this company in the dataset. Use the reported questions above and the general lists.</p>;
  const counts = [0, 1, 2, 3].map((b) => rows.filter((r) => r[1] <= b).length);
  const list = rows.filter((r) => r[1] <= bucket).map((r) => ({ r, t: lcTarget(d, r[0]) })).filter((x) => x.t && (diff === "all" || x.t.diff === diff));
  const inPortal = list.filter((x) => !x.t!.external).length;
  return (
    <div>
      <div className="flex flex-wrap items-center gap-2 border-b border-line px-4 py-3 text-[12.5px]">
        <span className="text-faint">Asked within</span>
        {BUCKETS.map((b, i) => <button key={b} onClick={() => { setBucket(i); setN(40); }} className={cn("rounded-full border px-2.5 py-0.5", bucket === i ? "border-accent/60 text-text" : "border-line text-mute hover:text-text")}>{i === 3 ? "Any time" : b.replace("Last ", "")} <span className="num text-faint">{counts[i]}</span></button>)}
        <span className="ml-auto flex gap-1">{(["all", "E", "M", "H"] as const).map((k) => <button key={k} onClick={() => setDiff(k)} className={cn("rounded-md border px-2 py-0.5", diff === k ? "border-accent/60 text-text" : "border-line text-mute")}>{k === "all" ? "All" : DIFF[k].label}</button>)}</span>
      </div>
      <p className="px-4 pt-3 text-[12px] text-faint">{list.length} problems, {inPortal} with a page here (the rest open on LeetCode). Sorted by how recently, then how often, they were tagged. Frequency is LeetCode&apos;s relative score for this company.</p>
      <ul className="grid gap-x-6 px-4 py-2 sm:grid-cols-2">
        {list.slice(0, n).map(({ r, t }) => {
          const done = !!t!.id && progress[t!.id]?.status === "done";
          return (
            <li key={r[0]} className="flex items-center gap-2 py-1 text-[13px]">
              <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DIFF[t!.diff].color }} />
              <Link href={t!.href} target={t!.external ? "_blank" : undefined} className={cn("min-w-0 flex-1 truncate hover:text-accent", done && "text-mute line-through")}><span className="num text-faint">{r[0]}.</span> {t!.title}{t!.external && <ExternalLink size={10} className="ml-1 inline text-faint" />}</Link>
              <span title={BUCKETS[r[1]]} className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: BUCKET_COLOR[r[1]] }} />
              <span className="num w-7 shrink-0 text-right text-[11px] text-faint" title="Frequency (relative)">{r[2]}</span>
            </li>
          );
        })}
      </ul>
      {list.length > n && <button onClick={() => setN((x) => x + 80)} className="flex w-full items-center justify-center gap-1 border-t border-line py-2.5 text-[12.5px] text-mute hover:text-text">Show more <ChevronDown size={13} /></button>}
      <p className="border-t border-line px-4 py-2.5 text-[11.5px] text-faint">Source: LeetCode company tags as collected by the open <a className="underline hover:text-mute" href="https://github.com/snehasishroy/leetcode-companywise-interview-questions" target="_blank" rel="noopener noreferrer">leetcode-companywise-interview-questions</a> dataset (snapshot {d.snapshot}). Tags show what people practising for the company reported on LeetCode; they are not the company&apos;s list.</p>
    </div>
  );
}

type Tab = "code" | "hld" | "lld" | "ai";
const TAB_NAME: Record<Tab, string> = { code: "Coding", hld: "System design", lld: "Low-level design", ai: "ML and AI" };

function OneCompany({ c }: { c: Company }) {
  const d = useLc();
  const progress = useStore((s) => s.progress);
  const b = CO_QS[c.id] ?? {};
  const tabs = (["code", "hld", "lld", "ai"] as Tab[]).filter((t) => t === "code" || (b[t]?.length ?? 0) > 0);
  const [tab, setTab] = useState<Tab>(tabs[0]);
  const count = (t: Tab) => (t === "code" ? (b.code?.length ?? 0) + (d?.co[c.id]?.length ?? 0) : b[t]!.length);
  return (
    <div className="space-y-3">
      <Tabs tabs={tabs.map((t) => ({ id: t, label: <>{TAB_NAME[t]} <span className="num text-faint">{count(t) || ""}</span></> }))} value={tab} onChange={setTab} />
      <div className="card overflow-hidden">
        {tab === "code" ? (
          <>
            {!!b.code?.length && <><div className="eyebrow px-4 pt-4">Reported in interviews</div><CodeReported list={b.code} d={d} progress={progress} /></>}
            <div className="eyebrow border-t border-line px-4 pt-4">LeetCode company tags</div>
            <LcTable co={c.id} d={d} progress={progress} />
          </>
        ) : (
          <ul className="divide-y divide-line">{b[tab]!.map((q, i) => <DesignRow key={q.ref + i} q={q} progress={progress} />)}</ul>
        )}
      </div>
    </div>
  );
}

/** The question bank on a company's questions page: one tab per company the page covers. */
export function CompanyBank({ page }: { page: string }) {
  const focus = useFocus();
  const cos = companiesOnPage(page).filter((c) => !focus || focus.has(c.id));
  const [cur, setCur] = useState(cos[0]?.id);
  const c = cos.find((x) => x.id === cur) ?? cos[0];
  if (!c) return null;
  return (
    <section data-read-skip className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div><div className="eyebrow">Question bank</div><h2 className="display text-xl font-semibold">What {cos.length > 1 ? "these companies" : c.name} ask{cos.length > 1 ? "" : "s"}</h2></div>
        <Pill className="border-line text-mute">Labels: <span className="text-ok">candidate report</span> · <span className="text-warn">prep-site list</span> · <span className="text-accent">company source</span></Pill>
      </div>
      {cos.length > 1 && <div className="flex flex-wrap gap-1.5">{cos.map((x) => <button key={x.id} onClick={() => setCur(x.id)} className={cn("rounded-full border px-3 py-1 text-[13px]", x.id === c.id ? "border-accent/60 bg-panel2 text-text" : "border-line text-mute hover:text-text")}>{x.name}</button>)}</div>}
      <OneCompany key={c.id} c={c} />
    </section>
  );
}
