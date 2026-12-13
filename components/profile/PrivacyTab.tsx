"use client";
// Profile → Privacy (req6 plan §3.4.3, §3.10; U8, U15, U27): the settings, what is stored, who can see each part,
// hidden items, export, and delete everything.
import { useState } from "react";
import { Download, Eye, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useFacts } from "@/lib/career/store";
import { hideFacet, useEvents, useMarks, wipeProfile } from "@/lib/profile/store";
import { facetTitle } from "@/lib/profile/keys";
import type { ProfileModel } from "@/lib/profile/model";
import { Button } from "@/components/ui";
import { PrivacySettings } from "./PrivacySettings";

const FAMILIES: [string, string, string][] = [
  ["Who you are and your career", "Your details from Career (jobs, education, skills, links)", "Only you, until you put them on a portfolio or resume"],
  ["Goals and job preferences", "Target roles, company focus, plan dates; notice, salary and work authorisation", "Only you. Salary, notice and work authorisation never leave your account"],
  ["Learning results", "Answers, reviews, quizzes, AI-graded attempts, mock scorecards", "You and the AI coach (only if the AI summary setting is on)"],
  ["How you use Ascent", "Daily minutes per feature (only while Usage insights is on)", "Only you"],
  ["Wellbeing", "Only if you turn on Sensitive insights", "Only you, never sent to AI"],
];

export function PrivacyTab({ model }: { model: ProfileModel }) {
  const events = useEvents((s) => s.rows);
  const marks = useMarks((s) => s.rows);
  const facts = useFacts((s) => s.facts);
  const user = useStore((s) => s.user);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const hidden = Object.values(marks).filter((m) => m.hidden);

  const exportAll = () => {
    const data = {
      exportedAt: new Date().toISOString(),
      about: "Everything Ascent's profile holds about you: career facts, stored evidence, your per-item choices, and the evidence and estimates worked out from your learning.",
      facts: Object.values(facts), events: Object.values(events), marks: Object.values(marks),
      evidence: model.evidence,
      estimates: [...model.chapters, ...model.pages].map((n) => ({ key: n.key, title: n.title, ...n.est })),
    };
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
    a.download = `ascent-profile-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
  };
  const wipe = async () => { setBusy(true); try { await wipeProfile(); } finally { setBusy(false); setConfirm(false); } };

  return (
    <div className="grid gap-5">
      <section className="card p-6"><PrivacySettings /></section>

      <section className="card p-6">
        <h2 className="display text-[17px] font-semibold">What is stored, and who sees it</h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full min-w-[520px] text-[13px]">
            <thead><tr className="text-left text-[11.5px] uppercase tracking-wider text-faint"><th className="py-2 pr-3 font-semibold">Part</th><th className="px-2 font-semibold">What</th><th className="px-2 font-semibold">Who can see it</th></tr></thead>
            <tbody>{FAMILIES.map(([a, b, c]) => <tr key={a} className="border-t border-line align-top"><td className="py-2 pr-3 font-medium">{a}</td><td className="px-2 py-2 text-mute">{b}</td><td className="px-2 py-2 text-mute">{c}</td></tr>)}</tbody>
          </table>
        </div>
        <p className="mt-3 text-[12.5px] text-faint">You can change who sees any one learning result from its row (Learning tab → open a row). Nothing reaches a public page unless you add it to a portfolio.</p>
        <p className="mt-1 text-[12.5px] text-faint">Stored now: {Object.keys(facts).length} career details, {Object.keys(events).length} stored answers and corrections, {Object.keys(marks).length} choices you made. The rest ({model.evidence.length - Object.keys(events).length} pieces) is read from your reviews, attempts and mocks.</p>
      </section>

      {hidden.length > 0 && (
        <section className="card p-6">
          <h2 className="display text-[17px] font-semibold">Hidden</h2>
          <p className="mt-0.5 text-[12.5px] text-mute">Hidden items are left out of every view. Their evidence is kept.</p>
          <ul className="mt-3 flex flex-wrap gap-1.5">{hidden.map((m) => <li key={m.id}><button onClick={() => hideFacet(m.id, false)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2.5 py-1 text-[12.5px] text-mute hover:text-text"><Eye size={12} />{facetTitle(m.id)} · show</button></li>)}</ul>
        </section>
      )}

      <section className="card p-6">
        <h2 className="display text-[17px] font-semibold">Your data</h2>
        <p className="mt-0.5 text-[12.5px] text-mute">Download everything the profile holds as one JSON file, or delete the profile&apos;s own records.</p>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Button onClick={exportAll}><Download size={15} />Download my profile</Button>
          {confirm ? (
            <span className="flex flex-wrap items-center gap-2 text-[13px] text-bad">
              Delete stored answers, corrections and choices{user ? " here and in your account" : ""}? Your reviews, attempts, mocks and career details stay (delete those where they live).
              <Button size="sm" variant="danger" disabled={busy} onClick={wipe}>Yes, delete</Button><Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>Keep</Button>
            </span>
          ) : <Button variant="danger" onClick={() => setConfirm(true)}><Trash2 size={15} />Delete profile records</Button>}
        </div>
      </section>
    </div>
  );
}
