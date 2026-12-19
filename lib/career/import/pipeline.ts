// Reading a document into candidate facts (req5 C3–C5; large portfolio documents): the AI reads it in parts along its
// headings, a part whose answer was cut off is halved and read again, then a coverage check makes sure every line of
// the document is in the result: missed lines go back to the AI, and whatever is still missing is kept as Other details.
// Pure module (the AI call is passed in) so `node --test` can run the whole flow with a fake model.

import type { CareerConfig } from "../config.ts";
import type { Candidate } from "../types.ts";
import { foldCandidates } from "../merge.ts";
import { chunkDoc, contextAt, splitChunk, type Chunk } from "./chunk.ts";
import { contentUnits, keepUnplaced, plain, uncovered, type Unit } from "./coverage.ts";
import { restoreStructure } from "./structure.ts";
import { extractSystem, parseAiExtract, partMessage, recoverMessage, rulesExtract } from "./extract.ts";

/** One AI call: system prompt and user message in, the reply text out. */
export type Ask = (system: string, user: string) => Promise<string>;
export interface ReadOpts { signal?: AbortSignal; onProgress?: OnProgress; lanes?: number }
export interface DocRead { candidates: Candidate[]; method: "rules" | "ai"; notes: string[]; coverage?: ImportCoverage }

export interface ImportCoverage { pieces: number; recovered: number; kept: number; checked: boolean }
export interface ReadProgress { stage: "reading" | "checking" | "recovering"; done: number; total: number }
export type OnProgress = (p: ReadProgress) => void;

const MAX_CHARS = 400_000;
const MAX_PARTS = 60;

/** Run `f` over items, `n` at a time, keeping the input order in the result. */
async function pool<T, R>(items: T[], n: number, f: (x: T, i: number) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(n, items.length) }, async () => { while (next < items.length) { const i = next++; out[i] = await f(items[i], i); } }));
  return out;
}

/** AI read of a whole document, part by part. A part whose answer does not parse (cut off) is halved and read again. */
async function aiRead(text: string, cfg: CareerConfig, ask: Ask, notes: string[], o: ReadOpts): Promise<Candidate[]> {
  const { signal, onProgress } = o;
  const system = extractSystem(cfg.importNotes);
  const chunks = chunkDoc(text, cfg.importPartChars).slice(0, MAX_PARTS);
  const total = chunks.length;
  const failed = new Set<number>();
  let done = 0;
  onProgress?.({ stage: "reading", done, total });
  const readPart = async (c: Chunk, i: number, depth = 0): Promise<Candidate[]> => {
    try {
      const out = await ask(system, partMessage(c.text, c.context, i + 1, total));
      return parseAiExtract(out);
    } catch (e) {
      if (signal?.aborted) throw e;
      if (depth < 2 && c.text.length > 1200) {
        const halves = splitChunk(c);
        if (halves.length > 1) return (await Promise.all(halves.map((h) => readPart(h, i, depth + 1)))).flat();
      }
      failed.add(i + 1);
      return [];
    }
  };
  const parts = await pool(chunks, o.lanes ?? 3, async (c, i) => { const r = await readPart(c, i); onProgress?.({ stage: "reading", done: ++done, total }); return r; });
  const all = parts.flat();
  if (!all.length) throw new Error(failed.size ? "The AI could not read any part of it" : "The AI found nothing to read");
  if (total > 1) notes.push(`Read in ${total} parts, so a long document fits.`);
  if (failed.size) notes.push(`${failed.size > 1 ? "Parts" : "Part"} ${[...failed].sort((a, b) => a - b).join(", ")} could not be fully read by the AI; the coverage check below picks up any lines that were lost.`);
  return all;
}

