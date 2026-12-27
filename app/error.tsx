"use client";
import { useEffect, useState } from "react";
import { Button, Empty } from "@/components/ui";
import { openFeedback } from "@/lib/feedback";

const KEY = "ascent:reloaded";
/** a piece that didn't arrive: usually the site was updated while this tab was open, and a reload gets the new one */
const missing = (e: unknown) => e instanceof Error && /NotLoaded|ChunkLoadError/.test(e.name + (e.cause instanceof Error ? e.cause.name : "")) || /loading (css )?chunk|dynamically imported module|failed to load chunk/i.test(e instanceof Error ? e.message : "");

/** Shown in place of a page that stopped working. The menu around it stays, and so does everything saved on this device. */
export default function PageError({ error }: { error: unknown }) {
  const [again, setAgain] = useState(false), part = missing(error);
  useEffect(() => {
    console.error(error);
    if (!part || !navigator.onLine) return;
    // once in a while only, so that a piece that is really gone doesn't reload the page for ever
    let last = Date.now(); try { last = Number(sessionStorage.getItem(KEY) ?? 0); } catch { /* blocked: don't reload by itself */ }
    if (Date.now() - last < 60_000) return;
    try { sessionStorage.setItem(KEY, String(Date.now())); } catch { return; }
    setAgain(true); location.reload();
  }, [error, part]);
  if (again) return <div className="grid h-[60vh] place-items-center text-sm text-mute animate-pulse-soft">Getting the newest version…</div>;
  return (
    <Empty title={part ? "This page didn't load completely" : "This page stopped working"}>
      <p>{part ? "Check your connection, then reload the page." : "Reload it to go on. If it happens again, tell us what you were doing."} Everything you saved is still here.</p>
      <div className="mt-5 flex flex-wrap justify-center gap-2"><Button variant="primary" onClick={() => location.reload()}>Reload the page</Button>{!part && <Button onClick={() => openFeedback()}>Report it</Button>}</div>
    </Empty>
  );
}
