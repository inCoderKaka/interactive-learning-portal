"use client";
// What application forms ask for, ready to copy: your details, and answers you've written before.
import { useState } from "react";
import { Loader2, Search, Sparkles } from "lucide-react";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { draftAnswer } from "@/lib/career/ai";
import { yearsOfExperience } from "@/lib/career/apply/rank";
import { SALARY_LABEL } from "@/lib/career/config";
import { APPLY_LABEL, BASIC_LABEL } from "@/lib/career/forms";
import { addFact } from "@/lib/career/merge";
import { useActive, useFacts } from "@/lib/career/store";
import type { FieldData, SectionData } from "@/lib/career/types";
import { useCareerConfig } from "@/lib/career/useConfig";
import { Button, cn } from "@/components/ui";
import { CopyButton } from "../Copy";
import { inputClass } from "../FactForm";

export function Details({ facts }: { facts: ReturnType<typeof useFacts.getState>["facts"][string][] }) {
  const cfg = useCareerConfig();
  const field = (s: "basics" | "apply", f: string) => (facts.find((x) => x.status === "active" && x.section === s && (x.data as FieldData).field === f)?.data as FieldData | undefined)?.value ?? "";
  const exps = facts.filter((f) => f.status === "active" && f.section === "experience").map((f) => f.data as SectionData["experience"]);
  const cur = exps.find((e) => !e.end || /present/i.test(e.end));
  const edu = facts.find((f) => f.status === "active" && f.section === "education")?.data as SectionData["education"] | undefined;
  const links = facts.filter((f) => f.status === "active" && f.section === "link").map((f) => f.data as SectionData["link"]);
  const rows: [string, string][] = [
    ...(["name", "email", "phone", "location"] as const).map((f) => [BASIC_LABEL[f], field("basics", f)] as [string, string]),
    ["Current role", cur?.role ?? ""], ["Current company", cur?.org ?? ""], ["Years of experience", String(yearsOfExperience(facts) || "")],
    ["Highest education", edu ? [edu.degree, edu.field, edu.school].filter(Boolean).join(", ") : ""],
    ...links.map((l) => [l.label || "Link", l.url] as [string, string]),
    ...cfg.applyFields.map((f) => [`${APPLY_LABEL[f]}${/Ctc$/.test(f) && SALARY_LABEL[cfg.salaryUnit] ? ` (${SALARY_LABEL[cfg.salaryUnit]})` : ""}`, field("apply", f)] as [string, string]),
  ];
  const copyText = (k: string, v: string) => (cfg.copyFormat === "label-value" ? `${k}: ${v}` : v);
  return (
    <section className="grid min-w-0 content-start gap-2">
      <ul className="grid min-w-0 gap-1">
        {rows.map(([k, v]) => (
          <li key={k + v} className="flex min-w-0 items-center gap-2 rounded-lg px-2 py-1.5 hover:bg-text/[0.03]">
            <span className="w-36 shrink-0 text-[12px] text-mute">{k}</span>
            <span title={v} className={cn("min-w-0 flex-1 truncate text-[13px]", !v && "text-faint")}>{v || "—"}</span>
            {v && <CopyButton text={copyText(k, v)} />}
          </li>
        ))}
      </ul>
      <CopyButton text={rows.filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join("\n")} label="Copy all" className="justify-self-start" />
    </section>
  );
}

export function Answers({ jd, company, aiOn }: { jd: string; company: string; aiOn: boolean }) {
  const settings = useStore((s) => s.settings);
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const saved = useActive("answer");
  const [q, setQ] = useState(""), [find, setFind] = useState(""), [draft, setDraft] = useState(""), [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const shown = saved.filter((a) => !find || `${a.data.question} ${a.data.answer} ${a.data.tags.join(" ")}`.toLowerCase().includes(find.toLowerCase()));
  return (
    <section className="grid gap-3">
      {saved.length > 3 && <div className="relative"><Search size={13} className="absolute left-3 top-2.5 text-faint" /><input className={cn(inputClass, "pl-8")} placeholder="Find an answer" value={find} onChange={(e) => setFind(e.target.value)} /></div>}
      {!saved.length && <p className="text-[12.5px] text-faint">None yet. Write one below and it is kept for the next form.</p>}
      {saved.length > 0 && !shown.length && <p className="text-[12.5px] text-faint">No saved answer matches. <button className="text-accent hover:underline" onClick={() => setFind("")}>Show all</button></p>}
      <ul className="grid gap-1.5">
        {shown.map((a) => (
          <li key={a.id} className="plate px-3 py-2">
            <div className="flex items-start gap-2"><span className="min-w-0 flex-1 text-[13px] font-medium">{a.data.question}</span><CopyButton text={a.data.answer} /></div>
            <p className="mt-0.5 whitespace-pre-line text-[12.5px] text-mute">{a.data.answer}</p>
          </li>
        ))}
      </ul>
      <div className="grid gap-2 border-t border-line pt-3">
        <label className="grid gap-1 text-[12.5px] text-mute">A question this form asks
          <input className={inputClass} placeholder="Why do you want to join us?" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {aiOn ? (
          <Button size="sm" variant="ghost" disabled={!q.trim() || busy} onClick={async () => { setBusy(true); setErr(""); try { setDraft(await draftAnswer(settings, { question: q, jd, company, facts: Object.values(facts), saved: saved.map((a) => a.data) })); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } }}>
            {busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Draft an answer with AI
          </Button>
        ) : <p className="text-[12px] text-faint">With an AI key (Settings → AI), Ascent drafts answers from your details.</p>}
        {err && <p className="text-[12px] text-bad">{err}</p>}
        {(draft || (!aiOn && q)) && (
          <>
            <textarea rows={5} className={inputClass} value={draft} placeholder="Your answer" onChange={(e) => setDraft(e.target.value)} />
            <div className="flex gap-2">
              <CopyButton text={draft} />
              <Button size="sm" disabled={!draft.trim() || !q.trim()} onClick={() => { write([addFact("answer", { question: q.trim(), answer: draft.trim(), tags: [] })]); setQ(""); setDraft(""); setFind(""); toast("Answer saved"); }}>Save for next time</Button>
            </div>
          </>
        )}
      </div>
    </section>
  );
}
