"use client";
// Settings → Privacy (settings review §A rows 8–12): the AI summary, usage insights, sensitive insights and how long raw
// evidence is kept; and the common-mistake rule, which shows in Learn settings. Stored as the `profile` pref (lib/profile/config.ts).

import { RotateCcw } from "lucide-react";
import { useStore } from "@/lib/store";
import { useProfileConfig } from "@/lib/career/useConfig";
import { MISTAKE_PRESETS, type MistakePreset, type MistakeRule, type ProfilePrefs } from "@/lib/profile/config";
import { Row, Seg } from "@/components/career/CareerSettings";
import { Button } from "@/components/ui";

const RULE_FIELDS: { k: keyof MistakeRule; label: string; unit: string; min: number; max: number }[] = [
  { k: "times", label: "Seen at least", unit: "times", min: 1, max: 50 },
  { k: "days", label: "On at least", unit: "different days", min: 1, max: 30 },
  { k: "questions", label: "On at least", unit: "different questions", min: 1, max: 30 },
  { k: "windowDays", label: "Within", unit: "days", min: 7, max: 365 },
  { k: "fadeDays", label: "Fading after", unit: "quiet days", min: 3, max: 180 },
  { k: "fixedChances", label: "Fixed after", unit: "correct chances", min: 1, max: 20 },
  { k: "halfLifeDays", label: "Counts halve every", unit: "days", min: 3, max: 365 },
];

export const ruleSentence = (r: MistakeRule) => `${r.times}+ times, on ${r.days}+ days, ${r.questions > 1 ? `on ${r.questions}+ different questions` : "on any questions"}, within ${r.windowDays} days`;

function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <Seg label={label} value={on ? "on" : "off"} onChange={(v) => onChange(v === "on")} options={[{ id: "on", label: "On" }, { id: "off", label: "Off" }]} />;
}

/** Learn settings → Common mistakes */
export function MistakeRuleSettings() {
  const prefs = useStore((s) => s.settings.profile) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const cfg = useProfileConfig();
  const set = (p: Partial<ProfilePrefs>) => setSettings({ profile: { ...prefs, ...p } });
  return (
    <div>
      <Row id="mistake-rule" title="When a mistake counts as “common”" sub={<>Now: <span className="text-text">{ruleSentence(cfg.mistakeRule)}</span>. Changing this only re-sorts your lists; nothing is deleted.</>}>
        <Seg label="Common-mistake rule" value={cfg.mistakePreset} onChange={(mistakePreset: MistakePreset) => set({ mistakePreset, mistakeCustom: mistakePreset === "custom" ? (prefs.mistakeCustom ?? { ...cfg.mistakeRule }) : prefs.mistakeCustom })} options={[
          { id: "strict", label: "Strict", hint: "Fewer, surer common mistakes" },
          { id: "medium", label: "Medium", hint: "Balanced (default)" },
          { id: "loose", label: "Loose", hint: "Catch habits early" },
          { id: "custom", label: "Custom" },
        ]} />
        {cfg.mistakePreset === "custom" && (
          <div className="grid gap-1.5 sm:grid-cols-2">
            {RULE_FIELDS.map((f) => (
              <label key={f.k} className="flex items-center gap-2 text-[12.5px] text-mute">
                <span className="w-32 shrink-0">{f.label}</span>
                <input type="number" min={f.min} max={f.max} value={cfg.mistakeRule[f.k]} onChange={(e) => set({ mistakeCustom: { ...cfg.mistakeRule, [f.k]: +e.target.value } })}
                  className="h-8 w-16 rounded-lg border border-line bg-bg px-2 text-center text-[13px] text-text outline-none focus:border-accent/60" />
                <span>{f.unit}</span>
              </label>
            ))}
            <div className="sm:col-span-2"><Button size="sm" variant="ghost" onClick={() => set({ mistakeCustom: { ...MISTAKE_PRESETS.medium } })}><RotateCcw size={13} />Start from Medium</Button></div>
          </div>
        )}
      </Row>
    </div>
  );
}

export function PrivacySettings() {
  const prefs = useStore((s) => s.settings.profile) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const cfg = useProfileConfig();
  const set = (p: Partial<ProfilePrefs>) => setSettings({ profile: { ...prefs, ...p } });
  return (
    <div>
      <Row title="AI summary of you in prompts" sub="Adds a short summary (your level, weak topics and common mistakes, never salary or personal details) to AI explanations and the mock interviewer, so answers fit you. It goes to the AI provider you picked.">
        <Switch label="AI summary" on={cfg.aiSummary} onChange={(aiSummary) => set({ aiSummary })} />
      </Row>

      <Row title="Usage insights" sub="Whether Ascent records how you use it: minutes and opens per feature each day, your first and last hour, phone or desktop. Daily totals only, never a click-by-click log. Learning results are always kept because practice and reviews need them.">
        <Switch label="Usage insights" on={cfg.usage} onChange={(usage) => set({ usage })} />
      </Row>

      <Row title="Sensitive insights" sub="Wellbeing-type signals: late-night streaks, long sessions without breaks, hours far above your plan. Used only for gentle suggestions, never shown to anyone else, never sent to AI.">
        <Switch label="Sensitive insights" on={cfg.sensitive} onChange={(sensitive) => set({ sensitive })} />
      </Row>

      <Row title="Profile history kept" sub="How long the raw records behind your profile are kept. Older records are folded into totals, so your profile keeps working.">
        <Seg label="History kept" value={cfg.historyKept} onChange={(historyKept) => set({ historyKept })} options={[{ id: "forever", label: "Forever" }, { id: "2y", label: "2 years" }, { id: "1y", label: "1 year" }]} />
      </Row>
    </div>
  );
}
