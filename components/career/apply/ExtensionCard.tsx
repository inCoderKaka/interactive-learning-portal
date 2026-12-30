"use client";
// The Chrome extension (req5 C22/C23, req11): the offer to get it, how to add it, sending it your details, and what it brings
// back. Nothing about installing shows once it is installed; the rest is in Career settings.

import { careerConfig } from "@/lib/career/config";
import { useEffect, useMemo, useState, type ReactNode } from "react";
import { ArrowDownToLine, Check, Copy, Loader2, Puzzle, Send, X } from "lucide-react";
import { useFacts } from "@/lib/career/store";
import { initDocs, resumesOf, useDocs } from "@/lib/career/docs";
import { compileResume } from "@/lib/career/resume/export";
import { getFile } from "@/lib/career/resume/files";
import { ackInbox, payload, sendToExtension, useExtension } from "@/lib/career/extension";
import { addFact } from "@/lib/career/merge";
import { addJob, useApplications } from "@/lib/career/apply/store";
import { findDuplicate, fromUrl, splitTitle } from "@/lib/career/apply/posting";
import { applyTo } from "@/lib/career/apply/send";
import { toast } from "@/lib/toast";
import { inputClass } from "../FactForm";
import { emptyKw } from "@/lib/career/keywords/job";
import { Button, btnClass } from "@/components/ui";
import { openDrawer } from "../Drawer";

const ZIP = "/ascent-apply-helper.zip", LATER = "ascent:ext:later", HAD = "ascent:ext:had";
/** has the extension answered on this page? Unknown for the first moment, so nothing about installing flashes by */
function useInstalled(): { ext: ReturnType<typeof useExtension>; state: "unknown" | "yes" | "no" } {
  const ext = useExtension(), [waited, setWaited] = useState(false);
  useEffect(() => { const t = setTimeout(() => setWaited(true), 900); return () => clearTimeout(t); }, []);
  useEffect(() => { if (ext.installed) localStorage.setItem(HAD, "1"); }, [ext.installed]);
  return { ext, state: ext.installed ? "yes" : waited ? "no" : "unknown" };
}