/** Send lines the first read left out back to the AI, grouped under the headings they sat under. */
async function aiRecover(missing: Unit[], lines: string[], cfg: CareerConfig, ask: Ask, signal?: AbortSignal): Promise<Candidate[]> {
  const groups = new Map<string, { context: string[]; lines: { text: string; from?: string }[] }>();
  const byLine = new Map<number, Unit[]>();
  for (const u of missing) byLine.set(u.line, [...(byLine.get(u.line) ?? []), u]);
  for (const us of byLine.values()) {
    const u = us[0], text = us.map((x) => x.text).join(" · "), src = plain(lines[u.line - 1] ?? "");
    const ctx = contextAt(lines, u.line - 1);
    const k = ctx.join("\n");
    if (!groups.has(k)) groups.set(k, { context: ctx, lines: [] });
    groups.get(k)!.lines.push({ text, from: src.length > text.length + 8 ? src.slice(0, 600) : undefined });
  }
  const batches: { context: string[]; lines: { text: string; from?: string }[] }[][] = [[]];
  let size = 0;
  for (const g of groups.values()) {
    const n = g.lines.reduce((a, l) => a + l.text.length + (l.from?.length ?? 0), 0) + g.context.join("").length;
    if (size + n > cfg.importPartChars && batches[batches.length - 1].length) { batches.push([]); size = 0; }
    batches[batches.length - 1].push(g); size += n;
  }
  const system = extractSystem(cfg.importNotes);
  const out = await pool(batches, 2, async (b) => {
    try { return parseAiExtract(await ask(system, recoverMessage(b))); }
    catch (e) { if (signal?.aborted) throw e; return []; }
  });
  return out.flat();
}

/** Text → candidates. With `ask` (an AI), the document is read in parts and then checked line by line; without it, the
 *  heading rules do a rough split (and the check still keeps what they missed). */
export async function readDocument(md: string, cfg: CareerConfig, ask: Ask | null, o: ReadOpts = {}): Promise<DocRead> {
  const { signal, onProgress } = o;
  if (!md.trim()) throw new Error("No text found. If this is a scanned PDF, export it as Word or paste the text instead.");
  const notes: string[] = [];
  if (md.length > MAX_CHARS) notes.push(`Only the first ${MAX_CHARS.toLocaleString()} characters were read.`);
  const text = restoreStructure(md.slice(0, MAX_CHARS));
  let candidates: Candidate[] | null = null;
  let method: "rules" | "ai" = "rules";
  if (ask) {
    try { candidates = await aiRead(text, cfg, ask, notes, o); method = "ai"; }
    catch (e) {
      if (signal?.aborted) throw e;
      notes.push(`${e instanceof Error ? e.message : String(e)}, so simple heading rules were used instead.`);
    }
  } else if (cfg.noKeySplit === "wait") {
    throw new Error("Reading this needs an AI key. Add one in Settings → AI, or paste the parts you want by hand.");
  }
  if (!candidates) { const r = rulesExtract(text); candidates = r.candidates; notes.push(...r.notes); }
  if (cfg.importCheck === "off") return { candidates, method, notes };

  // coverage: every piece of the document must be in what was found
  onProgress?.({ stage: "checking", done: 0, total: 1 });
  const units = contentUnits(text);
  let missing = uncovered(units, foldCandidates(candidates, cfg.duplicateMatch));
  let recovered = 0;
  if (method === "ai" && cfg.importCheck === "recover") {
    const lines = text.replace(/\r\n?/g, "\n").split("\n");
    for (let pass = 0; pass < 2 && missing.length; pass++) {
      onProgress?.({ stage: "recovering", done: pass, total: 2 });
      const more = await aiRecover(missing, lines, cfg, ask!, signal);
      if (!more.length) break;
      candidates = [...candidates, ...more];
      const still = uncovered(missing, foldCandidates(candidates, cfg.duplicateMatch));
      recovered += missing.length - still.length;
      missing = still;
    }
  }
  const kept = keepUnplaced(missing);
  candidates = [...candidates, ...kept];
  const coverage: ImportCoverage = { pieces: units.length, recovered, kept: missing.length, checked: true };
  notes.push(missing.length
    ? `Coverage check: ${units.length - missing.length} of ${units.length} pieces of the document were placed${recovered ? ` (${recovered} on a second read)` : ""}. ${missing.length === 1 ? "The other one is" : `The other ${missing.length} are`} kept word for word under Other details: move or untick ${missing.length === 1 ? "it" : "them"}.`
    : `Coverage check: all ${units.length} pieces of the document were placed${recovered ? ` (${recovered} on a second read)` : ""}.`);
  return { candidates, method, notes, coverage };
}

