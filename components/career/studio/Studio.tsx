"use client";
// Career → Resumes (req5 C7–C11, Typst engine; req7): resumes built here from My details (form mode by default and a
// Typst code mode for the design, a live PDF preview) or uploaded as files; any of them marked base or variant; versions,
// an ATS check, and the keywords of the job each one is for.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { tokyoNight } from "@uiw/codemirror-theme-tokyo-night";
import { AlertTriangle, ArrowDownToLine, CircleDot, Code2, FileText, FileUp, GitBranch, History, Loader2, MoreHorizontal, Palette, Pencil, Plus, RefreshCw, ScanSearch, Sparkles, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useApplications } from "@/lib/career/apply/store";
import { ACCEPT, addResumeFile, downloadUpload, fileSize, getFile, isPdf, syncFiles } from "@/lib/career/resume/files";
import { useCareerConfig } from "@/lib/career/useConfig";
import { careerConfig, pdfFileName } from "@/lib/career/config";
import { useFacts } from "@/lib/career/store";
import { buildFromFacts, type ResumeContent, type TemplateId } from "@/lib/career/resume/model";
import { TEMPLATES } from "@/lib/career/resume/templates";
import { baseChanges } from "@/lib/career/resume/merge";
import { warmTypst, type CompileResult } from "@/lib/career/typst/engine";
import { compileContent, sourceFor } from "@/lib/career/resume/render";
import { createDoc, docText, initDocs, latestVersion, removeDoc, replaceUpload, resumeLabel, resumesOf, setRole, snapshot, updateDraft, useDocs, useVersions, versionDue, type Doc } from "@/lib/career/docs";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { FormEditor } from "./FormEditor";
import { PdfPreview } from "./Preview";
import { AtsPanel, BaseUpdatesPanel, DesignPanel, HistoryPanel, RenamePanel } from "./Panels";
import { AddResumePanel, RolePanel } from "./AddResume";
import { ImportDesign, OwnDesignPanel, PinnedNotice } from "./OwnDesign";
import { KeywordGuide } from "../KeywordGuide";
import { BulletAiPanel, TailorPanel } from "./AiPanels";
import { factEvidence } from "@/lib/career/keywords/evidence";
import { DICT } from "@/lib/career/keywords/dict";
import { mentions } from "@/lib/career/keywords/extract";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-[60vh] animate-pulse-soft rounded-xl bg-[#1a1b26]" /> });

export function Studio() {
  const docsReady = useDocs((s) => s.ready);
  const factsReady = useFacts((s) => s.ready);
  const docs = useDocs((s) => s.rows);
  const user = useStore((s) => s.user?.id);
  const params = useSearchParams();
  const router = useRouter();
  useEffect(() => { initDocs(); useFacts.getState().init(); useApplications.getState().init(); warmTypst(); }, []);

  const resumes = useMemo(() => resumesOf(docs), [docs]);
  // files uploaded while signed out go to your account once you're signed in
  const fileIds = resumes.flatMap((d) => (d.upload ? [d.upload.fileId] : [])).join(",");
  useEffect(() => { if (user && fileIds) void syncFiles(fileIds.split(",")); }, [user, fileIds]);
  const selected = resumes.find((d) => d.id === params.get("doc")) ?? resumes.find((d) => d.role === "base") ?? resumes[0];
  const select = (id: string) => router.replace(`/career/resumes?doc=${id}`, { scroll: false });

  if (!docsReady || !factsReady) return <div className="grid h-60 place-items-center text-sm text-faint animate-pulse-soft">Loading your resumes…</div>;
  if (!selected) return <Start onCreated={select} />;
  const baseOf = selected.role === "base" ? selected : selected.parentId ? docs[selected.parentId] : undefined;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {resumes.map((d) => (
          <button key={d.id} onClick={() => select(d.id)} title={d.upload ? `Uploaded file: ${d.upload.name}` : undefined} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] transition", d.id === selected.id ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>
            {d.role === "base" ? <FileText size={13} /> : <GitBranch size={13} />}{resumeLabel(d, resumes)}{d.upload && <FileUp size={11} className="text-faint" aria-label="uploaded" />}
          </button>
        ))}
        <Button size="sm" variant="ghost" onClick={() => openDrawer("New resume", <AddResumePanel how={baseOf && !baseOf.upload ? "copy" : "details"} from={selected} role="variant" onCreated={select} />, true)}><Plus size={13} />New variant</Button>
        <Button size="sm" variant="ghost" onClick={() => openDrawer("Upload a resume", <AddResumePanel how="upload" from={selected} onCreated={select} />, true)}><FileUp size={13} />Upload</Button>
      </div>
      {selected.upload
        ? <UploadedEditor key={selected.id} doc={selected} kw={params.get("kw")} job={params.get("job")} onSelect={select} />
        : <Editor key={selected.id} doc={selected} kw={params.get("kw")} job={params.get("job")} />}
    </div>
  );
}

