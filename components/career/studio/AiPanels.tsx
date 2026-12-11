"use client";
// AI help in the studio (req5 C14, C21), with the user's key: tailoring to a target as changes to accept or reject
// (with the truth guard), and quick rewrites of one bullet.

import { useEffect, useMemo, useState } from "react";
import { AlertTriangle, Check, Loader2, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { useCareerConfig } from "@/lib/career/useConfig";
import type { CareerConfig } from "@/lib/career/config";
import { improveBullet, tailor, type BulletAction } from "@/lib/career/ai";
import { useFacts } from "@/lib/career/store";
import { snapshot, updateDraft, useDocs } from "@/lib/career/docs";
import { applyTailor, type TailorChange } from "@/lib/career/resume/tailor";
import { mentions } from "@/lib/career/keywords/extract";
import { useTargets } from "@/lib/career/keywords/store";
import { resumeLines } from "@/lib/career/resume/diff";
import type { ResumeItem } from "@/lib/career/resume/model";
import { Button, cn } from "@/components/ui";
import { closeDrawer } from "../Drawer";
import { targetKeywords } from "../keywords/Keywords";

const NEED_KEY = <p className="rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[13px] text-warn">This needs an AI key. Add one in Settings → AI (your key, your cost; Ascent charges nothing).</p>;

function describe(c: TailorChange): string {
  switch (c.op) {
    case "rewrite_bullet": return "Rewrite a bullet";
    case "add_bullet": return "Add a bullet";
    case "hide_item": return "Hide an item";
    case "show_item": return "Show an item";
    case "move_item": return `Move an item to position ${c.to + 1}`;
    case "move_section": return `Move a section to position ${c.to + 1}`;
    case "add_skill": return `Add the skill “${c.name}”`;
    case "set_headline": return "New headline";
    case "set_summary": return "New summary";
  }
}

const STRENGTHS: { id: CareerConfig["tailoring"]; label: string; hint: string }[] = [
  { id: "light", label: "Light", hint: "Reorder items and work in missing keywords. Your wording stays." },
  { id: "medium", label: "Medium", hint: "Also rewrite bullets to fit the role." },
  { id: "heavy", label: "Heavy", hint: "Also hide, move or restructure whole sections." },
];
const GUARD: Record<CareerConfig["truthGuard"], string> = { strict: "strict, unproven keywords can't be added", warn: "warn, unproven changes start unticked", off: "off" };

export function TailorPanel({ docId }: { docId: string }) {
  const doc = useDocs((s) => s.rows[docId]);
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const targets = useTargets((s) => s.rows);
  useEffect(() => { useTargets.getState().init(); }, []);
  const list = useMemo(() => Object.values(targets).filter((t) => !t.deleted), [targets]);
  const [tid, setTid] = useState<string>("");
  const target = list.find((t) => t.id === tid) ?? list.find((t) => doc?.target && t.name.toLowerCase().includes(doc.target.toLowerCase())) ?? list[0];
  const [changes, setChanges] = useState<TailorChange[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const cfg = useCareerConfig();
  const [strength, setStrength] = useState<CareerConfig["tailoring"] | null>(null);
  const level = strength ?? cfg.tailoring;
  if (!doc) return null;
  if (!aiReady(settings)) return NEED_KEY;
  const keywords = target ? targetKeywords(target) : [];
  const text = resumeLines(doc.draft).join("\n");
  const missing = keywords.filter((k) => !mentions(text, k));

  const run = async () => {
    setBusy(true); setErr(null); setChanges(null);
    try { setChanges(await tailor(settings, doc.draft, { keywords: missing.length ? missing : keywords, jd: target?.jds.map((j) => j.text).join("\n\n---\n\n") ?? "", facts: Object.values(facts), cfg: { ...cfg, tailoring: level } })); }
    catch (e) { setErr(e instanceof Error ? e.message : String(e)); }
    finally { setBusy(false); }
  };
  const apply = () => {
    if (!changes) return;
    const d = updateDraft(useDocs.getState().rows[docId], applyTailor(doc.draft, changes));
    snapshot(d, "manual", `Tailored${target ? ` to ${target.name}` : ""}`);
    closeDrawer();
  };

  return (
    <div className="grid gap-4">
      {list.length ? (
        <label className="grid gap-1 text-[12.5px] text-mute">Tailor to
          <select className="rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-text" value={target?.id} onChange={(e) => setTid(e.target.value)}>
            {list.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.jds.length} JD{t.jds.length === 1 ? "" : "s"})</option>)}
          </select>
        </label>
      ) : <p className="text-[13px] text-mute">No targets yet: the AI will tailor for clarity only. Add a target in the Keywords tab to tailor to a role.</p>}
      {target && <p className="text-[12.5px] text-mute">{missing.length} of {keywords.length} target keywords are missing from this resume{missing.length ? `: ${missing.slice(0, 8).map((k) => k.term).join(", ")}${missing.length > 8 ? "…" : ""}` : ""}.</p>}
      <div className="grid gap-1.5">
        <span className="text-[12.5px] text-mute">How much to change</span>
        <div role="radiogroup" aria-label="Tailoring strength" className="inline-flex w-fit rounded-lg border border-line bg-panel2 p-0.5">
          {STRENGTHS.map((x) => (
            <button key={x.id} role="radio" aria-checked={level === x.id} onClick={() => setStrength(x.id)} title={x.hint}
              className={cn("rounded-md px-3 py-1 text-[13px] transition", level === x.id ? "bg-accent text-ink" : "text-mute hover:text-text")}>{x.label}</button>
          ))}
        </div>
        <span className="text-[12px] text-faint">{STRENGTHS.find((x) => x.id === level)!.hint}</span>
      </div>
      <p className="text-[12px] text-faint">Truth guard: {GUARD[cfg.truthGuard]} (<a href="/settings#career" className="hover:underline">change</a>). Uses your AI key; one tailoring run usually costs a few cents with a strong model.</p>
      <div><Button variant="primary" disabled={busy} onClick={run}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Sparkles size={14} />}{changes ? "Suggest again" : "Suggest changes"}</Button></div>
      {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
      {changes && !changes.length && <p className="text-sm text-mute">No changes suggested: the resume already fits well.</p>}
      {changes && changes.length > 0 && (
        <>
          <ul className="grid gap-2">
            {changes.map((c) => (
              <li key={c.id} className={cn("rounded-xl border px-3 py-2.5", c.unproven.length ? "border-bad/40 bg-bad/5" : "border-line", !c.accept && "opacity-70")}>
                <label className="flex cursor-pointer items-start gap-2.5">
                  <input type="checkbox" className="mt-1 accent-[var(--color-accent)]" checked={c.accept} disabled={cfg.truthGuard === "strict" && c.unproven.length > 0}
                    onChange={(e) => setChanges(changes.map((x) => (x.id === c.id ? { ...x, accept: e.target.checked } : x)))} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[13px] font-medium">{describe(c)}</span>
                    {c.before && <span className="block text-[12.5px] text-faint line-through decoration-faint/50">{c.before}</span>}
                    {"text" in c && <span className="block text-[13px]">{c.text}</span>}
                    {c.reason && <span className="block text-[12px] text-mute">{c.reason}</span>}
                    {c.keywords.length > 0 && <span className="mt-1 block text-[11.5px] text-hld">Adds: {c.keywords.join(", ")}</span>}
                    {c.unproven.length > 0 && <span className="mt-1 flex items-center gap-1 text-[12px] text-bad"><AlertTriangle size={12} />No proof in My details for {c.unproven.join(", ")}. Add it there first, or tick this on purpose.</span>}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <div className="sticky bottom-0 -mx-5 flex gap-2 border-t border-line bg-panel px-5 py-3">
            <Button variant="primary" disabled={!changes.some((c) => c.accept)} onClick={apply}><Check size={14} />Apply {changes.filter((c) => c.accept).length} change{changes.filter((c) => c.accept).length === 1 ? "" : "s"}</Button>
            <Button variant="ghost" onClick={closeDrawer}>Cancel</Button>
          </div>
        </>
      )}
    </div>
  );
}

const ACTIONS: { id: BulletAction; label: string }[] = [
  { id: "rewrite", label: "Rewrite" }, { id: "numbers", label: "Numbers first" }, { id: "shorten", label: "Shorten" }, { id: "keyword", label: "Add keyword" },
];

/** One item's bullets with AI rewrites to take or leave (C21). */
export function BulletAiPanel({ docId, sectionId, itemId }: { docId: string; sectionId: string; itemId: string }) {
  const doc = useDocs((s) => s.rows[docId]);
  const settings = useStore((s) => s.settings);
  const [sugg, setSugg] = useState<Record<number, { text?: string; busy?: boolean; err?: string }>>({});
  const [kw, setKw] = useState("");
  if (!doc) return null;
  if (!aiReady(settings)) return NEED_KEY;
  const sec = doc.draft.sections.find((s) => s.id === sectionId);
  const item = sec?.items.find((i) => i.id === itemId);
  if (!sec || !item) return <p className="text-sm text-mute">That item is gone.</p>;
  const d = item.data as unknown as { bullets?: string[]; role?: string; name?: string; org?: string };
  const bullets = d.bullets ?? [];
  const role = [d.role ?? d.name, d.org].filter(Boolean).join(" at ");
  const run = async (i: number, a: BulletAction) => {
    if (a === "keyword" && !kw.trim()) { setSugg({ ...sugg, [i]: { err: "Type the keyword first (above)." } }); return; }
    setSugg((s) => ({ ...s, [i]: { busy: true } }));
    try { const text = await improveBullet(settings, bullets[i], a, { role, keyword: kw.trim() }); setSugg((s) => ({ ...s, [i]: { text } })); }
    catch (e) { setSugg((s) => ({ ...s, [i]: { err: e instanceof Error ? e.message : String(e) } })); }
  };
  const take = (i: number, text: string) => {
    const c = structuredClone(doc.draft);
    const it = c.sections.find((s) => s.id === sectionId)!.items.find((x) => x.id === itemId)! as ResumeItem;
    (it.data as unknown as { bullets: string[] }).bullets[i] = text;
    updateDraft(useDocs.getState().rows[docId], c);
    setSugg((s) => ({ ...s, [i]: {} }));
  };
  return (
    <div className="grid gap-4">
      <p className="text-[13px] text-mute">{role}. Changes apply to this resume only; My details stays as it is.</p>
      <label className="grid gap-1 text-[12.5px] text-mute">Keyword for “Add keyword” (optional)<input className="rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-text" placeholder="Kafka" value={kw} onChange={(e) => setKw(e.target.value)} /></label>
      {!bullets.length && <p className="text-sm text-mute">This item has no bullets.</p>}
      {bullets.map((b, i) => (
        <div key={i} className="grid gap-2 rounded-xl border border-line p-3">
          <p className="text-[13px]">{b}</p>
          <div className="flex flex-wrap gap-1.5">
            {ACTIONS.map((a) => <button key={a.id} disabled={sugg[i]?.busy} onClick={() => run(i, a.id)} className="rounded-lg border border-line px-2.5 py-1 text-[12px] text-mute hover:text-text disabled:opacity-40">{a.label}</button>)}
            {sugg[i]?.busy && <Loader2 size={14} className="animate-spin text-faint" />}
          </div>
          {sugg[i]?.err && <p className="text-[12px] text-bad">{sugg[i].err}</p>}
          {sugg[i]?.text && (
            <div className="rounded-lg border border-accent/30 bg-accent/5 p-2.5">
              <p className="text-[13px]">{sugg[i].text}</p>
              <div className="mt-2 flex gap-2"><Button size="sm" variant="primary" onClick={() => take(i, sugg[i].text!)}>Use it</Button><Button size="sm" variant="ghost" onClick={() => setSugg({ ...sugg, [i]: {} })}>Discard</Button></div>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
