"use client";
// The extension card in Apply (req5 C22/C23): install steps, "send my details", and the inbox of clipped jobs and new
// answers the extension collected.

import { careerConfig } from "@/lib/career/config";
import { useMemo, useState } from "react";
import { Loader2, Puzzle, Send } from "lucide-react";
import { useFacts } from "@/lib/career/store";
import { useDocs } from "@/lib/career/docs";
import { compileResume } from "@/lib/career/resume/export";
import { ackInbox, payload, sendToExtension, useExtension } from "@/lib/career/extension";
import { addFact } from "@/lib/career/merge";
import { saveTarget, useTargets } from "@/lib/career/keywords/store";
import { newId } from "@/lib/career/types";
import { Button } from "@/components/ui";

export function ExtensionCard() {
  const ext = useExtension();
  const facts = useFacts((s) => s.facts);
  const write = useFacts((s) => s.write);
  const docs = useDocs((s) => s.rows);
  const targets = useTargets((s) => s.rows);
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState("");
  const resumes = useMemo(() => Object.values(docs).filter((d) => d.kind === "resume" && !d.deleted), [docs]);
  const tlist = useMemo(() => Object.values(targets).filter((t) => !t.deleted), [targets]);
  const [tid, setTid] = useState("");

  const send = async () => {
    setBusy(true); setMsg("");
    const out: { id: string; title: string; fileName: string; pdf: Uint8Array }[] = [];
    for (const d of resumes) {
      const r = await compileResume(d.draft);
      if (r.pdf) out.push({ id: d.id, title: d.role === "base" ? "Base resume" : d.title, fileName: `${(d.draft.header.name || "Resume").replace(/\s+/g, "_")}_Resume${d.role === "variant" ? `_${d.title.replace(/\W+/g, "")}` : ""}.pdf`, pdf: r.pdf });
    }
    sendToExtension(payload(Object.values(facts), out, { remember: careerConfig().extRemember !== "never" }));
    setBusy(false); setMsg(`Sent your details, ${out.length} resume${out.length === 1 ? "" : "s"} and your saved answers.`);
  };

  const addClips = () => {
    const t = tlist.find((x) => x.id === tid) ?? tlist[0];
    if (!t) { setMsg("Make a target in the Keywords tab first."); return; }
    saveTarget({ ...t, jds: [...t.jds, ...ext.clips.map((c) => ({ id: newId(), title: c.title.slice(0, 80), company: new URL(c.url).hostname.replace(/^www\./, ""), text: c.text, at: c.at }))] });
    ackInbox(ext.clips.map((c) => c.id), []);
    setMsg(`Added ${ext.clips.length} job${ext.clips.length === 1 ? "" : "s"} to “${t.name}”.`);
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
          <p>Fills job forms (Greenhouse, Lever, Ashby, Workday, LinkedIn Easy Apply and others) with your details, attaches the resume you pick, and stops before Submit. It also clips job descriptions into a target.</p>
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
              {tlist.length > 0 && <select className="rounded-md border border-line bg-panel2 px-2 py-1 text-[12.5px]" value={tid || tlist[0].id} onChange={(e) => setTid(e.target.value)}>{tlist.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</select>}
              <div><Button size="sm" onClick={addClips}>Add to the target</Button></div>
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
