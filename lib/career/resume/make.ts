"use client";
// Every resume Ascent makes goes through here, whoever asks for it: choose, fit the page, sharpen the words if there is an
// AI, then hold it against the scorecard. So a resume made from a job, from the resume page or by AI follows the same rules.
import type { PDFDocumentProxy } from "pdfjs-dist";
import type { Settings } from "@/lib/types";
import { runTask } from "@/lib/interview/tasks";
import { yearsOfExperience } from "../apply/rank";
import { careerConfig } from "../config";
import { factEvidence } from "../keywords/evidence";
import type { Keyword } from "../keywords/extract";
import type { Fact } from "../types";
import { anchors, fieldsOf, filled } from "./anchor";
import { atsRules } from "./ats";
import { fit, polish, type FitOpts } from "./fit";
import type { ResumeContent, TemplateId } from "./model";
import { openPdf, readPrinted, type Printed } from "./read";
import { compileContent } from "./render";
import { pageLimit, scorecard, type Aim, type Look, type Score } from "./scorecard";
import { pick } from "./select";
import { linesOf, readWords, takeWords, wordsUser, WORDS_SYSTEM, type WordsAsk } from "./words";

export interface Checked { pdf: Uint8Array; doc: PDFDocumentProxy; printed: Printed; look: Look; score: Score }
export const activeFacts = (rows: Record<string, Fact>) => Object.values(rows).filter((f) => f.status === "active").sort((a, b) => a.created - b.created);
export function aimFor(facts: Fact[]): Aim { const years = yearsOfExperience(facts), p = careerConfig().ats.pages; return { years, limit: pageLimit(p.on ? p.max : 1, years) }; }

/** print it and read it back. Throws with the reason when the design can't be printed */
export async function check(c: ResumeContent, aim: Aim, o: { preview?: boolean } = {}): Promise<Checked> {
  const r = await compileContent(c, o); if (!r.pdf) throw new Error(r.diagnostics.filter((d) => /error/i.test(d.severity)).slice(0, 3).map((d) => (c.templateSource && d.range ? `${d.range}: ${d.message}` : d.message)).join("\n") || "The resume could not be built.");
  const doc = await openPdf(r.pdf), printed = await readPrinted(doc);
  const look: Look = { pages: printed.pages.length, filled: filled(printed.runs, printed.pages), anchors: anchors(printed.runs, fieldsOf(c)), ats: atsRules(printed.text, printed.pages.length, careerConfig().ats), ...(c.fonts?.length ? { fonts: new Set(c.fonts.map((f) => f.family)).size } : {}) };
  return { pdf: r.pdf, doc, printed, look, score: scorecard(c, look, aim) };
}
/** the same, for the many quick prints while fitting: nothing is kept open */
const glance = (aim: Aim) => async (c: ResumeContent) => { const x = await check(c, aim); void x.doc.loadingTask.destroy(); return x.look; };

export const factLines = (facts: Fact[]) => facts.filter((f) => ["experience", "project", "achievement", "skill"].includes(f.section)).map((f) => { const d = f.data as unknown as Record<string, unknown>; return [[d.role, d.org].filter(Boolean).join(", ") || d.name || d.text, d.description, ...((d.bullets as string[]) ?? []), ...((d.tech as string[])?.length ? [`Tech: ${(d.tech as string[]).join(", ")}`] : [])].filter(Boolean).join(" | "); });
export function wordsAsk(c: ResumeContent, facts: Fact[], kws: Keyword[], job: string): WordsAsk {
  const on = new Set(c.sections.filter((s) => !s.hidden).flatMap((s) => s.items.map((i) => i.factId))), cfg = careerConfig();
  return { lines: linesOf(c), facts: factLines(facts.filter((f) => on.has(f.id) && f.section !== "skill")), keywords: kws.filter((k) => factEvidence(facts, k, cfg).length > 0).map((k) => k.term), job };
}
/** your own key */
export const withKey = (s: Settings) => (a: WordsAsk, signal?: AbortSignal) => runTask(s, "career.tailor", WORDS_SYSTEM, [{ role: "user", content: wordsUser(a) }], { signal });

export type Step = "choose" | "fit" | "words" | "check";
export interface MakeOpts { facts: Fact[]; kws?: Keyword[]; job?: string; must?: string[]; only?: string[]; /** the exact page, when the person picked it all */ from?: ResumeContent; look?: { template?: TemplateId; page?: "a4" | "letter"; dateStyle?: ResumeContent["style"]["dateStyle"] }; ai?: (a: WordsAsk, signal?: AbortSignal) => Promise<string>; step?: (s: Step) => void; signal?: AbortSignal }
export interface Made { content: ResumeContent; score: Score; look: Look; /** lines the AI improved */ sharpened: number; /** the AI was asked and couldn't help: why */ aiFailed?: string }
const stop = (s?: AbortSignal) => { if (s?.aborted) throw new DOMException("Stopped", "AbortError"); };

export async function makeResume(o: MakeOpts): Promise<Made> {
  const aim = aimFor(o.facts), kws = o.kws ?? [], print = glance(aim), score = (c: ResumeContent, l: Look) => scorecard(c, l, aim);
  const fo: FitOpts = { ...aim, facts: o.facts, kws, must: o.must, fill: !o.only && !o.from };
  o.step?.("choose"); const first = o.from ?? pick(o.facts, { ...aim, kws, must: o.must, only: o.only }, o.look);
  o.step?.("fit"); let c = (await fit(first, print, fo)).content, sharpened = 0, aiFailed: string | undefined; stop(o.signal);
  if (o.ai) {
    o.step?.("words");
    try { const lines = readWords(await o.ai(wordsAsk(c, o.facts, kws, o.job ?? ""), o.signal)), t = takeWords(c, lines, factLines(o.facts).join("\n"), kws); c = t.content; sharpened = t.changed; if (sharpened) c = (await fit(c, print, { ...fo, fill: false })).content; }
    catch (e) { stop(o.signal); aiFailed = e instanceof Error ? e.message : String(e); }
  }
  stop(o.signal); o.step?.("check");
  const r = o.from ? { content: c, look: await print(c) } : await polish(c, print, score, fo);
  return { content: r.content, look: r.look, score: score(r.content, r.look), sharpened, aiFailed };
}
/** back onto its page after something was added: the weakest other thing gives way */
export async function refit(c: ResumeContent, facts: Fact[], kws: Keyword[], o: { must?: string[]; held?: string[]; fill?: boolean } = {}) { const aim = aimFor(facts); return (await fit(c, glance(aim), { ...aim, facts, kws, fill: false, ...o })).content; }
export async function tidyLines(c: ResumeContent, facts: Fact[], kws: Keyword[]) { const aim = aimFor(facts); return (await polish(c, glance(aim), (x, l) => scorecard(x, l, aim), { ...aim, facts, kws })).content; }
