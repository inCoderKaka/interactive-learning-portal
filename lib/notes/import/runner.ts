"use client";
// Import runs: start, pause, resume and approve the graph from anywhere in the app. A run lives in a
// module-level runner (not a component), so it keeps going while the learner browses, and every
// checkpoint is written to IndexedDB, so a closed tab resumes where it stopped.

import { create } from "zustand";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { llmCostUsd } from "@/lib/interview/core/usage";
import { TOPICS, topicById } from "@/content";
import { idbClear, idbAll, idbDel, idbPut } from "../idb";
import { syncNotes, useNotes } from "../store";
import { dataUriToBlob, putMedia } from "../media";
import { uid, type NoteBlock, type NoteColor, type PortalNote } from "../types";
import type { Checkpoint } from "./graph";
import type { ParsedDoc } from "./doc";
import { makeLlm, stepTarget, type CallRecord } from "./llm";
import { recut, buildImportGraph, draftHash, estimate, initialState, renderDraft, type AiStep, type Estimate, type ImportConfig, type ImportEnv, type ImportState } from "./pipeline";
import { fnv } from "./text";
import { shapesOf, type Rules } from "./sort";
import { changesOf, redoOf, undoOf, type ImportLog } from "./apply";
import { CHAPTERS, KNOWN_MISTAKES, LESSONS, PAGES, find, pageOf } from "./places";
import { saveCloud } from "@/lib/cloud-retry";
import { supabase } from "@/lib/supabase";
import { allRows } from "@/lib/rows";
import { addDays, daysBetween, todayISO } from "@/lib/srs";

export type RunStatus = "running" | "waiting" | "paused" | "failed" | "done" | "cancelled";

export interface RunRecord {
  id: string;
  name: string;
  created: number;
  updated: number;
  status: RunStatus;
  cp: Checkpoint<ImportState>;
  calls: CallRecord[];
  error?: string;
  undone?: boolean;
}

interface ImportsState {
  /** what every import changed, on any device: enough to take it back */
  logs: Record<string, ImportLog>;
  runs: Record<string, RunRecord>;
  loaded: boolean;
  toast: { id: string; text: string; key: number } | null;
}

export const useImports = create<ImportsState>()(() => ({ logs: {}, runs: {}, loaded: false, toast: null }));

const controllers = new Map<string, AbortController>();
const saveTimers = new Map<string, ReturnType<typeof setTimeout>>();

const AREA_COLOR: Record<string, NoteColor> = { dsa: "teal", hld: "blue", lld: "amber", craft: "pink", ai: "violet" };

function setRun(id: string, p: Partial<RunRecord>, persist: "now" | "soon" = "soon") {
  const cur = useImports.getState().runs[id];
  if (!cur) return;
  const next = { ...cur, ...p, updated: Date.now() };
  useImports.setState((s) => ({ runs: { ...s.runs, [id]: next } }));
  clearTimeout(saveTimers.get(id));
  if (persist === "now") void idbPut("runs", id, next);
  else saveTimers.set(id, setTimeout(() => void idbPut("runs", id, useImports.getState().runs[id]), 1200));
}

const toast = (id: string, text: string) => useImports.setState({ toast: { id, text, key: Date.now() } });

export async function loadRuns() {
  if (useImports.getState().loaded) return;
  const all = await idbAll<RunRecord>("runs").catch(() => []);
  const runs = Object.fromEntries(all.map((r) => [r.id, r.status === "running" ? { ...r, status: "paused" as const } : r]));
  useImports.setState({ runs, loaded: true });
  void loadLogs();
  // a run that was working when the tab closed carries on by itself
  const s = useStore.getState().settings;
  for (const r of all) if (r.status === "running" && aiReady(s)) setTimeout(() => void execute(r.id), 1500);
}

function env(id: string): ImportEnv {
  const settings = useStore.getState().settings;
  const config = () => useImports.getState().runs[id]?.cp.state.config;
  const prior = Object.values(useNotes.getState().notes).filter((n) => n.kind === "imported" && !n.deleted && n.src?.run !== id);
  return {
    llm: makeLlm(settings, () => config()!, (rec) => {
      const r = useImports.getState().runs[id];
      if (r) setRun(id, { calls: [...r.calls, rec] });
    }),
    catalog: TOPICS.map((t) => ({ id: t.id, area: t.area, title: t.title, blurb: t.blurb })),
    prior: prior.map((n) => ({ id: n.id, topic: n.topic, text: [n.title ?? "", ...n.blocks.map((b) => (b.t === "text" ? b.md : ""))].join("\n"), hash: n.src?.section, at: n.created })),
    models: modelsFor(() => config()!),
    commit: (s) => commitRun(s),
    find, pageOf, pages: PAGES, mistakes: KNOWN_MISTAKES,
  };
}

