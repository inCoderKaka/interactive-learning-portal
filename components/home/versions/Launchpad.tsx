"use client";
// Launchpad: every part of Ascent by name. What needs you comes after it, in short.
import { Head } from "../Head";
import { Doors, NeedsYou, Places, Setup } from "../parts";
import type { HomeData } from "../useHome";

export default function Launchpad({ h }: { h: HomeData }) {
  return (
    <div className="hm">
      <Head h={h} tall={44} title={h.first ? <>Where to,<br />{h.first}?</> : "Where to?"} />
      <Doors h={h} />
      <Places h={h} big />
      {h.early ? <div className="hm-two is-even"><NeedsYou needs={h.needs} show={4} /><Setup h={h} /></div> : <NeedsYou needs={h.needs} show={4} />}
    </div>
  );
}
