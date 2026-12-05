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

/** Settings: how other learners' shared chats appear (req4). Default: shown, inline. */
export function CommunitySettings() {
  const chat = useStore((s) => s.settings.chat);
  const setSettings = useStore((s) => s.setSettings);
  const set = (p: NonNullable<typeof chat>) => setSettings({ chat: { ...chat, ...p } });
  const opt = (on: boolean) => cn("rounded-xl border px-3.5 py-2.5 text-left text-[13px] transition", on ? "border-accent/60 bg-accent/10" : "border-line bg-panel2 hover:border-[#3a4160]");
  const show = (chat?.crowd ?? "show") === "show", view = chat?.crowdView ?? "inline";
  return (
    <div className="space-y-4">
      <div className="grid gap-2 sm:grid-cols-3">
        <button aria-pressed={show && view === "inline"} onClick={() => set({ crowd: "show", crowdView: "inline" })} className={opt(show && view === "inline")}><span className="block font-semibold">Inline</span><span className="block text-mute">A faint underline on passages others asked about, with a count in the margin</span></button>
        <button aria-pressed={show && view === "separate"} onClick={() => set({ crowd: "show", crowdView: "separate" })} className={opt(show && view === "separate")}><span className="block font-semibold">Separate</span><span className="block text-mute">Nothing on the text; a Community button lists the page&apos;s chats</span></button>
        <button aria-pressed={!show} onClick={() => set({ crowd: "hide" })} className={opt(!show)}><span className="block font-semibold">Hidden</span><span className="block text-mute">Don&apos;t show other learners&apos; chats</span></button>
      </div>
      <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-panel2 p-4">
        <input type="checkbox" checked={!!chat?.anonymous} onChange={(e) => set({ anonymous: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
        <span><span className="block text-sm font-semibold">Share and comment anonymously by default</span><span className="block text-[13px] leading-relaxed text-mute">Others see “Anonymous” instead of your name. You can change it each time you share.</span></span>
      </label>
    </div>
  );
}
