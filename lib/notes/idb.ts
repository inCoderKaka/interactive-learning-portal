"use client";
// A tiny IndexedDB wrapper. Notes, media blobs and import runs are too large for localStorage.

// Never raise a version here: a tab still open on an older build holds the old one, and the upgrade then waits for as long
// as that tab stays open, with every read and write behind it. "ascent-notes" got stuck that way, so notes live in a
// database of a new name, and what the old one holds is copied over when it answers. Nothing here waits on it for long.
const DB = "ascent-notebook", OLD = "ascent-notes", MOVED = "ascent:notes-moved", PATIENCE = 2500;
const STORES = ["notes", "media", "runs", "imports"] as const;
export type StoreName = (typeof STORES)[number];

function connect(name: string, make?: (d: IDBDatabase) => void, gone?: () => void) {
  return new Promise<IDBDatabase>((ok, fail) => {
    const req = indexedDB.open(name); // no version: whichever one this browser has
    req.onupgradeneeded = () => { if (make) make(req.result); else req.transaction?.abort(); }; // nothing there: don't leave an empty one behind
    req.onsuccess = () => {
      const d = req.result;
      d.onversionchange = () => { d.close(); gone?.(); }; // step aside for a newer build, or for site data being cleared
      d.onclose = () => gone?.();
      ok(d);
    };
    req.onerror = () => fail(req.error);
  });
}

const moved = () => { try { return !!localStorage.getItem(MOVED); } catch { return true; } };
const setMoved = () => { try { localStorage.setItem(MOVED, "1"); } catch {} };

/** Copy what the old database holds, once. Whatever is already here and newer stays */
async function bring(d: IDBDatabase) {
  if (moved()) return;
  const old = await connect(OLD).catch(() => null);
  if (!old) return setMoved();
  try {
    for (const name of STORES) {
      if (!old.objectStoreNames.contains(name)) continue;
      const had = await new Promise<[IDBValidKey, unknown][]>((ok, fail) => {
        const st = old.transaction(name).objectStore(name), k = st.getAllKeys(), v = st.getAll();
        st.transaction.oncomplete = () => ok(k.result.map((key, i) => [key, v.result[i]])); st.transaction.onerror = () => fail(st.transaction.error);
      });
      if (moved()) return; // signed out meanwhile: none of it may come back
      await new Promise<void>((ok, fail) => {
        const t = d.transaction(name, "readwrite"), st = t.objectStore(name), at = (x: unknown) => (x as { updated?: number } | undefined)?.updated ?? 0;
        for (const [key, value] of had) { const r = st.get(key); r.onsuccess = () => { if (r.result === undefined || at(value) > at(r.result)) st.put(value, key); }; }
        t.oncomplete = () => ok(); t.onerror = () => fail(t.error); t.onabort = () => fail(t.error);
      });
    }
    setMoved();
  } finally { old.close(); }
}

let dbp: Promise<IDBDatabase> | null = null;
function db(): Promise<IDBDatabase> {
  if (dbp) return dbp;
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("IndexedDB is not available in this browser."));
  const p: Promise<IDBDatabase> = connect(DB, (d) => { for (const s of STORES) d.createObjectStore(s); }, () => { if (dbp === p) dbp = null; }).then(async (d) => {
    // when the old one is stuck, carry on without it: the copy still happens if it answers later, or on the next visit
    await Promise.race([bring(d).catch(() => {}), new Promise((ok) => setTimeout(ok, PATIENCE))]);
    return d;
  });
  dbp = p;
  p.catch(() => { if (dbp === p) dbp = null; });
  return p;
}

function tx<T>(store: StoreName, mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T> | void): Promise<T | undefined> {
  return db().then((d) => new Promise<T | undefined>((ok, fail) => {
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
/** Empty a store, and its old copy too: signing out must leave nothing for the next person */
export const idbClear = (store: StoreName) => {
  setMoved();
  if (typeof indexedDB !== "undefined") void connect(OLD).then((d) => { if (d.objectStoreNames.contains(store)) d.transaction(store, "readwrite").objectStore(store).clear(); d.close(); }).catch(() => {});
  return tx(store, "readwrite", (s) => { s.clear(); });
};

/** Write many entries in one transaction. */
export function idbPutMany(store: StoreName, entries: [string, unknown][]) {
  return tx(store, "readwrite", (s) => { for (const [k, v] of entries) s.put(v, k); });
}
