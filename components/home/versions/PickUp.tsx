"use client";
// Pick up: the next stop, how it is going, what is waiting, then a way into everything.
import { useMemo } from "react";
import { recentPages } from "@/lib/rounds";
import { Warmup } from "@/components/play/Warmup";
import { Head, Hello, nextLine } from "../Head";
import { Ask, NeedsYou, Numbers, Places, Setup, Trail, Within } from "../parts";
import type { HomeData } from "../useHome";

export default function PickUp({ h }: { h: HomeData }) {
  const warm = useMemo(() => recentPages(h.progress, 3, h.today).length > 0, [h.progress, h.today]);
  return (
    <div className="hm">
      <Head h={h} tall={56} title={<Hello h={h} />} sub={<>{nextLine(h)}{h.cheer && h.away < 3 && <span className="mt-1.5 block text-mute">{h.cheer}</span>}</>} />
      {h.early ? <Setup h={h} /> : <Numbers h={h} />}
      <div className="hm-two is-even"><NeedsYou h={h} /><Trail h={h} /></div>
      {/* the warm-up asks about what was finished in the last three days; without any, one question from further back */}
      {warm ? <><Warmup compact /><Within h={h} max={4} /></> : <div className="hm-two is-even"><Within h={h} max={4} /><Ask title="From something you finished" /></div>}
      <Places h={h} />
    </div>
  );
}
