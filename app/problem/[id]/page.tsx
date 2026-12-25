"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { BookOpen, Check, ExternalLink, Eye, EyeOff, HelpCircle, Lightbulb, MessageSquareText, Mic, NotebookPen, Shuffle, Sparkles, TimerReset } from "lucide-react";
import { useStore } from "@/lib/store";
import { VideoEmbed } from "@/components/References";
import { AskedAt } from "@/components/companies/CompanyBank";
import { ProblemVideos } from "@/components/VideoLibrary";
import { TreeLayout } from "@/components/tree/TreeRail";
import { TrailBar, TrailNext } from "@/components/TodayTrail";
import { pageOfProblem } from "@/components/tree/model";
import { useItems, useProblem, useStopwatch, useTrackTime } from "@/lib/hooks";
import { aiReady, generateTwists, hint as aiHint, reviewCode } from "@/lib/ai";
import { areaOf, lcLink, problemItem, topicById } from "@/content";
import { CodeEditor, ConfidencePick, FeedbackView, LANGS, NeedAI, RatingBar, Spinner } from "@/components/Work";
import { Button, DIFF, Empty, Pill, Tabs, cn, fmtClock, btnClass } from "@/components/ui";
import { Opening } from "@/components/landscape/Opening";
import { NextInChapter, PastSolutions } from "@/components/practice";
import { codeOf, isSolved, packCode, ratingFor } from "@/lib/solve";
import { nextReview } from "@/lib/srs";
import type { Feedback, Progress, Rating, Settings } from "@/lib/types";

const STARTER: Record<Settings["lang"], string> = {
  cpp: "// Write your solution as you would on a shared doc: no compiler, no autocomplete.\nclass Solution {\npublic:\n    \n};\n",
  java: "// Write your solution as you would on a shared doc: no compiler, no autocomplete.\nclass Solution {\n    \n}\n",
  python: "# Write your solution as you would on a shared doc: no interpreter, no autocomplete.\nclass Solution:\n    pass\n",
  javascript: "// Write your solution as you would on a shared doc: no runtime, no autocomplete.\nfunction solve() {\n  \n}\n",
};
const LIMIT = 45 * 60;

