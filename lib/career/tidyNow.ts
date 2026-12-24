"use client";
// Tidies My details and says so, with Undo. The rules run after every import; with an AI key the button also finds the same
// thing worded differently (lib/career/tidy.ts).
import type { Settings } from "@/lib/types";
import { runTask } from "@/lib/interview/tasks";
import { toast as showToast } from "./apply/actions";
import { applyTidy, planTidy, undoTidy, type Tidy } from "./consolidate";
import { useFacts } from "./store";
import { readTidy, tidyInput, TIDY_SYSTEM } from "./tidy";
import { newId } from "./types";

const all = () => Object.values(useFacts.getState().facts), size = (t: Tidy) => t.groups.reduce((n, g) => n + Math.max(1, g.from.length - 1), 0) + t.drops.length;
function save(t: Tidy): number { const n = size(t); if (n) useFacts.getState().write(applyTidy(t, `tidy:${newId()}`)); return n; }
const undo = (since: Set<string>) => { for (const ref of new Set(all().flatMap((f) => [f.sourceRef, f.supersededBy]).filter((r): r is string => !!r?.startsWith("tidy:") && !since.has(r)))) useFacts.getState().write(undoTidy(all(), ref)); };
const refs = () => new Set(all().flatMap((f) => [f.sourceRef, f.supersededBy]).filter((r): r is string => !!r?.startsWith("tidy:")));

/** Returns how many repeats and leftovers were taken care of. */
export async function tidyNow(ai?: Settings): Promise<number> {
  const before = refs(); let n = save(planTidy(all()));
  if (ai) { const { text, ids } = tidyInput(all()); n += save(readTidy(await runTask(ai, "career.tidy", TIDY_SYSTEM, [{ role: "user", content: text }]), ids)); }
  if (n) showToast(`Tidied your details: ${n} repeat${n === 1 ? "" : "s"} and leftovers taken care of.`, () => undo(before)); else if (ai) showToast("Your details are already tidy.");
  return n;
}
