"use client";
// Quick checks: a one-minute note, read or listened to, then three easy questions. Each keeps one thing you revised from fading
// (lib/keep.ts). Listening plays one note after another without touching anything.
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, ArrowRight, BookOpenCheck, CheckCheck, CircleHelp, Headphones, Pause, RotateCcw } from "lucide-react";
import { areaOf } from "@/content";
import { GlossaryArea } from "@/components/Glossary";
import { DrillView, promptOf } from "@/components/play/Drills";
import { Button, Empty, PageHead, Pill, btnClass, cn } from "@/components/ui";
import { Md } from "@/components/Md";
import { hash } from "@/lib/drills";
import { useFocus } from "@/lib/focus";
import { XP } from "@/lib/gamify";
import { useItems, useKeep, useTrackTime } from "@/lib/hooks";
import { HOLD_DAYS, heldUntil, revisedOn } from "@/lib/stage";
import { READ_DAYS, keepsTo, passed } from "@/lib/keep";
import { checkOf, type Check } from "@/lib/keep-note";
import { recordAnswer } from "@/lib/play";
import { getKeys } from "@/lib/interview/providers/keys";
import { initPrefs, stop as stopReader, useReader } from "@/lib/reader/narrator";
import { speakable } from "@/lib/reader/speech";
import { hasSpeech, speak, type Speaking } from "@/lib/reader/voice";
import { sfx } from "@/lib/sfx";
import { todayISO } from "@/lib/srs";
import { useStore } from "@/lib/store";
import type { Item } from "@/lib/types";

const day = (iso: string) => new Date(iso + "T12:00:00").toLocaleDateString("en-GB", { day: "numeric", month: "long", ...(iso.slice(0, 4) !== todayISO().slice(0, 4) && { year: "numeric" }) });
const s = (n: number) => (n === 1 ? "" : "s");
/** how many to offer when nothing is fading */
const EARLY = 5;
type Kept = { item: Item; how: "pass" | "read" | "skip"; to: string | null };