function modelsFor(config: () => ImportConfig) {
  return (step: AiStep) => {
    const t = stepTarget(useStore.getState().settings, config(), step);
    return { provider: t.provider, model: t.model, tier: t.tier, webUsd: t.webUsd, concurrency: t.concurrency, batchChars: t.batchChars, price: (i: number, o: number) => llmCostUsd(t.provider, t.model, i, o) };
  };
}

/** Cost and time for a state under a (possibly edited) config, without running anything. */
export function estimateFor(s: ImportState, config: ImportConfig): Estimate {
  return estimate({ ...s, config }, { llm: async () => { throw new Error("preview"); }, catalog: TOPICS.map((t) => ({ id: t.id, area: t.area, title: t.title, blurb: t.blurb })), prior: [], models: modelsFor(() => config), commit: async () => [], pageOf, pages: PAGES });
}

/** Create a run from a parsed document and start it. */
export function startRun(doc: ParsedDoc, config: ImportConfig): string {
  const id = uid();
  const graph = buildImportGraph(env(id));
  const rec: RunRecord = { id, name: doc.name, created: Date.now(), updated: Date.now(), status: "running", cp: graph.start(initialState(id, doc, config)), calls: [] };
  useImports.setState((s) => ({ runs: { ...s.runs, [id]: rec } }));
  void idbPut("runs", id, rec);
  void execute(id);
  return id;
}

async function execute(id: string, resume?: unknown) {
  const rec = useImports.getState().runs[id];
  if (!rec || controllers.has(id)) return;
  const ctl = new AbortController();
  controllers.set(id, ctl);
  setRun(id, { status: "running", error: undefined }, "now");
  const graph = buildImportGraph(env(id));
  try {
    const out = await graph.run(rec.cp, {
      signal: ctl.signal,
      resume,
      onSave: (cp) => setRun(id, { cp }),
      onCheckpoint: (cp) => setRun(id, { cp }, "now"),
    });
    if (out.interrupt) {
      setRun(id, { cp: out, status: "waiting" }, "now");
      const kind = (out.interrupt.payload as { kind: string }).kind;
      toast(id, kind === "plan" ? `${rec.name}: the plan is ready for your approval` : kind === "final" ? `${rec.name}: notes are ready for your final review` : `${rec.name}: checkpoint, take a look`);
    } else {
      setRun(id, { cp: out, status: "done" }, "now");
      const n = out.state.committed?.length ?? 0;
      toast(id, `${rec.name}: ${n} note${n === 1 ? "" : "s"} added`);
    }
  } catch (e) {
    const aborted = e instanceof DOMException && e.name === "AbortError";
    const cur = useImports.getState().runs[id];
    if (cur?.status !== "cancelled") setRun(id, { status: aborted ? "paused" : "failed", error: aborted ? undefined : e instanceof Error ? e.message : String(e) }, "now");
  } finally {
    controllers.delete(id);
  }
}

/** Answer the interrupt the run is waiting on (plan approval, a checkpoint or the final review). */
export function resumeRun(id: string, value?: unknown) {
  const r = useImports.getState().runs[id];
  if (!r || r.status === "running") return;
  void execute(id, r.status === "waiting" ? value : undefined);
}

export function pauseRun(id: string) { controllers.get(id)?.abort(); }

export function cancelRun(id: string) {
  setRun(id, { status: "cancelled" }, "now");
  controllers.get(id)?.abort();
}

/** Change the run's settings while it waits or is paused (optional steps, approvals, scopes, tuning). */
export function setRunConfig(id: string, config: ImportConfig) {
  const r = useImports.getState().runs[id];
  if (r) setRun(id, { cp: { ...r.cp, state: { ...r.cp.state, config } } }, "now");
}

/** Switch a running import to background mode: no more approvals or checkpoints. */
export function backgroundRun(id: string) {
  const r = useImports.getState().runs[id];
  if (!r) return;
  const c = r.cp.state.config;
  setRunConfig(id, { ...c, approvals: { plan: false, final: false }, checkpoints: { firstBatch: false, afterExtract: false, afterVerify: false, afterEnrich: false } });
}

