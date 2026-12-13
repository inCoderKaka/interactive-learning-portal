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
import { addJob } from "@/lib/career/apply/store";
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
    for (const c of ext.clips) addJob({ company: new URL(c.url).hostname.replace(/^www\./, "").split(".")[0], role: c.title.slice(0, 80), link: c.url, jd: c.text, kw: emptyKw() });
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
