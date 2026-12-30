"use client";
// What you could send for one job, and nothing else: the resume that fits it best, your base resume, the best portfolio and
// the base portfolio. A base that is also the best is shown once.
import { useMemo } from "react";
import { portfolioText, type PortfolioContent } from "@/lib/portfolio/model";
import { portfoliosOf } from "@/lib/portfolio/store";
import { docText, resumeLabel, resumesOf, useDocs } from "@/lib/career/docs";
import { jobKeywords } from "@/lib/career/keywords/job";
import { rankResumes } from "@/lib/career/apply/rank";
import type { Job } from "@/lib/career/apply/store";
import { useCareerConfig } from "@/lib/career/useConfig";

export interface Option { id: string; kind: "resume" | "portfolio"; label: string; text: string; /** undefined when the posting names no keywords */ pct?: number; missing: string[]; has: string[]; best: boolean; base: boolean; made: boolean; upload: boolean; href: (kw?: string) => string }
export function useOptions(j: Job | undefined): { resumes: Option[]; portfolios: Option[]; all: Option[]; /** every resume there is, for sending another one */ every: Option[] } {
  const docs = useDocs((s) => s.rows), { keywordMethod } = useCareerConfig();
  return useMemo(() => {
    const none = { resumes: [], portfolios: [], all: [], every: [] }; if (!j) return none;
    const kws = jobKeywords(j, keywordMethod), rs = resumesOf(docs), ps = portfoliosOf(docs);
    const rank = (l: { id: string; title: string; text: string; made: boolean; base: boolean; upload: boolean }[], kind: Option["kind"]): Option[] => {
      const by = new Map(rankResumes(l, kws).map((r) => [r.id, r]));
      // one made for this job was made to fit it, so it leads; then the best match; between equals, the base
      return l.map((d): Option => { const r = by.get(d.id)!, gone = new Set(r.missing); return { id: d.id, kind, label: d.title, text: d.text, pct: kws.length ? r.pct : undefined, missing: r.missing, has: kws.filter((k) => !gone.has(k.term)).map((k) => k.term), best: false, base: d.base, made: d.made, upload: d.upload, href: (kw) => (kind === "resume" ? `/career/jobs/${j.id}/resume/${d.id}${kw ? `?kw=${encodeURIComponent(kw)}` : ""}` : `/career/portfolio/${d.id}?job=${j.id}`) }; })
        .sort((a, b) => Number(b.made) - Number(a.made) || (b.pct ?? 0) - (a.pct ?? 0) || Number(b.base) - Number(a.base)).map((o, i) => ({ ...o, best: i === 0 }));
    };
    const every = rank(rs.map((d) => ({ id: d.id, title: resumeLabel(d, rs), text: docText(d), made: d.jobId === j.id, base: d.role === "base", upload: !!d.upload })), "resume");
    const sites = rank(ps.map((d) => ({ id: d.id, title: d.title, text: portfolioText(d.draft as PortfolioContent), made: d.jobId === j.id, base: d.role === "base", upload: false })), "portfolio");
    const two = (l: Option[]) => l.filter((o, i) => i === 0 || o === l.find((x) => x.base)), resumes = two(every), portfolios = two(sites);
    return { resumes, portfolios, all: [...resumes, ...portfolios], every };
  }, [j, docs, keywordMethod]);
}
