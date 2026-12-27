"use client";
// Career facts store (req5 C2, req6 R1): IndexedDB first (works signed out), mirrored to Supabase `profile_facts`.
// Rows are merged one by one: the newer `updated` wins. Removed facts stay as tombstones so deletes reach other devices.
// Signing out clears the local copy (the next person on this browser must not see it), as notes do.

import { newerRows, sharedRows } from "@/lib/tabs";
import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { saveCloud } from "@/lib/cloud-retry";
import type { Fact, FactSection } from "./types";

// ---- IndexedDB (own database, so the notes database version is untouched) ----
const DB = "ascent-career", STORE = "facts";
let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  dbp = new Promise((ok, fail) => {
    if (typeof indexedDB === "undefined") return fail(new Error("IndexedDB is not available."));
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => { if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE); };
    req.onsuccess = () => ok(req.result);
    req.onerror = () => fail(req.error);
  });
  dbp.catch(() => { dbp = null; });
  return dbp;
}
async function idb<T>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void): Promise<T | undefined> {
  const d = await db();
  return new Promise((ok, fail) => {
    const t = d.transaction(STORE, mode), r = fn(t.objectStore(STORE));
    t.oncomplete = () => ok(r ? (r.result as T) : undefined);
    t.onerror = () => fail(t.error);
  });
}
const idbAll = () => idb<Fact[]>("readonly", (s) => s.getAll()).then((x) => x ?? []);
const tell = sharedRows<Fact>("career:facts", ({ rows }) => { const next = rows && newerRows(useFacts.getState().facts, rows); if (next) useFacts.setState({ facts: next }); });
const idbPut = (fs: Fact[]) => idb("readwrite", (s) => { for (const f of fs) s.put(f, f.id); }).then(() => tell({ rows: fs }));
const idbClear = () => idb("readwrite", (s) => { s.clear(); });

// ---- cloud ----
const queue = new Map<string, Fact>();
let timer: ReturnType<typeof setTimeout> | undefined;
function schedulePush(fs: Fact[]) { for (const f of fs) queue.set(f.id, f); clearTimeout(timer); timer = setTimeout(later, 900); }
const later = () => saveCloud("facts", flush);
const missing = (m: string) => /profile_facts|relation|schema cache/i.test(m);

async function flush() {
  const sb = supabase(), u = useStore.getState().user?.id;
  if (!sb || !u || useFacts.getState().cloudMissing) return;
  const batch = [...queue.values()];
  queue.clear();
  for (let i = 0; i < batch.length; i += 200) {
    const rows = batch.slice(i, i + 200).map((f) => ({ user_id: u, id: f.id, section: f.section, status: f.status, data: f, updated_at: new Date(f.updated).toISOString() }));
    const { error } = await sb.from("profile_facts").upsert(rows);
    if (error) { if (missing(error.message)) useFacts.setState({ cloudMissing: true }); else { for (const f of batch) if (!queue.has(f.id)) queue.set(f.id, f); return { error }; } return; }
  }
}

async function pull() {
  const sb = supabase(), u = useStore.getState().user?.id;
  if (!sb || !u) return;
  const { data, error } = await sb.from("profile_facts").select("data").eq("user_id", u);
  if (error) { if (missing(error.message)) useFacts.setState({ cloudMissing: true }); return; }
  const local = { ...useFacts.getState().facts };
  const remote = new Map((data ?? []).map((r) => [(r.data as Fact).id, r.data as Fact]));
  const save: Fact[] = [];
  for (const [id, r] of remote) if (!local[id] || r.updated > local[id].updated) { local[id] = r; save.push(r); }
  const push = Object.values(local).filter((f) => !remote.has(f.id) || remote.get(f.id)!.updated < f.updated);
  useFacts.setState({ facts: local });
  if (save.length) await idbPut(save).catch(() => {});
  if (push.length) schedulePush(push);
}

interface FactsState {
  facts: Record<string, Fact>;
  ready: boolean;
  cloudMissing: boolean;
  init: () => void;
  write: (fs: Fact[]) => void;
}

let started = false;
export const useFacts = create<FactsState>()((set) => ({
  facts: {},
  ready: false,
  cloudMissing: false,
  init() {
    if (started || typeof window === "undefined") return;
    started = true;
    idbAll().then((all) => set((s) => ({ facts: { ...Object.fromEntries(all.map((f) => [f.id, f])), ...s.facts }, ready: true }))).catch(() => set({ ready: true }));
    let prev = useStore.getState().user?.id;
    if (prev) setTimeout(pull, 0);
    useStore.subscribe((s) => {
      const cur = s.user?.id;
      if (cur === prev) return;
      if (cur) setTimeout(pull, 0);
      else if (prev) { queue.clear(); set({ facts: {} }); void idbClear(); }
      prev = cur;
    });
  },
  /** Write rows (new facts and status changes). The only way facts change. */
  write(fs) {
    if (!fs.length) return;
    set((s) => { const facts = { ...s.facts }; for (const f of fs) facts[f.id] = f; return { facts }; });
    void idbPut(fs).catch(() => {});
    schedulePush(fs);
  },
}));

/** Active facts, optionally of one section, oldest first (the order things were added). */
export function useActive<S extends FactSection>(section?: S): Fact<S>[] {
  const facts = useFacts((s) => s.facts);
  return Object.values(facts).filter((f) => f.status === "active" && (!section || f.section === section)).sort((a, b) => a.created - b.created) as Fact<S>[];
}

export interface ImportGroup { ref: string; label: string; source: Fact["source"]; at: number; active: number; total: number }
/** Imports that are still visible (some fact from them is not removed), newest first. */
export function importsOf(facts: Record<string, Fact>): ImportGroup[] {
  const g = new Map<string, ImportGroup>();
  for (const f of Object.values(facts)) {
    if (!f.sourceRef) continue;
    const x = g.get(f.sourceRef) ?? { ref: f.sourceRef, label: f.sourceLabel ?? f.source, source: f.source, at: Infinity, active: 0, total: 0 };
    x.total++; if (f.status === "active") x.active++; x.at = Math.min(x.at, f.sourceRef.startsWith("tidy:") ? f.updated : f.created); // a tidy keeps the age of what it combined, but it ran later
    g.set(f.sourceRef, x);
  }
  return [...g.values()].filter((x) => x.active > 0).sort((a, b) => b.at - a.at);
}
