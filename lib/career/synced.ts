"use client";
// A local-first table: IndexedDB first (works signed out), mirrored to one Supabase table, merged per row (the newer
// `updated` wins). Same pattern as notes and career facts, made reusable for documents and their versions.

import { newerRows, sharedRows } from "@/lib/tabs";
import { create, type StoreApi, type UseBoundStore } from "zustand";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { saveCloud } from "@/lib/cloud-retry";

export interface Row { id: string; updated: number }

interface Opts<T extends Row> {
  db: string;            // IndexedDB database
  store: string;         // object store inside it (all stores of one db must be listed in `stores`)
  stores: string[];
  table: string;         // Supabase table
  toRow: (t: T, user: string) => Record<string, unknown>;
}

export interface SyncedState<T extends Row> { rows: Record<string, T>; ready: boolean; cloudMissing: boolean; init: () => void; write: (rs: T[]) => void; remove: (ids: string[]) => Promise<void> }

const dbs = new Map<string, Promise<IDBDatabase>>();
function openDb(name: string, stores: string[]): Promise<IDBDatabase> {
  if (!dbs.has(name)) {
    const p = new Promise<IDBDatabase>((ok, fail) => {
      if (typeof indexedDB === "undefined") return fail(new Error("IndexedDB is not available."));
      const req = indexedDB.open(name, 1);
      req.onupgradeneeded = () => { for (const s of stores) if (!req.result.objectStoreNames.contains(s)) req.result.createObjectStore(s); };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => fail(req.error);
    });
    p.catch(() => dbs.delete(name));
    dbs.set(name, p);
  }
  return dbs.get(name)!;
}

export function createSynced<T extends Row>(o: Opts<T>): UseBoundStore<StoreApi<SyncedState<T>>> {
  const idb = async <R>(mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest | void) => {
    const d = await openDb(o.db, o.stores);
    return new Promise<R | undefined>((ok, fail) => {
      const t = d.transaction(o.store, mode), r = fn(t.objectStore(o.store));
      t.oncomplete = () => ok(r ? (r.result as R) : undefined);
      t.onerror = () => fail(t.error);
    });
  };
  const all = () => idb<T[]>("readonly", (s) => s.getAll()).then((x) => x ?? []);
  const put = (rs: T[]) => idb("readwrite", (s) => { for (const r of rs) s.put(r, r.id); });
  const clear = () => idb("readwrite", (s) => { s.clear(); });
  const missing = (m: string) => new RegExp(`${o.table}|relation|schema cache`, "i").test(m);

  const queue = new Map<string, T>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  const later = () => saveCloud(o.table, flush);
  const schedule = (rs: T[]) => { for (const r of rs) queue.set(r.id, r); clearTimeout(timer); timer = setTimeout(later, 900); };

  async function flush() {
    const sb = supabase(), u = useStore.getState().user?.id;
    if (!sb || !u || useS.getState().cloudMissing) return;
    const batch = [...queue.values()];
    queue.clear();
    for (let i = 0; i < batch.length; i += 100) {
      const { error } = await sb.from(o.table).upsert(batch.slice(i, i + 100).map((r) => ({ ...o.toRow(r, u), user_id: u, id: r.id, data: r, updated_at: new Date(r.updated).toISOString() })));
      if (error) { if (missing(error.message)) useS.setState({ cloudMissing: true }); else { for (const r of batch) if (!queue.has(r.id)) queue.set(r.id, r); return { error }; } return; }
    }
  }

  async function pull() {
    const sb = supabase(), u = useStore.getState().user?.id;
    if (!sb || !u) return;
    // page through: PostgREST returns at most 1000 rows per request, and the profile's event table can grow past that
    const data: { data: unknown }[] = [];
    for (let from = 0; ; from += 1000) {
      const { data: page, error } = await sb.from(o.table).select("data").eq("user_id", u).order("id").range(from, from + 999);
      if (error) { if (missing(error.message)) useS.setState({ cloudMissing: true }); return; }
      data.push(...(page ?? []));
      if (!page || page.length < 1000) break;
    }
    const local = { ...useS.getState().rows };
    const remote = new Map(data.map((r) => [(r.data as T).id, r.data as T]));
    const save: T[] = [];
    for (const [id, r] of remote) if (!local[id] || r.updated > local[id].updated) { local[id] = r; save.push(r); }
    const push = Object.values(local).filter((r) => !remote.has(r.id) || remote.get(r.id)!.updated < r.updated);
    useS.setState({ rows: local });
    if (save.length) await keep(save).catch(() => {});
    if (push.length) schedule(push);
  }

  // flush pending writes when the tab is hidden, so a quick close doesn't lose the last edit's sync
  if (typeof document !== "undefined") document.addEventListener("visibilitychange", () => { if (document.hidden && queue.size) { clearTimeout(timer); void later(); } });

  const tell = sharedRows<T>(`${o.db}:${o.store}`, ({ rows, gone }) => {
    if (gone?.length) useS.setState((s) => { const left = { ...s.rows }; for (const id of gone) { delete left[id]; queue.delete(id); } return { rows: left }; });
    const next = rows && newerRows(useS.getState().rows, rows); if (next) useS.setState({ rows: next });
  });
  /** saved here first, then told to the other tabs */
  const keep = (rs: T[]) => put(rs).then(() => tell({ rows: rs }));

  let started = false;
  const useS = create<SyncedState<T>>()((set) => ({
    rows: {}, ready: false, cloudMissing: false,
    init() {
      if (started || typeof window === "undefined") return;
      started = true;
      // merge, don't replace: rows written before the first read finished (e.g. an import on start) must survive
      all().then((rs) => set((st) => ({ rows: { ...Object.fromEntries(rs.map((r) => [r.id, r])), ...st.rows }, ready: true }))).catch(() => set({ ready: true }));
      let prev = useStore.getState().user?.id;
      if (prev) setTimeout(pull, 0);
      useStore.subscribe((s) => {
        const cur = s.user?.id;
        if (cur === prev) return;
        if (cur) setTimeout(pull, 0);
        else if (prev) { queue.clear(); set({ rows: {} }); void clear(); }
        prev = cur;
      });
    },
    /** Delete rows here and in the cloud (for "forget" and "delete everything"; most tables use tombstones instead). */
    async remove(ids) {
      if (!ids.length) return;
      set((s) => { const rows = { ...s.rows }; for (const id of ids) { delete rows[id]; queue.delete(id); } return { rows }; });
      await idb("readwrite", (st) => { for (const id of ids) st.delete(id); }).then(() => tell({ gone: ids })).catch(() => {});
      const sb = supabase(), u = useStore.getState().user?.id;
      if (!sb || !u) return;
      for (let i = 0; i < ids.length; i += 200) {
        const some = ids.slice(i, i + 200);
        await saveCloud(`${o.table}:gone:${some[0]}`, async () => { const { error } = await sb.from(o.table).delete().eq("user_id", u).in("id", some); return { error: error && !missing(error.message) ? error : null }; });
      }
    },
    write(rs) {
      if (!rs.length) return;
      set((s) => { const rows = { ...s.rows }; for (const r of rs) rows[r.id] = r; return { rows }; });
      void keep(rs).catch(() => {});
      schedule(rs);
    },
  }));
  return useS;
}
