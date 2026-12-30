"use client";
// Adding a job Ascent didn't find: paste its link, or type it in. And changing one you have.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { answer, reach } from "@/lib/net";
import { emptyKw } from "@/lib/career/keywords/job";
import { applyTo } from "@/lib/career/apply/send";
import { addJob, saveJob, type Job } from "@/lib/career/apply/store";
import { htmlToMarkdown } from "@/lib/notes/import/read";
import { Button } from "@/components/ui";
import { closeDrawer, openDrawer } from "../Drawer";
import { inputClass } from "../FactForm";
import { QuickAdd } from "./QuickAdd";

async function fetchJob(link: string): Promise<{ jd: string; title: string }> {
  const res = await reach("/api/career/fetch", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ url: link }) });
  const j = await answer<{ html?: string; error?: string }>(res);
  if (!res.ok || !j.html) throw new Error(j.error ?? "Could not fetch the page.");
  const md = htmlToMarkdown(j.html);
  if (md.length < 300) throw new Error("The job page returned little text (it's probably built with JavaScript). Paste the job description instead.");
  const title = j.html.match(/<title[^>]*>([^<]*)<\/title>/i)?.[1] ?? "";
  return { jd: md.slice(0, 20000), title: title.split(/[|–-]/)[0].trim().slice(0, 80) };
}

export function JobForm({ job, onSave, submit }: { job?: Job; onSave: (v: { link: string; company: string; role: string; jd: string }) => void; submit: string }) {
  const [link, setLink] = useState(job?.link ?? ""), [company, setCompany] = useState(job?.company ?? ""), [role, setRole] = useState(job?.role ?? ""), [jd, setJd] = useState(job?.jd ?? "");
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const go = async () => {
    setBusy(true); setErr("");
    try { const r = await fetchJob(link); setJd(r.jd); if (!role && r.title) setRole(r.title); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  return (
    <form className="grid gap-3" onSubmit={(e) => { e.preventDefault(); if (company.trim() || role.trim()) onSave({ link: link.trim(), company: company.trim(), role: role.trim(), jd: jd.trim() }); }}>
      {job && <div className="flex gap-2">
        <input aria-label="The job link" className={inputClass} placeholder="The job link (optional)" value={link} onChange={(e) => setLink(e.target.value)} />
        <Button type="button" disabled={!link.trim() || busy} onClick={go}>{busy ? <Loader2 size={14} className="animate-spin" /> : "Read it"}</Button>
      </div>}
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="grid gap-1 text-[13.5px] text-mute">Company<input className={inputClass} placeholder="Razorpay" value={company} onChange={(e) => setCompany(e.target.value)} /></label>
        <label className="grid gap-1 text-[13.5px] text-mute">Role<input className={inputClass} placeholder="SDE 2, Payments" value={role} onChange={(e) => setRole(e.target.value)} /></label>
      </div>
      <label className="grid gap-1 text-[13.5px] text-mute">Job description
        <textarea rows={job ? 12 : 7} className={inputClass} placeholder="Paste the whole posting. What it asks for is read from this." value={jd} onChange={(e) => setJd(e.target.value)} />
      </label>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[13.5px] text-bad">{err}</p>}
      {jd.trim() && jd.trim().length <= 40 && <p className="text-[13.5px] text-warn">That&apos;s too short to read what the job asks for. Paste the whole posting.</p>}
      <div><Button type="submit" variant="primary" disabled={!company.trim() && !role.trim()}>{submit}</Button></div>
    </form>
  );
}

export const openEditJob = (j: Job) => openDrawer("Edit the job", <JobForm job={j} submit="Save" onSave={(v) => { saveJob({ ...j, company: v.company, role: v.role, link: v.link || undefined, jd: v.jd || undefined }); closeDrawer(); }} />, true);
export const openAddJob = () => openDrawer("Add a job", <AddJob />, true);
/** one you applied to somewhere else */
export const openAddApplied = () => openDrawer("Add one you’ve applied to", <AddJob applied />, true);
function AddJob({ applied }: { applied?: boolean }) {
  const router = useRouter(), open = (id: string) => { closeDrawer(); router.push(`/career/jobs/${id}`); };
  return (
    <div className="grid gap-7">
      <section className="grid gap-2.5"><h3 className="font-semibold">Paste its link</h3><p className="text-[14.5px] leading-[21px] text-mute">From LinkedIn, Naukri or a company&apos;s own page. Ascent reads the company, the role and what it asks for{applied ? ", and keeps the resume you sent with it" : ""}.</p><QuickAdd placeholder="https://…" onDone={closeDrawer} /></section>
      <section className="grid gap-2.5 border-t border-line pt-6"><h3 className="font-semibold">Or type it in</h3><JobForm submit={applied ? "Add it" : "Save the job"} onSave={(v) => { const j = addJob({ company: v.company, role: v.role, jd: v.jd || undefined, kw: emptyKw() }); if (applied) applyTo(j); open(j.id); }} /></section>
    </div>
  );
}
