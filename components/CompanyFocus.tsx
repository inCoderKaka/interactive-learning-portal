"use client";
import { useMemo } from "react";
import { Check } from "lucide-react";
import { useStore } from "@/lib/store";
import { topicById } from "@/content";
import { COMPANY_LIST } from "@/content/companies/registry";
import { cn } from "@/components/ui";

/** Group labels: the 12 companies with their own chapter first, then the group chapters by title. */
const GROUPS = (() => {
  const own = COMPANY_LIST.filter((c) => c.xpage);
  const rest = new Map<string, typeof COMPANY_LIST>();
  for (const c of COMPANY_LIST) if (!c.xpage) rest.set(c.chapter, [...(rest.get(c.chapter) ?? []), c]);
  return [{ label: "Companies with their own chapter", list: own }, ...[...rest].map(([ch, list]) => ({ label: topicById.get(ch)?.title ?? ch, list }))];
})();
const ALL = COMPANY_LIST.map((c) => c.id);

/**
 * Company focus (req4): pick the companies to prepare for. Everything specific to the others (their Craft pages,
 * question lists, "Asked at" chips, trivia, mock picker entries) disappears; questions only they ask stay as ordinary
 * practice. Stored in settings.companies; undefined means every company.
 */
export function CompanyFocus() {
  const companies = useStore((s) => s.settings.companies);
  const setSettings = useStore((s) => s.setSettings);
  const on = useMemo(() => new Set(companies ?? ALL), [companies]);
  const save = (next: Set<string>) => setSettings({ companies: next.size === ALL.length ? undefined : ALL.filter((id) => next.has(id)) });
  const toggle = (ids: string[], v: boolean) => { const n = new Set(on); ids.forEach((id) => (v ? n.add(id) : n.delete(id))); save(n); };
  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <span className="num text-mute">{on.size} of {ALL.length} selected</span>
        <button onClick={() => save(new Set(ALL))} className="rounded-lg border border-line px-2.5 py-1 text-mute hover:text-text">Select all</button>
        <button onClick={() => save(new Set())} className="rounded-lg border border-line px-2.5 py-1 text-mute hover:text-text">Clear</button>
      </div>
      {GROUPS.map((g) => {
        const ids = g.list.map((c) => c.id), all = ids.every((id) => on.has(id));
        return (
          <div key={g.label}>
            <div className="mb-2 flex items-center gap-2">
              <span className="eyebrow">{g.label}</span>
              <button onClick={() => toggle(ids, !all)} className="text-[12px] text-faint hover:text-text">{all ? "none" : "all"}</button>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {g.list.map((c) => {
                const v = on.has(c.id);
                return (
                  <button key={c.id} aria-pressed={v} onClick={() => toggle([c.id], !v)}
                    className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] transition", v ? "border-accent/60 bg-accent/10 text-text" : "border-line text-faint hover:text-mute")}>
                    {v && <Check size={12} className="text-accent" />}{c.name}
                  </button>
                );
              })}
            </div>
          </div>
        );
      })}
    </div>
  );
}