/** one quiet line offering the extension, on a computer only. Once it is installed, or put off, it never comes back */
export function ExtensionLine() {
  const { state } = useInstalled(), [off, setOff] = useState(true);
  useEffect(() => { setOff(!!localStorage.getItem(LATER) || !!localStorage.getItem(HAD)); }, []);
  if (off || state !== "no") return null;
  return (
    <aside aria-label="Ascent for Chrome" className="card hidden items-center gap-4 px-5 py-4 lg:flex">
      <Puzzle size={20} className="flex-none text-accent" />
      <p className="min-w-0 flex-1 text-[15px] leading-[22px]"><b className="font-semibold">Fill job forms in one click.</b> <span className="text-mute">The Ascent extension for Chrome types in your details and attaches your resume. You check it and submit.</span></p>
      <Button onClick={openInstall}><ArrowDownToLine size={14} />Get the extension</Button>
      <button aria-label="Don’t show this again" title="Don’t show this again. It stays in Career settings" onClick={() => { localStorage.setItem(LATER, "1"); setOff(true); }} className="icn p-2 text-mute hover:text-text"><X size={16} /></button>
    </aside>
  );
}
export const openInstall = () => openDrawer("Ascent for Chrome", <Install />, true);
export function Install() {
  const { ext } = useInstalled(), [copied, setCopied] = useState(false);
  if (ext.installed) return <div className="grid gap-5"><p className="notice is-ok px-4 py-3 text-[15px]">It&apos;s installed and connected.</p><SendDetails /></div>;
  const steps: [string, ReactNode][] = [
    ["Download it", <><p>It comes as a zip file. Double-click it in your Downloads to unpack a folder named <b>ascent-apply-helper</b>. Keep that folder: Chrome reads the extension from it.</p><a href={ZIP} download className={btnClass("primary")}><ArrowDownToLine size={14} />Download the extension</a></>],
    ["Open Chrome’s extensions page", <><p>Chrome doesn&apos;t let a website open it, so copy this into the address bar.</p><button onClick={() => void navigator.clipboard.writeText("chrome://extensions").then(() => { setCopied(true); setTimeout(() => setCopied(false), 1600); })} className="chip inline-flex h-10 items-center gap-2 px-4 font-mono text-[14px]">chrome://extensions{copied ? <Check size={14} className="text-ok" /> : <Copy size={14} className="text-mute" />}<span className="sr-only">{copied ? "Copied" : "Copy"}</span></button></>],
    ["Switch on Developer mode", <p key="d">The switch is at the top right of that page. Three buttons appear at the top left.</p>],
    ["Press Load unpacked", <p key="l">Choose the <b>ascent-apply-helper</b> folder. “Ascent Apply Helper” shows up in the list.</p>],
    ["Come back here and reload", <><p>Ascent sees it by itself. Then send it your details once, and it can fill forms.</p><Button onClick={() => location.reload()}>I&apos;ve added it, reload</Button></>],
  ];
  return (
    <div className="grid gap-6">
      <p className="text-[15px] leading-[22px] text-mute">It fills job forms on Greenhouse, Lever, Ashby, Workday, LinkedIn and others with your details, attaches the resume you pick, and always stops before Submit. Your details stay on this computer.</p>
      <ol className="grid gap-5">{steps.map(([t, body], i) => <li key={t} className="flex gap-4"><span className="num grid h-8 w-8 flex-none place-items-center rounded-full bg-fill text-[14px] font-bold text-onfill">{i + 1}</span><div className="grid min-w-0 justify-items-start gap-2.5 pt-1 text-[14.5px] leading-[21px] text-mute"><b className="text-[16px] font-semibold text-text">{t}</b>{body}</div></li>)}</ol>
    </div>
  );
}

/** sends your details, resumes and saved answers to the extension, which keeps them on this computer */
export function SendDetails() {
  const ext = useExtension(), facts = useFacts((s) => s.facts), docs = useDocs((s) => s.rows), [busy, setBusy] = useState(false), [msg, setMsg] = useState(""), resumes = useMemo(() => resumesOf(docs), [docs]);
  useEffect(() => { useFacts.getState().init(); initDocs(); }, []);
  const send = async () => {
    setBusy(true); setMsg("");
    const out: { id: string; title: string; fileName: string; pdf: Uint8Array }[] = [];
    for (const d of resumes) {
      if (d.upload) { const b = await getFile(d.upload.fileId).catch(() => null); if (b) out.push({ id: d.id, title: d.title, fileName: d.upload.name, pdf: new Uint8Array(await b.arrayBuffer()) }); continue; } // uploaded resumes go as the file itself
      const r = await compileResume(d.draft);
      if (r.pdf) out.push({ id: d.id, title: d.role === "base" ? "Base resume" : d.title, fileName: `${(d.draft.header.name || "Resume").replace(/\s+/g, "_")}_Resume${d.role === "variant" ? `_${d.title.replace(/\W+/g, "")}` : ""}.pdf`, pdf: r.pdf });
    }
    sendToExtension(payload(Object.values(facts), out, { remember: careerConfig().extRemember !== "never" }));
    setBusy(false); setMsg(`Sent your details, ${out.length} resume${out.length === 1 ? "" : "s"} and your saved answers.`);
  };
  return <div className="grid justify-items-start gap-2.5"><p className="text-[14.5px] leading-[21px] text-mute">{ext.syncedAt ? `Your details were last sent on ${new Date(ext.syncedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" })}. Send them again after you change them.` : "Send it your details once, so it has something to fill forms with."}</p><Button variant={ext.syncedAt ? "soft" : "primary"} disabled={busy} onClick={send}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Send size={14} />}Send my details and resumes</Button>{msg && <p role="status" className="text-[14px] text-ok">{msg}</p>}</div>;
}
/** the whole of it, in Career settings */
export function ExtensionSettings() {
  const { ext, state } = useInstalled();
  return state === "yes" ? <div className="grid gap-3"><p className="text-[14.5px] text-ok">Connected, version {ext.version}</p><SendDetails /></div> : state === "no" ? <div className="grid justify-items-start gap-2.5"><p className="text-[14.5px] leading-[21px] text-mute">Not on this browser yet.</p><Button onClick={openInstall}><ArrowDownToLine size={14} />Get the extension</Button></div> : null;
}

