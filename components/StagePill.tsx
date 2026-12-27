"use client";
// Where a page or problem stands, in the same two shades as the trail on the mountain: light for completed, full for
// completed and revised. When a revision is about to fade, or has, the way to keep it is right here.
import Link from "next/link";
import { Check, CheckCheck } from "lucide-react";
import { useToday } from "@/lib/hooks";
import { WINDOW } from "@/lib/keep";
import { addDays } from "@/lib/srs";
import { useStore } from "@/lib/store";
import { NEVER, fromNotes, heldUntil, revisedOn, stageOf } from "@/lib/stage";
import { Pill } from "@/components/ui";

const QuickCheck = ({ id }: { id: string }) => <Link href={`/review/quick?id=${encodeURIComponent(id)}`} className="text-[13px] font-medium text-accent hover:underline">Quick check, 1 min</Link>;

export function StagePill({ id }: { id: string }) {
  const p = useStore((s) => s.progress[id]), today = useToday(), stage = stageOf(p, today), to = heldUntil(p);
  if (stage === "revised") return <><span title={to && to !== NEVER ? `Holds until ${new Date(to + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}` : undefined}><Pill color="var(--color-ok)"><CheckCheck size={13} />Completed and revised</Pill></span>{to && to < addDays(today, WINDOW) && <QuickCheck id={id} />}</>;
  if (stage !== "completed") return null;
  const notes = fromNotes(p) && !p?.revisedOn;
  return <><span title={notes ? "You know this from your notes. Go over it here once and it counts as revised." : "It’s a while since you went over this. A short review makes it count as revised again."}><Pill className="border-line text-mute"><Check size={13} />{notes ? "Completed, from your notes" : "Completed, due a revision"}</Pill></span>{revisedOn(p) && <QuickCheck id={id} />}</>;
}
