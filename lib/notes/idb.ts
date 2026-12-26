"use client";
// A tiny IndexedDB wrapper. Notes, media blobs and import runs are too large for localStorage.

// Never raise a version here to add a store: a tab still open on an older build holds the old version, and the upgrade then
// waits for it for as long as it stays open, with every read and write behind it. A new store gets a database of its own.
const HOME = { notes: "ascent-notes", media: "ascent-notes", runs: "ascent-notes", imports: "ascent-note-imports" } as const;
export type StoreName = "notes" | "media" | "runs" | "imports";

const open = new Map<string, Promise<IDBDatabase>>();
function db(store: StoreName): Promise<IDBDatabase> {
  const name = HOME[store], had = open.get(name);
  if (had) return had;
  const p = new Promise<IDBDatabase>((ok, fail) => {
    if (typeof indexedDB === "undefined") return fail(new Error("IndexedDB is not available in this browser."));
    const req = indexedDB.open(name); // no version: whichever one this browser has
    req.onupgradeneeded = () => {
      const d = req.result;
      for (const s of Object.keys(HOME) as StoreName[]) if (HOME[s] === name) d.createObjectStore(s);
    };
    req.onsuccess = () => {
      const d = req.result, gone = () => { if (open.get(name) === p) open.delete(name); };
      d.onversionchange = () => { d.close(); gone(); }; // step aside for a newer build, or for site data being cleared
      d.onclose = gone;
      ok(d);
    };
    req.onerror = () => fail(req.error);
  });
  open.set(name, p);
  p.catch(() => open.delete(name));
  return p;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return db(store).then((d) => new Promise<T | undefined>((ok, fail) => {
    const t = d.transaction(store, mode);
    const r = fn(t.objectStore(store));
    t.oncomplete = () => ok(r ? (r.result as T) : undefined);
    t.onerror = () => fail(t.error);
    t.onabort = () => fail(t.error);
  }));
}

export const idbGet = <T>(store: StoreName, key: string) => tx<T>(store, "readonly", (s) => s.get(key) as IDBRequest<T>);
export const idbPut = (store: StoreName, key: string, value: unknown) => tx(store, "readwrite", (s) => { s.put(value, key); });
export const idbDel = (store: StoreName, key: string) => tx(store, "readwrite", (s) => { s.delete(key); });
export const idbAll = <T>(store: StoreName) => tx<T[]>(store, "readonly", (s) => s.getAll() as IDBRequest<T[]>).then((x) => x ?? []);
export const idbKeys = (store: StoreName) => tx<IDBValidKey[]>(store, "readonly", (s) => s.getAllKeys()).then((x) => (x ?? []).map(String));
export const idbClear = (store: StoreName) => tx(store, "readwrite", (s) => { s.clear(); });

/** Write many entries in one transaction. */
export function idbPutMany(store: StoreName, entries: [string, unknown][]) {
  return tx(store, "readwrite", (s) => { for (const [k, v] of entries) s.put(v, k); });
}
