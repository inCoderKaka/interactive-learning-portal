"use client";
// Pick up: how today stands in Learn and in Career, how it is going, what is waiting, then a way into everything.
import { Head, Hello, dayLine } from "../Head";
import { Doors, NeedsYou, Numbers, Places, Setup, Within } from "../parts";
import type { HomeData } from "../useHome";

export default function PickUp({ h }: { h: HomeData }) {
  return (
    <div className="hm">
      <Head h={h} tall={56} title={<Hello h={h} />} sub={<>{dayLine(h)}{h.cheer && h.away < 3 && <span className="mt-1.5 block text-mute">{h.cheer}</span>}</>} />
      <Doors h={h} />
      {h.early ? <Setup h={h} /> : <Numbers h={h} />}
      <div className="hm-two is-even"><NeedsYou needs={h.needs} /><Within h={h} /></div>
      <Places h={h} />
    </div>
  );
}