export function QuickCheck() {
  const keep = useKeep(), items = useItems(), progress = useStore((x) => x.progress), settled = useStore((x) => x.settled), only = useSearchParams().get("id");
  const one = useMemo(() => (only ? items.find((i) => i.id === only) : undefined), [only, items]);
  // the list is fixed when it starts, so that keeping one doesn't reshuffle the rest
  const [run, setRun] = useState<{ list: Item[]; aloud: boolean } | null>(null), [got, setGot] = useState<Kept[] | null>(null);
  useTrackTime();
  if (run) return <Session key={run.list[0].id} list={run.list} aloud={run.aloud} onEnd={(k) => { setRun(null); setGot(k); }} />;

  if (got?.length) {
    const kept = got.filter((k) => k.how !== "skip"), first = kept.map((k) => k.to!).sort()[0];
    return (
      <Empty title={kept.length ? `${kept.length} kept` : "None kept this time"}>
        <p>{kept.length ? <>{kept.length === 1 ? "It stays" : "They all stay"} completed and revised until at least {day(first)}.</> : "Nothing is lost: they will be here tomorrow."}{kept.length > 0 && kept.length < got.length && ` The other ${got.length - kept.length} will come back.`}</p>
        <div className="mt-5 flex flex-wrap justify-center gap-2">{!only && keep.today.length > 0 && <Button onClick={() => { setGot(null); setRun({ list: keep.today, aloud: false }); }}>{keep.today.length} more for today</Button>}<Link href="/learn/today" className={btnClass("primary")}>Back to today</Link></div>
      </Empty>
    );
  }

  const ready = one && revisedOn(progress[one.id]), list = one ? (ready ? [one] : []) : keep.today.length ? keep.today : keep.all.slice(0, EARLY), n = list.length, early = !one && !keep.today.length;
  if (only && settled && !ready) return <Empty title={one ? "Go over it once first" : "Page not found"}>{one ? <>A quick check keeps something you’ve already revised here.<div className="mt-5"><Link href={one.href} className={btnClass("primary")}>Open {one.title}</Link></div></> : <Link href="/review/quick" className="text-accent underline">See all quick checks</Link>}</Empty>;
  const next = keep.all[0] && heldUntil(progress[keep.all[0].id]);
  return (
    <div>
      <PageHead title={one ? "Quick check" : early ? <>Nothing is<br />fading today</> : <>{n} quick check{s(n)}<br />for today</>} sub={one ? `${one.title}: a one-minute note, then three easy questions.` : early ? (keep.all.length ? `Everything you’ve revised holds for now. The first to fade does so on ${day(next!)}.` : "Finish a lesson or a problem here, and a quick check will come up before it fades.") : `About ${n === 1 ? "a minute" : `${n} minutes`}. ${n === 1 ? "It keeps one thing" : "They keep things"} you’ve revised from fading.`} />
      {n > 0 && (
        <section className="card p-6 sm:p-7">
          <div className="grid gap-6 sm:grid-cols-2 sm:gap-0 sm:divide-x sm:divide-line">
            <div className="flex flex-col items-start sm:pr-7">
              <CircleHelp size={20} className="text-accent" /><h2 className="display mt-3 text-[19px] font-semibold">Read, then answer</h2>
              <p className="mb-5 mt-1.5 text-[14.5px] leading-relaxed text-mute">Three easy questions each. Two right keeps it revised for {HOLD_DAYS} days or more, and longer every time.</p>
              <Button variant="primary" className="mt-auto" onClick={() => setRun({ list, aloud: false })}>{early ? `Do ${n === 1 ? "one" : n} early` : "Start"}<ArrowRight size={15} /></Button>
            </div>
            <div className="flex flex-col items-start sm:pl-7">
              <Headphones size={20} className="text-accent" /><h2 className="display mt-3 text-[19px] font-semibold">Just listen</h2>
              <p className="mb-5 mt-1.5 text-[14.5px] leading-relaxed text-mute">{n === 1 ? "The note is read to you." : "The notes play one after another, hands free."} Each one you hear to the end is kept for {READ_DAYS} days more.</p>
              {canSpeak() ? <Button className="mt-auto" onClick={() => setRun({ list, aloud: true })}><Headphones size={15} />Listen{n > 1 ? ` to all ${n}` : ""}</Button> : <p className="text-[13px] text-faint">This browser can’t read aloud.</p>}
            </div>
          </div>
        </section>
      )}
      {n > 1 && <section className="card mt-6 overflow-hidden"><h2 className="display px-6 pb-3 pt-5 text-[17px] font-semibold">{early ? "First to fade" : "Up next"}</h2><ul className="divide-y divide-line border-t border-line">{list.map((i) => { const to = heldUntil(progress[i.id])!; return <li key={i.id} className="flex items-center gap-3 px-6 py-3 text-[14.5px]"><span className="h-2 w-2 shrink-0 rounded-full" style={{ background: areaOf(i.area).color }} /><span className="min-w-0 flex-1 truncate font-medium">{i.title}</span><span className="shrink-0 text-[13px] text-mute">{to < todayISO() ? "Faded" : `Holds until ${day(to)}`}</span></li>; })}</ul></section>}
      {!n && !only && <Link href="/learn/today" className={btnClass("primary")}>Back to today</Link>}
    </div>
  );
}
const canSpeak = () => hasSpeech() || !!getKeys().openai;

function Session({ list, aloud, onEnd }: { list: Item[]; aloud: boolean; onEnd: (k: Kept[]) => void }) {
  const [i, setI] = useState(0), [turn, setTurn] = useState(0), [auto, setAuto] = useState(aloud), kept = useRef<Kept[]>([]), item = list[i];
  const custom = useStore((x) => x.custom), focus = useFocus(), [today] = useState(todayISO), [got, setGot] = useState<{ key: string; c: Check } | null>(null), [err, setErr] = useState(false), key = `${item.id}:${turn}`;
  useEffect(() => {
    let live = true;
    checkOf(item, custom, today, turn, focus).then((c) => live && setGot({ key, c }), () => live && setErr(true));
    return () => { live = false; };
  }, [key, item, custom, today, turn, focus]);
  // a pass is saved the moment it is earned, so leaving on the result screen loses nothing
  const mark = useCallback((how: Kept["how"]) => {
    const st = useStore.getState(); if (how !== "skip") { st.keep(item.id, how); st.addXp(how === "pass" ? XP.review : XP.quiz); }
    kept.current.push({ item, how, to: heldUntil(useStore.getState().progress[item.id]) });
  }, [item]);
  const next = useCallback((how?: Kept["how"]) => {
    if (how) mark(how);
    if (i + 1 < list.length) { setI(i + 1); setTurn(0); setErr(false); window.scrollTo({ top: 0 }); } else onEnd(kept.current);
  }, [mark, i, list.length, onEnd]);
  const check = got?.key === key ? got.c : null;
  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-5 flex items-center gap-4">
        <button onClick={() => onEnd(kept.current)} className="text-[13px] text-mute hover:text-text">{list.length > 1 ? "End here" : "Close"}</button>
        <div className="bar h-1.5 flex-1"><motion.div className="h-full rounded-full bg-accent" animate={{ width: `${(i / list.length) * 100}%` }} /></div>
        <span className="num text-[13px] text-mute">{i + 1} of {list.length}</span>
      </div>
      {err ? <Empty title="This one didn’t load">Check your connection.<div className="mt-5"><Button onClick={() => next("skip")}>Skip it</Button></div></Empty>
        : check ? <One key={key} item={item} check={check} today={today} auto={auto} setAuto={setAuto} onDone={next} onPass={mark} onRetry={() => setTurn((t) => t + 1)} asking={turn > 0} last={i + 1 === list.length} />
        : <div className="card h-80 animate-pulse-soft" aria-busy />}
    </div>
  );
}

