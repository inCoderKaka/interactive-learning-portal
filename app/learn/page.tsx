"use client";
// Your journey through Learn: the whole mountain as a map to explore, with the contents beside it. The two are one thing:
// open a side or a chapter in either and the other follows, and pointing at a row lights its flag. Each area has its own side,
// its trail is as long as its syllabus, and every page sits at a fixed point on it.
import { useCallback, useEffect, useMemo, useState } from "react";
import { Beside, JourneyTop, MountainMap, useSight } from "@/components/landscape/MountainMap";
import { TopicTree } from "@/components/tree/TopicTree";
import { useStore } from "@/lib/store";
import { AREAS, topicById } from "@/content";
import { useHidden } from "@/lib/focus";
import { PAGE_COUNT, SIDE_NAME, STEPS, spotOf, type Step } from "@/lib/landscape/places";
import { lastHere } from "@/lib/landscape/here";
import { useLandscape, useStage, type Flag, type Scene } from "@/lib/landscape/store";
import { pct, stageOf } from "@/lib/stage";
import type { Area } from "@/lib/types";

const isArea = (id: string): id is Area => id in SIDE_NAME;
const short = (t: string, n = 34) => (t.length > n ? t.slice(0, n - 2).trimEnd() + "…" : t);

export default function JourneyPage() {
  const progress = useStore((s) => s.progress), hidden = useHidden(), hot = useLandscape((s) => s.hot), sight = useSight("learn");
  // picked: the side or chapter the map is showing, kept in the address so it can be linked to and returned to
  const [picked, setPicked] = useState<string | null>(null), [n, setN] = useState(0), [was, setWas] = useState<Area | null>(null);
  useEffect(() => { const read = () => { const h = decodeURIComponent(location.hash.slice(1)); setPicked(isArea(h) || (topicById.get(h) && !topicById.get(h)!.chapter) ? h : null); }; read(); const l = lastHere("learn")?.trail; setWas(l && isArea(l) ? l : "dsa"); addEventListener("hashchange", read); return () => removeEventListener("hashchange", read); }, []);
  const pick = useCallback((id: string | null) => { history.replaceState(null, "", id ? "#" + id : location.pathname); setPicked(id); setN((x) => x + 1); }, []);
  const done = useCallback((id: string) => progress[`t-${id}`]?.status === "done", [progress]);

  const spot = picked && !isArea(picked) ? spotOf(picked) : null, area = picked ? (isArea(picked) ? picked : spot!.area) : null;
  const scene = useMemo<Scene>(() => (spot ? { kind: "trail", trail: spot.trail, t: (spot.from + spot.to) / 2, span: Math.max(0.03, (spot.to - spot.from) / 2), free: true, n } : area ? { kind: "face", trail: area, free: true, n } : { kind: "whole", free: true, n }), [picked, n]); // eslint-disable-line react-hooks/exhaustive-deps
  // what is in front of you: what you picked, or wherever you have moved to since
  const look = useMemo(() => { if (!sight) return { level: !picked ? 0 : spot ? 2 : 1, area, t: spot ? (spot.from + spot.to) / 2 : 0, chapter: spot ? picked : null }; if (!sight.level) return { level: 0, area: null, t: 0, chapter: null }; const a = sight.trail as Area, l = STEPS[a]; return { level: sight.level, area: a, t: sight.t, chapter: sight.level === 2 ? l[Math.min(l.length - 1, Math.floor(sight.t * l.length))].chapter : null }; }, [sight, picked]); // eslint-disable-line react-hooks/exhaustive-deps

  const flags = useMemo<Flag[]>(() => {
    const steps = (id: string) => { const s = spotOf(id)!; return STEPS[s.area].slice(s.step - 1, s.step - 1 + Math.round((s.to - s.from) * s.of)); };
    const side = (a: Area, o: Partial<Flag> = {}): Flag => { const l = STEPS[a], d = l.filter((s) => done(s.id)).length; return { key: a, trail: a, t: 0.42, label: SIDE_NAME[a], sub: d ? `${pct(d / l.length)} completed` : "Not started", state: d === l.length ? "done" : d ? "now" : "todo", pri: l.length, onClick: () => pick(a), ...o }; };
    const chapter = (id: string, o: Partial<Flag> = {}): Flag => { const s = spotOf(id)!, l = steps(id), d = l.filter((x) => done(x.id)).length, next = l.some((x) => x.id === STEPS[s.area].find((y) => !done(y.id))?.id); return { key: id, trail: s.trail, t: (s.from + s.to) / 2, label: topicById.get(id)!.title.split(/[:(]/)[0].trim(), sub: d === l.length ? undefined : d ? `${d} of ${l.length} read` : next ? "Next" : undefined, state: d === l.length ? "done" : next ? "now" : "todo", pri: next ? 50 : d && d < l.length ? 30 : 10, onClick: () => pick(id), ...o }; };
    const page = (s: Step, o: Partial<Flag> = {}): Flag => { const p = spotOf(s.id)!, next = STEPS[p.area].find((y) => !done(y.id))?.id === s.id; return { key: s.id, trail: p.trail, t: p.t, label: short(s.title), sub: next ? "Next" : undefined, state: done(s.id) ? "done" : next ? "next" : "todo", href: `/learn/${s.id}`, pri: next ? 50 : 10, ...o }; };
    let out: Flag[];
    if (!look.level || !look.area) out = AREAS.map((a) => side(a.id));
    else if (look.level === 1) out = [...new Set(STEPS[look.area].map((s) => s.chapter))].filter((c) => !hidden.has(c)).map((c, i) => { const f = chapter(c); return { ...f, pri: f.pri! - (i % 4) - i * 0.01 }; });
    else { const l = STEPS[look.area], mid = look.t * l.length; out = l.map((s, i) => ({ s, i })).filter(({ s, i }) => (s.chapter === look.chapter || (sight && Math.abs(i + 0.5 - mid) < 8)) && !hidden.has(s.id)).map(({ s, i }) => page(s, { pri: (s.chapter === look.chapter ? 30 : 10) - Math.abs(i + 0.5 - mid) * 0.5 })); }
    // the row being pointed at in the contents shows up on the mountain, whatever else is labelled
    const h = hot?.replace(/^[ok]:/, ""); if (h && h === hot && !out.some((f) => f.key === h)) { if (isArea(h)) out.push(side(h)); else { const s = spotOf(h); if (s) out.push(topicById.get(h)?.chapter || !s ? page({ id: h, title: topicById.get(h)!.title, chapter: "" }) : chapter(h)); } }
    return out;
  }, [look, hidden, done, pick, hot, sight]);
  useStage(flags, scene);

  const revised = AREAS.reduce((k, a) => k + STEPS[a.id].filter((s) => stageOf(progress[`t-${s.id}`]) === "revised").length, 0), read = AREAS.reduce((k, a) => k + STEPS[a.id].filter((s) => done(s.id)).length, 0), at = look.area ?? was ?? "dsa", next = STEPS[at].find((s) => !done(s.id)) ?? AREAS.flatMap((a) => STEPS[a.id]).find((s) => !done(s.id));
  const crumbs = [{ label: "Journey", go: () => pick(null) }, ...(look.area ? [{ label: SIDE_NAME[look.area], go: () => pick(look.area) }] : []), ...(look.chapter ? [{ label: short(topicById.get(look.chapter)!.title.split(/[:(]/)[0].trim()), go: () => pick(look.chapter) }] : [])];
  return (
    <>
      <MountainMap label="The Learn mountain" crumbs={crumbs} onHome={() => pick(null)} away={!!picked || !!sight} />
      <Beside>
        <TopicTree picked={picked ?? undefined} lit={look.chapter ?? look.area ?? undefined} start={was ?? undefined} onPick={pick} heading={<JourneyTop done={revised} known={read} of={PAGE_COUNT} what="pages" next={next && { href: `/learn/${next.id}`, label: next.title, sub: `Next in ${SIDE_NAME[spotOf(next.id)!.area].replace(/^[A-Z](?=[a-z])/, (c) => c.toLowerCase())}` }} />} />
      </Beside>
    </>
  );
}