function Start({ onCreated }: { onCreated: (id: string) => void }) {
  const facts = useFacts((s) => s.facts);
  const [template, setTemplate] = useState<TemplateId>("classic");
  const active = Object.values(facts).filter((f) => f.status === "active");
  const cfg = useCareerConfig();
  return (
    <div className="grid max-w-3xl gap-4">
      <div className="card px-6 py-7">
        <h2 className="display text-xl font-semibold">Add your resume</h2>
        <p className="mt-1 text-sm text-mute">Already have one? Upload it as it is: Ascent checks it against the jobs you add, and you can mark it as your base or as a variant. Or build one here from My details, with a live PDF preview.</p>
        <Button className="mt-4" variant="primary" onClick={() => openDrawer("Upload a resume", <AddResumePanel how="upload" role="base" onCreated={onCreated} />, true)}><FileUp size={14} />Upload your resume</Button>
      </div>
      <div className="card px-6 py-7">
        <h3 className="display text-lg font-semibold">Or build your base resume here</h3>
        <p className="mt-1 text-sm text-mute">Your main resume, holding everything true about you. It starts from My details ({active.length} item{active.length === 1 ? "" : "s"}); you then choose what shows, and make variants for each job.</p>
        {active.length < 3 && <p className="mt-3 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[13px] text-warn">My details is nearly empty. Import your resume or LinkedIn there first for a head start, or start blank and fill it in here.</p>}
        <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
          {TEMPLATES.map((t) => (
            <button key={t.id} onClick={() => setTemplate(t.id)} className={cn("rounded-xl border px-3 py-2.5 text-left transition", template === t.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
              <span className="block text-sm font-medium">{t.name}</span><span className="text-[11.5px] text-mute">{t.hint}</span>
            </button>
          ))}
        </div>
        <Button className="mt-5" onClick={() => { const d = createDoc(buildFromFacts(active, { template, page: cfg.pageSize, dateStyle: cfg.dateDisplay }), { title: "Base resume" }); onCreated(d.id); }}>Create base resume</Button>
      </div>
    </div>
  );
}

function fileName(doc: Doc, name: string) {
  const company = doc.role === "variant" ? (doc.target || doc.title).split(/[·,|]/)[0].trim() : "";
  return pdfFileName(careerConfig().pdfName, { name, company, variant: doc.role === "variant" ? doc.title : "" });
}

function Editor({ doc: initial, kw, job }: { doc: Doc; kw: string | null; job: string | null }) {
  const router = useRouter();
  const doc = useDocs((s) => s.rows[initial.id]) ?? initial;
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const [mode, setMode] = useState<"form" | "design" | "code">(doc.draft.templateSource ? "code" : "form");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [result, setResult] = useState<CompileResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [pages, setPages] = useState(0);
  const content = doc.draft;
  const cfg = useCareerConfig();
  const lastGood = useRef<Uint8Array | null>(null);

  const set = useCallback((c: ResumeContent) => { updateDraft(useDocs.getState().rows[initial.id] ?? doc, c); }, [initial.id, doc]);

  // compile shortly after each change; only the latest result is shown
  useEffect(() => {
    let live = true;
    setBusy(true);
    const t = setTimeout(async () => {
      const r = await compileContent(content, { preview: true });
      if (!live) return;
      if (r.pdf) lastGood.current = r.pdf;
      setResult(r); setBusy(false);
    }, cfg.compileDelayMs);
    return () => { live = false; clearTimeout(t); };
  }, [content, cfg.compileDelayMs]);

  // a version per editing burst: after the idle time, and when leaving
  useEffect(() => {
    const tick = setInterval(() => { const d = useDocs.getState().rows[initial.id]; if (d && versionDue(d)) snapshot(d, "auto"); }, 30_000);
    const leave = () => { const d = useDocs.getState().rows[initial.id]; if (d && d.draftAt > (d.versionedAt ?? 0)) snapshot(d, "auto"); };
    const vis = () => { if (document.hidden) leave(); };
    document.addEventListener("visibilitychange", vis);
    return () => { clearInterval(tick); document.removeEventListener("visibilitychange", vis); leave(); };
  }, [initial.id]);

  const base = doc.parentId ? docs[doc.parentId] : undefined;
  const baseNow = base ? latestVersion(versions, base.id) : undefined;
  const pendingBase = useMemo(() => (doc.role === "variant" && doc.basedOn && baseNow && baseNow.id !== doc.basedOn && versions[doc.basedOn] ? baseChanges(versions[doc.basedOn].content, baseNow.content, doc.draft).length : 0), [doc, baseNow, versions]);
  const last = latestVersion(versions, doc.id);
  const errors = (result?.diagnostics ?? []).filter((d) => d.severity === "error" || d.severity === "Error");
  const pdf = result?.pdf ?? lastGood.current;

  const exportPdf = () => {
    if (!pdf) return;
    const url = URL.createObjectURL(new Blob([pdf.slice()], { type: "application/pdf" }));
    const a = Object.assign(document.createElement("a"), { href: url, download: fileName(doc, content.header.name) });
    a.click(); setTimeout(() => URL.revokeObjectURL(url), 5000);
    snapshot(useDocs.getState().rows[doc.id], "auto");
  };

  return (
    <div className="grid gap-3">
      <KeywordGuide docId={doc.id} preferJob={job} collapsible onPick={(t) => router.replace(`/career/resumes?doc=${doc.id}&kw=${encodeURIComponent(t)}`, { scroll: false })} />
      {kw && <KeywordHint kw={kw} doc={doc} />}
      <PinnedNotice content={content} set={set} />
      {pendingBase > 0 && (
        <button onClick={() => openDrawer("Updates from the base resume", <BaseUpdatesPanel docId={doc.id} />, true)} className="flex items-center gap-2 rounded-xl border border-hld/30 bg-hld/10 px-4 py-2.5 text-left text-[13px] text-hld">
          <RefreshCw size={14} />{pendingBase} update{pendingBase === 1 ? "" : "s"} from the base resume. Review and bring them in.
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg border border-line p-1" role="tablist" aria-label="Editing mode">
          <button role="tab" aria-selected={mode === "form"} onClick={() => setMode("form")} className={cn("rounded-md px-3 py-1 text-[13px]", mode === "form" ? "bg-panel2 text-text" : "text-mute hover:text-text")}>Form</button>
          <button role="tab" aria-selected={mode === "design"} onClick={() => setMode("design")} className={cn("inline-flex items-center gap-1 rounded-md px-3 py-1 text-[13px]", mode === "design" ? "bg-panel2 text-text" : "text-mute hover:text-text")}><Palette size={13} />Design</button>
          <button role="tab" aria-selected={mode === "code"} onClick={() => setMode("code")} className={cn("inline-flex items-center gap-1 rounded-md px-3 py-1 text-[13px]", mode === "code" ? "bg-panel2 text-text" : "text-mute hover:text-text")}><Code2 size={13} />Code</button>
        </div>
        <Button size="sm" variant="ghost" onClick={() => openDrawer("Tailor with AI", <TailorPanel docId={doc.id} />, true)}><Sparkles size={14} />Tailor</Button>
        <div className="ml-auto flex gap-1 lg:hidden">
          {(["edit", "preview"] as const).map((p) => <button key={p} onClick={() => setPane(p)} className={cn("rounded-md px-3 py-1 text-[13px] capitalize", pane === p ? "bg-panel2 text-text" : "text-mute")}>{p}</button>)}
        </div>
        <DocMenu doc={doc} />
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        <div className={cn("min-w-0", pane === "preview" && "hidden lg:block")}>
          {mode === "form" ? <FormEditor content={content} set={set} onAi={(sid, iid) => openDrawer("Improve bullets", <BulletAiPanel docId={doc.id} sectionId={sid} itemId={iid} />, true)} /> : mode === "design" ? <div className="card grid gap-6 p-5">{(content.pinned || content.design) && <OwnDesignPanel doc={doc} content={content} set={set} />}<DesignPanel content={content} set={set} /></div> : (
            <div className="grid gap-2">
              <p className="text-[12.5px] text-mute">The design in <a className="underline" href="https://typst.app/docs/" target="_blank" rel="noreferrer">Typst</a>. Your content still comes from the form (as <code>data</code>), so details stay editable there.
                {content.templateSource && <button className="ml-2 text-accent hover:underline" onClick={() => { if (confirm("Throw away your code changes and go back to the template?")) set({ ...content, templateSource: undefined }); }}>Back to the template</button>}
              </p>
              <div className="overflow-hidden rounded-xl border border-line">
                <CodeMirror value={sourceFor(content)} theme={tokyoNight} height="65vh" basicSetup={{ foldGutter: false }}
                  onChange={(v) => set({ ...content, templateSource: v })} />
              </div>
            </div>
          )}
        </div>
        <div className={cn("min-w-0 lg:sticky lg:top-20 lg:self-start", pane === "edit" && "hidden lg:block")}>
          <div className="mb-2 flex items-center gap-2 text-[12px] text-faint">
            {busy ? <><Loader2 size={12} className="animate-spin" />Updating…</> : result ? <>Built in {result.ms} ms</> : <>Starting the resume engine…</>}
            {pages > 0 && <span className={cn(cfg.pageWarning && pages > cfg.pageWarning && "text-warn")}>· {pages} page{pages === 1 ? "" : "s"}{cfg.pageWarning && pages > cfg.pageWarning ? ` (aim for ${cfg.pageWarning})` : ""}</span>}
          </div>
          {errors.length > 0 && (
            <div role="alert" className="mb-2 grid gap-1 rounded-lg border border-bad/30 bg-bad/10 px-3 py-2 text-[12.5px] text-bad">
              <span className="inline-flex items-center gap-1.5 font-medium"><AlertTriangle size={13} />The design has an error{lastGood.current ? " (showing the last good version)" : ""}</span>
              {errors.slice(0, 4).map((e, i) => <span key={i} className="font-mono text-[11.5px]">{e.range ? `${e.range}: ` : ""}{e.message}</span>)}
            </div>
          )}
          <div className="max-h-[78vh] overflow-auto rounded-xl border border-line bg-[#2a2d3a] p-3">
            {pdf ? <PdfPreview pdf={pdf} onPages={setPages} /> : <div className="grid aspect-[1/1.41] place-items-center text-sm text-faint"><Loader2 className="animate-spin" /></div>}
          </div>
        </div>
      </div>

      <div className="sticky bottom-20 z-10 mr-14 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel/95 px-3 py-2 backdrop-blur lg:bottom-3">
        <span className="text-[12.5px] text-mute">{last ? <>● v{last.n}{last.label ? ` “${last.label}”` : ""}{doc.draftAt > (doc.versionedAt ?? 0) ? " · edited since" : " · saved"}</> : "Not saved yet"}</span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => openDrawer("Versions", <HistoryPanel docId={doc.id} />, true)}><History size={14} />History</Button>
          <Button size="sm" variant="ghost" onClick={() => openDrawer("ATS check", <AtsPanel pdf={pdf} />, true)}><ScanSearch size={14} />ATS check</Button>
          <Button size="sm" variant="primary" disabled={!pdf} onClick={exportPdf}><ArrowDownToLine size={14} />Export PDF</Button>
        </div>
      </div>
    </div>
  );
}

function DocMenu({ doc }: { doc: Doc }) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const docs = useDocs((s) => s.rows);
  const del = () => {
    const kids = resumesOf(docs).filter((d) => d.parentId === doc.id);
    if (!confirm(`Delete “${doc.title}”? Its versions are deleted too.${kids.length ? ` Its ${kids.length} variant${kids.length === 1 ? "" : "s"} stay, without a base.` : ""}`)) return;
    for (const k of kids) setRole(k, "variant", undefined);
    removeDoc(doc);
    router.replace("/career/resumes");
  };
  return (
    <div className="relative">
      <Button size="sm" variant="ghost" aria-label="More" aria-expanded={open} onClick={() => setOpen(!open)}><MoreHorizontal size={15} /></Button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 grid w-56 gap-0.5 rounded-xl border border-line bg-panel p-1 shadow-xl" onMouseLeave={() => setOpen(false)}>
          <button className="rounded-lg px-3 py-1.5 text-left text-[13px] hover:bg-panel2" onClick={() => { openDrawer("Rename", <RenamePanel doc={doc} />); setOpen(false); }}>Rename</button>
          <button className="rounded-lg px-3 py-1.5 text-left text-[13px] hover:bg-panel2" onClick={() => { openDrawer("Base or variant", <RolePanel doc={doc} />); setOpen(false); }}>{doc.role === "base" ? "Mark as a variant…" : "Mark as base or move…"}</button>
          <button className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[13px] text-bad hover:bg-bad/10" onClick={() => { setOpen(false); del(); }}><Trash2 size={13} />Delete</button>
        </div>
      )}
    </div>
  );
}

