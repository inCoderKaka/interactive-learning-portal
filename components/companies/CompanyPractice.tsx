"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, Check, ChevronDown } from "lucide-react";
import { useStore } from "@/lib/store";
import { companyDesignsOn, companyName, companiesOfRef, lcCompanies, useLc } from "@/lib/companies";
import { BUCKET_COLOR } from "@/lib/companies";
import { focusCos, useFocus } from "@/lib/focus";
import { DIFF, cn } from "@/components/ui";
import type { Problem } from "@/lib/types";

/**
 * A topic page's company practice, collapsed by default (session 11): the page's problems that companies ask (from
 * LeetCode company tags and interview reports), company-reported coding problems homed here, and the design questions
 * companies ask whose practice home is this page (including the extra company questions, which have no tree node).
 */
export function CompanyPractice({ page, problems }: { page: string; problems: Problem[] }) {
  const [open, setOpen] = useState(false);
  const d = useLc();
  const progress = useStore((s) => s.progress);
  const focus = useFocus();
  // company focus: only companies in focus are listed; a question none of them asks moves to ordinary practice
  const designs = useMemo(() => companyDesignsOn(page).filter((x) => !focus || focusCos(companiesOfRef(x.id), focus).length), [page, focus]);
  const coded = useMemo(() => {
    if (!d) return problems.filter((p) => p.company).map((p) => ({ p, cos: focusCos(companiesOfRef(p.lc ? `lc${p.lc}` : p.id).map((co) => ({ co, bucket: -1 })), focus) })).filter((x) => x.cos.length);
    return problems.map((p) => {
      const rep = companiesOfRef(p.lc ? `lc${p.lc}` : p.id).map((co) => ({ co, bucket: -1 }));
      const tag = p.lc ? lcCompanies(d, p.lc).filter((x) => x.bucket <= 2).map((x) => ({ co: x.co, bucket: x.bucket })) : [];
      const seen = new Set(rep.map((r) => r.co));
      return { p, cos: focusCos([...rep, ...tag.filter((t) => !seen.has(t.co))], focus) };
    }).filter((x) => x.cos.length).sort((a, b) => b.cos.length - a.cos.length);
  }, [d, problems, focus]);
  if (!designs.length && !coded.length && d) return null;
  const n = designs.length + coded.length;
  return (
    <section data-read-skip className="card overflow-hidden">
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex w-full items-center gap-3 px-5 py-3.5 text-left transition hover:bg-white/[0.025]">
        <Building2 size={16} className="text-accent" />
        <span className="flex-1"><span className="block text-[14.5px] font-semibold">Company questions</span><span className="block text-[12.5px] text-mute">{d ? `${n} question${n === 1 ? "" : "s"} from this page that companies ask, with where and how recently` : "Loading company tags…"}</span></span>
        <ChevronDown size={16} className={cn("text-faint transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="space-y-4 border-t border-line px-5 py-4">
          {designs.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Design questions</div>
              <ul className="space-y-1.5">
                {designs.map((x) => {
                  const done = progress[x.id]?.status === "done";
                  const cos = focusCos(companiesOfRef(x.id), focus);
                  return (
                    <li key={x.id} className="flex flex-wrap items-center gap-2 text-[13.5px]">
                      <span className={cn("grid h-4 w-4 shrink-0 place-items-center rounded-full border", done ? "border-ok bg-ok text-ink" : "border-line")}>{done && <Check size={9} />}</span>
                      <Link href={`/design/${x.id}`} className={cn("font-medium hover:text-accent", done && "text-mute")}>{x.title}</Link>
                      {x.extra && <span className="rounded border border-line px-1.5 text-[10.5px] text-faint">company question</span>}
                      <span className="text-[12px] text-faint">{cos.slice(0, 6).map(companyName).join(", ")}{cos.length > 6 ? ` +${cos.length - 6}` : ""}</span>
                    </li>
                  );
                })}
              </ul>
            </div>
          )}
          {coded.length > 0 && (
            <div>
              <div className="eyebrow mb-2">Coding problems <span className="normal-case tracking-normal text-faint">· dots: <span style={{ color: BUCKET_COLOR[0] }}>30 days</span>, <span style={{ color: BUCKET_COLOR[1] }}>3 months</span>, <span style={{ color: BUCKET_COLOR[2] }}>6 months</span></span></div>
              <ul className="space-y-1.5">
                {coded.map(({ p, cos }) => {
                  const done = progress[p.id]?.status === "done";
                  return (
                    <li key={p.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px]">
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: DIFF[p.diff].color }} />
                      <Link href={`/problem/${p.id}`} className={cn("font-medium hover:text-accent", done && "text-mute line-through")}>{p.lc && <span className="num text-faint">{p.lc}. </span>}{p.title}</Link>
                      <span className="flex flex-wrap items-center gap-1 text-[11.5px] text-faint">
                        {cos.slice(0, 7).map((c) => <span key={c.co} className="inline-flex items-center gap-1">{c.bucket >= 0 ? <span className="h-1.5 w-1.5 rounded-full" style={{ background: BUCKET_COLOR[c.bucket] }} /> : <span className="text-ok">★</span>}{companyName(c.co)}</span>)}
                        {cos.length > 7 && <span>+{cos.length - 7}</span>}
                      </span>
                    </li>
                  );
                })}
              </ul>
              <p className="mt-2 text-[11.5px] text-faint">★ reported in an interview; dots are LeetCode company tags. Open a company&apos;s page in Interview Craft for its full list.</p>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
