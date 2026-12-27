"use client";
// Shared pieces of logging a job (req8 feature 2): read a job link through the server's page fetcher, pick the resume
// that fits best, and freeze the exact version sent, so quick add, the extension and the job page log the same way.

import { answer, reach } from "@/lib/net";
import { careerConfig } from "../config";
import { docText, latestVersion, resumeLabel, resumesOf, setVersion, snapshot, useDocs, useVersions } from "../docs";
import { jobKeywords, emptyKw } from "../keywords/job";
import { rankResumes } from "./rank";
import { fromUrl, parsePosting, type Posting } from "./posting";

/** Fetch a job page and read it. Pages built only with JavaScript give little: the result says so with source "none". */
export async function readJobLink(link: string): Promise<Posting & { finalUrl: string; error?: string }> {
  try {
    const res = await reach("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) });
    const j = await answer<{ html?: string; finalUrl?: string; error?: string }>(res);
    if (!res.ok || !j.html) throw new Error(j.error ?? "Could not open the page.");
    return { ...parsePosting(j.html, j.finalUrl ?? link), finalUrl: j.finalUrl ?? link };
  } catch (e) {
    return { company: fromUrl(link).company ?? "", role: "", location: "", jd: "", source: "none", finalUrl: link, error: e instanceof Error ? e.message : String(e) };
  }
}

/** The resume with the best keyword coverage for a description (the first resume when there is none). */
export function bestResume(jd: string | undefined): { id: string; title: string; pct: number; missing: string[] } | undefined {
  const rows = useDocs.getState().rows, resumes = resumesOf(rows);
  if (!resumes.length) return undefined;
  const kws = jobKeywords({ jd, kw: emptyKw() }, careerConfig().keywordMethod);
  if (!kws.length) return { id: resumes[0].id, title: resumeLabel(resumes[0], resumes), pct: 0, missing: [] };
  return rankResumes(resumes.map((d) => ({ id: d.id, title: resumeLabel(d, resumes), text: docText(d) })), kws)[0];
}

/** Record the exact version of a resume you sent (frozen when the setting says so). */
export function freezeSent(docId: string | undefined, to: string): { versionId?: string; versionN?: number } {
  const d = docId ? useDocs.getState().rows[docId] : undefined;
  if (!d) return {};
  let v = latestVersion(useVersions.getState().rows, d.id);
  if (!v || d.draftAt > (d.versionedAt ?? 0)) v = snapshot(d, "manual", `Sent to ${to}`) ?? v;
  if (v && careerConfig().freezeOnLog === "auto") setVersion(v, { frozen: { at: Date.now(), note: to } });
  return { versionId: v?.id, versionN: v?.n };
}
