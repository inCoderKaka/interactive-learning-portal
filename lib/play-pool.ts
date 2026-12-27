// Which quick-play drills a round may ask. Apart from lib/play.ts, which every page loads to keep score.
import { DRILLS } from "@/content/drills";
import { TOPICS, topicById } from "@/content";
import { hash, rng, shuffle } from "./drills";
import { inScope, type Entry, type Scope } from "./play";
import { todayISO } from "./srs";
import type { Area } from "./types";

/** Every drill in scope, tagged with its topic. */
export function pool(sc: Scope): Entry[] {
  return TOPICS.filter((t) => inScope(t.id, sc)).flatMap((t) => (DRILLS[t.id] ?? []).map((d) => ({ d, topic: t.id })));
}

/** Today's round: 7 drills from your scope, fixed for the day (it changes only if you change the filters). */
export function dailyRound(sc: Scope, date = todayISO()): Entry[] {
  const key = [...sc.areas].sort().join(",") + (sc.covered ? `|${[...sc.covered].sort().join(",")}` : "|all");
  const r = rng(hash(`daily:${date}:${key}`));
  const byArea = new Map<Area, Entry[]>();
  for (const e of shuffle(pool(sc), r)) {
    const a = topicById.get(e.topic)!.area;
    byArea.set(a, [...(byArea.get(a) ?? []), e]);
  }
  const lanes = shuffle([...byArea.values()], r), out: Entry[] = [];
  for (let i = 0; out.length < 7 && lanes.some((l) => l.length > i); i++) for (const l of lanes) if (l[i] && out.length < 7) out.push(l[i]);
  return out;
}
