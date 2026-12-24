"use client";
// Something new: a question to answer here, and things you haven't opened. The same all day, unless you ask for others.
import Link from "next/link";
import { useMemo, useState } from "react";
import { Building2, Briefcase, Gamepad2, GraduationCap, Shuffle, type LucideIcon } from "lucide-react";
import { TOPICS, areaOf, subsOf } from "@/content";
import { COMPANY_LIST } from "@/content/companies/registry";
import { hash } from "@/lib/drills";
import { inFocus, useFocus, useHidden } from "@/lib/focus";
import { GAMES } from "@/lib/games";
import { fmtMin } from "@/components/ui";
import { Head } from "../Head";
import { Ask, NeedsYou, Panel, Trail, dayName } from "../parts";
import type { HomeData } from "../useHome";

const KEY = "ascent:home-turn";
export default function Daily({ h }: { h: HomeData }) {
  const hidden = useHidden(), focus = useFocus(), [turn, setTurn] = useState(() => { try { const [d, n] = (sessionStorage.getItem(KEY) ?? "").split("|"); return d === h.today ? +n || 0 : 0; } catch { return 0; } });
  const more = () => { setTurn(turn + 1); try { sessionStorage.setItem(KEY, `${h.today}|${turn + 1}`); } catch { /* private mode */ } };
  const l = useMemo(() => {
    const at = <T,>(list: T[], of: string): T | undefined => list[(hash(`${of}:${h.today}`) + turn) % Math.max(1, list.length)];
    const open = TOPICS.filter((t) => h.settings.areas[t.area] && !hidden.has(t.id)).flatMap((t) => { const p = subsOf(t.id); return p.length ? p : [t]; }).filter((t) => t.tier <= 2 && !hidden.has(t.id) && !h.progress[`t-${t.id}`]);
    // spread over the subjects, so a day on system design is followed by something else
    const areas = [...new Set(open.map((t) => t.area))], area = areas[(hash(`area:${h.today}`) + turn) % Math.max(1, areas.length)], lesson = at(open.filter((t) => t.area === area), "lesson"), co = at(COMPANY_LIST.filter((c) => inFocus(c.id, focus) && !h.progress[`t-${c.qpage}`]), "company"), game = at(GAMES, "game");
    const out: { icon: LucideIcon; what: string; title: string; sub: string; href: string }[] = [];
    if (lesson) out.push({ icon: GraduationCap, what: `A lesson you haven’t opened, ${areaOf(lesson.area).short}, ${fmtMin(lesson.est)}`, title: lesson.title, sub: lesson.blurb, href: `/learn/${lesson.id}` });
    if (co) out.push({ icon: Building2, what: "A company to read up on", title: `What ${co.name} asks`, sub: "Questions people were asked there, by round", href: `/learn/${co.qpage}` });
    if (game) out.push({ icon: Gamepad2, what: "A quick game", title: game.title, sub: game.blurb, href: "/play" });
    if (h.lead) out.push({ icon: Briefcase, what: "A job that fits what you follow", title: h.lead.title, sub: h.lead.sub, href: "/career/find" });
    return out;
  }, [h.today, h.settings.areas, h.progress, h.lead, hidden, focus, turn]);
  return (
    <div className="hm">
      <Head h={h} tall={48} title={<>Something new<br />for {dayName(h.today, { weekday: "long" })}</>} />
      <div className="hm-two">
        <Ask turn={turn} fresh title="Can you answer this?" />
        <Panel id="picks" title="Not opened yet" aside={<button onClick={more} className="inline-flex items-center gap-1.5 !text-accent font-medium"><Shuffle size={15} />Show others</button>}>
          <ul aria-live="polite">{l.map((x) => <li key={x.what.split(",")[0]}><Link href={x.href} className="hm-row !items-start"><x.icon size={20} strokeWidth={1.9} className="mt-6" /><span className="t"><small className="!mt-0">{x.what}</small><b>{x.title}</b><small className="line-clamp-2!">{x.sub}</small></span></Link></li>)}</ul>
        </Panel>
      </div>
      <div className="hm-two is-even"><NeedsYou h={h} show={4} /><Trail h={h} /></div>
    </div>
  );
}
