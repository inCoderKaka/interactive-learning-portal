"use client";
// One entry point for every Career import source (req5 C3–C5): read the input, turn it into candidate facts, report
// how it was read. The caller then plans the merge (lib/career/merge.ts) and shows the review.

import type { Settings } from "@/lib/types";
import { aiReady } from "@/lib/ai";
import { runTask } from "@/lib/interview/tasks";
import { htmlToMarkdown, readFile } from "@/lib/notes/import/read";
import type { CareerConfig, ImportSource } from "../config";
import type { Candidate, FactSource } from "../types";
import { EXTRACT_SYSTEM, parseAiExtract, rulesExtract } from "./extract";
import { readGithub } from "./github";
import { readLinkedInZip } from "./linkedin";

export type ImportInput =
  | { kind: "resume" | "linkedin-pdf"; file: File }
  | { kind: "linkedin-zip"; file: File }
  | { kind: "paste"; text: string }
  | { kind: "portfolio"; url: string }
  | { kind: "github"; user: string };

export interface ImportRead { candidates: Candidate[]; source: FactSource; label: string; method: "rules" | "ai" | "structured"; notes: string[] }

const MAX_CHARS = 40_000;

/** Text → candidates: AI with the user's key when available, else the heading rules. */
export async function fromText(md: string, s: Settings, cfg: CareerConfig, signal?: AbortSignal): Promise<{ candidates: Candidate[]; method: "rules" | "ai"; notes: string[] }> {
  if (!md.trim()) throw new Error("No text found. If this is a scanned PDF, export it as Word or paste the text instead.");
  const notes: string[] = [];
  if (md.length > MAX_CHARS) notes.push(`Only the first ${MAX_CHARS.toLocaleString()} characters were read.`);
  const text = md.slice(0, MAX_CHARS);
  if (aiReady(s)) {
    try {
      const out = await runTask(s, "career.extract", EXTRACT_SYSTEM, [{ role: "user", content: `DOCUMENT:\n${text}` }], { signal });
      const candidates = parseAiExtract(out);
      if (candidates.length) return { candidates, method: "ai", notes };
      notes.push("The AI found nothing to read, so simple heading rules were used instead.");
    } catch (e) {
      if (signal?.aborted) throw e;
      notes.push(`The AI read failed (${e instanceof Error ? e.message : String(e)}), so simple heading rules were used instead.`);
    }
  } else if (cfg.noKeySplit === "wait") {
    throw new Error("Reading this needs an AI key. Add one in Settings → AI, or paste the parts you want by hand.");
  }
  const r = rulesExtract(text);
  return { candidates: r.candidates, method: "rules", notes: [...notes, ...r.notes] };
}

export async function readImport(input: ImportInput, s: Settings, cfg: CareerConfig, signal?: AbortSignal): Promise<ImportRead> {
  switch (input.kind) {
    case "resume":
    case "linkedin-pdf": {
      const f = await readFile(input.file);
      const r = await fromText(f.md, s, cfg, signal);
      return { ...r, source: input.kind, label: input.file.name, notes: [...(f.warning && f.kind === "pdf" && !f.md.trim() ? [f.warning] : []), ...r.notes] };
    }
    case "paste": {
      const r = await fromText(input.text, s, cfg, signal);
      return { ...r, source: "paste", label: `pasted text, ${new Date().toLocaleDateString()}` };
    }
    case "linkedin-zip": {
      const r = await readLinkedInZip(await input.file.arrayBuffer());
      return { candidates: r.candidates, source: "linkedin-zip", label: input.file.name, method: "structured", notes: [`Read ${r.files.length} profile file${r.files.length === 1 ? "" : "s"} from the export.`] };
    }
    case "portfolio": {
      const res = await fetch("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: input.url }), signal });
      const j = (await res.json().catch(() => ({}))) as { html?: string; finalUrl?: string; error?: string };
      if (!res.ok || !j.html) throw new Error(j.error ?? `The page could not be fetched (${res.status}).`);
      const md = htmlToMarkdown(j.html);
      const notes: string[] = [];
      if (md.length < 300) notes.push("The page returned very little text: it is probably built with JavaScript. Paste its text instead for a better read.");
      const r = await fromText(md || " ", s, cfg, signal).catch((e) => { if (md.length < 300) return { candidates: [], method: "rules" as const, notes: [] }; throw e; });
      const host = new URL(j.finalUrl ?? input.url).host;
      return { candidates: [{ section: "link", data: { label: "Portfolio", url: j.finalUrl ?? input.url } }, ...r.candidates], source: "portfolio", label: host, method: r.method, notes: [...notes, ...r.notes] };
    }
    case "github": {
      const r = await readGithub(input.user, cfg.github, signal);
      return { candidates: r.candidates, source: "github", label: `github.com/${r.user}`, method: "structured", notes: [`${r.kept} of ${r.repos} public repos kept (own repos${cfg.github.forks ? "" : ", no forks"}, by stars). Untick any you don't want as projects.`] };
    }
  }
}

export const SOURCE_UI: Record<ImportSource, { title: string; hint: string }> = {
  resume: { title: "Resume", hint: "PDF or Word" },
  "linkedin-zip": { title: "LinkedIn data", hint: "The export ZIP" },
  "linkedin-pdf": { title: "LinkedIn PDF", hint: "Profile → More → Save to PDF" },
  portfolio: { title: "Portfolio site", hint: "Its web address" },
  github: { title: "GitHub", hint: "Your username" },
  paste: { title: "Paste text", hint: "Any text about you" },
};