/** Arriving from the keyword grid (?kw=): what backs the keyword up, and a way to work it in. */
function KeywordHint({ kw, doc }: { kw: string; doc: Doc }) {
  const facts = useFacts((s) => s.facts);
  const router = useRouter();
  const entry = DICT.find((d) => d.aliases.some((a) => a.toLowerCase() === kw.toLowerCase()));
  const k = { term: kw, aliases: entry?.aliases ?? [kw], category: "other" as const, importance: "nice" as const, share: 0, count: 0, source: "you" as const };
  const ev = factEvidence(Object.values(facts), k, careerConfig());
  const present = mentions(docText(doc), k);
  const dismiss = () => router.replace(`/career/resumes?doc=${doc.id}`, { scroll: false });
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hld/30 bg-hld/10 px-4 py-2.5 text-[13px] text-hld">
      <CircleDot size={14} />
      {present ? <span>“{kw}” is in this resume now.</span> : <span>Add “{kw}”. {ev.length ? <>Your details back it: {ev.slice(0, 3).map((e) => e.title).join(" · ")}. {doc.upload ? "Work it into those parts in your own file, then upload the new version." : "Work it into one of those items (pencil or ✨ on the item)."}</> : "No proof in My details yet."}</span>}
      <span className="ml-auto flex gap-2">
        {!present && !doc.upload && <button className="underline" onClick={() => openDrawer("Tailor with AI", <TailorPanel docId={doc.id} />, true)}>Tailor with AI</button>}
        <button aria-label="Dismiss" onClick={dismiss}><X size={14} /></button>
      </span>
    </div>
  );
}