/** what the extension brought back: jobs you applied to, jobs you clipped, and answers you typed into forms */
export function ExtensionInbox() {
  const ext = useExtension(), write = useFacts((s) => s.write);
  const addClips = () => {
    for (const c of ext.clips) {
      const hint = fromUrl(c.url).company, t = splitTitle(c.title, hint);
      addJob({ company: hint || t.company || new URL(c.url).hostname.replace(/^www\./, "").split(".")[0], role: (t.role || c.title).slice(0, 80), link: c.url, jd: c.text, kw: emptyKw(), source: "clip" });
    }
    ackInbox(ext.clips.map((c) => c.id), []); toast(`Saved ${ext.clips.length} job${ext.clips.length === 1 ? "" : "s"} to Ready to apply`, undefined, 8000, { label: "Open", href: "/career/discover" });
  };
  const saveAnswers = () => { write(ext.answers.map((a) => addFact("answer", { question: a.question, answer: a.answer, tags: ["from a form"] }))); ackInbox([], ext.answers.map((a) => a.id)); toast(`Saved ${ext.answers.length} answer${ext.answers.length === 1 ? "" : "s"}`); };
  const row = (text: string, small: string, go: () => void, label: string, drop: () => void) => <section className="card flex flex-wrap items-center gap-x-4 gap-y-2.5 px-5 py-4 text-[15px]"><Puzzle size={18} className="flex-none text-accent" /><span className="min-w-0 flex-1 basis-60"><b className="font-semibold">{text}</b><small className="block truncate text-[14px] text-mute">{small}</small></span><Button variant="primary" onClick={go}>{label}</Button><Button variant="ghost" onClick={drop}>Discard</Button></section>;
  return <>
    <AppliedInbox />
    {ext.clips.length > 0 && row(`${ext.clips.length} job${ext.clips.length === 1 ? "" : "s"} clipped in Chrome`, ext.clips.slice(0, 3).map((c) => c.title.slice(0, 50)).join("; "), addClips, "Save to Ready to apply", () => ackInbox(ext.clips.map((c) => c.id), []))}
    {ext.answers.length > 0 && row(`${ext.answers.length} new answer${ext.answers.length === 1 ? "" : "s"} typed into forms`, ext.answers.slice(0, 2).map((a) => a.question.slice(0, 70)).join("; "), saveAnswers, "Keep for next time", () => ackInbox([], ext.answers.map((a) => a.id)))}
  </>;
}

/** Jobs you marked as applied in the extension (or said yes to after a form): log them here, each one editable. */
function AppliedInbox() {
  const ext = useExtension();
  const docs = useDocs((s) => s.rows);
  const rows = useApplications((s) => s.rows);
  const [edits, setEdits] = useState<Record<string, { company: string; role: string }>>({});
  const items = useMemo(() => ext.applied.map((a) => {
    const hint = fromUrl(a.url).company;
    const t = splitTitle(a.title, hint);
    return { a, company: edits[a.id]?.company ?? (hint || t.company || ""), role: edits[a.id]?.role ?? (t.role || "") };
  }), [ext.applied, edits]);
  if (!items.length) return null;
  const logAll = () => {
    for (const { a, company, role } of items) {
      const docId = a.resumeDocId && docs[a.resumeDocId] && !docs[a.resumeDocId].deleted ? a.resumeDocId : undefined;
      const dup = findDuplicate(Object.values(rows), { link: a.url, company, role });
      const job = dup ?? addJob({ company, role, link: a.url, jd: a.jdSnippet && a.jdSnippet.length > 200 ? a.jdSnippet : undefined, kw: emptyKw(), source: "extension" });
      if (dup?.appliedOn) continue;
      applyTo(job, { docId, none: !docId, by: "extension", quiet: true });
    }
    ackInbox([], [], items.map((x) => x.a.id));
    toast(`Logged ${items.length} application${items.length === 1 ? "" : "s"} from the extension`);
  };
  return (
    <section className="plate is-ok grid gap-2 p-3.5">
      <div className="flex items-center gap-2 text-[13px] font-medium"><Puzzle size={14} className="text-ok" />Log {items.length} application{items.length === 1 ? "" : "s"} from the extension?</div>
      <ul className="grid gap-1.5">
        {items.map(({ a, company, role }) => (
          <li key={a.id} className="grid gap-1.5 sm:grid-cols-[1fr_1.4fr_auto] sm:items-center">
            <input aria-label="Company" className={inputClass} value={company} placeholder="Company" onChange={(e) => setEdits({ ...edits, [a.id]: { company: e.target.value, role } })} />
            <input aria-label="Role" className={inputClass} value={role} placeholder="Role" onChange={(e) => setEdits({ ...edits, [a.id]: { company, role: e.target.value } })} />
            <span className="text-[11.5px] text-faint">{new Date(a.at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
          </li>
        ))}
      </ul>
      <div className="flex gap-2">
        <Button size="sm" variant="primary" disabled={items.some((x) => !x.company.trim() && !x.role.trim())} onClick={logAll}>Log {items.length === 1 ? "it" : "them"}</Button>
        <Button size="sm" variant="ghost" onClick={() => ackInbox([], [], items.map((x) => x.a.id))}>Discard</Button>
      </div>
    </section>
  );
}
