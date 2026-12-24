"use client";
// The landing page, for people who aren't signed in ("/") and for links from outside ("/welcome"). It is told on the app's
// own mountains: every part of the page has a place on them, and the camera flies there as you scroll. Everything on it is
// the real thing (questions, lesson counts, the plan, portfolio designs), apart from the interview, which says it is an example.
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Moon, Sun } from "lucide-react";
import { AREAS, topicById } from "@/content";
import { LAKESIDE, SIDE_NAME, STEPS, spotOf } from "@/lib/landscape/places";
import { CAREER, type Side } from "@/lib/landscape/career";
import { useStage, type Flag, type Scene } from "@/lib/landscape/store";
import { useTheme } from "@/lib/look";
import { XP } from "@/lib/gamify";
import { todayISO } from "@/lib/srs";
import { useStore } from "@/lib/store";
import { goIn } from "@/lib/visit";
import type { Area } from "@/lib/types";
import { btnClass } from "@/components/ui";
import { ASKED, Plan, Question, Run, Sides, Talk, usePace, type Pace, type Picks } from "./Learning";
import { Answers, Hunt, LightUp, Site } from "./Hiring";
import "./welcome.css";

const short = (t: string) => { const s = t.split(/[:(]/)[0].trim(); return s.length > 30 ? s.slice(0, 28).trimEnd() + "…" : s; };
const jump = (id: string) => document.getElementById(id)?.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
/** where the page about the tortoise and the hare stands */
const CYCLE = STEPS.dsa.find((s) => /cycle|fast (and|&) slow/i.test(s.title))?.id ?? STEPS.dsa[0].id;

/** the part of the page that crosses the middle of the window */
function useStop() {
  const [at, setAt] = useState("top");
  useEffect(() => {
    const stops = [...document.querySelectorAll<HTMLElement>("[data-stop-id]")];
    const f = () => { const mid = innerHeight * 0.55; const on = stops.filter((s) => s.getBoundingClientRect().top <= mid).pop(); setAt(on?.dataset.stopId ?? "top"); };
    f(); addEventListener("scroll", f, { passive: true }); addEventListener("resize", f); return () => { removeEventListener("scroll", f); removeEventListener("resize", f); };
  }, []);
  return at;
}

export default function Welcome() {
  const router = useRouter(), path = usePathname(), at = useStop(), theme = useTheme();
  const user = useStore((s) => s.user), ready = useStore((s) => s.ready), progress = useStore((s) => s.progress), activity = useStore((s) => s.activity), ui = useStore((s) => s.settings.ui), setSettings = useStore((s) => s.setSettings), addXp = useStore((s) => s.addXp);
  const [ask, setAsk] = useState(0), [picks, setPicks] = useState<Picks>({}), [side, setSide] = useState<Area>("dsa"), [work, setWork] = useState<Side>("jobs"), [pace, setPace] = useState<Pace>({ weeks: 12, hours: 2 }), [planned, setPlanned] = useState(false);
  const finished = Object.values(progress).filter((p) => p.status === "done").length, known = ready && (!!user || finished > 0 || Object.values(activity).some((d) => d.min > 0 || d.done > 0)), enter = user ? "Open your trail" : known ? "Carry on" : "Look around";

  const go = useCallback((href: string) => { goIn(); if (path === href) scrollTo(0, 0); else router.push(href); }, [path, router]);
  /** into the app, with the plan made here. Someone who already has a plan keeps theirs */
  const start = (use = planned) => { if (use && !known) setSettings({ weeks: pace.weeks, hoursPerDay: pace.hours, startDate: todayISO() }); go("/"); };
  const answer = (id: string, i: number, right: boolean) => { setPicks((p) => ({ ...p, [id]: i })); if (right && ready) addXp(XP.quiz); };
  const showSide = useCallback((a: Area) => { setSide(a); jump("sides"); }, []);

  const [flags, scene] = useMemo<[Flag[], Scene]>(() => {
    const story = { story: true } as const, sides = AREAS.map((a): Flag => ({ key: a.id, trail: a.id, t: 0.42, label: SIDE_NAME[a.id], sub: `${STEPS[a.id].length} lessons`, state: "todo", pri: STEPS[a.id].length, onClick: () => showSide(a.id) }));
    const chapters = (a: Area): Flag[] => [...new Set(STEPS[a].map((s) => s.chapter))].map((c, i): Flag => { const s = spotOf(c)!; return { key: c, trail: a, t: (s.from + s.to) / 2, label: short(topicById.get(c)!.title), state: "todo", pri: 10 - (i % 4) - i * 0.01, onClick: () => go(`/learn/${c}`) }; });
    const planted = ASKED.filter((q) => picks[q.id] !== undefined).map((q): Flag => { const s = spotOf(q.topic)!; return { key: "mine-" + q.id, trail: s.trail, t: s.t, label: "Your flag", sub: short(topicById.get(q.topic)!.title), state: "done", pri: 60 }; });
    const camps = (s: Side): Flag[] => CAREER[s].camps.map((c, i): Flag => ({ key: c.id, trail: s, t: c.t, label: c.label, state: "todo", pri: 10 - i * 0.1 }));
    switch (at) {
      case "try": { const q = ASKED[ask], s = spotOf(q.topic)!, here = planted.find((f) => f.key === "mine-" + q.id); return [here ? [here] : [{ key: "ask-" + q.id, trail: s.trail, t: s.t, label: short(topicById.get(q.topic)!.title), sub: SIDE_NAME[s.area], state: "next", pri: 50 }], { kind: "trail", trail: s.trail, t: s.t, span: 0.14, ...story }]; }
      case "sides": return [[...chapters(side), ...planted.filter((f) => f.trail === side)], { kind: "face", trail: side, ...story }];
      case "run": { const s = spotOf(CYCLE)!; return [[{ key: "cycle", trail: s.trail, t: s.t, label: short(topicById.get(CYCLE)!.title), state: "next", pri: 50 }], { kind: "trail", trail: s.trail, t: s.t, span: 0.14, ...story }]; }
      case "plan": return [[], { kind: "trail", trail: "plan", t: 0.6, span: 0.3, ...story }];
      case "talk": { const m = LAKESIDE.find((l) => l.href === "/mock")!; return [[{ key: "mock", trail: "plan", t: 0, at: m.at, label: m.label, state: "next", pri: 50 }], { kind: "whole", from: 62, ...story }]; }
      case "hunt": return [camps(work), { kind: "face", trail: work, on: "career", ...story }];
      case "site": return [[], { kind: "face", trail: "portfolio", on: "career", ...story }];
      case "light": return [[], { kind: "whole", on: "career", ...story }];
      case "asks": return [[], { kind: "whole", from: 150, on: "career", ...story }];
      case "end": return [camps("jobs").slice(-3), { kind: "trail", trail: "jobs", t: 0.9, span: 0.12, on: "career", ...story }];
      default: return [[...sides, ...planted], { kind: "whole", ...story }];
    }
  }, [at, ask, picks, side, work, go, showSide]);
  useStage(flags, scene);

  const plan = usePace(pace);
  return (
    <div className="wl">
      <header className="wl-bar glass">
        <Link href={path} onClick={() => scrollTo({ top: 0, behavior: "smooth" })} className="display mr-3 text-[21px] font-semibold" style={{ fontStretch: "112%" }}>Ascent</Link>
        <nav aria-label="On this page" className="hidden items-center md:flex">{[["sides", "Lessons"], ["talk", "Mock interviews"], ["hunt", "Job hunt"], ["asks", "Questions"]].map(([id, name]) => <a key={id} href={`#${id}`} onClick={(e) => { e.preventDefault(); jump(id); }}>{name}</a>)}</nav>
        <div className="ml-auto flex items-center gap-1.5">
          <button onClick={() => setSettings({ ui: { ...ui, theme: theme === "dark" ? "light" : "dark" } })} aria-label={theme === "dark" ? "Switch to day" : "Switch to night"} className="icon-b">{theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          {!user && <Link href="/login" className={btnClass("ghost", "md", "text-[15px]")}>Sign in</Link>}
          {at !== "top" && <button onClick={() => start()} className={btnClass("primary", "md", "animate-rise text-[15px]")}>{enter}</button>}
        </div>
      </header>

      <main>
        <section data-stop-id="top" aria-label="What Ascent is" className="wl-sec">
          <div className="wl-in"><div className="w-full max-w-[720px]" data-sky>
            <h1 className="sky">The climb to your next software job</h1>
            <p className="wl-p">Lessons, practice, mock interviews and the job hunt itself, on one trail from the first lesson to the offer.</p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5"><button onClick={() => start()} className={btnClass("primary", "md", "wl-big")}>{enter}</button><button onClick={() => jump("try")} className={btnClass("soft", "md", "wl-big")}>Try one question</button></div>
            <p className="wl-p !mt-4 !text-[15.5px]">{known && !user && finished ? `Your ${finished === 1 ? "finished lesson is" : `${finished} finished lessons and exercises are`} saved in this browser.` : user ? "You’re signed in." : "No account needed."}</p>
          </div></div>
        </section>
        <Question at={ask} setAt={setAsk} picks={picks} onPick={answer} onGo={go} />
        <Sides at={side} setAt={setSide} onGo={go} />
        <Run />
        <Plan pace={pace} setPace={(p) => { setPace(p); setPlanned(true); }} onUse={() => start(true)} guest={!known} />
        <Talk onGo={go} />
        <Hunt at={work} setAt={setWork} onGo={go} />
        <Site />
        <LightUp />
        <Answers />
        <section data-stop-id="end" aria-labelledby="end-h" className="wl-sec">
          <div className="wl-in"><div className="w-full max-w-[720px]" data-sky>
            <h2 id="end-h" className="wl-h !text-[clamp(38px,5.4vw,80px)]">{Object.keys(picks).length ? "You’ve already planted a flag" : "The first step is a short one"}</h2>
            <p className="wl-p">{planned && !known && plan ? `Your plan is ready: ${pace.weeks} weeks at ${pace.hours} ${pace.hours === 1 ? "hour" : "hours"} a day, up to ${plan.end}. It goes in with you.` : "Go in and open a lesson. If it isn’t for you, you’ve still learned something."}</p>
            <div className="mt-7 flex flex-wrap items-center gap-2.5"><button onClick={() => start()} className={btnClass("primary", "md", "wl-big")}>{planned && !known ? "Start this plan" : enter}</button>{!user && <Link href="/login?new" className={btnClass("soft", "md", "wl-big")}>Create an account</Link>}</div>
          </div></div>
        </section>
      </main>
    </div>
  );
}
