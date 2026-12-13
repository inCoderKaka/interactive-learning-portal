"use client";
// Adding resumes and marking them (req7). A resume can be built in the editor (from My details, or as a copy of another
// one) or be a file you upload. Any resume can be marked a base or a variant, and a variant can name its base.

import { useMemo, useRef, useState } from "react";
import { FileUp, Loader2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useCareerConfig } from "@/lib/career/useConfig";
import { useFacts } from "@/lib/career/store";
import { createDoc, resumesOf, setRole, useDocs, type Doc } from "@/lib/career/docs";
import { buildFromFacts, type TemplateId } from "@/lib/career/resume/model";
import { TEMPLATES } from "@/lib/career/resume/templates";
import { ACCEPT, addResumeFile } from "@/lib/career/resume/files";
import { fromText } from "@/lib/career/import/run";
import { useApplications, jobTitle } from "@/lib/career/apply/store";
import { newId, type Fact } from "@/lib/career/types";
import { Button, cn } from "@/components/ui";
import { closeDrawer } from "../Drawer";
import { inputClass } from "../FactForm";

type How = "upload" | "details" | "copy";
type Role = "base" | "variant";

const select = "w-full rounded-lg border border-line bg-panel2 px-3 py-2 text-sm text-text";

function Choice<T extends string>({ value, options, onChange, label }: { value: T; options: [T, string, string?][]; onChange: (v: T) => void; label: string }) {
  return (
    <div role="radiogroup" aria-label={label} className="grid gap-1.5 sm:grid-cols-3">
      {options.map(([v, l, hint]) => (
        <button key={v} type="button" role="radio" aria-checked={value === v} onClick={() => onChange(v)}
          className={cn("rounded-xl border px-3 py-2 text-left transition", value === v ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
          <span className="block text-[13px] font-medium">{l}</span>{hint && <span className="text-[11.5px] text-mute">{hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** Base or variant, and which base a variant belongs to. */
function RoleFields({ role, setRole: set, parent, setParent, bases }: { role: Role; setRole: (r: Role) => void; parent: string; setParent: (id: string) => void; bases: Doc[] }) {
  return (
    <div className="grid gap-2">
      <span className="text-[12.5px] text-mute">Mark it as</span>
      <div role="radiogroup" aria-label="Base or variant" className="inline-flex w-fit rounded-lg border border-line bg-panel2 p-0.5">
        {(["base", "variant"] as const).map((r) => (
          <button key={r} type="button" role="radio" aria-checked={role === r} onClick={() => set(r)} className={cn("rounded-md px-3 py-1 text-[13px]", role === r ? "bg-accent text-ink" : "text-mute hover:text-text")}>{r === "base" ? "Base" : "Variant"}</button>
        ))}
      </div>
      <span className="text-[12px] text-faint">{role === "base" ? "A base is a main resume holding everything for one kind of role. You can have more than one (say, Backend and ML)." : "A variant is shaped for one job or team."}</span>
      {role === "variant" && bases.length > 0 && (
        <label className="grid gap-1 text-[12.5px] text-mute">Variant of
          <select className={select} value={parent} onChange={(e) => setParent(e.target.value)}>
            <option value="">No base</option>
            {bases.map((b) => <option key={b.id} value={b.id}>{b.title}{b.upload ? " (uploaded)" : ""}</option>)}
          </select>
        </label>
      )}
    </div>
  );
}

export function AddResumePanel({ how: initialHow, from, role: initialRole, onCreated }: { how: How; from?: Doc; role?: Role; onCreated: (id: string) => void }) {
  const docs = useDocs((s) => s.rows);
  const facts = useFacts((s) => s.facts);
  const jobsRows = useApplications((s) => s.rows);
  const cfg = useCareerConfig();
  const resumes = useMemo(() => resumesOf(docs), [docs]);
  const editable = resumes.filter((d) => !d.upload);
  const bases = resumes.filter((d) => d.role === "base");
  const jobs = useMemo(() => Object.values(jobsRows).filter((j) => !j.deleted).sort((a, b) => b.created - a.created), [jobsRows]);
  const [how, setHow] = useState<How>(initialHow === "copy" && !editable.length ? "details" : initialHow);
  const [role, setRoleV] = useState<Role>(initialRole ?? (bases.length ? "variant" : "base"));
  const defaultParent = from ? (from.role === "base" ? from.id : from.parentId ?? "") : bases[0]?.id ?? "";
  const [parent, setParent] = useState(defaultParent);
  const [source, setSource] = useState((from && !from.upload ? from.id : editable.find((d) => d.role === "base")?.id) ?? editable[0]?.id ?? "");
  const [title, setTitle] = useState(""), [jobId, setJobId] = useState("");
  const [template, setTemplate] = useState<TemplateId>("classic");
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const input = useRef<HTMLInputElement>(null);
  const active = Object.values(facts).filter((f) => f.status === "active");

  const create = async () => {
    setBusy(true); setErr("");
    try {
      const name = title.trim() || (file ? file.name.replace(/\.[^.]+$/, "") : role === "base" ? "Base resume" : "Variant");
      const job = jobId || undefined;
      const target = job ? jobTitle(jobsRows[job]) : undefined;
      let d: Doc;
      if (how === "upload") {
        if (!file) throw new Error("Pick the file first.");
        const upload = await addResumeFile(file);
        d = createDoc(buildFromFacts([], { page: cfg.pageSize, dateStyle: cfg.dateDisplay }), { title: name, role, jobId: job, target, upload });
      } else if (how === "copy") {
        const src = docs[source];
        if (!src) throw new Error("Pick the resume to copy.");
        d = createDoc(structuredClone(src.draft), { title: name, role, jobId: job, target });
      } else {
        d = createDoc(buildFromFacts(active, { template, page: cfg.pageSize, dateStyle: cfg.dateDisplay }), { title: name, role, jobId: job, target });
      }
      if (role === "variant") setRole(useDocs.getState().rows[d.id] ?? d, "variant", parent || undefined);
      closeDrawer();
      onCreated(d.id);
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); void create(); }}>
      <Choice label="How" value={how} onChange={setHow} options={[
        ["upload", "Upload a file", "Your own PDF or Word resume"],
        ["details", "Build from My details", "Edit it here, export a PDF"],
        ...(editable.length ? [["copy", "Copy a resume", "Start from one you have"] as [How, string, string]] : []),
      ]} />
      {how === "upload" && (
        <div className="grid gap-1.5">
          <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0] ?? null; setFile(f); if (f && !title) setTitle(f.name.replace(/\.[^.]+$/, "")); }} />
          <button type="button" onClick={() => input.current?.click()} className="flex items-center gap-3 rounded-xl border border-dashed border-line px-4 py-4 text-left text-[13px] text-mute hover:border-accent/50 hover:text-text">
            <FileUp size={18} className="text-accent" />{file ? <span><span className="text-text">{file.name}</span> · pick another</span> : "Pick a PDF or .docx file (up to 10 MB)"}
          </button>
          <span className="text-[12px] text-faint">Ascent keeps the file as it is and reads its text to check keywords. To change it, edit it where you made it and upload the new version here.</span>
        </div>
      )}
      {how === "copy" && (
        <label className="grid gap-1 text-[12.5px] text-mute">Copy of
          <select className={select} value={source} onChange={(e) => setSource(e.target.value)}>{editable.map((d) => <option key={d.id} value={d.id}>{d.title}</option>)}</select>
        </label>
      )}
      {how === "details" && (
        <div className="grid gap-1.5">
          <span className="text-[12.5px] text-mute">Design</span>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {TEMPLATES.map((t) => (
              <button key={t.id} type="button" onClick={() => setTemplate(t.id)} className={cn("rounded-xl border px-3 py-2 text-left transition", template === t.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
                <span className="block text-[13px] font-medium">{t.name}</span><span className="text-[11px] text-mute">{t.hint}</span>
              </button>
            ))}
          </div>
          {active.length < 3 && <span className="text-[12px] text-warn">My details is nearly empty, so this starts mostly blank. Import your resume in My details first for a head start.</span>}
        </div>
      )}
      <label className="grid gap-1 text-[12.5px] text-mute">Name<input className={inputClass} placeholder={role === "base" ? "Backend base" : "Razorpay · payments"} value={title} onChange={(e) => setTitle(e.target.value)} /></label>
      <RoleFields role={role} setRole={setRoleV} parent={parent} setParent={setParent} bases={bases} />
      {jobs.length > 0 && (
        <label className="grid gap-1 text-[12.5px] text-mute">For which job (optional: its keywords then guide you)
          <select className={select} value={jobId} onChange={(e) => setJobId(e.target.value)}>
            <option value="">No particular job</option>
            {jobs.map((j) => <option key={j.id} value={j.id}>{jobTitle(j)}</option>)}
          </select>
        </label>
      )}
      {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
      <div><Button type="submit" variant="primary" disabled={busy || (how === "upload" && !file)}>{busy ? <Loader2 size={14} className="animate-spin" /> : null}{how === "upload" ? "Upload" : "Create"}</Button></div>
    </form>
  );
}

/** Change a resume between base and variant. */
export function RolePanel({ doc }: { doc: Doc }) {
  const docs = useDocs((s) => s.rows);
  const bases = useMemo(() => resumesOf(docs).filter((d) => d.role === "base" && d.id !== doc.id), [docs, doc.id]);
  const [role, set] = useState<Role>(doc.role);
  const [parent, setParent] = useState(doc.parentId ?? "");
  const children = resumesOf(docs).filter((d) => d.parentId === doc.id).length;
  return (
    <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); setRole(doc, role, parent || undefined); closeDrawer(); }}>
      <RoleFields role={role} setRole={set} parent={parent} setParent={setParent} bases={bases} />
      {role === "variant" && doc.role === "base" && children > 0 && <p className="text-[12.5px] text-warn">{children} variant{children === 1 ? " is" : "s are"} made from this base. They keep it as their base.</p>}
      {role === "variant" && parent && (doc.upload || docs[parent]?.upload) && <p className="text-[12px] text-faint">“Updates from the base” works only when both are built in the editor; for uploaded files this just groups them.</p>}
      <div><Button type="submit" variant="primary">Save</Button></div>
    </form>
  );
}

/** An uploaded resume, read into the editor as a new resume (the file itself stays as it is). */
export function useEditableCopy() {
  const settings = useStore((s) => s.settings);
  const cfg = useCareerConfig();
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const run = async (doc: Doc): Promise<string | null> => {
    if (!doc.upload) return null;
    setBusy(true); setErr("");
    try {
      const r = await fromText(doc.upload.text, settings, { ...cfg, noKeySplit: "rules" });
      const now = Date.now();
      const facts = r.candidates.map((c, i) => ({ id: newId(), key: "", section: c.section, data: c.data, source: "resume", status: "active", created: now + i, updated: now + i }) as Fact);
      const d = createDoc(buildFromFacts(facts, { page: cfg.pageSize, dateStyle: cfg.dateDisplay }), { title: `${doc.title} (editable)`, role: doc.role, jobId: doc.jobId, target: doc.target });
      if (doc.role === "variant") setRole(useDocs.getState().rows[d.id] ?? d, "variant", doc.parentId);
      return d.id;
    } catch (e) { setErr(e instanceof Error ? e.message : String(e)); return null; } finally { setBusy(false); }
  };
  return { run, busy, err };
}
