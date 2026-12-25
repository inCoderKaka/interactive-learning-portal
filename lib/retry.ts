// Cloud writes that failed, tried again until they get through. A phone changing networks or a laptop waking up drops one
// request; that is not worth a red message, only losing the change would be. Pure apart from timers, so it can be tested.
//
// One entry per key: a newer write to the same row replaces the one that was waiting, so an old value never lands last.

/** Resolves to an error message when the write failed, to nothing when it is saved (or no longer needed). */
export type Write = () => Promise<string | undefined | null>;

const WAITS = [1500, 5000, 15000, 45000, 120000];
/** Failures in a row before anyone is told: about twenty seconds of trying. */
const TELL_AFTER = 4;

export interface RetryQueue {
  run: (key: string, write: Write) => Promise<void>;
  /** Try everything that is waiting now: the network came back, or the page was opened again. */
  now: () => Promise<void>;
  clear: () => void;
  size: () => number;
}

export function retryQueue(tell: (message: string | null) => void, wait: (f: () => void, ms: number) => unknown = (f, ms) => setTimeout(f, ms), stop: (t: never) => void = (t) => clearTimeout(t)): RetryQueue {
  const waiting = new Map<string, Write>(), latest = new Map<string, Write>();
  let timer: unknown, fails = 0, told = false, draining: Promise<void> | undefined;

  const attempt = async (key: string, write: Write) => {
    let error: string | undefined | null;
    try { error = await write(); } catch (e) { error = e instanceof Error ? e.message : String(e); }
    if (latest.get(key) !== write) return true; // replaced or cleared meanwhile
    if (!error) {
      latest.delete(key); waiting.delete(key);
      if (!waiting.size) { fails = 0; if (told) { told = false; tell(null); } }
      return true;
    }
    waiting.delete(key); waiting.set(key, write); // to the back of the line, so one bad write can't hold up the others
    last = error;
    return false;
  };
  let last = "";
  const plan = () => {
    if (timer !== undefined || !waiting.size) return;
    timer = wait(() => { timer = undefined; void drain(); }, WAITS[Math.min(fails, WAITS.length) - 1] ?? WAITS[0]);
  };
  const failed = () => { fails++; if (fails >= TELL_AFTER) { told = true; tell(last); } plan(); };
  const drain = () => (draining ??= (async () => {
    // one at a time, and stop at the first failure: with no network the rest would only fail too
    for (const [key, write] of [...waiting]) if (!(await attempt(key, write))) { failed(); break; }
  })().finally(() => { draining = undefined; plan(); }));

  return {
    async run(key, write) {
      latest.set(key, write);
      waiting.delete(key);
      if (!(await attempt(key, write))) { if (!fails) failed(); else plan(); }
    },
    async now() {
      if (timer !== undefined) { stop(timer as never); timer = undefined; }
      if (waiting.size) await drain();
    },
    clear() {
      if (timer !== undefined) { stop(timer as never); timer = undefined; }
      waiting.clear(); latest.clear(); fails = 0; told = false;
    },
    size: () => waiting.size,
  };
}