export function callFeedback(id: string, callId: string, feedback: string) {
  const r = useImports.getState().runs[id];
  if (r) setRun(id, { calls: r.calls.map((c) => (c.id === callId ? { ...c, feedback } : c)) }, "now");
}

export async function deleteRun(id: string) {
  controllers.get(id)?.abort();
  useImports.setState((s) => { const runs = { ...s.runs }; delete runs[id]; return { runs }; });
  await idbDel("runs", id);
}

// ---------- what an import changed, and taking it back ----------

function saveLog(log: ImportLog) {
  useImports.setState((s) => ({ logs: { ...s.logs, [log.id]: log } })); void idbPut("imports", log.id, log);
  const sb = supabase(), u = useStore.getState().user?.id; if (sb && u) void saveCloud(`import:${log.id}`, () => sb.from("note_imports").upsert({ user_id: u, id: log.id, data: log, updated_at: new Date(log.undone ?? log.at).toISOString() }));
}
let watching = false;
export async function loadLogs() {
  if (!watching) {
    watching = true;
    // signed out: the next person must not be able to see or take back this one's imports. The account keeps them
    let prev = useStore.getState().user?.id;
    useStore.subscribe((s) => { const cur = s.user?.id; if (prev && !cur) { useImports.setState({ logs: {} }); void idbClear("imports"); } else if (cur && cur !== prev) void loadLogs(); prev = cur; });
  }
  const mine = await idbAll<ImportLog>("imports").catch(() => []); useImports.setState((s) => ({ logs: { ...Object.fromEntries(mine.map((l) => [l.id, l])), ...s.logs } }));
  const sb = supabase(), u = useStore.getState().user?.id; if (!sb || !u) return;
  const { data } = await allRows<{ id: string; data: ImportLog }>((a, b) => sb.from("note_imports").select("id, data").eq("user_id", u).order("id").range(a, b), 20); if (!data) return;
  const logs = { ...useImports.getState().logs }; for (const r of data) { const l = logs[r.id]; if (!l || Math.max(r.data.at, r.data.undone ?? 0) > Math.max(l.at, l.undone ?? 0)) { logs[r.id] = r.data; void idbPut("imports", r.id, r.data); } } useImports.setState({ logs });
}
const rows = () => { const s = useStore.getState(); return { progress: s.progress, notes: s.notes, custom: s.custom }; };
/** Take an import back: its notes go to the trash, and everything it changed returns to what it was, except what you've worked on since */
/** on a device that has only just signed in, its notes may still be on their way */
const arrived = async (log?: ImportLog) => { const have = useNotes.getState().notes; if (log?.notes.some((n) => !have[n])) await syncNotes(); };
export async function undoRun(id: string) {
  const log = useImports.getState().logs[id]; await arrived(log);
  const { notes, upsertMany } = useNotes.getState(), at = Date.now(), mine = new Set(log?.notes ?? []);
  upsertMany(Object.values(notes).filter((n) => (n.src?.run === id || mine.has(n.id)) && !n.deleted).map((n) => ({ ...n, deleted: at, updated: at })));
  if (log && !log.undone) { useStore.getState().applyImport(undoOf(log, rows(), at)); saveLog({ ...log, undone: at }); }
  setRun(id, { undone: true }, "now");
}
export async function redoRun(id: string) {
  const log = useImports.getState().logs[id]; await arrived(log);
  const { notes, upsertMany } = useNotes.getState(), at = Date.now(), mine = new Set(log?.notes ?? []);
  upsertMany(Object.values(notes).filter((n) => (n.src?.run === id || mine.has(n.id)) && n.deleted).map((n) => ({ ...n, deleted: undefined, updated: at })));
  if (log?.undone) { useStore.getState().applyImport(redoOf(log, rows(), at)); saveLog({ ...log, undone: undefined, at, stamp: at }); }
  setRun(id, { undone: false }, "now");
}