function One({ item, check, today, auto, setAuto, onDone, onPass, onRetry, asking, last }: { item: Item; check: Check; today: string; auto: boolean; setAuto: (on: boolean) => void; onDone: (how?: Kept["how"]) => void; onPass: (how: "pass") => void; onRetry: () => void; /** a second go skips the note */ asking: boolean; last: boolean }) {
  const a = areaOf(item.area), [q, setQ] = useState<number>(asking && check.qs.length ? 0 : -1), [res, setRes] = useState<boolean[]>([]), [line, setLine] = useState(-1), [quiet, setQuiet] = useState(false);
  const p = useStore((x) => x.progress[item.id]), sound = useStore((x) => x.settings.play?.sound ?? true), top = useRef<HTMLDivElement>(null);
  const cur = q >= 0 ? check.qs[q] : undefined, answered = res[q] !== undefined, over = q >= 0 && q >= check.qs.length, right = res.filter(Boolean).length, ok = over && passed(right, check.qs.length);

  // hands free: each part of the note in turn, then on to the next note
  const done = useRef(onDone); useEffect(() => { done.current = onDone; });
  useEffect(() => {
    if (!auto || q >= 0) return;
    let live = true, now: Speaking | null = null; initPrefs(); stopReader(); const from = performance.now(), prefs = useReader.getState().prefs, text = check.say.map((x) => speakable(x));
    void (async () => {
      for (let k = 0; k < text.length && live; k++) { setLine(k); now = speak(text[k], prefs, () => {}); if ((await now.done) === "stopped" && live) { live = false; setLine(-1); setAuto(false); return; } }
      if (!live) return; setLine(-1);
      // a browser that refuses to speak ends at once: that isn't listening
      if (performance.now() - from < text.join(" ").length * 12) { setQuiet(true); setAuto(false); } else done.current("read");
    })();
    return () => { live = false; now?.stop(); setLine(-1); };
  }, [auto, check, q, setAuto]);
  useEffect(() => { if (line > 0) document.querySelector(`[data-line="${line}"]`)?.scrollIntoView({ block: "center", behavior: "smooth" }); }, [line]);

  const go = useCallback(() => { setQ((x) => x + 1); top.current?.scrollIntoView({ block: "nearest" }); }, []);
  useEffect(() => {
    if (!answered) return;
    const h = (e: KeyboardEvent) => { if (e.key === "Enter" && !(e.target as HTMLElement).closest("a,button")) { e.preventDefault(); go(); } }, t = setTimeout(() => window.addEventListener("keydown", h), 120);
    return () => { clearTimeout(t); window.removeEventListener("keydown", h); };
  }, [answered, go]);
  const reported = useRef(false);
  useEffect(() => { if (!over || reported.current) return; reported.current = true; sfx("finish", sound); if (ok) onPass("pass"); else useStore.getState().keep(item.id, "miss"); }, [over, ok, item.id, sound, onPass]);

  const until = (how: "pass" | "read") => day(keepsTo(p, how, today)), why = cur && "why" in cur.d ? cur.d.why : "", lit = (k: number) => cn("rounded-lg px-3 py-2 transition-colors", line === k && "bg-accent/10");
  const readMore = keepsTo(p, "read", today) > (heldUntil(p) ?? "");
  return (
    <GlossaryArea area={item.area}>
      <div ref={top} className="card scroll-mt-24 p-5 sm:p-7">
        <div className="mb-3 flex flex-wrap items-center gap-2"><Pill color={a.color}>{a.short}</Pill><Pill className="border-line text-mute">{item.kind === "topic" ? "Lesson" : item.kind === "design" ? "Design" : "Problem"}</Pill>{q >= 0 && !over && <span className="num ml-auto text-[13px] text-mute">Question {q + 1} of {check.qs.length}</span>}</div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={over ? "end" : q} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
            {q < 0 ? <>
              <h1 className="display text-2xl font-semibold">{item.title}</h1>
              {check.lead && <div data-line={0} className={cn("-mx-3 mt-1", lit(0))}><Md math={check.math} className="text-[15px] text-mute [&_p]:my-0">{check.lead}</Md></div>}
              <dl className="-mx-3 mt-4 space-y-1.5">{check.facts.map(([f, x], k) => <div key={k} data-line={k + 1} className={lit(k + 1)}><dt className="text-[14px] text-mute"><Md math={check.math} className="[&_p]:my-0">{f}</Md></dt><dd className="mt-0.5 text-[15.5px] font-medium leading-relaxed"><Md math={check.math} className="[&_p]:my-0">{x}</Md></dd></div>)}</dl>
              {check.trap && <div data-line={check.facts.length + 1} className={cn("-mx-3 mt-3 flex gap-2.5", lit(check.facts.length + 1))}><AlertTriangle size={16} className="mt-1 shrink-0 text-warn" /><Md math={check.math} className="min-w-0 text-[14.5px] [&_p]:my-0">{check.trap}</Md></div>}
              {quiet && <p role="alert" className="notice is-warn mt-4 p-3 text-[13.5px]">Your browser didn’t read it aloud. You can read it here instead.</p>}
              <div className="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-5">
                {auto ? <Button variant="primary" onClick={() => setAuto(false)}><Pause size={15} />Stop reading</Button> : <>
                  {check.qs.length > 0 && <Button variant="primary" onClick={go}>Ask me {check.qs.length === 1 ? "a question" : `${check.qs.length} questions`}<ArrowRight size={15} /></Button>}
                  {readMore && <Button variant={check.qs.length ? "soft" : "primary"} onClick={() => onDone("read")}><BookOpenCheck size={15} />I’ve read it</Button>}
                  {canSpeak() && <Button variant="ghost" onClick={() => { setQuiet(false); setAuto(true); }}><Headphones size={15} />Listen</Button>}
                  <Button variant="ghost" onClick={() => onDone("skip")}>Skip</Button></>}
              </div>
              <p className="mt-3 text-[13px] text-mute">{check.qs.length > 0 && <>Answering keeps it until {until("pass")}. </>}{readMore && <>Reading or listening keeps it until {until("read")}.</>}</p>
            </> : cur ? <>
              <h2 className="display mb-4 text-[19px] font-semibold leading-snug">{promptOf(cur.d)}</h2>
              {cur.d.kind === "pick" && cur.d.code && <pre className="code mb-4 overflow-x-auto text-[13px]">{cur.d.code}</pre>}
              <DrillView d={cur.d} done={answered} seed={hash(`${item.id}:${q}`)} onAnswer={(good, picked) => { if (answered) return; recordAnswer(cur, good, undefined, picked); sfx(good ? "right" : "wrong", sound); setRes((x) => [...x, good]); }} />
              <div aria-live="polite">{answered && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className={cn("notice mt-4 flex flex-col gap-3 p-4 sm:flex-row sm:items-center", res[q] ? "is-ok" : "is-bad")}>
                <div className="min-w-0 flex-1"><div className={cn("text-[14px] font-bold", res[q] ? "text-ok" : "text-bad")}>{res[q] ? "That’s right" : "Not this one"}</div>{why && <p className="mt-1 text-[14px] leading-relaxed">{cur.d.kind === "multi" ? <>The two mixed up go like this. {why}</> : why}</p>}</div>
                <Button variant="primary" className="shrink-0" onClick={go}>{q + 1 < check.qs.length ? "Next" : "Finish"}<ArrowRight size={15} /></Button>
              </motion.div>}</div>
            </> : <div className="py-4 text-center">
              {ok ? <CheckCheck size={34} className="mx-auto text-ok" /> : <RotateCcw size={30} className="mx-auto text-warn" />}
              <h2 className="display mt-3 text-2xl font-semibold">{ok ? "Kept" : "Not quite there"}</h2>
              <p className="mx-auto mt-2 max-w-md text-[15px] leading-relaxed text-mute">{right} of {check.qs.length} right. {ok ? `${item.title} stays revised until ${until("pass")}.` : "It costs you nothing. Try three other questions, or open the page for a proper look."}</p>
              <div className="mt-5 flex flex-wrap justify-center gap-2">{ok ? <Button variant="primary" autoFocus onClick={() => onDone()}>{last ? "Done" : "Next one"}<ArrowRight size={15} /></Button> : <><Button variant="primary" onClick={onRetry}><RotateCcw size={15} />Try again</Button><Link href={item.kind === "topic" ? `${item.href}#revise` : item.href} className={btnClass("soft")}>Open the page</Link><Button variant="ghost" onClick={() => onDone("skip")}>Leave it for later</Button></>}</div>
            </div>}
          </motion.div>
        </AnimatePresence>
      </div>
    </GlossaryArea>
  );
}
