"use client";
// Profile extras (req6 step F): Interviews and Job search tabs, readiness and risks, learning persona, community, and
// opt-in wellbeing with a mood check-in.
import Link from "next/link";
import { useEffect, useMemo } from "react";
import { Check, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useDue } from "@/lib/hooks";
import { useApplications } from "@/lib/career/apply/store";
import { useDocs } from "@/lib/career/docs";
import { useCareerConfig, useProfileConfig } from "@/lib/career/useConfig";
import { liveChats, useChats } from "@/lib/chat/store";
import { calibration, decisionLabel, decisionRank, jobSearch, mockPoints, persona, problemSolving, readiness, risks, wellbeing, type MockPoint } from "@/lib/profile/insights";
import { confirmGuess, useMarks } from "@/lib/profile/store";
import { noteMood } from "@/lib/profile/usage";
import type { SessionRecord } from "@/lib/interview/results";
import type { ProfileModel } from "@/lib/profile/model";
import { Bar, cn } from "@/components/ui";
import { OriginTag } from "./bits";
import { useUsageDays } from "./Behaviour";

function Card({ title, sub, children, right }: { title: string; sub?: React.ReactNode; children: React.ReactNode; right?: React.ReactNode }) {
  return <section className="card p-5"><div className="mb-3 flex items-start justify-between gap-3"><div><h2 className="display text-[17px] font-semibold">{title}</h2>{sub && <p className="mt-0.5 text-[12.5px] text-mute">{sub}</p>}</div>{right}</div>{children}</section>;
}
const none = (t: string) => <p className="text-[13px] text-faint">{t}</p>;

function Line({ values, max, color = "var(--color-accent)", h = 36 }: { values: number[]; max: number; color?: string; h?: number }) {
  if (values.length < 2) return <span className="text-[12px] text-faint">{values.length ? values[0] : "—"}</span>;
  const w = 140, pts = values.map((v, i) => `${(i / (values.length - 1)) * w},${h - (v / max) * (h - 4) - 2}`).join(" ");
  return <svg width={w} height={h} aria-hidden><polyline points={pts} fill="none" stroke={color} strokeWidth={1.8} strokeLinejoin="round" strokeLinecap="round" />{values.map((v, i) => <circle key={i} cx={(i / (values.length - 1)) * w} cy={h - (v / max) * (h - 4) - 2} r={2} fill={color} />)}</svg>;
}

