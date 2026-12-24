"use client";
import { useState } from "react";
import { Loader2, Sparkles } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { toast as showToast } from "@/lib/career/apply/actions";
import { tidyNow } from "@/lib/career/tidyNow";
import { useStore } from "@/lib/store";
import { Button } from "@/components/ui";

/** Finds what is saved twice and combines it. */
export function TidyButton() {
  const s = useStore((x) => x.settings), [busy, setBusy] = useState(false);
  const go = async () => { setBusy(true); try { if (!(await tidyNow(aiReady(s) ? s : undefined)) && !aiReady(s)) showToast("No repeats found."); } catch (e) { showToast(`The AI check didn't finish: ${e instanceof Error ? e.message : String(e)}`); } finally { setBusy(false); } };
  return <Button size="sm" onClick={() => void go()} disabled={busy} title="Combines what is saved twice and drops what says nothing. You can undo it.">{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}{busy ? "Tidying…" : "Tidy up"}</Button>;
}
