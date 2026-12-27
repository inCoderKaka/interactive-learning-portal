"use client";
// Big pieces of content are loaded when a page needs them. A load that failed is tried again the next time it is asked for.
import { useEffect, useState } from "react";

/** A piece of the site that didn't arrive: no connection, or the site was updated while this tab was open. */
export class NotLoaded extends Error { name = "NotLoaded"; constructor(cause: unknown) { super("Part of the page couldn't be loaded. Check your connection, then reload the page.", { cause }); } }

export function onDemand<T>(load: () => Promise<T>): () => Promise<T> {
  let p: Promise<T> | undefined;
  return () => (p ??= load().catch((e: unknown) => { p = undefined; throw new NotLoaded(e); }));
}

/** The loaded piece; null while it loads. When it can't be loaded the page's error screen takes over (app/error.tsx). */
export function useOnDemand<T>(get: (() => Promise<T>) | null): T | null {
  const [got, setGot] = useState<{ get: () => Promise<T>; v?: T; err?: unknown } | null>(null);
  useEffect(() => {
    if (!get) return;
    let live = true;
    get().then((v) => live && setGot({ get, v }), (err: unknown) => live && setGot({ get, err }));
    return () => { live = false; };
  }, [get]);
  if (!get || got?.get !== get) return null;
  if (got.err) throw got.err;
  return got.v ?? null;
}
