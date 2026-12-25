"use client";
// Everything you can set about learning: lessons, practice and mock interviews. What Career shares with it is on /settings.
import { paceWords } from "@/lib/schedule";
import Link from "next/link";
import { useRef, useState } from "react";
import { ArrowRight, FileUp } from "lucide-react";
import { DEFAULT_VISUALS } from "@/components/viz/Frame";
import { vizTitle } from "@/components/viz";
import { useStore } from "@/lib/store";
import { parsePractice, type ImportResult } from "@/lib/importer";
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
  const opt = (on: boolean) => cn("rounded-xl border px-3.5 py-2.5 text-left text-[13px] transition", on ? "border-accent/60 bg-accent/10" : "border-line bg-panel2 hover:border-line2");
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
            {v.hidden.map((id) => <button key={id} onClick={() => set({ hidden: v.hidden.filter((x) => x !== id) })} className="rounded-lg border border-line px-2.5 py-1 text-[12.5px] text-mute hover:border-accent/50 hover:text-text">{vizTitle(id)} · restore</button>)}
            <button onClick={() => set({ hidden: [] })} className="px-1 text-[12.5px] text-faint underline hover:text-mute">restore all</button>
          </div>
        </div>
      )}
    </Section>
  );
}

function ImportPractice() {
  const s = useStore(), [imp, setImp] = useState<{ res: ImportResult; name: string } | null>(null), [impDone, setImpDone] = useState(""), file = useRef<HTMLInputElement>(null);
  const onFile = async (f?: File) => {
    if (!f) return;
    setImpDone("");
    setImp({ res: parsePractice(await f.text()), name: f.name });
  };
  const doImport = () => {
    if (!imp) return;
    s.importPractice(imp.res.notes, imp.res.custom, imp.res.known);
    setImpDone(`Imported ${imp.res.known.length} practised problems. They are queued for review today, because having solved something once is not the same as being able to solve it now. Problems under a “to be solved” heading were added as new.`);
    setImp(null);
  };
  return (
    <>
        <input ref={file} type="file" accept=".md,.markdown,.txt,text/markdown,text/plain" className="hidden" onChange={(e) => { onFile(e.target.files?.[0]); e.target.value = ""; }} />
        <button onClick={() => file.current?.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); onFile(e.dataTransfer.files?.[0]); }}
          className="grid w-full place-items-center rounded-2xl border border-dashed border-line px-6 py-9 text-center transition hover:border-accent/50 hover:bg-accent/[0.03]">
          <FileUp size={22} className="text-accent" /><span className="mt-2 text-sm font-medium">Choose a Markdown file or drop it here</span><span className="mt-1 text-[12px] text-faint">Parsed in your browser. Embedded images are skipped.</span>
        </button>
        {imp && (
          <div className="mt-4 rounded-xl border border-accent/30 bg-accent/5 p-4">
            <div className="text-sm font-semibold">{imp.name}</div>
            {imp.res.known.length || imp.res.custom.length ? (
              <>
                <div className="mt-2 flex flex-wrap gap-2"><Pill color="var(--color-accent)">{imp.res.known.length} practised problems</Pill><Pill color="var(--color-dsa)">{imp.res.matched} match the curriculum</Pill><Pill color="var(--color-lld)">{imp.res.custom.length} new</Pill><Pill className="border-line text-mute">{Object.keys(imp.res.notes).length} with notes</Pill></div>
                <div className="mt-3 flex gap-2"><Button variant="primary" onClick={doImport}>Import</Button><Button variant="ghost" onClick={() => setImp(null)}>Cancel</Button></div>
              </>
            ) : <p className="mt-1 text-[13px] text-mute">No problem headings were found in this file. Each problem needs a heading that is a link, for example <code>## [200: Number of Islands](https://…)</code>.</p>}
          </div>
        )}
        {impDone && <p role="status" className="mt-4 rounded-xl border border-ok/30 bg-ok/10 p-3 text-[13px] text-ok">{impDone}</p>}
        {s.custom.length > 0 && <p className="mt-3 text-[12.5px] text-faint">{s.custom.length} of your own problems are in the curriculum.</p>}
    </>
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

      <Section id="import" title="Import practice notes" sub="Upload a Markdown file of problems you have already practised (headings like “## [200: Number of Islands](link)”). Matching problems get your notes attached; others are added as your own problems under the closest topic.">
        <ImportPractice />
      </Section>
    </SettingsFrame>
  );
}
