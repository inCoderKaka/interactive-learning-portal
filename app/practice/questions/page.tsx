"use client";
// Every question in one list. A question opens the same page wherever you come from: here, its lesson, a company or Today.
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Check, Mic, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { useItems } from "@/lib/hooks";
import { AREAS, problemById, topicById } from "@/content";
import { companiesOfRef, companyName, lcCompanies, refOfProblem, useLc } from "@/lib/companies";
import { COMPANY_LIST } from "@/content/companies/registry";
import { DIFF, PageHead, Pill, btnClass, cn } from "@/components/ui";

const sel = "field h-10 px-3 text-[14.5px]";
export default function Questions() {
  const items = useItems(), progress = useStore((s) => s.progress), blind = useStore((s) => s.settings.blind), lc = useLc(), [q, setQ] = useState(""), [area, setArea] = useState("all"), [topic, setTopic] = useState(""), [diff, setDiff] = useState(""), [status, setStatus] = useState(""), [co, setCo] = useState(""), [show, setShow] = useState(60);
  // a lesson, chapter or company opens the list already filtered
  useEffect(() => { const u = new URLSearchParams(location.search), t = topicById.get(u.get("topic") ?? ""); if (t) { setArea(t.area); setTopic(t.id); } if (u.get("company")) setCo(u.get("company")!); }, []);
  const all = useMemo(() => items.filter((i) => i.kind === "problem" || i.kind === "design").map((i) => { const p = problemById.get(i.id); return { i, p, cos: p?.lc && lc ? [...new Set([...companiesOfRef(`lc${p.lc}`), ...lcCompanies(lc, p.lc).filter((x) => x.bucket <= 2).map((x) => x.co)])] : companiesOfRef(p ? refOfProblem(p) : i.id), name: `${p?.lc ?? ""} ${i.title}`.toLowerCase() }; }), [items, lc]);
  const list = all.filter((x) => (area === "all" || x.i.area === area) && (!topic || x.i.topic === topic) && (!diff || x.p?.diff === diff) && (!status || (status === "done") === (progress[x.i.id]?.status === "done")) && (!co || x.cos.includes(co)) && (!q.trim() || x.name.includes(q.trim().toLowerCase())));
  const topics = [...new Set(all.filter((x) => area === "all" || x.i.area === area).map((x) => x.i.topic))];
  return (
    <div>
      <PageHead tall={40} title="Questions" sub={`${all.length} coding problems and design exercises. Each one leads to its lesson and to a mock interview on it.`} />
      <section className="card p-5 sm:p-6">
        <div className="mb-4 flex flex-wrap gap-2">
          <label className="field flex h-10 min-w-[220px] flex-1 items-center gap-2 px-3"><Search size={15} className="text-mute" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name or LeetCode number" aria-label="Find a question" className="w-full bg-transparent outline-none placeholder:text-faint" /></label>
          <select aria-label="Area" value={area} onChange={(e) => { setArea(e.target.value); setTopic(""); }} className={sel}><option value="all">Every area</option>{AREAS.filter((a) => all.some((x) => x.i.area === a.id)).map((a) => <option key={a.id} value={a.id}>{a.short}</option>)}</select>
          {(!blind || topic) && <select aria-label="Topic" value={topic} onChange={(e) => setTopic(e.target.value)} className={cn(sel, "max-w-[220px]")}><option value="">Every topic</option>{topics.map((t) => <option key={t} value={t}>{topicById.get(t)?.title}</option>)}</select>}
          <select aria-label="Difficulty" value={diff} onChange={(e) => setDiff(e.target.value)} className={sel}><option value="">Any difficulty</option><option value="E">Easy</option><option value="M">Medium</option><option value="H">Hard</option></select>
          <select aria-label="Company" value={co} onChange={(e) => setCo(e.target.value)} className={sel}><option value="">Any company</option>{COMPANY_LIST.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)} className={sel}><option value="">Solved or not</option><option value="open">Not solved</option><option value="done">Solved</option></select>
        </div>
        <p className="num mb-1 text-[14px] text-mute">{list.length} question{list.length === 1 ? "" : "s"}</p>
        <ul>{list.slice(0, show).map(({ i, p, cos }) => { const d = progress[i.id]?.status === "done"; return (
          <li key={i.id} className="flex items-center gap-3 border-t border-line py-2.5">
            <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full border", d ? "border-transparent bg-ok text-ink" : "border-line2")}>{d && <Check size={14} />}</span>
            <Link href={i.href} className="group min-w-0 flex-1"><span className="block truncate text-[15.5px] font-semibold group-hover:text-accent">{p?.lc && <span className="num mr-1.5 font-normal text-faint">{p.lc}</span>}{i.title}</span><span className="block truncate text-[13.5px] text-mute">{blind && progress[i.id]?.status !== "done" ? "Topic hidden in blind mode" : topicById.get(i.topic)?.title}{cos.length > 0 && `, asked at ${cos.slice(0, 3).map(companyName).join(", ")}${cos.length > 3 ? ` and ${cos.length - 3} more` : ""}`}</span></Link>
            {p ? <Pill color={DIFF[p.diff].color}>{DIFF[p.diff].label}</Pill> : <Pill className="border-line text-mute">Design</Pill>}
            <Link href={p ? `/mock?kind=coding&q=${i.id}&from=${encodeURIComponent("/practice/questions")}` : `/design/${i.id}`} title={p ? "Mock interview on this question" : "Open, then start a mock"} aria-label={`Mock interview: ${i.title}`} className="icon-b hidden sm:grid"><Mic size={17} /></Link>
          </li>); })}</ul>
        {!list.length && <p className="py-8 text-center text-mute">Nothing matches these filters. <button className="text-accent hover:underline" onClick={() => { setQ(""); setArea("all"); setTopic(""); setDiff(""); setStatus(""); setCo(""); }}>Clear them</button></p>}
        {list.length > show && <button onClick={() => setShow((s) => s + 100)} className={btnClass("soft", "md", "mt-4")}>Show 100 more</button>}
      </section>
    </div>
  );
}
