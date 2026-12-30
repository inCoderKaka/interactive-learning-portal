// ATS check (req5 C11): "what an ATS sees" is the plain text pulled out of the compiled PDF, plus simple rule checks.
// A guide, not a promise: nobody can run every company's real applicant tracking system.
// The rules are pure (testable); text extraction uses pdf.js in the browser. Which rules run, and their thresholds, are
// the user's ATS settings (settings review #13; defaults in lib/career/config.ts).
import { whyNoPdf } from "../../file-errors.ts";
import { DEFAULT_ATS, type AtsRules } from "../config.ts";

export interface AtsCheck { id: string; ok: boolean; level: "good" | "warn" | "bad"; title: string; detail: string }

const EMAIL = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;
const PHONE = /(?:\+?\d[\d\s().-]{8,}\d)/;
const STANDARD = ["experience", "education", "skills", "projects"];

export function atsRules(text: string, pages: number, rules: AtsRules = DEFAULT_ATS): AtsCheck[] {
  const t = text.replace(/\s+/g, " ");
  const lower = t.toLowerCase();
  const out: AtsCheck[] = [];
  const add = (id: keyof AtsRules, ok: boolean, title: string, detail: string, soft = false) => { if (rules[id].on) out.push({ id, ok, level: ok ? "good" : soft ? "warn" : "bad", title, detail }); };
  const pageLimit = rules.pages.on ? rules.pages.max : 0;

  add("text", t.trim().length > 200, "Real text", t.trim().length > 200 ? "The PDF has a real text layer, so it can be read." : "Very little text could be read from the PDF.");
  add("email", EMAIL.test(t), "Email found", EMAIL.test(t) ? "An email address is readable." : "No email address could be read. Recruiters and ATSs look for it first.");
  add("phone", PHONE.test(t.replace(EMAIL, "")), "Phone found", "A phone number helps recruiters call you; some forms require it.", true);
  const found = STANDARD.filter((h) => new RegExp(`\\b${h}\\b`, "i").test(lower));
  add("headings", found.length >= 2, "Standard headings", found.length >= 2 ? `Found: ${found.join(", ")}.` : "Use standard section names (Experience, Education, Skills, Projects) so ATSs can find each part.", true);
  const lig = (t.match(/[ﬀ-ﬆ]/g) ?? []).length;
  add("ligatures", lig === 0, "No broken letters", lig === 0 ? "No joined letters (like ﬁ) that turn into junk in some ATSs." : `${lig} joined letter(s) like "ﬁ" found: some ATSs read them as one odd character.`, true);
  const junk = (t.match(/[-�]/g) ?? []).length;
  add("junk", junk === 0, "No unreadable symbols", junk === 0 ? "No icon-font or unknown characters in the text." : `${junk} unreadable symbol(s), usually icons. Keep icons out of important text.`, true);
  if (pageLimit > 0) add("pages", pages <= pageLimit, "Length", pages <= pageLimit ? `${pages} page${pages === 1 ? "" : "s"}.` : `${pages} pages: aim for ${pageLimit} page${pageLimit === 1 ? "" : "s"} unless you have 10+ years of experience.`, true);
  const bullets = text.split(/\n/).map((l) => l.trim()).filter((l) => /^[•–\-‣◦]\s/.test(l) || /^[•–]/.test(l));
  if (bullets.length >= 3) {
    const withNum = bullets.filter((b) => /\d/.test(b)).length;
    const share = Math.round((withNum / bullets.length) * 100);
    const want = rules.numbers.pct;
    add("numbers", share >= want, "Numbers in bullets", `${withNum} of ${bullets.length} bullets have a number (${share}%). Numbers (users, %, time saved) make impact concrete; aim for ${want}% or more.`, true);
  }
  const words = t.split(" ").filter(Boolean).length;
  const { min, max } = rules.words;
  add("words", words >= min && words <= max, "Amount of text", `${words} words (your range: ${min}–${max}). Most one-page engineering resumes land between 350 and 700.`, true);
  return out;
}

/** Text of a PDF, in reading order, one line per text line (pdf.js, in the browser). */
export async function pdfText(pdf: Uint8Array): Promise<{ text: string; pages: number }> {
  const pdfjs = await import("pdfjs-dist");
  if (!pdfjs.GlobalWorkerOptions.workerPort) pdfjs.GlobalWorkerOptions.workerPort = new Worker(new URL("pdfjs-dist/build/pdf.worker.min.mjs", import.meta.url), { type: "module" });
  const doc = await pdfjs.getDocument({ data: pdf.slice(), worker: pdfjs.PDFWorker.create({ port: pdfjs.GlobalWorkerOptions.workerPort }) }).promise.catch((e: unknown) => { throw whyNoPdf(e); });
  const lines: string[] = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const tc = await (await doc.getPage(p)).getTextContent();
    let y: number | null = null, cur = "";
    for (const it of tc.items as { str: string; transform: number[]; hasEOL?: boolean }[]) {
      if (!("str" in it)) continue;
      const iy = Math.round(it.transform[5]);
      if (y !== null && Math.abs(iy - y) > 2) { lines.push(cur.trim()); cur = ""; }
      cur += (cur && !cur.endsWith(" ") && !it.str.startsWith(" ") ? " " : "") + it.str;
      y = iy;
    }
    if (cur.trim()) lines.push(cur.trim());
    lines.push("");
  }
  return { text: lines.join("\n").replace(/\n{3,}/g, "\n\n").trim(), pages: doc.numPages };
}
