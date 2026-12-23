"use client";
// One-tap logging (req8 feature 2): paste a job link, check what Ascent read (company, role, place), then "I've applied"
// or "Save for later". The best resume is picked by keywords and its exact version is frozen. A job already in the list
// (same link, or same company and role within 30 days) is offered instead of a copy.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Link2, Loader2, Plus, X } from "lucide-react";
import { addJob, useApplications } from "@/lib/career/apply/store";
import { findDuplicate, type Posting } from "@/lib/career/apply/posting";
import { bestResume, freezeSent, readJobLink } from "@/lib/career/apply/kit";
import { logApplied, toast } from "@/lib/career/apply/actions";
import { emptyKw } from "@/lib/career/keywords/job";
import { Button, cn } from "@/components/ui";
import { inputClass } from "../FactForm";

type Read = Posting & { link: string; error?: string };

export function QuickAdd({ onManual, placeholder = "Paste a job link to log it (LinkedIn, Greenhouse, Lever, a careers page…)" }: { onManual?: () => void; placeholder?: string }) {
  const router = useRouter();
  const [link, setLink] = useState(""), [busy, setBusy] = useState(false);
  const [got, setGot] = useState<Read | null>(null);
  const read = async () => {
    const l = link.trim();
    if (!l) return;
    setBusy(true);
    const r = await readJobLink(l);
    setGot({ ...r, link: l, company: r.company, role: r.role });
    setBusy(false);
  };
  return (
    <div className="grid min-w-0 flex-1 gap-2">
      <form className="flex min-w-0 flex-1 gap-2" onSubmit={(e) => { e.preventDefault(); void read(); }}>
        <div className="relative min-w-0 flex-1">
          <Link2 size={14} className="pointer-events-none absolute left-3 top-2.5 text-faint" />
          <input aria-label="Paste a job link" className={cn(inputClass, "h-9 py-1 pl-8")} placeholder={placeholder} value={link} onChange={(e) => { setLink(e.target.value); setGot(null); }} />
        </div>
        <Button type="submit" size="sm" variant="primary" disabled={!link.trim() || busy}>{busy ? <Loader2 size={14} className="animate-spin" /> : "Read it"}</Button>
        {onManual && <Button type="button" size="sm" variant="ghost" className="text-text!" onClick={onManual} title="Add a job by typing its details"><Plus size={14} />By hand</Button>}
      </form>
      {got && <Confirm got={got} onDone={(id, open) => { setGot(null); setLink(""); if (open) router.push(`/career/applications?job=${id}`); }} onCancel={() => setGot(null)} />}
    </div>
  );
}

function Confirm({ got, onDone, onCancel }: { got: Read; onDone: (id: string, open?: boolean) => void; onCancel: () => void }) {
  const rows = useApplications((s) => s.rows);
  const [company, setCompany] = useState(got.company), [role, setRole] = useState(got.role), [location, setLocation] = useState(got.location);
  const [jd, setJd] = useState(got.jd.length > 200 ? got.jd : "");
  const dup = findDuplicate(Object.values(rows), { link: got.link, company, role });
  const best = bestResume(jd);
  const little = got.source === "none" || !got.role;
  const save = (applied: boolean) => {
    const base = addJob({ company: company.trim(), role: role.trim(), location: location.trim() || undefined, link: got.link, jd: jd.trim() || undefined, kw: emptyKw(), source: "link", postedAt: got.postedAt, fit: best && best.pct ? { pct: best.pct, missing: best.missing.slice(0, 8) } : undefined });
    if (applied) {
      const sent = freezeSent(best?.id, [company, role].filter(Boolean).join(", "));
      logApplied(base, { docId: best?.id, ...sent });
      toast(`Logged: ${company || role}. Nice, keep going.`);
    } else toast(`Saved for later: ${company || role}`);
    onDone(base.id);
  };
  return (
    <div className="grid gap-3 rounded-xl border border-accent/30 bg-accent/[0.04] p-3.5">
      {got.error && <p className="text-[12.5px] text-warn">Couldn&apos;t read the page ({got.error}). Type the company and role.</p>}
      {!got.error && little && <p className="text-[12.5px] text-warn">This page shows little without JavaScript. Check the company and role{jd ? "" : ", and paste the description if you want its keywords"}.</p>}
      <div className="grid gap-2 sm:grid-cols-3">
        <label className="grid gap-1 text-[12px] text-mute">Company<input className={inputClass} value={company} onChange={(e) => setCompany(e.target.value)} placeholder="Razorpay" /></label>
        <label className="grid gap-1 text-[12px] text-mute">Role<input className={inputClass} value={role} onChange={(e) => setRole(e.target.value)} placeholder="SDE 2" /></label>
        <label className="grid gap-1 text-[12px] text-mute">Location<input className={inputClass} value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Bengaluru" /></label>
      </div>
      {little && <textarea rows={3} className={inputClass} placeholder="Job description (optional): its keywords pick the best resume" value={jd} onChange={(e) => setJd(e.target.value)} />}
      <p className="text-[12.5px] text-mute">{best ? <>Resume: <b className="text-text">{best.title}</b>{best.pct ? ` · ${best.pct}% keyword match` : ""}{best.missing.length ? <span className="text-faint"> · missing {best.missing.slice(0, 3).join(", ")}</span> : null}</> : "No resume yet: add one in Resumes to record what you send."}{jd ? "" : got.jd ? " · description read from the page" : ""}</p>
      {dup && (
        <div className="flex flex-wrap items-center gap-2 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[12.5px]">
          <span>Already in your list: <b>{dup.company || dup.role}</b>{dup.role && dup.company ? ` · ${dup.role}` : ""}{dup.appliedOn ? ` (applied ${dup.appliedOn})` : ""}.</span>
          <Button size="sm" onClick={() => onDone(dup.id, true)}>Open it</Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button size="sm" variant="primary" disabled={!company.trim() && !role.trim()} onClick={() => save(true)}><Check size={13} />I&apos;ve applied: log it</Button>
        <Button size="sm" disabled={!company.trim() && !role.trim()} onClick={() => save(false)}>Save for later</Button>
        <Button size="sm" variant="ghost" onClick={onCancel}><X size={13} />Cancel</Button>
      </div>
    </div>
  );
}

