// Ascent open in more than one tab. Every tab keeps its own copy in memory and saves the whole of it, so a tab that
// hasn't heard about a change made in another one would write over it. Two ways to hear: `sharedKey` for something kept
// under one localStorage key, `sharedRows` for a table whose rows are saved one by one.

/** `adopt` gets what another tab saved. It must not save again. Also asked when you come back to a tab: a sleeping tab hears nothing. */
export function sharedKey(key: string, adopt: (raw: string | null) => void) {
  let known: string | null = null; // what storage held when this tab last read or wrote it
  const read = () => { try { return localStorage.getItem(key); } catch { return known; } };
  const look = () => { const raw = read(); if (raw === known) return; known = raw; adopt(raw); };
  known = read();
  if (typeof window !== "undefined") {
    window.addEventListener("storage", (e) => { if (e.key === key || e.key === null) look(); });
    window.addEventListener("focus", look);
    window.addEventListener("pageshow", look);
    document.addEventListener("visibilitychange", () => { if (!document.hidden) look(); });
  }
  return {
    /** Save, and remember that this version is ours. When storage is full nothing changes there: ours lives on in memory. */
    save(raw: string) { localStorage.setItem(key, raw); known = raw; },
  };
}

/** The rows to take from another tab: only the ones that are newer than ours. Null when there is nothing to take. */
export function newerRows<T extends { id: string; updated: number }>(ours: Record<string, T>, theirs: T[]): Record<string, T> | null {
  const take = theirs.filter((r) => !ours[r.id] || r.updated > ours[r.id].updated);
  return take.length ? { ...ours, ...Object.fromEntries(take.map((r) => [r.id, r])) } : null;
}

interface Told<T> { rows?: T[]; gone?: string[] }
/** Tell the other tabs about rows once they are saved, and hear about theirs. */
export function sharedRows<T>(name: string, hear: (m: Told<T>) => void): (m: Told<T>) => void {
  if (typeof window === "undefined" || typeof BroadcastChannel === "undefined") return () => {};
  const ch = new BroadcastChannel(`ascent:${name}`);
  ch.onmessage = (e) => hear(e.data as Told<T>);
  return (m) => { try { ch.postMessage(m); } catch { /* something that can't be copied: the other tab reads it on its next load */ } };
}
