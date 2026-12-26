"use client";
// Progress: how far you've come, what it adds up to, and what is close.
import { Head } from "../Head";
import { Calendar, Ridge } from "../Climb";
import { Doors, NeedsYou, Numbers, Places, Setup, Within } from "../parts";
import { pct } from "@/lib/stage";
import type { HomeData } from "../useHome";

export default function Progress({ h }: { h: HomeData }) {
  return (
    <div className="hm">
      <Head h={h} tall={50} title={h.climbed ? <>{pct(h.climbed)} of<br />the climb</> : h.finished ? <>Camp one<br />is close</> : <>The climb<br />starts here</>} sub={h.cheer ?? undefined} />
      <Ridge h={h} />
      {h.early ? <Setup h={h} /> : <Numbers h={h} />}
      <div className="hm-two is-even"><Within h={h} max={4} /><Calendar h={h} /></div>
      <Doors h={h} />
      <NeedsYou needs={h.needs} show={4} />
      <Places h={h} />
    </div>
  );
}
