"use client";
import { useStore } from "@/lib/store";
import { DEFAULT_PROMPTS, type ChatMode } from "@/lib/chat/prompts";
import { cn } from "@/components/ui";

/** Settings: the system prompts for Explain and Doubt (req4), each editable with "Reset to default". */
export function PromptSettings() {
  const chat = useStore((s) => s.settings.chat);
  const setSettings = useStore((s) => s.setSettings);
  const set = (m: ChatMode, v: string | undefined) => setSettings({ chat: { ...chat, [m]: v } });
  return (
    <div className="space-y-5">
      {(["explain", "doubt"] as const).map((m) => {
        const custom = chat?.[m];
        return (
          <div key={m}>
            <div className="mb-1.5 flex items-center justify-between">
              <span className="text-[13.5px] font-semibold">{m === "explain" ? "Explain" : "Doubt about this"}</span>
              <span className="flex items-center gap-2 text-[12px]">
                <span className={cn("rounded-full px-2 py-0.5", custom ? "bg-warn/10 text-warn" : "bg-panel2 text-faint")}>{custom ? "Edited" : "Default"}</span>
                {custom && <button onClick={() => set(m, undefined)} className="text-mute hover:text-text">Reset to default</button>}
              </span>
            </div>
            <textarea value={custom ?? DEFAULT_PROMPTS[m]} onChange={(e) => set(m, e.target.value === DEFAULT_PROMPTS[m] ? undefined : e.target.value)} rows={12} aria-label={`${m} system prompt`}
              className="block w-full resize-y rounded-xl border border-line bg-bg px-3 py-2 font-mono text-[12px] leading-relaxed outline-none focus:border-accent/60" />
          </div>
        );
      })}
      <p className="text-[12px] text-faint">{"{lang}"} becomes your interview language. Each chat records which prompt it used.</p>
    </div>
  );
}
