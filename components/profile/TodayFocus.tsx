"use client";
// One line on Today from the profile (req6 U9): the weakest area and the most common mistake, each one click away.
import Link from "next/link";
import { Target } from "lucide-react";
import { useProfile } from "@/lib/profile/useProfile";
import { useBriefSync } from "./brief";

export function ProfileTodayLine() {
  const { model, mistakes } = useProfile();
  useBriefSync(model, mistakes);
  const gap = model.gaps.find((g) => g.href);
  const m = mistakes.find((x) => x.status.state === "common" && x.origin !== "guessed" && x.sig?.lesson);
  if (!gap && !m) return null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-xl border border-line bg-panel px-4 py-2.5 text-[13.5px]">
      <Target size={15} className="text-accent" />
      {gap && <span>Today leans on <Link href={`/play/${gap.href!.split("/").pop()}`} className="font-medium text-accent hover:underline">{gap.title}</Link> <span className="text-mute">(needs work)</span></span>}
      {gap && m && <span className="text-faint">·</span>}
      {m && <span>Warm up on <Link href={`/play/${m.sig!.lesson}`} className="font-medium text-accent hover:underline">{m.title.toLowerCase()}</Link> <span className="text-mute">({m.status.times}× lately)</span></span>}
      <Link href="/profile" className="ml-auto text-[12.5px] text-faint hover:text-mute">why?</Link>
    </div>
  );
}
