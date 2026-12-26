"use client";
// Where a page or problem stands, in the same two shades as the trail on the mountain: light for completed, full for
// completed and revised.
import { Check, CheckCheck } from "lucide-react";
import { useToday } from "@/lib/hooks";
import { useStore } from "@/lib/store";
import { fromNotes, stageOf } from "@/lib/stage";
import { Pill } from "@/components/ui";

export function StagePill({ id }: { id: string }) {
  const p = useStore((s) => s.progress[id]), today = useToday(), stage = stageOf(p, today);
  if (stage === "revised") return <Pill color="var(--color-ok)"><CheckCheck size={13} />Completed and revised</Pill>;
  if (stage === "completed") return <span title={fromNotes(p) && !p?.revisedOn ? "You know this from your notes. Go over it here once and it counts as revised." : "It’s a while since you went over this. A short review makes it count as revised again."}><Pill className="border-line text-mute"><Check size={13} />{fromNotes(p) && !p?.revisedOn ? "Completed, from your notes" : "Completed, due a revision"}</Pill></span>;
  return null;
}
