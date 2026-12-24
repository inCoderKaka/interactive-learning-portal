"use client";
// Launchpad: every part of Ascent by name. What needs you comes after it, in short.
import { Head } from "../Head";
import { NeedsYou, Places, Setup, Trail } from "../parts";
import type { HomeData } from "../useHome";

export default function Launchpad({ h }: { h: HomeData }) {
  return (
    <div className="hm">
      <Head h={h} tall={44} title={h.first ? <>Where to,<br />{h.first}?</> : "Where to?"} />
      <Places h={h} big />
      <div className="hm-two is-even"><NeedsYou h={h} show={4} />{h.early ? <Setup h={h} /> : <Trail h={h} />}</div>
    </div>
  );
}
