"use client";
// Real-interview debriefs on the job page (req8 feature 6): rounds you had, each with what they asked, the topics it
// touched, how it went. Saving writes evidence to your profile (weak areas, roadmap, "learn it"), and every round can be
// practised again in the mock interviewer. About two minutes; no AI key needed.

import { ask } from "@/lib/ask";
import { useMemo, useState } from "react";
import Link from "next/link";
import { Mic, Pencil, Plus, Trash2, X } from "lucide-react";
import { SUBTOPICS, TOPICS } from "@/content";
import { companyById } from "@/content/companies/registry";
import { skillKeyForTopic, facetTitle } from "@/lib/profile/keys";
import { useEvents } from "@/lib/profile/store";
import { saveJob, useApplications, type Application, type Round } from "@/lib/career/apply/store";
import { earlierRounds, matchTopics, mockKind, roundEvidence, topicIdsOf, type TopicRef } from "@/lib/career/apply/rounds";
import { ROUND_LABEL } from "@/lib/career/apply/insights";
import { normCompany } from "@/lib/career/apply/posting";
import { dayOf } from "@/lib/career/apply/states";
import type { RoundKind } from "@/lib/career/apply/types";
import { toast } from "@/lib/toast";
import { COMPANIES } from "@/content/career/sources";
import { Button, cn } from "@/components/ui";
import { closeDrawer, openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";

let topicList: TopicRef[] | null = null;
function topics(): TopicRef[] {
  topicList ??= [...TOPICS, ...SUBTOPICS].flatMap((t) => { const key = skillKeyForTopic(t.id); return key ? [{ key, title: t.title, area: t.area, words: t.signals?.slice(0, 4) }] : []; });
  return topicList;
}

const RATING = ["", "Badly", "Not great", "Well", "Very well"];
const newRoundId = () => `r${Date.now().toString(36)}`;

function practiceHref(j: Application, r: Round): string {
  const co = companyById.get(COMPANIES.find((c) => normCompany(c.name) === normCompany(j.company))?.registry ?? "") ?? companyById.get(normCompany(j.company));
  const q = new URLSearchParams({ kind: mockKind(r.kind) });
  if (co) q.set("company", co.id);
  const ids = topicIdsOf(r.topics);
  if (ids.length && mockKind(r.kind) === "coding") q.set("topics", ids.join(","));
  return `/mock?${q.toString()}`;
}

/** Write a round's evidence into the profile (replacing what an earlier save of the same round wrote). */
async function syncEvidence(j: Application, before: Round | undefined, after: Round | null) {
  const E = useEvents.getState();
  E.init();
  const old = before ? roundEvidence(j, before).map((e) => e.id) : [];
  const next = after ? roundEvidence(j, after) : [];
  const gone = old.filter((id) => !next.some((e) => e.id === id));
  if (gone.length) await E.remove(gone);
  if (next.length) E.write(next);
}

export function Rounds({ j }: { j: Application }) {
  const rows = useApplications((s) => s.rows);
  const earlier = useMemo(() => earlierRounds(Object.values(rows), j, normCompany), [rows, j]);
  const rounds = [...(j.rounds ?? [])].sort((a, b) => b.at.localeCompare(a.at));
  return (
    <section className="card grid gap-2 p-4" aria-label="Interview rounds">
      <div className="flex items-center gap-2"><h3 className="font-medium">Interview rounds</h3><Button size="sm" variant="ghost" className="ml-auto" onClick={() => openDebrief(j)}><Plus size={13} />Add a debrief</Button></div>
      {!rounds.length ? <p className="text-[12.5px] text-mute">After each round, note what they asked and how it went (two minutes). Weak topics go to your profile and roadmap, and you can practise the same questions in a mock.</p> : (
        <ul className="grid gap-1.5">
          {rounds.map((r) => (
            <li key={r.id} className="plate grid gap-1 px-3 py-2">
              <div className="flex flex-wrap items-center gap-2 text-[13px]">
                <b className="font-medium">{ROUND_LABEL[r.kind]}</b><span className="text-[12px] text-faint">{r.at}</span>
                <span className={cn("rounded-full px-2 py-px text-[11px]", r.outcome === "passed" ? "bg-ok/10 text-ok" : r.outcome === "rejected" ? "bg-bad/10 text-bad" : "bg-text/5 text-mute")}>{r.outcome === "pending" ? "Waiting" : r.outcome === "passed" ? "Passed" : "Didn't pass"}</span>
                {r.selfRating && <span className="text-[12px] text-mute">went {RATING[r.selfRating].toLowerCase()}</span>}
                <span className="ml-auto flex gap-0.5">
                  <Link href={practiceHref(j, r)} title="Practise this again in a mock" className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[12px] text-mute hover:text-text"><Mic size={12} />Practise again</Link>
                  <button aria-label="Edit this debrief" onClick={() => openDebrief(j, r)} className="icn p-1 text-faint hover:text-text"><Pencil size={12} /></button>
                </span>
              </div>
              {r.questions.length > 0 && <ul className="list-disc pl-5 text-[12.5px] text-mute">{r.questions.slice(0, 4).map((q) => <li key={q}>{q}</li>)}{r.questions.length > 4 && <li className="list-none"><button onClick={() => openDebrief(j, r)} className="text-faint hover:text-text">{r.questions.length - 4} more</button></li>}</ul>}
              {r.topics.length > 0 && <div className="flex flex-wrap gap-1">{r.topics.map((t) => <span key={t} className="badge px-1.5 py-px text-[11px] text-mute">{facetTitle(t)}</span>)}</div>}
            </li>
          ))}
        </ul>
      )}
      {earlier.length > 0 && (
        <details className="text-[12.5px]">
          <summary className="cursor-pointer text-mute hover:text-text">Earlier rounds at {j.company} ({earlier.length})</summary>
          <ul className="mt-1.5 grid gap-1">{earlier.map(({ job, round }) => <li key={job.id + round.id} className="text-mute"><span className="text-text">{ROUND_LABEL[round.kind]}</span> · {round.at} · {job.role}{round.questions.length ? `: ${round.questions.slice(0, 2).join("; ")}` : ""}</li>)}</ul>
        </details>
      )}
    </section>
  );
}

export const openDebrief = (j: Application, r?: Round) => openDrawer(r ? "Edit the debrief" : `Debrief: ${j.company || j.role}`, <DebriefForm id={j.id} round={r} />, true);

function DebriefForm({ id, round }: { id: string; round?: Round }) {
  const j = useApplications((s) => s.rows[id]);
  const today = dayOf(Date.now());
  const [kind, setKind] = useState<RoundKind>(round?.kind ?? "coding");
  const [at, setAt] = useState(round?.at ?? (j?.interviewAt && j.interviewAt <= today ? j.interviewAt : today));
  const [qs, setQs] = useState(round?.questions.join("\n") ?? "");
  const [picked, setPicked] = useState<string[]>(round?.topics ?? []);
  const [find, setFind] = useState("");
  const [rating, setRating] = useState<Round["selfRating"]>(round?.selfRating);
  const [outcome, setOutcome] = useState<Round["outcome"]>(round?.outcome ?? "pending");
  const [well, setWell] = useState(round?.wentWell ?? ""), [improve, setImprove] = useState(round?.toImprove ?? "");
  const questions = qs.split("\n").map((x) => x.trim()).filter(Boolean);
  const suggested = useMemo(() => matchTopics(questions, topics(), 6).filter((k) => !picked.includes(k)), [qs, picked]); // eslint-disable-line react-hooks/exhaustive-deps
  const found = useMemo(() => (find.trim().length >= 2 ? topics().filter((t) => t.title.toLowerCase().includes(find.trim().toLowerCase()) && !picked.includes(t.key)).slice(0, 8) : []), [find, picked]);
  if (!j) return null;
  const save = async () => {
    const r: Round = { id: round?.id ?? newRoundId(), at, kind, questions, topics: picked, selfRating: rating, outcome, wentWell: well.trim() || undefined, toImprove: improve.trim() || undefined };
    const rounds = [...(j.rounds ?? []).filter((x) => x.id !== r.id), r];
    saveJob({ ...j, rounds });
    await syncEvidence(j, round, r);
    closeDrawer();
    toast(picked.length && rating ? `Debrief saved: ${picked.length} topic${picked.length === 1 ? "" : "s"} added to your profile` : "Debrief saved");
  };
  const remove = async () => {
    if (!round || !(await ask({ title: "Delete this debrief?", body: "The topics it added to your profile go too.", yes: "Delete", danger: true }))) return;
    saveJob({ ...j, rounds: (j.rounds ?? []).filter((x) => x.id !== round.id) });
    await syncEvidence(j, round, null);
    closeDrawer();
  };
  const chip = "chip px-2 py-1 text-[12.5px]";
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-[1fr_160px]">
        <label className="grid gap-1 text-[12.5px] text-mute">Round
          <select className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as RoundKind)}>{(Object.keys(ROUND_LABEL) as RoundKind[]).map((k) => <option key={k} value={k}>{ROUND_LABEL[k]}</option>)}</select>
        </label>
        <label className="grid gap-1 text-[12.5px] text-mute">Date<input type="date" className={cn(inputClass, "")} value={at} onChange={(e) => setAt(e.target.value)} /></label>
      </div>
      <label className="grid gap-1 text-[12.5px] text-mute">What they asked (one per line)
        <textarea rows={4} className={inputClass} placeholder={"Design an LRU cache\nTell me about a time you disagreed with your manager"} value={qs} onChange={(e) => setQs(e.target.value)} />
      </label>
      <div className="grid gap-1.5">
        <span className="text-[12.5px] text-mute">Topics it touched</span>
        <div className="flex flex-wrap gap-1.5">
          {picked.map((k) => <span key={k} className={cn(chip, "inline-flex items-center gap-1 border-accent/50 bg-accent/10")}>{facetTitle(k)}<button aria-label={`Remove ${facetTitle(k)}`} onClick={() => setPicked(picked.filter((x) => x !== k))} className="text-faint hover:text-bad"><X size={11} /></button></span>)}
          {suggested.map((k) => <button key={k} onClick={() => setPicked([...picked, k])} className={cn(chip, "border-dashed border-line text-mute hover:text-text")} title="Suggested from the questions"><Plus size={11} className="mr-0.5 inline" />{facetTitle(k)}</button>)}
        </div>
        <input aria-label="Find a topic" className={inputClass} placeholder="Find a topic (graphs, caching, STAR stories…)" value={find} onChange={(e) => setFind(e.target.value)} />
        {found.length > 0 && <div className="flex flex-wrap gap-1.5">{found.map((t) => <button key={t.key} onClick={() => { setPicked([...picked, t.key]); setFind(""); }} className={cn(chip, "border-line text-mute hover:text-text")}>{t.title}</button>)}</div>}
      </div>
      <div className="grid gap-1.5">
        <span className="text-[12.5px] text-mute">How did it go?</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="How it went">{([1, 2, 3, 4] as const).map((n) => <button key={n} role="radio" aria-checked={rating === n} onClick={() => setRating(n)} className={cn(chip, rating === n ? (n <= 2 ? "border-bad/50 bg-bad/10 text-text" : "border-ok/50 bg-ok/10 text-text") : "border-line text-mute hover:text-text")}>{RATING[n]}</button>)}</div>
      </div>
      <div className="grid gap-1.5">
        <span className="text-[12.5px] text-mute">Result</span>
        <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label="Result">{(["pending", "passed", "rejected"] as const).map((o) => <button key={o} role="radio" aria-checked={outcome === o} onClick={() => setOutcome(o)} className={cn(chip, outcome === o ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>{o === "pending" ? "Waiting to hear" : o === "passed" ? "Passed" : "Didn't pass"}</button>)}</div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[12.5px] text-mute">What went well<textarea rows={2} className={inputClass} value={well} onChange={(e) => setWell(e.target.value)} /></label>
        <label className="grid gap-1 text-[12.5px] text-mute">What to improve<textarea rows={2} className={inputClass} value={improve} onChange={(e) => setImprove(e.target.value)} /></label>
      </div>
      <p className="text-[12px] text-faint">Rated “Badly” or “Not great”, each topic counts as a miss in your profile, so it shows as a weak area to practise. A real interview counts twice as much as a drill.</p>
      <div className="flex gap-2">
        <Button variant="primary" onClick={save}>Save the debrief</Button>
        {round && <Button variant="ghost" onClick={remove}><Trash2 size={13} />Delete</Button>}
      </div>
    </div>
  );
}
