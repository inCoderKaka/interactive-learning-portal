"use client";
// Profile → Mistakes (req6 plan §3.5, U4–U6): common vs one-off, fading and beaten, with why, how to avoid, practice,
// and corrections. "Name my mistakes with AI" maps attempt feedback to the signature list with your key.
import Link from "next/link";
import { useMemo, useState } from "react";
import { Check, ChevronDown, EyeOff, Loader2, Plus, Sparkles, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { sendFeedback } from "@/lib/feedback";
import { aiReady } from "@/lib/ai";
import { SIGNATURES, sigKey } from "@/content/mistakes";
import { STATE_TEXT, type MistakeState } from "@/lib/profile/classify";
import { mapWithAi } from "@/lib/profile/mistakes";
import { confirmGuess, hideFacet, reportMistake, saveAiMapping, useEvents } from "@/lib/profile/store";
import { useProfileConfig } from "@/lib/career/useConfig";
import type { MistakeRow } from "@/lib/profile/useProfile";
import { Button, cn } from "@/components/ui";
import { toast } from "@/lib/toast";
import { OriginTag, WhyList } from "./bits";
import { ruleSentence } from "./PrivacySettings";

const ORDER: MistakeState[] = ["common", "one-off", "fading", "fixed"];
const SUB: Record<MistakeState, string> = {
  common: "These come back on different days and different questions. Worth a focused fix.",
  "one-off": "Seen, but not often enough to call a habit.",
  fading: "Used to be common; quiet lately.",
  fixed: "Common once, and you've since got it right on several days. Well done.",
};
const STATE_COLOR: Record<MistakeState, string> = { common: "var(--color-bad)", "one-off": "var(--color-faint)", fading: "var(--color-warn)", fixed: "var(--color-ok)" };

export function Spark({ data, color }: { data: number[]; color: string }) {
  const max = Math.max(1, ...data), w = 60, h = 16;
  const pts = data.map((v, i) => `${(i / (data.length - 1)) * w},${h - (v / max) * (h - 2) - 1}`).join(" ");
  return <svg width={w} height={h} aria-hidden className="shrink-0"><polyline points={pts} fill="none" stroke={color} strokeWidth={1.5} strokeLinejoin="round" strokeLinecap="round" /></svg>;
}

const ago = (t: number) => { const d = Math.floor((Date.now() - t) / 86_400_000); return d <= 0 ? "today" : d === 1 ? "yesterday" : `${d} days ago`; };

function Row({ m }: { m: MistakeRow }) {
  const [open, setOpen] = useState(false);
  const s = m.status;
  return (
    <li className="plate">
      <button onClick={() => setOpen(!open)} aria-expanded={open} className="flex w-full flex-wrap items-center gap-x-4 gap-y-1 px-3.5 py-2.5 text-left">
        <span className="min-w-0 flex-1 text-[13.5px] font-medium">{m.title} {m.origin === "guessed" && <OriginTag o="guessed" />}</span>
        <span className="num text-[12px] text-mute">{s.times}× · {m.ev.every((e) => e.source === "import") ? `${s.questions} question${s.questions === 1 ? "" : "s"}` : `${s.days} day${s.days === 1 ? "" : "s"}`} · last {ago(s.last)}</span>
        <Spark data={s.weekly} color={STATE_COLOR[s.state]} />
        <ChevronDown size={14} className={cn("text-faint transition", open && "rotate-180")} />
      </button>
      {open && (
        <div className="grid gap-3 border-t border-line px-3.5 py-3 text-[13px]">
          {m.sig && <div className="grid gap-1"><p><span className="text-faint">Why it happens: </span>{m.sig.why}</p><p><span className="text-faint">How to avoid it: </span>{m.sig.avoid}</p></div>}
          <div><div className="eyebrow mb-1.5">Where it showed up</div><WhyList ev={m.ev} /></div>
          <div className="flex flex-wrap items-center gap-2 text-[12.5px]">
            {m.sig?.lesson && <><Link href={`/play/${m.sig.lesson}`} className="chip is-on px-2.5 py-1 text-accent">Drill this (10 min)</Link><Link href={`/learn/${m.sig.lesson}`} className="chip px-2.5 py-1 text-mute hover:text-text">Read the lesson</Link></>}
            <button onClick={() => reportMistake(m.key)} className="chip inline-flex items-center gap-1 px-2 py-1 text-mute hover:text-text"><Plus size={12} />I made it again</button>
            {m.origin === "guessed" && <><button onClick={() => confirmGuess(m.key, true)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-mute hover:text-ok"><Check size={12} />Yes, this is mine</button><button onClick={() => confirmGuess(m.key, false)} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-mute hover:text-bad"><X size={12} />Not a mistake of mine</button></>}
            <button onClick={() => hideFacet(m.key)} className="ml-auto inline-flex items-center gap-1 rounded-lg px-2 py-1 text-mute hover:text-text"><EyeOff size={12} />Hide</button>
          </div>
        </div>
      )}
    </li>
  );
}

export function MistakesTab({ mistakes }: { mistakes: MistakeRow[] }) {
  const cfg = useProfileConfig();
  const settings = useStore((s) => s.settings);
  const attempts = useStore((s) => s.attempts);
  const events = useEvents((s) => s.rows);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [pick, setPick] = useState("");
  const shown = mistakes.filter((m) => !m.hidden);
  const unmapped = useMemo(() => {
    const done = new Set(Object.values(events).filter((e) => e.facet === "mistake:_mapped").map((e) => e.ref));
    return attempts.filter((a) => a.feedback && !done.has(a.id) && [...(a.feedback.bugs ?? []), ...(a.feedback.edgeCases ?? []), ...(a.feedback.improvements ?? [])].length);
  }, [attempts, events]);
  const add = () => {
    const name = SIGNATURES.find((s) => sigKey(s) === pick)?.name ?? "It";
    if (mistakes.some((m) => m.key === pick && m.hidden)) hideFacet(pick, false); // you hid it before: adding it again shows it
    reportMistake(pick); setPick(""); toast(`Added “${name}” to your mistakes`);
  };
  const runAi = async () => {
    setBusy(true); setMsg(null);
    try {
      const rows = await mapWithAi(settings, unmapped.slice(0, 60));
      saveAiMapping(rows, (id) => { const s = SIGNATURES.find((x) => x.id === id); return s ? sigKey(s) : null; });
      setMsg(`Read ${unmapped.slice(0, 60).length} attempt${unmapped.length === 1 ? "" : "s"}: ${rows.filter((r) => r.sig).length} lines matched a known mistake, ${rows.filter((r) => !r.sig && r.other).length} went to “Other”.`);
    } catch (e) { setMsg(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };

  return (
    <div className="grid gap-5">
      <section className="card p-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-xl">
            <h2 className="display text-[17px] font-semibold">Your mistakes</h2>
            <p className="mt-0.5 text-[12.5px] text-mute">Collected from quick-play answers, AI feedback on your code and designs, mock interviews, the notes you imported, and what you tell us. A mistake is common when it shows up {ruleSentence(cfg.mistakeRule)} (<Link href="/learn/settings#mistakes" className="text-accent hover:underline">change the rule</Link>).</p>
          </div>
          {unmapped.length > 0 && aiReady(settings) && <Button size="sm" disabled={busy} onClick={runAi}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Name my mistakes with AI ({unmapped.length})</Button>}
        </div>
        {unmapped.length > 0 && !aiReady(settings) && <p className="mt-2 text-[12px] text-faint">Without an AI key, mistakes in feedback are found by simple word rules and marked “guessed”. Add a key in Settings for sharper matching.</p>}
        {msg && <p role="status" className="mt-2 text-[12.5px] text-mute">{msg}</p>}
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <select aria-label="Report a mistake" value={pick} onChange={(e) => setPick(e.target.value)} className="field min-w-0 max-w-xs px-2 py-1.5 text-[12.5px]">
            <option value="">I keep making this mistake…</option>
            {["dsa", "hld", "lld", "craft", "ai"].map((a) => <optgroup key={a} label={a.toUpperCase()}>{SIGNATURES.filter((s) => s.area === a).map((s) => <option key={s.id} value={sigKey(s)}>{s.name}</option>)}</optgroup>)}
          </select>
          <Button size="sm" variant="ghost" disabled={!pick} onClick={add}><Plus size={13} />Add</Button>
        </div>
      </section>

      <OtherProposals mistakes={shown} />

      {ORDER.map((st) => {
        const list = shown.filter((m) => m.status.state === st);
        if (!list.length && st !== "common") return null;
        return (
          <section key={st} className="card p-5">
            <h3 className="flex items-center gap-2 text-[15px] font-semibold"><span className="h-2 w-2 rounded-full" style={{ background: STATE_COLOR[st] }} />{STATE_TEXT[st]} <span className="num text-[13px] font-normal text-faint">{list.length}</span></h3>
            <p className="mb-3 mt-0.5 text-[12.5px] text-mute">{SUB[st]}</p>
            {list.length ? <ul className="grid gap-1.5">{list.map((m) => <Row key={m.key} m={m} />)}</ul> : <p className="text-[13px] text-faint">None right now.</p>}
          </section>
        );
      })}
    </div>
  );
}

/** "Other" mistakes the AI named that aren't in the list yet (U14): suggest them to Ascent; the admin approves in /feedback. */
function OtherProposals({ mistakes }: { mistakes: MistakeRow[] }) {
  const others = mistakes.filter((m) => m.key.startsWith("mistake:other."));
  const [sent, setSent] = useState<Record<string, string>>({});
  if (!others.length) return null;
  const send = async (m: MistakeRow) => {
    setSent((x) => ({ ...x, [m.key]: "…" }));
    const r = await sendFeedback({ kind: "suggestion", summary: `New mistake for the list: “${m.title}”`, details: `Seen ${m.status.times}× on ${m.status.days} day(s). Examples:\n${m.ev.slice(0, 3).map((e) => `- ${e.label}`).join("\n")}\n\n(Suggested from Profile → Mistakes → Other. Approving it means adding a signature to content/mistakes/index.ts.)`, severity: "minor", component: "Everything / not sure", feature: "Drills", page: "/profile?tab=mistakes", contactOk: false }).catch(() => "queued" as const);
    setSent((x) => ({ ...x, [m.key]: r === "sent" ? "Sent" : "Queued" }));
  };
  return (
    <section className="card p-5">
      <h3 className="text-[15px] font-semibold">Not in the list yet</h3>
      <p className="mb-3 mt-0.5 text-[12.5px] text-mute">Mistakes the AI found that don&apos;t match a known one. Suggest one to Ascent and it can join the list for everyone, with an explanation and practice.</p>
      <ul className="grid gap-1.5">{others.map((m) => <li key={m.key} className="flex items-center gap-3 text-[13px]"><span className="flex-1">{m.title} <span className="text-faint">· {m.status.times}×</span></span>{sent[m.key] ? <span className="text-[12px] text-ok">{sent[m.key]}</span> : <Button size="sm" variant="ghost" onClick={() => send(m)}>Suggest it</Button>}</li>)}</ul>
    </section>
  );
}

/** The Overview card: common mistakes, most frequent first. */
export function CommonMistakes({ mistakes }: { mistakes: MistakeRow[] }) {
  const common = mistakes.filter((m) => !m.hidden && m.status.state === "common" && m.origin !== "guessed").slice(0, 5);
  const guessed = mistakes.filter((m) => !m.hidden && m.status.state === "common" && m.origin === "guessed").length;
  if (!common.length) return <p className="text-[13px] text-faint">None yet{guessed ? `: ${guessed} possible, waiting for you to confirm on the Mistakes tab` : ""}. Mistakes that show up on several days and questions land here.</p>;
  return (
    <ul className="grid gap-1.5">
      {common.map((m) => (
        <li key={m.key} className="flex items-center gap-3 text-[13px]">
          <span className="min-w-0 flex-1 truncate">{m.title}</span>
          <span className="num text-[12px] text-mute">{m.status.times}× on {m.status.days} days</span>
          <Spark data={m.status.weekly} color="var(--color-bad)" />
          {m.sig?.lesson && <Link href={`/play/${m.sig.lesson}`} className="text-[12px] text-accent hover:underline">drill</Link>}
        </li>
      ))}
    </ul>
  );
}
