"use client";
// Settings → Career (settings review §A, approved 2026-12-12): the eight career settings. Stored as the `career` pref;
// lib/career/config.ts merges them over the defaults. Every row shows what it changes in plain words.

import { ArrowDown, ArrowUp, Plus, RotateCcw, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { DEFAULT_ATS, defaultsFor, pdfFileName, REGION_LABEL, STAGE_COLORS, type AtsRuleId, type AtsRules, type CareerPrefs, type Region } from "@/lib/career/config";
import { Button, cn } from "@/components/ui";

type Opt<T extends string> = { id: T; label: string; hint?: string };

export function Seg<T extends string>({ value, options, onChange, label }: { value: T; options: Opt<T>[]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="flex flex-wrap gap-1.5">
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} onClick={() => onChange(o.id)} title={o.hint}
          className={cn("rounded-lg border px-3 py-1.5 text-[13px] transition", value === o.id ? "border-accent/60 bg-accent/10 text-text" : "border-line bg-panel2 text-mute hover:border-[#3a4160] hover:text-text")}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Row({ title, sub, children, id }: { title: string; sub?: React.ReactNode; children: React.ReactNode; id?: string }) {
  return (
    <div id={id} className="grid gap-2.5 border-t border-line py-4 first:border-t-0 first:pt-0">
      <div><div className="text-sm font-semibold">{title}</div>{sub && <div className="mt-0.5 text-[12.5px] leading-relaxed text-mute">{sub}</div>}</div>
      {children}
    </div>
  );
}

const REGION_NOTE: Record<Region, string> = {
  india: "Salary in LPA, A4 pages, every apply field, and Naukri in Online profiles.",
  us: "Salary in $ per year, Letter pages, no current-salary field, no Naukri.",
  "uk-eu": "A4 pages, no current-salary field, no Naukri.",
  global: "A4 pages, no current-salary field, no Naukri.",
};

const TOKENS = ["{name}", "{company}", "{role}", "{variant}", "{date}"];

const ATS_ROWS: { id: AtsRuleId; title: string; hint: string }[] = [
  { id: "text", title: "Real text", hint: "The PDF has a text layer an ATS can read." },
  { id: "email", title: "Email found", hint: "An email address is readable." },
  { id: "phone", title: "Phone found", hint: "A phone number is readable." },
  { id: "headings", title: "Standard headings", hint: "Experience, Education, Skills, Projects." },
  { id: "ligatures", title: "No joined letters", hint: "Letters like “ﬁ” that some ATSs misread." },
  { id: "junk", title: "No unreadable symbols", hint: "Icon-font characters in the text." },
  { id: "pages", title: "Page limit", hint: "Warn when the resume is longer than this." },
  { id: "numbers", title: "Numbers in bullets", hint: "Share of bullets that contain a number." },
  { id: "words", title: "Word range", hint: "Total words in the resume." },
];

const num = "h-8 w-16 rounded-lg border border-line bg-bg px-2 text-center text-[13px] outline-none focus:border-accent/60 disabled:opacity-40";

export function CareerSettings() {
  const prefs = useStore((s) => s.settings.career) ?? {};
  const setSettings = useStore((s) => s.setSettings);
  const cfg = useCareerConfig();
  const set = (p: Partial<CareerPrefs>) => setSettings({ career: { ...prefs, ...p } });
  const setAts = <K extends AtsRuleId>(k: K, p: Partial<AtsRules[K]>) => set({ ats: { ...prefs.ats, [k]: { ...prefs.ats?.[k], ...p } } });
  const stages = cfg.stages;
  const setStages = (next: typeof stages) => set({ stages: next });
  const move = (i: number, d: number) => { const n = [...stages]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x); setStages(n); };
  const atsChanged = JSON.stringify(cfg.ats) !== JSON.stringify(DEFAULT_ATS);

  return (
    <div>
      <Row title="Region" sub={REGION_NOTE[cfg.region]}>
        <Seg label="Region" value={cfg.region} onChange={(region) => set({ region })} options={(Object.keys(REGION_LABEL) as Region[]).map((id) => ({ id, label: REGION_LABEL[id] }))} />
      </Row>

      <Row title="Import review" sub="What you check before imported details are saved. Undo stays available either way.">
        <Seg label="Import review" value={cfg.importReview} onChange={(importReview) => set({ importReview })} options={[
          { id: "every", label: "Review every item" },
          { id: "conflicts-and-new", label: "Only new and conflicting items" },
          { id: "accept-all", label: "Accept everything" },
        ]} />
      </Row>

      <Row title="Truth guard" sub="When AI tailoring wants to add a keyword that nothing in My details proves.">
        <Seg label="Truth guard" value={cfg.truthGuard} onChange={(truthGuard) => set({ truthGuard })} options={[
          { id: "strict", label: "Strict", hint: "Unproven keywords can't be added" },
          { id: "warn", label: "Warn", hint: "Flagged and unticked until you tick them" },
          { id: "off", label: "Off", hint: "No check" },
        ]} />
        <p className="text-[12px] text-faint">{cfg.truthGuard === "strict" ? "Unproven keywords can't be added." : cfg.truthGuard === "warn" ? "Unproven changes are marked red and start unticked; you can still tick them." : "No check: every suggestion starts ticked."}</p>
      </Row>

      <Row title="Writing voice" sub="How AI drafts for LinkedIn, Naukri and your profile sound.">
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
          <Seg label="Tone" value={cfg.profileTone} onChange={(profileTone) => set({ profileTone })} options={[{ id: "formal", label: "Formal" }, { id: "friendly", label: "Friendly" }, { id: "concise", label: "Concise" }]} />
          <Seg label="Person" value={cfg.profileVoice} onChange={(profileVoice) => set({ profileVoice })} options={[{ id: "first", label: "First person (I)" }, { id: "third", label: "Third person" }]} />
          {cfg.profileVoice === "third" && <Seg label="Pronoun" value={cfg.profilePronoun} onChange={(profilePronoun) => set({ profilePronoun })} options={[{ id: "they", label: "they" }, { id: "she", label: "she" }, { id: "he", label: "he" }]} />}
        </div>
      </Row>

      <Row title="PDF file name" sub={<>Click a part to add it. Preview: <span className="font-mono text-text">{pdfFileName(cfg.pdfName, { name: "Asha Rao", company: "Razorpay", role: "Backend Engineer", variant: "Backend" })}</span></>}>
        <div className="flex flex-wrap items-center gap-2">
          <input aria-label="PDF file name pattern" className="h-9 min-w-0 flex-1 rounded-lg border border-line bg-bg px-3 font-mono text-[13px] outline-none focus:border-accent/60" value={prefs.pdfName ?? cfg.pdfName} onChange={(e) => set({ pdfName: e.target.value })} spellCheck={false} />
          {TOKENS.map((t) => <button key={t} onClick={() => set({ pdfName: `${prefs.pdfName ?? cfg.pdfName}_${t}` })} className="rounded-md border border-line px-2 py-1 font-mono text-[12px] text-mute hover:border-accent/50 hover:text-text">{t}</button>)}
          {prefs.pdfName !== undefined && prefs.pdfName !== defaultsFor().pdfName && <button onClick={() => set({ pdfName: undefined })} className="text-[12px] text-faint underline hover:text-mute">reset</button>}
        </div>
      </Row>

      <Row title="Application stages" sub="The stages in your application log. Applications in a removed stage show under the first one.">
        <ul className="grid gap-1.5">
          {stages.map((st, i) => (
            <li key={st.id} className="flex items-center gap-2">
              <button aria-label={`Colour of ${st.label || "this stage"}: click to change`} title="Click to change the colour"
                onClick={() => setStages(stages.map((x) => (x.id === st.id ? { ...x, color: STAGE_COLORS[(STAGE_COLORS.indexOf(x.color) + 1) % STAGE_COLORS.length] } : x)))}
                className="h-4 w-4 shrink-0 rounded-full ring-2 ring-transparent transition hover:ring-line" style={{ background: st.color }} />
              <input aria-label={`Stage ${i + 1} name`} className="h-8 min-w-0 flex-1 rounded-lg border border-line bg-bg px-2.5 text-[13px] outline-none focus:border-accent/60" value={st.label} onChange={(e) => setStages(stages.map((x) => (x.id === st.id ? { ...x, label: e.target.value } : x)))} />
              <button aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)} className="rounded p-1 text-faint hover:text-text disabled:opacity-30"><ArrowUp size={14} /></button>
              <button aria-label="Move down" disabled={i === stages.length - 1} onClick={() => move(i, 1)} className="rounded p-1 text-faint hover:text-text disabled:opacity-30"><ArrowDown size={14} /></button>
              <button aria-label={`Remove ${st.label}`} disabled={stages.length <= 1} onClick={() => setStages(stages.filter((x) => x.id !== st.id))} className="rounded p-1 text-faint hover:text-bad disabled:opacity-30"><X size={14} /></button>
            </li>
          ))}
        </ul>
        <div className="flex gap-2">
          <Button size="sm" disabled={stages.length >= 10} onClick={() => setStages([...stages, { id: `s-${Date.now().toString(36)}`, label: "New stage", color: STAGE_COLORS[stages.length % STAGE_COLORS.length] }])}><Plus size={13} />Add a stage</Button>
          {prefs.stages && <Button size="sm" variant="ghost" onClick={() => set({ stages: undefined })}><RotateCcw size={13} />Reset</Button>}
        </div>
      </Row>

      <Row title="Apply Helper extension: answers you type" sub="When you type a long answer into a job form, the extension can keep it on your device so Ascent can offer to save it.">
        <Seg label="Remember typed answers" value={cfg.extRemember} onChange={(extRemember) => set({ extRemember })} options={[{ id: "ask", label: "Remember, and ask me to save" }, { id: "never", label: "Never remember" }]} />
        <p className="text-[12px] text-faint">Takes effect the next time you press “Send my details” in Apply.</p>
      </Row>

      <Row id="ats" title="ATS checks" sub="The checks the resume studio runs on your compiled PDF. Strong defaults; change any rule or its limit.">
        <ul className="grid gap-1">
          {ATS_ROWS.map((r) => {
            const rule = cfg.ats[r.id];
            return (
              <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 rounded-lg border border-line bg-panel2 px-3 py-2">
                <label className="flex min-w-0 flex-1 cursor-pointer items-start gap-2.5">
                  <input type="checkbox" checked={rule.on} onChange={(e) => setAts(r.id, { on: e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
                  <span className="min-w-0"><span className="block text-[13px] font-medium">{r.title}</span><span className="block text-[12px] text-mute">{r.hint}</span></span>
                </label>
                {r.id === "pages" && <Seg label="Page limit" value={String(cfg.ats.pages.max) as "1" | "2"} onChange={(v) => setAts("pages", { max: +v as 1 | 2 })} options={[{ id: "1", label: "1 page" }, { id: "2", label: "2 pages" }]} />}
                {r.id === "numbers" && <label className="flex items-center gap-1.5 text-[12.5px] text-mute">at least <input type="number" min={0} max={100} step={5} disabled={!rule.on} className={num} value={cfg.ats.numbers.pct} onChange={(e) => setAts("numbers", { pct: +e.target.value })} />%</label>}
                {r.id === "words" && <span className="flex items-center gap-1.5 text-[12.5px] text-mute"><input type="number" aria-label="Fewest words" min={0} step={50} disabled={!rule.on} className={num} value={cfg.ats.words.min} onChange={(e) => setAts("words", { min: +e.target.value })} />to<input type="number" aria-label="Most words" min={0} step={50} disabled={!rule.on} className={num} value={cfg.ats.words.max} onChange={(e) => setAts("words", { max: +e.target.value })} />words</span>}
              </li>
            );
          })}
        </ul>
        <div><Button size="sm" variant="ghost" disabled={!atsChanged} onClick={() => set({ ats: undefined })}><RotateCcw size={13} />Reset to defaults</Button></div>
      </Row>
    </div>
  );
}