function Reveal({ items, label, icon: Icon, color, oneByOne }: { items: string[]; label: string; icon: typeof Eye; color: string; oneByOne?: boolean }) {
  const [n, setN] = useState(0);
  if (!items.length) return <p className="text-[13.5px] text-faint">Nothing here yet. Use “Generate more with AI” below.</p>;
  const shown = oneByOne ? items.slice(0, n) : n ? items : [];
  return (
    <div>
      <ul className="space-y-2">
        <AnimatePresence initial={false}>
          {shown.map((x, i) => (
            <motion.li key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="flex gap-2.5 rounded-xl border border-line bg-panel2 px-3.5 py-2.5 text-[14px] leading-relaxed">
              <Icon size={15} className="mt-1 shrink-0" style={{ color }} />{x}
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
      {shown.length < items.length && <Button size="sm" className="mt-2.5" onClick={() => setN((x) => x + 1)}><Eye size={14} />{oneByOne ? (n ? `Next ${label} (${n}/${items.length})` : `Show first ${label}`) : `Reveal ${items.length} ${label}s`}</Button>}
    </div>
  );
}

function LcLink({ lc, href, prem }: { lc: number; href?: string; prem?: boolean }) {
  const link = lcLink(lc);
  const url = href ?? link.url, premium = prem ?? link.premium;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" title={premium ? "Needs a LeetCode Premium subscription" : undefined} className="ml-auto flex items-center gap-1.5 text-[12px] text-faint hover:text-mute">
      LeetCode {lc}{premium && <span className="rounded border border-warn/40 px-1 text-[10px] text-warn">Premium</span>}<ExternalLink size={11} />
    </a>
  );
}

export default function ProblemPage() {
  const { id } = useParams<{ id: string }>();
  const p = useProblem(id);
  const items = useItems();
  // extra problems are outside the plan until started, so they may not be in the item list yet
  const item = useMemo(() => items.find((i) => i.id === id) ?? (p ? problemItem(p) : undefined), [items, id, p]);
  const settings = useStore((s) => s.settings);
  const setSettings = useStore((s) => s.setSettings);
  const prog = useStore((s) => s.progress[id]);
  const note = useStore((s) => s.notes[id]?.body ?? "");
  const extra = useStore((s) => s.notes[`${id}:gen`]?.body);
  const { setNote, patch, complete, addAttempt } = useStore.getState();
  const attempts = useStore((s) => s.attempts);
  const lastAttempt = attempts.find((a) => a.item === id && a.kind === "code");
  const solved = isSolved(id, prog, attempts);
  // blind is about recognising the pattern of a question you haven't solved; the button changes it for this question only
  const [blindHere, setBlindHere] = useState<boolean | null>(null), blind = blindHere ?? (settings.blind && !solved);
  const before = useRef<{ p: Progress | undefined; rating: Rating } | null>(null); // as it was before a correct review finished it
  const [autoRated, setAutoRated] = useState<Rating | undefined>();

  const [tab, setTab] = useState<"clarify" | "hints" | "approaches" | "twists" | "notes">("clarify");
  const [code, setCode] = useState("");
  const [explain, setExplain] = useState("");
  const [conf, setConf] = useState<number | undefined>();
  const [fb, setFb] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState<"" | "review" | "hint" | "gen">("");
  const [err, setErr] = useState("");
  const [aiHints, setAiHints] = useState<string[]>([]);
  const [showApproaches, setShowApproaches] = useState(false);
  const [sec, setSec] = useStopwatch(true);
  const [noteDraft, setNoteDraft] = useState<string | null>(null);
  useTrackTime();

  useEffect(() => {
    setCode(lastAttempt ? codeOf(lastAttempt.input).code : STARTER[settings.lang]);
    setBlindHere(null); setAutoRated(undefined); before.current = null;
    setFb(null); setConf(undefined); setAiHints([]); setShowApproaches(false); setSec(0); setErr(""); setNoteDraft(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  if (!p || !item) return <Empty title="Problem not found">It may be an imported problem that has not synced to this device yet. <Link href="/learn" className="text-accent underline">Back to the map</Link></Empty>;
  const gen = extra ? (JSON.parse(extra) as { clarify: string[]; twists: string[]; followUps: string[] }) : null;
  const topic = topicById.get(p.topic);
  const ready = aiReady(settings);
  const untouched = code.trim() === STARTER[settings.lang].trim() || code.trim().length < 20;
  const over = sec > LIMIT;

  const run = async (kind: "review" | "hint" | "gen") => {
    setBusy(kind); setErr("");
    try {
      if (kind === "review") {
        const f = await reviewCode(settings, p, code, settings.lang, explain);
        setFb(f);
        addAttempt(id, "code", packCode(code, explain), f);
        const extra = { score: f.score, conf, time: (prog?.time ?? 0) + sec };
        if (f.verdict === "correct" && prog?.status !== "done") {
          const rating = ratingFor(f);
          before.current = { p: prog, rating };
          setAutoRated(rating);
          complete(item, rating, extra);
        } else patch(id, { ...extra, status: prog?.status === "done" ? "done" : "doing" });
      } else if (kind === "hint") {
        const h = await aiHint(settings, p, untouched ? "" : code, [...p.hints, ...aiHints]);
        setAiHints((x) => [...x, h.trim()]);
      } else {
        const g = await generateTwists(settings, p.title, p.statement, [...p.twists, ...p.followUps, ...(gen?.twists ?? [])]);
        setNote(`${id}:gen`, JSON.stringify({ clarify: [...(gen?.clarify ?? []), ...(g.clarify ?? [])], twists: [...(gen?.twists ?? []), ...(g.twists ?? [])], followUps: [...(gen?.followUps ?? []), ...(g.followUps ?? [])] }));
        setTab("twists");
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy("");
    }
  };

  const sub = p.sub ? topicById.get(p.sub) : undefined;
  const hasVideos = !!p.lc || !!p.video;
  return (
    <TreeLayout current={pageOfProblem(p.id) ?? p.topic} wide opening={
      <Opening tall={56} title={p.title} trail={blind ? [{ href: "/practice", label: "Practice" }, { href: "/practice/questions", label: "Questions" }] : [{ href: "/learn", label: "Journey" }, { href: `/learn/${p.topic}`, label: topic?.title ?? "Chapter" }, ...(sub ? [{ href: `/learn/${sub.id}`, label: sub.title }] : [])]}
        meta={<><Pill color={DIFF[p.diff].color}>{DIFF[p.diff].label}</Pill>{p.tier === 1 && <Pill className="border-line text-mute">Core</Pill>}{prog?.status === "done" && <Pill color="var(--color-ok)"><Check size={13} />Done</Pill>}</>}
        actions={<>{!p.custom && <Link href={`/mock?kind=coding&q=${p.id}&from=/problem/${p.id}`} className={btnClass("primary")}><Mic size={16} />Mock interview on this</Link>}{!blind && <Link href={`/learn/${sub?.id ?? p.topic}`} className={btnClass()}><BookOpen size={16} />Read the lesson</Link>}<Link href="/practice/questions" className={btnClass()}>All questions</Link></>} />}>
    <div className="space-y-5">
      <TrailBar current={item.id} />
      <div className="flex flex-wrap items-center justify-end gap-3">
        <div data-sky className="flex items-center gap-2">
          <button onClick={() => setBlindHere(!blind)} aria-pressed={blind} title={`Blind mode hides the topic so you must recognise the pattern yourself. This changes it for this question only.${solved && !blind && settings.blind ? " It is off here because you have solved it." : ""}`} className={cn("flex h-9 items-center gap-1.5 rounded-xl border px-3 text-[13px] font-medium", blind ? "border-craft/50 bg-craft/10 text-craft" : "border-line text-mute hover:text-text")}>{blind ? <EyeOff size={14} /> : <Eye size={14} />}Blind mode</button>
          <div className={cn("num flex h-9 items-center gap-2 rounded-xl border px-3 font-mono text-[13px]", over ? "border-bad/50 bg-bad/10 text-bad" : sec > LIMIT * 0.75 ? "border-warn/50 text-warn" : "border-line text-mute")} title="A real round is 45 minutes">
            <TimerReset size={14} />{fmtClock(sec)}<span className="text-faint">/ 45:00</span>
            <button onClick={() => setSec(0)} className="text-faint hover:text-text" aria-label="Reset timer">↺</button>
          </div>
        </div>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        {/* left: the question */}
        <div className="min-w-0 space-y-5">
          <section className="card p-6">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <Pill color={DIFF[p.diff].color}>{DIFF[p.diff].label}</Pill>
              {!blind && topic && <Pill color={areaOf("dsa").color}>{topic.title}</Pill>}
              {p.tier === 1 && <Pill className="border-line text-mute">Core</Pill>}
              {p.custom && <Pill className="border-line text-mute">From your notes</Pill>}
              {p.extra && <Pill className="border-line text-mute">Extra practice</Pill>}
              {p.company && <Pill className="border-line text-mute">Company question</Pill>}
              {prog?.status === "done" && <Pill color="var(--color-ok)"><Check size={12} />Done</Pill>}
              {p.lc && <LcLink lc={p.lc} href={p.extra || p.company ? p.url : undefined} prem={p.extra || p.company ? p.premium : undefined} />}
            </div>
            {!blind && <AskedAt refId={p.company && !p.lc ? p.id : p.lc ? `lc${p.lc}` : p.id} lc={p.lc} className="mt-2" />}
            {p.extra ? (
              <>
                <p className="mt-3 text-[14.5px] leading-relaxed text-mute">{p.prep ? "Extra practice from the Google practice notes: read the statement on LeetCode, solve it here, and review the technique page it sits on." : "Extra practice: this page exists because one of your channels has a walkthrough of it. Read the statement on LeetCode, solve it here, then unlock the walkthroughs under Approaches."}</p>
                <a href={p.url} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 rounded-xl border border-line px-3.5 py-2 text-[13.5px] font-medium hover:border-accent/50 hover:text-accent">Open the statement on LeetCode<ExternalLink size={13} /></a>
                <p className="mt-3 text-[12.5px] text-faint">It joins your review schedule once you rate it; until then it stays outside the plan.</p>
              </>
            ) : (
              <>
                <p className="mt-3 text-[15.5px] leading-relaxed text-text">{p.statement}</p>
                <p className="mt-4 rounded-xl border border-line bg-bg/60 p-3 text-[12.5px] leading-relaxed text-mute">This statement is underspecified on purpose, as it would be in the room. Start by asking the clarifying questions <i>you</i> think matter, then compare with the list below.</p>
              </>
            )}
          </section>

          <section className="card p-5">
            <Tabs value={tab} onChange={setTab} tabs={[
              { id: "clarify", label: "Clarify" }, { id: "hints", label: "Hints" }, { id: "approaches", label: "Approaches" },
              { id: "twists", label: "Twists & follow-ups" }, { id: "notes", label: <span className="flex items-center gap-1">Notes{note && <span className="h-1.5 w-1.5 rounded-full bg-accent" />}</span> },
            ]} />
            <div className="mt-4">
              {tab === "clarify" && <><p className="mb-3 text-[13px] text-mute">Write your own questions first. Then reveal what a strong candidate asks.</p><Reveal items={[...p.clarify, ...(gen?.clarify ?? [])]} label="question" icon={HelpCircle} color="var(--color-hld)" /></>}
              {tab === "hints" && (
                <>
                  <p className="mb-3 text-[13px] text-mute">Hints come one at a time, smallest nudge first. Each one you take is worth noting when you rate yourself.</p>
                  <Reveal items={[...p.hints, ...aiHints]} label="hint" icon={Lightbulb} color="var(--color-warn)" oneByOne />
                  {ready && <Button size="sm" variant="ghost" className="mt-2" disabled={!!busy} onClick={() => run("hint")}>{busy === "hint" ? <Spinner label="Thinking" /> : <><Sparkles size={14} />Ask for a nudge based on my code</>}</Button>}
                </>
              )}
              {tab === "approaches" && (
                p.approaches.length === 0 && !hasVideos ? <p className="text-[13.5px] text-faint">No reference approaches for imported problems. Your own notes are under Notes; the AI reviewer can still check your code.</p> :
                !showApproaches ? (
                  <div className="rounded-xl border border-dashed border-line p-5 text-center">
                    <p className="text-[13.5px] text-mute">{p.approaches.length ? `${p.approaches.length} approach${p.approaches.length > 1 ? "es" : ""}${hasVideos && !blind ? " and the video walkthroughs" : ""} hidden.` : "The video walkthroughs are hidden."} Seeing them before you try turns recall into recognition, and recognition does not survive an interview.</p>
                    <Button size="sm" className="mt-3" onClick={() => setShowApproaches(true)}><Eye size={14} />I have tried: show {p.approaches.length ? "approaches" : "walkthroughs"}</Button>
                  </div>
                ) : (
                  <div className="space-y-2.5">
                    {p.approaches.map((a, i) => (
                      <motion.div key={a.name} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.06 }} className="rounded-xl border border-line bg-panel2 p-4">
                        <div className="flex flex-wrap items-center justify-between gap-2"><span className="font-semibold">{a.name}</span><span className="flex gap-1.5 font-mono text-[11.5px]"><span className="rounded-md border border-line px-1.5 py-0.5 text-dsa">{a.time}</span><span className="rounded-md border border-line px-1.5 py-0.5 text-mute">{a.space} space</span></span></div>
                        <p className="mt-1.5 text-[13.5px] leading-relaxed text-text">{a.idea}</p>
                      </motion.div>
                    ))}
                    {blind ? (hasVideos && <p className="rounded-xl border border-line bg-bg/60 p-3 text-[12.5px] text-mute">Walkthrough videos are hidden in blind mode: their titles name the pattern. Turn it off above to watch them.</p>)
                      : p.lc ? <div className="pt-1"><ProblemVideos lc={p.lc} /></div>
                      : p.video && <div className="pt-1"><div className="mb-2 text-[11px] font-semibold text-faint">Walkthrough</div><VideoEmbed r={p.video} compact /></div>}
                    {p.approaches.length > 1 && <p className="text-[12.5px] text-mute">Bias check: can you say when each alternative is the <i>better</i> choice? Interviewers ask “why not the other one?”</p>}
                  </div>
                )
              )}
              {tab === "twists" && (
                <div className="space-y-5">
                  <div><div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-craft"><Shuffle size={13} />How the interviewer departs from LeetCode</div><Reveal items={[...p.twists, ...(gen?.twists ?? [])]} label="twist" icon={Shuffle} color="var(--color-craft)" oneByOne /></div>
                  <div><div className="mb-2 flex items-center gap-1.5 text-[12px] font-semibold text-accent"><MessageSquareText size={13} />Follow-up questions</div><Reveal items={[...p.followUps, ...(gen?.followUps ?? [])]} label="follow-up" icon={MessageSquareText} color="var(--color-accent)" oneByOne /></div>
                  {ready ? <Button size="sm" disabled={!!busy} onClick={() => run("gen")}>{busy === "gen" ? <Spinner label="Generating" /> : <><Sparkles size={14} />Generate more with AI</>}</Button> : <NeedAI />}
                </div>
              )}
              {tab === "notes" && (
                <div>
                  <p className="mb-2 flex items-center gap-1.5 text-[13px] text-mute"><NotebookPen size={14} />Private to your account. Imported practice notes appear here.</p>
                  <textarea value={noteDraft ?? note} onChange={(e) => setNoteDraft(e.target.value)} onBlur={() => noteDraft !== null && noteDraft !== note && setNote(id, noteDraft)} placeholder="Key insight, the bug you made, what you would say differently next time…" aria-label="Notes"
                    className="h-72 w-full resize-y rounded-xl border border-line bg-bg p-3.5 font-mono text-[12.5px] leading-relaxed outline-none focus:border-accent/60" />
                  <div className="mt-1 text-[11.5px] text-faint">Saved when you click away.</div>
                </div>
              )}
            </div>
          </section>
        </div>

        {/* right: the work */}
        <div className="min-w-0 space-y-5">
          <section className="card space-y-4 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <ConfidencePick value={conf} onChange={setConf} />
              <select value={settings.lang} aria-label="Language" onChange={(e) => { const l = e.target.value as Settings["lang"]; if (untouched) setCode(STARTER[l]); setSettings({ lang: l }); }} className="h-9 rounded-xl border border-line bg-panel2 px-2.5 text-[13px] outline-none">
                {LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}
              </select>
            </div>
            <div id="your-code"><CodeEditor value={code} onChange={setCode} lang={settings.lang} minHeight="380px" /></div>
            <label className="block">
              <span className="mb-1.5 block text-[13px] text-mute">Explain your approach and complexity, as you would say it aloud (it is part of the score)</span>
              <textarea value={explain} onChange={(e) => setExplain(e.target.value)} rows={3} placeholder="I keep a window [l, r] with at most k distinct… Time O(n) because each pointer only moves forward; space O(k)." className="w-full resize-y rounded-xl border border-line bg-bg p-3 text-[13.5px] leading-relaxed outline-none focus:border-accent/60" />
            </label>
            {ready ? (
              <div className="flex flex-wrap items-center gap-3">
                <Button variant="primary" disabled={!!busy || untouched} onClick={() => run("review")}>{busy === "review" ? <Spinner label="Reviewing your code" /> : <><Sparkles size={15} />Verify with AI</>}</Button>
                <span className="text-[12px] text-faint">{untouched ? "Write a solution first." : `Reviewed by ${settings.provider === "local" ? "local-server" : settings.provider} · ${settings[`${settings.provider}Model` as "geminiModel"]}`}</span>
              </div>
            ) : <NeedAI />}
            {err && <p role="alert" className="rounded-xl border border-bad/30 bg-bad/10 p-3 text-[13px] text-bad">The review did not complete: {err}</p>}
          </section>

          {fb && <FeedbackView f={fb} predicted={conf} />}
          <PastSolutions key={id} id={id} load={(c) => { setCode(c); document.getElementById("your-code")?.scrollIntoView({ block: "center", behavior: "smooth" }); }} />

          <RatingBar done={prog?.status === "done"} suggested={fb ? ratingFor(fb) : undefined} solved={autoRated}
            onRate={(r) => {
              // a different answer to the same try: schedule it from where it was, not as a second review
              if (before.current) { patch(id, nextReview(before.current.p, r)); setAutoRated(r); return; }
              complete(item, r, { conf, time: (prog?.time ?? 0) + sec, ...(fb ? { score: fb.score } : {}) });
            }} />
          <NextInChapter id={id} blind={blind} />
          <TrailNext current={item.id} />
        </div>
      </div>
    </div>
    </TreeLayout>
  );
}
