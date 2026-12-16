"use client";
// The extension card in Apply (req5 C22/C23): install steps, "send my details", and the inbox of clipped jobs (added as
// jobs, req7) and new answers the extension collected.

import { careerConfig } from "@/lib/career/config";
import { useMemo, useState } from "react";
import { Loader2, Puzzle, Send } from "lucide-react";
import { useFacts } from "@/lib/career/store";
import { resumesOf, useDocs } from "@/lib/career/docs";
import { compileResume } from "@/lib/career/resume/export";
import { getFile } from "@/lib/career/resume/files";
import { ackInbox, payload, sendToExtension, useExtension } from "@/lib/career/extension";
import { addFact } from "@/lib/career/merge";
import { addJob, useApplications } from "@/lib/career/apply/store";
import { findDuplicate, fromUrl, splitTitle } from "@/lib/career/apply/posting";
import { freezeSent } from "@/lib/career/apply/kit";
import { logApplied, toast } from "@/lib/career/apply/actions";
import { inputClass } from "../FactForm";
import { emptyKw } from "@/lib/career/keywords/job";
import { Button } from "@/components/ui";

export function ExtensionCard() {
  const ext = useExtension();
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const docs = useDocs((s) => s.rows);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const resumes = useMemo(() => resumesOf(docs), [docs]);

  const send = async () => {
    setBusy(true); setMsg("");
    const out: { id: string; title: string; fileName: string; pdf: Uint8Array }[] = [];
    for (const d of resumes) {
      if (d.upload) {
        // uploaded resumes go as the file itself
        const b = await getFile(d.upload.fileId).catch(() => null);
        if (b) out.push({ id: d.id, title: d.title, fileName: d.upload.name, pdf: new Uint8Array(await b.arrayBuffer()) });
        continue;
      }
      const r = await compileResume(d.draft);
      if (r.pdf) out.push({ id: d.id, title: d.role === "base" ? "Base resume" : d.title, fileName: `${(d.draft.header.name || "Resume").replace(/\s+/g, "_")}_Resume${d.role === "variant" ? `_${d.title.replace(/\W+/g, "")}` : ""}.pdf`, pdf: r.pdf });
    }
    sendToExtension(payload(Object.values(facts), out, { remember: careerConfig().extRemember !== "never" }));
    setBusy(false); setMsg(`Sent your details, ${out.length} resume${out.length === 1 ? "" : "s"} and your saved answers.`);
  };

  const addClips = () => {
    for (const c of ext.clips) {
      const hint = fromUrl(c.url).company, t = splitTitle(c.title, hint);
      addJob({ company: hint || t.company || new URL(c.url).hostname.replace(/^www\./, "").split(".")[0], role: (t.role || c.title).slice(0, 80), link: c.url, jd: c.text, kw: emptyKw(), source: "clip" });
    }
    ackInbox(ext.clips.map((c) => c.id), []);
    setMsg(`Added ${ext.clips.length} job${ext.clips.length === 1 ? "" : "s"}. Check each one's company name.`);
  };
  const saveAnswers = () => {
    write(ext.answers.map((a) => addFact("answer", { question: a.question, answer: a.answer, tags: ["from a form"] })));
    ackInbox([], ext.answers.map((a) => a.id));
    setMsg(`Saved ${ext.answers.length} answer${ext.answers.length === 1 ? "" : "s"}.`);
  };

  return (
    <section className="card grid gap-3 p-4">
      <div className="flex items-center gap-2"><Puzzle size={16} className="text-accent" /><h3 className="font-medium">Chrome extension</h3>{ext.installed && <span className="text-[12px] text-ok">connected (v{ext.version})</span>}</div>
      {!ext.installed ? (
        <div className="grid gap-1.5 text-[13px] text-mute">
          <p>Fills job forms (Greenhouse, Lever, Ashby, Workday, LinkedIn Easy Apply and others) with your details, attaches the resume you pick, and stops before Submit. It also clips job descriptions, which arrive here as jobs.</p>
          <ol className="list-decimal space-y-0.5 pl-5 text-[12.5px]">
            <li>Download the <code>extension</code> folder from the Ascent repository.</li>
            <li>In Chrome, open <code>chrome://extensions</code>, turn on Developer mode, press “Load unpacked”, and pick that folder.</li>
            <li>Reload this page: this card turns into “connected”.</li>
          </ol>
          <p className="text-[12px] text-faint">A Chrome Web Store listing comes later.</p>
        </div>
      ) : (
        <div className="grid gap-2">
          <p className="text-[12.5px] text-mute">{ext.syncedAt ? `Last sent ${new Date(ext.syncedAt).toLocaleString()}.` : "Nothing sent yet."} Your details stay on this device inside the extension.{careerConfig().extRemember === "never" && " Answers you type into forms are not remembered (Settings → Career)."}</p>
          <div><Button size="sm" variant="primary" disabled={busy} onClick={send}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Send size={13} />}Send my details and resumes</Button></div>
          {ext.clips.length > 0 && (
            <div className="grid gap-1.5 rounded-lg border border-hld/30 bg-hld/5 p-3 text-[13px]">
              <span>{ext.clips.length} clipped job{ext.clips.length === 1 ? "" : "s"}: {ext.clips.slice(0, 3).map((c) => c.title.slice(0, 50)).join(" · ")}</span>
              <div><Button size="sm" onClick={addClips}>Add as jobs</Button></div>
            </div>
          )}
          {ext.answers.length > 0 && (
            <div className="grid gap-1.5 rounded-lg border border-accent/30 bg-accent/5 p-3 text-[13px]">
              <span>{ext.answers.length} new answer{ext.answers.length === 1 ? "" : "s"} you typed into forms:</span>
              <ul className="list-disc pl-5 text-[12.5px] text-mute">{ext.answers.slice(0, 4).map((a) => <li key={a.id}>{a.question.slice(0, 80)}</li>)}</ul>
              <div><Button size="sm" onClick={saveAnswers}>Save to my answers</Button></div>
            </div>
          )}
        </div>
      )}
      {msg && <p className="text-[12.5px] text-ok">{msg}</p>}
    </section>
  );
}

/** Jobs you marked as applied in the extension (or said yes to after a form): log them here, each one editable. */
export function AppliedInbox() {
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
      logApplied(job, { docId, ...freezeSent(docId, [company, role].filter(Boolean).join(", ")) }, "extension");
    }
    ackInbox([], [], items.map((x) => x.a.id));
    toast(`Logged ${items.length} application${items.length === 1 ? "" : "s"} from the extension`);
  };
  return (
    <section className="grid gap-2 rounded-xl border border-ok/30 bg-ok/[0.04] p-3.5">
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
