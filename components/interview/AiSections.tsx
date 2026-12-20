"use client";
// Learn settings and Career settings → AI: each part of the site (mock rounds, practice, lessons, resumes, portfolio…)
// has its own preset, a plain description of every AI action in them, and the models the preset really uses with
// your provider. A part with no preset of its own follows the overall one.

import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/components/ui";
import type { Settings } from "@/lib/types";
import type { Place } from "@/lib/sitemap";
import { PRESETS, partsOf, presetLabel, presetPreview, providerReady, tasksIn, type AiSection, type AiSettings, type PresetId } from "@/lib/interview/tasks";

const THINK = ["off", "low", "medium", "high"] as const;

/** "gemini-3.5-flash-lite, gemini-3.8-flash · thinking off to medium": what a preset runs this part on. */
function uses(settings: Settings, sec: AiSection, preset: PresetId): string {
  const ps = tasksIn(sec.id).map((t) => presetPreview(settings, t.id, preset));
  const models = [...new Set(ps.map((p) => p.model || "your default model"))];
  const lv = ps.map((p) => THINK.indexOf((p.params.reasoning ?? "off") as (typeof THINK)[number])).filter((x) => x >= 0);
  const lo = THINK[Math.min(...lv)], hi = THINK[Math.max(...lv)];
  const samples = ps.find((p) => (p.samples ?? 1) > 1)?.samples;
  return `${models.join(", ")} · thinking ${lo === hi ? lo : `${lo} to ${hi}`}${samples ? ` · scorecard written ${samples} times` : ""}`;
}

const SHORT: Record<PresetId, string> = { budget: "Cost-effective", recommended: "Recommended", max: "Best results", private: "Private" };

export function SectionPresets({ place, settings, ai, save }: { place: Place; settings: Settings; ai: AiSettings; save: (p: Partial<AiSettings>) => void }) {
  const [open, setOpen] = useState<string | null>(null);
  const local = providerReady(settings, "local");
  const set = (id: AiSection["id"], v: PresetId | "overall") => {
    const next = { ...ai.sections };
    if (v === "overall") delete next[id]; else next[id] = v;
    save({ sections: next });
  };
  const parts = partsOf(place), own = parts.filter((x) => ai.sections[x.id]).length, clear = () => { const next = { ...ai.sections }; for (const x of parts) delete next[x.id]; save({ sections: next }); };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-end justify-between gap-2">
        <div>
                    <p className="mt-1 max-w-2xl text-[12.5px] leading-relaxed text-mute">{place === "learn" ? "Each part follows your overall preset unless you pick one for it. For example: keep the live interview cost-effective and give scorecards the best results." : "Each part follows your overall preset unless you pick one for it. For example: the best results for tailoring resumes, cost-effective for short messages."}</p>
        </div>
        {own > 0 && <button onClick={clear} className="text-[12px] text-mute hover:text-text">Set every part to Overall</button>}
      </div>
      <div className="overflow-hidden rounded-xl border border-line">
        {parts.map((sec) => {
          const mine = ai.sections[sec.id];
          const eff = mine ?? ai.preset;
          const tasks = tasksIn(sec.id);
          const tuned = ai.devMode ? tasks.filter((t) => ai.tasks[t.id]).length : 0;
          const isOpen = open === sec.id;
          const opts: { id: PresetId | "overall"; label: string; title: string; disabled?: boolean }[] = [
            { id: "overall", label: "Overall", title: `Follow the overall preset (now ${presetLabel(ai.preset)})` },
            ...PRESETS.map((p) => ({ id: p.id, label: SHORT[p.id], title: p.id === "private" && !local ? "Set up a local AI server in Settings first" : p.what, disabled: p.id === "private" && !local && mine !== "private" })),
          ];
          return (
            <section key={sec.id} aria-label={sec.title} className="border-b border-line bg-panel2 p-4 last:border-0">
              <div className="flex flex-wrap items-start justify-between gap-x-6 gap-y-3">
                <div className="min-w-0">
                  <h3 className="text-[13.5px] font-semibold">{sec.title}</h3>
                  <div className="text-[11.5px] text-faint">{sec.where}</div>
                </div>
                <div role="radiogroup" aria-label={`Preset for ${sec.title}`} className="flex flex-wrap gap-1">
                  {opts.map((o) => {
                    const on = o.id === "overall" ? !mine : mine === o.id;
                    return (
                      <button key={o.id} role="radio" aria-checked={on} disabled={o.disabled} title={o.title} onClick={() => set(sec.id, o.id)}
                        className={cn("rounded-lg border px-2.5 py-1 text-[12px] transition disabled:cursor-not-allowed disabled:opacity-40",
                          on ? "border-accent/60 bg-accent/10 text-text" : "border-line bg-panel text-mute hover:border-line2 hover:text-text")}>
                        {o.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <p className="mt-1.5 max-w-3xl text-[12.5px] leading-relaxed text-mute">{sec.what}</p>
              <p className="mt-2 text-[12.5px] leading-relaxed">
                <span className="font-medium">{presetLabel(eff)}{mine ? "" : " (overall)"}:</span>{" "}
                <span className="text-mute">{eff === "private" ? "Only your local AI server; nothing leaves your machine. Quality depends on the model you run." : sec.notes[eff]}</span>
              </p>
              <p className="mt-0.5 break-words font-mono text-[11px] text-faint">Uses {uses(settings, sec, eff)}</p>
              {tuned > 0 && <p className="mt-1 text-[11.5px] text-warn">{tuned} action{tuned === 1 ? " is" : "s are"} tuned by hand in developer mode and keep{tuned === 1 ? "s" : ""} those settings.</p>}
              <button onClick={() => setOpen(isOpen ? null : sec.id)} aria-expanded={isOpen} className="mt-2 inline-flex items-center gap-1 text-[12px] text-mute hover:text-text">
                <ChevronDown size={13} className={cn("transition", isOpen && "rotate-180")} />{isOpen ? "Hide" : "What the AI does here"} ({tasks.length})
              </button>
              {isOpen && (
                <ul className="mt-2 grid gap-2 sm:grid-cols-2">
                  {tasks.map((t) => (
                    <li key={t.id} className="rounded-lg border border-line bg-panel px-3 py-2">
                      <div className="text-[12.5px] font-medium">{t.label}</div>
                      <div className="text-[12px] leading-relaxed text-mute">{t.what}</div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}