async function commitRun(s: ImportState): Promise<string[]> {
  const media = new Map<string, string>();
  const imageBlock = async (src: string, alt?: string): Promise<NoteBlock> => {
    if (!src.startsWith("data:")) return { id: uid(), t: "text", md: `![${alt ?? ""}](${src})` };
    const key = fnv(src);
    let m = media.get(key);
    if (!m) { const blob = dataUriToBlob(src); if (!blob) return { id: uid(), t: "text", md: `_(an image from the document could not be read)_` }; m = await putMedia(blob); media.set(key, m); }
    return { id: uid(), t: "image", media: m, alt };
  };
  const now = Date.now();
  const secHash = new Map(s.doc.sections.map((x) => [x.id, x.hash]));
  const out: PortalNote[] = [];
  for (const d of Object.values(s.drafts)) {
    if (!d.accepted || d.dupOf) continue;
    const blocks: NoteBlock[] = [];
    for (const p of renderDraft(s, d).parts) blocks.push(p.t === "md" ? { id: uid(), t: "text", md: p.md } : await imageBlock(p.block.src ?? "", p.block.alt));
    const sec = s.doc.sections.find((x) => x.id === d.section);
    const area = d.topic ? topicById.get(d.topic)?.area : undefined, q = d.question ? s.questions?.[d.question] : undefined;
    out.push({
      id: uid(), kind: "imported", page: q ? `/problem/${q.key}` : "", topic: d.topic, title: d.title, ...(d.piece && { piece: d.piece, pages: d.pages ?? [] }), ...(d.mistakes?.length && { mistakes: d.mistakes }), blocks, color: area ? AREA_COLOR[area] : "lime",
      src: { run: s.runId, doc: s.doc.name, path: (sec?.path ?? []).filter((p, i) => !(i === 0 && p === s.doc.name && (sec?.path.length ?? 0) > 1)), blocks: d.covers, hash: draftHash(s, d), section: secHash.get(d.section) },
      verify: d.verify, web: d.web, created: now, updated: now,
    });
  }
  if (s.config.words !== "mine") { useNotes.getState().upsertMany(out); return out.map((n) => n.id); }
  // the record of what was there before is written first: from here on it can be taken back
  const st = useStore.getState(), today = todayISO(), end = addDays(st.settings.startDate, st.settings.weeks * 7), kept = Object.values(s.drafts).filter((d) => d.accepted && !d.dupOf), questions = Object.values(s.questions ?? {});
  const homes = new Map(kept.filter((d) => d.question && d.topic).map((d) => [d.question!, d.topic!])), learnt = new Set(["concept", "approach", "template"]);
  const c = changesOf({
    questions, replace: s.config.replace, docText: s.doc.order.map((b) => s.doc.blocks[b].md).join("\n"), noted: new Set(kept.filter((d) => !d.question && learnt.has(d.piece ?? "")).flatMap((d) => d.pages?.slice(0, 1) ?? [])),
    ...rows(), pageOf: (id) => pageOf(id) ?? homes.get(id) ?? null, lessons: LESSONS, chapters: CHAPTERS, now, today, days: daysBetween(today, end), slipped: new Set(kept.filter((d) => d.question && d.mistakes?.length).map((d) => d.question!)),
    titles: (q) => { const t = topicById.get(homes.get(q.key) ?? ""); return t ? { topic: t.chapter ?? t.id, ...(t.chapter ? { sub: t.id } : {}) } : {}; },
  });
  saveLog({ id: s.runId, name: s.doc.name, at: now, notes: out.map((n) => n.id), stamp: now, before: { ...c.before }, after: { progress: c.progress, custom: c.added }, said: { notes: out.length, questions: questions.filter((q) => q.solved).length, lessons: c.lessons.length, mistakes: kept.reduce((n, d) => n + (d.mistakes?.length ?? 0), 0), general: out.filter((n) => !n.topic && !n.page).length, replaced: c.dropNotes.length, kept: c.keptNotes.length } });
  useNotes.getState().upsertMany(out);
  st.applyImport({ progress: c.progress, notes: Object.fromEntries(c.dropNotes.map((id) => [id, { body: "", updated: now }])), custom: c.custom });
  return out.map((n) => n.id);
}

export const activeRun = (runs: Record<string, RunRecord>) =>
  Object.values(runs).filter((r) => r.status === "running" || r.status === "waiting" || r.status === "paused").sort((a, b) => b.updated - a.updated)[0];

/** For the rules screen: every kind of heading, and what the document becomes under changed rules */
export const kindsIn = (doc: ParsedDoc) => shapesOf(doc, find);
export const recutFor = (s: ImportState, rules: Rules) => recut(s, { find, pageOf } as ImportEnv, rules);