// ---------------------------------------------------------------- Interviews tab (U11, U20, U21)
export function InterviewsTab({ records }: { records: SessionRecord[] }) {
  const attempts = useStore((s) => s.attempts);
  const pts = useMemo(() => mockPoints(records), [records]);
  const cal = useMemo(() => calibration(pts), [pts]);
  const style = useMemo(() => problemSolving(pts, attempts), [pts, attempts]);
  const dims = useMemo(() => { const m = new Map<string, number[]>(); for (const p of pts) for (const [d, v] of Object.entries(p.dims)) m.set(d, [...(m.get(d) ?? []), v]); return [...m].sort((a, b) => b[1].length - a[1].length); }, [pts]);
  const stories = useMemo(() => { try { return JSON.parse(localStorage.getItem("ascent.craft.storybank") ?? "[]") as string[]; } catch { return []; } }, []);
  if (!pts.length) return <Card title="No scored mocks yet">{none("Finish a mock interview with a scorecard and your trends show up here.")}<Link href="/mock" className="mt-2 inline-block text-[13px] text-accent hover:underline">Start a mock →</Link></Card>;
  const delivery: [string, (p: MockPoint) => number, number, string][] = [
    ["Fillers per minute", (p) => p.fillers, Math.max(4, ...pts.map((p) => p.fillers)), "Lower is calmer."],
    ["Your share of talking", (p) => Math.round(p.talkShare * 100), 100, "Around 55–70% in design rounds is healthy."],
    ["Longest silence (s)", (p) => p.silence, Math.max(30, ...pts.map((p) => p.silence)), "Think out loud to keep it short."],
  ];
  return (
    <div className="grid gap-5">
      <Card title="Decisions over time" sub={`${pts.length} scored mock${pts.length === 1 ? "" : "s"}. Latest: ${decisionLabel(pts.at(-1)!.decision)}${pts.at(-1)!.level ? `, ${pts.at(-1)!.level}` : ""}.`}>
        <Line values={pts.map((p) => decisionRank(p.decision) + 1)} max={6} />
        <ul className="mt-3 grid gap-1 text-[12.5px]">{pts.slice(-5).reverse().map((p) => <li key={p.id} className="flex justify-between gap-3"><span className="truncate text-mute">{p.title}</span><span>{decisionLabel(p.decision)}</span></li>)}</ul>
      </Card>
      <div className="grid gap-5 md:grid-cols-2">
        <Card title="Each dimension" sub="Scorecard ratings (1–4) across your mocks.">
          <ul className="grid gap-2">{dims.slice(0, 8).map(([d, v]) => <li key={d} className="flex items-center justify-between gap-3 text-[13px]"><span className="min-w-0 flex-1 truncate capitalize">{d}</span><Line values={v} max={4} h={24} /><span className="num w-8 text-right text-mute">{v.at(-1)}</span></li>)}</ul>
        </Card>
        <Card title="How well you judge yourself" sub="The result you predicted vs the scorecard.">
          <p className="text-[13px]">{cal.text}</p>
          {cal.mean !== null && <p className="mt-1 text-[12px] text-faint">Average gap {cal.mean > 0 ? "+" : ""}{cal.mean.toFixed(1)} steps over {cal.n} mock{cal.n === 1 ? "" : "s"}.</p>}
        </Card>
        <Card title="Delivery" sub="How you speak in mocks, round by round.">
          <ul className="grid gap-2">{delivery.map(([l, f, max, note]) => <li key={l} className="text-[13px]"><div className="flex items-center justify-between gap-3"><span>{l}</span><Line values={pts.map(f)} max={max} h={22} /></div><div className="text-[11.5px] text-faint">{note}</div></li>)}</ul>
        </Card>
        <Card title="Problem-solving style" sub="From mocks and AI-graded attempts.">
          {style.length ? <ul className="grid gap-2">{style.map((x) => <li key={x.label} className="text-[13px]"><div className="flex justify-between gap-3"><span>{x.label}</span><span className="text-mute">{x.value}</span></div><div className="text-[11.5px] text-faint">{x.note}</div></li>)}</ul> : none("Needs a few more mocks.")}
        </Card>
      </div>
      <Card title="Story bank" sub="Behavioural stories you keep in Interview Craft.">
        {stories.length ? <div className="flex flex-wrap gap-1.5">{stories.map((s) => <span key={s} className="rounded-lg border border-line px-2.5 py-1 text-[12.5px]">{s}</span>)}</div> : none("No stories saved yet: add them on the behavioural chapter's story bank.")}
        <p className="mt-2 text-[12px] text-faint">{pts.filter((p) => p.kind === "behavioral").length} behavioural mock{pts.filter((p) => p.kind === "behavioral").length === 1 ? "" : "s"} so far.</p>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Job search tab (U22)
export function JobSearchTab() {
  const apps = useApplications((s) => s.rows);
  const docs = useDocs((s) => s.rows);
  const cfg = useCareerConfig();
  useEffect(() => { useApplications.getState().init(); }, []);
  const js = useMemo(() => jobSearch(Object.values(apps), cfg.states, (id) => (docs[id]?.role === "base" ? "Base resume" : docs[id]?.title ?? "Resume")), [apps, docs, cfg.states]);
  if (!js.total) return <Card title="No applications logged yet">{none("Log applications in Career → Applications to see your funnel and which resume gets replies.")}</Card>;
  const max = Math.max(1, ...js.funnel.map((f) => f.n));
  return (
    <div className="grid gap-5 md:grid-cols-2">
      <Card title="Funnel" sub={`${js.total} application${js.total === 1 ? "" : "s"} logged.`}>
        <ul className="grid gap-2">{js.funnel.map((f) => <li key={f.id} className="flex items-center gap-3 text-[13px]"><span className="w-24 shrink-0" style={{ color: f.color }}>{f.label}</span><div className="flex-1"><Bar value={f.n / max} color={f.color} /></div><span className="num w-8 text-right">{f.n}</span></li>)}</ul>
        {js.daysToInterview !== null && <p className="mt-3 text-[12px] text-faint">About {js.daysToInterview} days from applying to the first interview.</p>}
      </Card>
      <Card title="Which resume gets replies" sub="Replies = reached a screen, an assessment, interviews or an offer.">
        <ul className="grid gap-1.5">{js.byResume.map((r) => <li key={r.doc} className="flex items-center justify-between gap-3 text-[13px]"><span className="truncate">{r.doc}</span><span className="text-mute">{r.replies}/{r.sent} · {Math.round((r.replies / r.sent) * 100)}%</span></li>)}</ul>
      </Card>
    </div>
  );
}

// ---------------------------------------------------------------- Overview cards (U23, U24, U25)
export function ReadinessCard({ model, coverage, daysLeft }: { model: ProfileModel; coverage: number; daysLeft: number }) {
  const due = useDue();
  const rd = useMemo(() => readiness(model, model.studied), [model]);
  const rk = risks({ coverage, daysLeft, due: due.length, gaps: model.gaps.length });
  return (
    <Card title="Readiness" sub={<>Half what you&apos;ve covered, half how strong your answers are. <OriginTag o="guessed" /></>}>
      <ul className="grid gap-2">{rd.map((r) => <li key={r.area} className="flex items-center gap-3 text-[13px]"><span className="w-40 shrink-0 truncate">{r.name}</span><div className="flex-1"><Bar value={r.score / 100} /></div><span className="num w-10 text-right">{r.score}%</span></li>)}</ul>
      {rk.length > 0 && <div className="mt-3 grid gap-1">{rk.map((x) => <p key={x} className="text-[12.5px] text-warn">{x}</p>)}</div>}
    </Card>
  );
}

export function PersonaCard() {
  const days = useUsageDays();
  const activity = useStore((s) => s.activity);
  const marks = useMarks((s) => s.rows);
  const p = useMemo(() => persona(days, activity), [days, activity]);
  if (!p) return null;
  const key = `persona:${p.id}`;
  if (marks[key]?.rejected) return null;
  return (
    <Card title="How you learn" sub={p.why}>
      <div className="flex items-center gap-2 text-[14px]"><span className={cn(!marks[key]?.confirmed && "italic")}>{p.name}</span>{!marks[key]?.confirmed && <><OriginTag o="guessed" /><button aria-label="That's me" onClick={() => confirmGuess(key, true)} className="text-faint hover:text-ok"><Check size={14} /></button><button aria-label="Not me" onClick={() => confirmGuess(key, false)} className="text-faint hover:text-bad"><X size={14} /></button></>}</div>
    </Card>
  );
}

export function CommunityCard() {
  const play = useStore((s) => s.settings.play);
  const chats = useChats((s) => s.chats);
  useEffect(() => { useChats.getState().init(); }, []);
  const shared = liveChats(chats).filter((c) => c.share).length;
  return (
    <Card title="Community">
      <ul className="grid gap-1 text-[13px]">
        <li className="flex justify-between"><span className="text-mute">Daily leaderboard</span><span>{play?.board ? (play.board === "anon" ? "joined, anonymously" : "joined") : "not joined"}</span></li>
        <li className="flex justify-between"><span className="text-mute">Chats you shared</span><span className="num">{shared}</span></li>
      </ul>
    </Card>
  );
}

// ---------------------------------------------------------------- Wellbeing (U26, opt-in)
export function WellbeingCard() {
  const { sensitive } = useProfileConfig();
  const days = useUsageDays();
  const activity = useStore((s) => s.activity);
  const hoursPerDay = useStore((s) => s.settings.hoursPerDay), weekendHours = useStore((s) => s.settings.weekendHours);
  const w = useMemo(() => wellbeing(days, activity, { hoursPerDay, weekendHours }), [days, activity, hoursPerDay, weekendHours]);
  if (!sensitive) return null;
  const today = days.find((d) => d.day === new Date().toISOString().slice(0, 10) && typeof d.mood === "number")?.mood;
  return (
    <section className="card p-5 md:col-span-2">
      <h2 className="display text-[17px] font-semibold">Wellbeing</h2>
      <p className="mt-0.5 text-[12.5px] text-mute">Only you see this. It is never shared and never sent to AI. Turn it off in Settings, under Privacy.</p>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div><div className="num display text-xl">{Math.round(w.lateShare * 100)}%</div><div className="text-[12px] text-mute">of your time after 11 pm</div></div>
        <div><div className="num display text-xl">{w.heavyDays}</div><div className="text-[12px] text-mute">days well above your plan</div></div>
        <div><div className="num display text-xl">{w.stall ?? "—"}</div><div className="text-[12px] text-mute">days since you last studied</div></div>
      </div>
      {(w.lateShare > 0.3 || w.heavyDays > 3) && <p className="mt-3 text-[12.5px] text-warn">{w.lateShare > 0.3 ? "A lot of late nights lately: sleep helps memory more than one more hour. " : ""}{w.heavyDays > 3 ? "Several very long days: consider taking tomorrow lighter." : ""}</p>}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-[13px]">
        <span className="text-mute">How are you feeling about prep today?</span>
        {[1, 2, 3, 4, 5].map((n) => <button key={n} aria-pressed={today === n} onClick={() => noteMood(n)} className={cn("h-8 w-8 rounded-full border text-[13px]", today === n ? "border-accent bg-accent/15" : "border-line hover:border-line2")}>{n}</button>)}
        <span className="text-[11.5px] text-faint">1 = rough, 5 = great</span>
      </div>
      {w.moods.length > 1 && <div className="mt-3"><Line values={w.moods.map((m) => m.mood)} max={5} /></div>}
    </section>
  );
}
