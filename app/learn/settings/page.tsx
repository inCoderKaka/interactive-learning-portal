"use client";
// Everything you can set about learning: lessons, practice and mock interviews. What Career shares with it is on /settings.
import { paceWords } from "@/lib/schedule";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, FileUp } from "lucide-react";
import { DEFAULT_VISUALS } from "@/components/viz/Frame";
import { vizTitle } from "@/components/viz";
import { useStore } from "@/lib/store";
import { LANGS } from "@/components/Work";
import { AiParts, VoiceSettings } from "@/components/interview/AiSettingsPanel";
import { CompanyFocus } from "@/components/CompanyFocus";
import { CommunitySettings, PromptSettings } from "@/components/chat/PromptSettings";
import { MistakeRuleSettings } from "@/components/profile/PrivacySettings";
import { Section, SettingsFrame, Tick, input } from "@/components/settings/Frame";
import { Button, Pill, cn } from "@/components/ui";
import type { Settings } from "@/lib/types";

/** which visuals, animations and interactions appear, and the list of ones you hid */
function LessonSettings() {
  const v = useStore((s) => s.settings.visuals ?? DEFAULT_VISUALS);
  const setSettings = useStore((s) => s.setSettings);
  const set = (p: Partial<typeof v>) => setSettings({ visuals: { ...v, ...p } });
  const glossary = useStore((s) => s.settings.glossary ?? true);
  const opt = (on: boolean) => cn("tile px-3.5 py-2.5 text-left text-[13px]", on && "is-on");
  return (
    <Section id="lessons" title="Lessons" sub="Step-through animations, simulations and interactive diagrams. Hide one from its own Hide button, or set a level for all of them here.">
      <div className="grid gap-2 sm:grid-cols-3">
        {([["all", "Show all", "Every visual open in the page"], ["collapsed", "Folded", "One line each; open the ones you want"], ["off", "Off", "No visuals at all; text only"]] as const).map(([id, t, d]) => (
          <button key={id} onClick={() => set({ mode: id })} aria-pressed={v.mode === id} className={opt(v.mode === id)}><span className="block font-semibold">{t}</span><span className="block text-mute">{d}</span></button>
        ))}
      </div>
      <div className="mt-4"><Tick title="Hover definitions" on={glossary} onChange={(on) => setSettings({ glossary: on })}>Technical words get a faint dotted underline; hover or tap one for a plain-words definition.</Tick></div>
      {v.hidden.length > 0 && (
        <div className="mt-4">
          <div className="mb-2 text-[13px] text-mute">Hidden one by one ({v.hidden.length})</div>
          <div className="flex flex-wrap gap-1.5">
            {v.hidden.map((id) => <button key={id} onClick={() => set({ hidden: v.hidden.filter((x) => x !== id) })} className="chip px-2.5 py-1 text-[12.5px] text-mute hover:text-text">{vizTitle(id)} · restore</button>)}
            <button onClick={() => set({ hidden: [] })} className="px-1 text-[12.5px] text-faint underline hover:text-mute">restore all</button>
          </div>
        </div>
      )}
    </Section>
  );
}

export default function LearnSettingsPage() {
  const settings = useStore((s) => s.settings), setSettings = useStore((s) => s.setSettings);
  return (
    <SettingsFrame which="learn">
      <Section id="practice" title="Practice">
        <label className="block max-w-sm text-[14px] text-mute">Interview language
          <select className={cn(input, "mt-1.5")} value={settings.lang} onChange={(e) => setSettings({ lang: e.target.value as Settings["lang"] })}>{LANGS.map((l) => <option key={l.id} value={l.id}>{l.label}</option>)}</select>
        </label>
        <div className="mt-4"><Tick title="Blind mode" on={settings.blind} onChange={(blind) => setSettings({ blind })}>Hide the topic of every problem. Knowing it is “a sliding window question” is half the solution, and the interview never tells you. It turns itself off for a problem once you have solved it, and the button on a problem changes it for that one only.</Tick></div>
        <Link href="/roadmap" className="mt-4 inline-flex items-center gap-1.5 text-[14.5px] text-mute hover:text-text">Your plan: {settings.weeks} weeks, {paceWords(settings)}, {settings.daysPerWeek} days a week. Change it on Schedule<ArrowRight size={15} /></Link>
      </Section>

      <Section id="companies" title="Company focus" sub="Pick the companies you're preparing for. Pages, question lists, “Asked at” tags, trivia and mock options for the others are hidden everywhere. A question asked only at companies you haven't picked stays in practice as an ordinary question.">
        <CompanyFocus />
      </Section>

      <LessonSettings />

      <Section id="chat" title="Explain and Doubt" sub="When you select text in a lesson, Explain and Doubt about this ask the AI using these instructions. Edit them to change how answers sound; they apply to new chats.">
        <PromptSettings />
      </Section>

      <Section id="community" title="Community chats" sub="Learners can share their Explain and Doubt chats. Shared chats are visible only to signed-in learners; you can stop sharing any time.">
        <CommunitySettings />
      </Section>

      <Section id="mistakes" title="Common mistakes" sub="Which mistakes are listed first under Strengths and mistakes.">
        <MistakeRuleSettings />
      </Section>

      <Section id="voice" title="Mock interview voice" sub="How the interviewer speaks and listens.">
        <VoiceSettings />
      </Section>

      <Section id="ai-parts" title="AI in Learn" sub={<>Which models each AI task uses. The key and your overall preset are in <Link href="/settings#ai" className="text-accent hover:underline">Settings</Link>.</>}>
        <AiParts place="learn" />
      </Section>

      <Section id="import" title="Import your notes" sub="Bring a document of notes and questions you’ve practised. Each piece goes to the page it belongs to, solved questions count as completed, and you can undo the whole import.">
        <Link href="/notes?tab=import" className="btn-main inline-flex items-center gap-2 px-4 py-2 text-[13.5px] font-semibold">Import a document</Link>
      </Section>
    </SettingsFrame>
  );
}