/** An uploaded resume: the file as it is (PDFs previewed), the text Ascent read from it, versions, and the keyword guide. */
function UploadedEditor({ doc: initial, kw, job, onSelect }: { doc: Doc; kw: string | null; job: string | null; onSelect: (id: string) => void }) {
  const doc = useDocs((s) => s.rows[initial.id]) ?? initial;
  const versions = useVersions((s) => s.rows);
  const router = useRouter();
  const meta = doc.upload!;
  const [bytes, setBytes] = useState<Uint8Array | null>(null);
  const [missing, setMissing] = useState(false);
  const [busy, setBusy] = useState(false), [err, setErr] = useState("");
  const [pane, setPane] = useState<"file" | "text">("file");
  const input = useRef<HTMLInputElement>(null);
  const [importing, setImporting] = useState(false);
  useEffect(() => {
    let live = true;
    setBytes(null); setMissing(false);
    getFile(meta.fileId).then(async (b) => { if (!live) return; if (!b) setMissing(true); else setBytes(new Uint8Array(await b.arrayBuffer())); }).catch(() => live && setMissing(true));
    return () => { live = false; };
  }, [meta.fileId]);
  const last = latestVersion(versions, doc.id);
  const pdf = isPdf(meta) ? bytes : null;
  const replace = async (f: File) => {
    setBusy(true); setErr("");
    try { replaceUpload(useDocs.getState().rows[doc.id] ?? doc, await addResumeFile(f)); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };

  if (importing) return <ImportDesign doc={doc} onCancel={() => setImporting(false)} onDone={(id) => { setImporting(false); onSelect(id); }} />;

  return (
    <div className="grid gap-3">
      <KeywordGuide docId={doc.id} preferJob={job} collapsible onPick={(t) => router.replace(`/career/resumes?doc=${doc.id}&kw=${encodeURIComponent(t)}`, { scroll: false })} />
      {kw && <KeywordHint kw={kw} doc={doc} />}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-accent/30 bg-accent/5 px-4 py-3">
        <span className="min-w-0 flex-1 text-[13px] text-mute"><b className="text-text">Want to edit it here and make variants?</b> Ascent reads your words and keeps your design: your PDF with each line set back in place, or your design rebuilt so text can move.</span>
        <Button size="sm" variant="primary" onClick={() => setImporting(true)}><Pencil size={13} />Edit in Ascent</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] text-mute"><FileUp size={14} className="text-accent" />{meta.name} · {fileSize(meta.size)} · uploaded {new Date(meta.at).toLocaleDateString()}</span>
        <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void replace(f); }} />
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 size={13} className="animate-spin" /> : <FileUp size={13} />}Upload a new version</Button>
          <DocMenu doc={doc} />
        </div>
      </div>
      {err && <p role="alert" className="text-[13px] text-bad">{err}</p>}
      <div className="flex gap-1 self-start rounded-lg border border-line p-1" role="tablist" aria-label="View">
        <button role="tab" aria-selected={pane === "file"} onClick={() => setPane("file")} className={cn("rounded-md px-3 py-1 text-[13px]", pane === "file" ? "bg-panel2 text-text" : "text-mute hover:text-text")}>The file</button>
        <button role="tab" aria-selected={pane === "text"} onClick={() => setPane("text")} className={cn("rounded-md px-3 py-1 text-[13px]", pane === "text" ? "bg-panel2 text-text" : "text-mute hover:text-text")}>What Ascent reads</button>
      </div>
      {pane === "text" || !isPdf(meta) ? (
        <div className="grid gap-1.5">
          {!isPdf(meta) && pane === "file" && <p className="text-[12.5px] text-mute">Word files can&apos;t be shown here, so this is the text Ascent read from it. Download it to see the file itself.</p>}
          <p className="text-[12px] text-faint">Keywords are matched against this text. If something is missing here, an applicant tracking system may miss it too.</p>
          <pre className="max-h-[70vh] overflow-auto whitespace-pre-wrap rounded-xl border border-line bg-panel px-4 py-3 font-sans text-[12.5px] leading-relaxed text-mute">{meta.text || "No text could be read from this file. If it's a scanned PDF, export it from your editor as a text PDF."}</pre>
        </div>
      ) : (
        <div className="max-h-[78vh] max-w-3xl overflow-auto rounded-xl border border-line bg-[#2a2d3a] p-3">
          {pdf ? <PdfPreview pdf={pdf} /> : missing ? <p className="p-6 text-sm text-mute">This file isn&apos;t on this device, and it couldn&apos;t be fetched from your account. Sign in, or open it on the device you uploaded it from.</p> : <div className="grid aspect-[1/1.41] place-items-center text-sm text-faint"><Loader2 className="animate-spin" /></div>}
        </div>
      )}
      <div className="sticky bottom-20 z-10 mr-14 flex flex-wrap items-center gap-2 rounded-xl border border-line bg-panel/95 px-3 py-2 backdrop-blur lg:bottom-3">
        <span className="text-[12.5px] text-mute">{last ? <>● v{last.n}{last.label ? ` “${last.label}”` : ""}</> : "No versions yet"}</span>
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" onClick={() => openDrawer("Versions", <HistoryPanel docId={doc.id} />, true)}><History size={14} />History</Button>
          {isPdf(meta) && <Button size="sm" variant="ghost" onClick={() => openDrawer("ATS check", <AtsPanel pdf={pdf} />, true)}><ScanSearch size={14} />ATS check</Button>}
          <Button size="sm" variant="primary" disabled={missing} onClick={() => downloadUpload(meta).catch((e) => setErr(e instanceof Error ? e.message : String(e)))}><ArrowDownToLine size={14} />Download</Button>
        </div>
      </div>
    </div>
  );
}
