/**
 * Generates content/deep/meta.json: the small, always-loaded part of every subtopic body (which file holds it,
 * blurb, featured problems, prerequisites, visuals). Run after editing content/deep: npm run deep:meta
 * The audit fails if meta.json is stale.
 */
import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { PAGE_ORDER } from "../content";
import { DEEP_FILES } from "../content/deep/files";
import { GLOSSARY } from "../content/glossary";

export async function buildMeta() {
  const meta: Record<string, { file: string; blurb: string; problems?: number[]; prereq?: string[]; widgets?: string[] }> = {};
  for (const [file, load] of Object.entries(DEEP_FILES)) {
    const bodies = await load();
    for (const [id, d] of Object.entries(bodies)) meta[id] = { file, blurb: d.blurb, problems: d.problems, prereq: d.prereq, widgets: d.widgets };
  }
  return meta;
}

/**
 * content/games/term-pages.json (req4): each glossary term → the first page, in course order, whose lesson uses it.
 * Term match in "covered" mode asks only terms whose first page you have covered. Words are compared after
 * lower-casing and turning punctuation into spaces, so "B+ tree" matches "B+-tree" and "b tree".
 */
export async function buildTermPages() {
  const norm = (x: string) => ` ${x.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim()} `;
  const bodies: Record<string, string> = {};
  for (const load of Object.values(DEEP_FILES)) for (const [id, d] of Object.entries(await load())) bodies[id] = d.lesson;
  const pages = PAGE_ORDER.map((t) => [t.id, norm(`${t.lesson ?? ""} ${bodies[t.id] ?? ""}`)] as const);
  const out: Record<string, string> = {};
  for (const g of GLOSSARY) {
    const forms = [g.t, ...(g.alt ?? [])].map(norm).filter((f) => f.trim().length > 1);
    const hit = pages.find(([, txt]) => forms.some((f) => txt.includes(f)));
    if (hit) out[g.t] = hit[0];
  }
  return out;
}

/**
 * content/games/bank-counts.json (req4 #20): how many play-bank questions each chapter has (lib/bank.ts loadBank),
 * so the arcade's mastery map can show totals without loading every page body.
 */
export async function buildBankCounts() {
  const { loadBank } = await import("../lib/bank");
  const { TOPICS } = await import("../content");
  const out: Record<string, number> = {};
  for (const t of TOPICS) out[t.id] = (await loadBank(t.id)).length;
  return out;
}

if (process.argv[2]?.endsWith("deep-meta.ts")) {
  buildMeta().then((m) => {
    writeFileSync(resolve(import.meta.dirname ?? __dirname, "../content/deep/meta.json"), JSON.stringify(m) + "\n");
    console.log(`meta.json: ${Object.keys(m).length} pages`);
  }).then(buildTermPages).then((m) => {
    writeFileSync(resolve(import.meta.dirname ?? __dirname, "../content/games/term-pages.json"), JSON.stringify(m) + "\n");
    console.log(`term-pages.json: ${Object.keys(m).length} terms`);
  }).then(buildBankCounts).then((m) => {
    writeFileSync(resolve(import.meta.dirname ?? __dirname, "../content/games/bank-counts.json"), JSON.stringify(m) + "\n");
    console.log(`bank-counts.json: ${Object.values(m).reduce((a, b) => a + b, 0)} questions in ${Object.keys(m).length} chapters`);
  });
}
