"use client";
// Career → Resumes (req5 C7–C11, Typst engine; req7): resumes built here from My details (form mode by default and a
// Typst code mode for the design, a live PDF preview) or uploaded as files; any of them marked base or variant; versions,
// an ATS check, and the keywords of the job each one is for.

import { ask } from "@/lib/ask";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { tokyoNight } from "@uiw/codemirror-theme-tokyo-night";
import { AlertTriangle, ArrowDownToLine, CircleDot, FileText, FileUp, GitBranch, History, Loader2, MoreHorizontal, Pencil, Plus, RefreshCw, ScanSearch, Sparkles, Trash2, X } from "lucide-react";
import { useStore } from "@/lib/store";
import { useApplications } from "@/lib/career/apply/store";
import { ACCEPT, addResumeFile, downloadUpload, fileSize, getFile, isPdf, syncFiles } from "@/lib/career/resume/files";
import { useCareerConfig } from "@/lib/career/useConfig";
import { careerConfig, pdfFileName } from "@/lib/career/config";
import { useFacts } from "@/lib/career/store";
import type { ResumeContent } from "@/lib/career/resume/model";
import { compileResume, downloadPdf } from "@/lib/career/resume/export";
import { jobKeywords } from "@/lib/career/keywords/job";
import { toast } from "@/lib/toast";
import { baseChanges } from "@/lib/career/resume/merge";
import { warmTypst } from "@/lib/career/typst/engine";
import { sourceFor } from "@/lib/career/resume/render";
import { docText, initDocs, latestVersion, removeDoc, replaceUpload, resumeLabel, resumesOf, setRole, snapshot, updateDraft, useDocs, useVersions, versionDue, type Doc } from "@/lib/career/docs";
import { btnClass, Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { FormEditor } from "./FormEditor";
import { PdfPreview } from "./Preview";
import { AtsPanel, BaseUpdatesPanel, DesignPanel, HistoryPanel, RenamePanel } from "./Panels";
import { RolePanel } from "./AddResume";
import { NewResume } from "./NewResume";
import { PageEditor, useChecked } from "./PageEditor";
import { ImportDesign, OwnDesignPanel, PinnedNotice } from "./OwnDesign";
import { KeywordGuide } from "../KeywordGuide";
import { BulletAiPanel, TailorPanel } from "./AiPanels";
import { factEvidence } from "@/lib/career/keywords/evidence";
import { DICT } from "@/lib/career/keywords/dict";
import { mentions } from "@/lib/career/keywords/extract";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-[60vh] animate-pulse-soft rounded-xl bg-code" /> });

export function Studio() {
  const docsReady = useDocs((s) => s.ready);
  const factsReady = useFacts((s) => s.ready);
  const docs = useDocs((s) => s.rows);
  const user = useStore((s) => s.user?.id);
  const params = useSearchParams();
  const router = useRouter();
  useOpen();

  const resumes = useMemo(() => resumesOf(docs), [docs]);
  // files uploaded while signed out go to your account once you're signed in
  const fileIds = resumes.flatMap((d) => (d.upload ? [d.upload.fileId] : [])).join(",");
  useEffect(() => { if (user && fileIds) void syncFiles(fileIds.split(",")); }, [user, fileIds]);
  const selected = resumes.find((d) => d.id === params.get("doc")) ?? resumes.find((d) => d.role === "base") ?? resumes[0];
  const select = (id: string) => router.replace(`/career/resumes?doc=${id}`, { scroll: false });

  if (!docsReady || !factsReady) return <div className="grid h-60 place-items-center text-sm text-faint animate-pulse-soft">Loading your resumes…</div>;
  if (!selected) return <NewResume onDone={select} />;

  return (
    <div className="grid grid-cols-1 gap-4">
      <nav aria-label="Your resumes" className="flex flex-wrap items-center gap-1.5">
        {resumes.map((d) => (
          <button key={d.id} onClick={() => select(d.id)} aria-current={d.id === selected.id ? "true" : undefined} title={d.upload ? `Uploaded file: ${d.upload.name}` : undefined} className={cn("chip inline-flex max-w-[260px] items-center gap-1.5 px-3 py-1.5 text-[13px]", d.id === selected.id ? "is-on text-text" : "text-mute hover:text-text")}>
            {d.role === "base" ? <FileText size={13} className="shrink-0" /> : <GitBranch size={13} className="shrink-0" />}<span className="truncate">{resumeLabel(d, resumes)}</span>{d.upload && <FileUp size={11} className="shrink-0 text-faint" aria-label="uploaded" />}
          </button>
        ))}
        <Link href="/career/resumes/new" className={btnClass("ghost", "sm")}><Plus size={13} />New resume</Link>
      </nav>
      <ResumeView key={selected.id} doc={selected} kw={params.get("kw")} job={params.get("job")} onSelect={select} />
    </div>
  );
}

/** what every resume page needs loaded */
export function useOpen() { useEffect(() => { initDocs(); useFacts.getState().init(); useApplications.getState().init(); warmTypst(); }, []); }

/** one resume, wherever it is opened from: the Resumes page, or a job */
export function ResumeView({ doc, kw, job, onSelect, home = "/career/resumes" }: { doc: Doc; kw: string | null; job: string | null; onSelect: (id: string) => void; /** where to go once it is deleted */ home?: string }) {
  return doc.upload ? <UploadedEditor doc={doc} kw={kw} job={job} onSelect={onSelect} home={home} /> : <Editor doc={doc} kw={kw} job={job} home={home} />;
}

/** /career/resumes/new */
export function NewResumePage() {
  const router = useRouter(), ready = useDocs((s) => s.ready), any = useDocs((s) => resumesOf(s.rows).length > 0);
  useOpen();
  if (!ready) return <div className="grid h-60 place-items-center text-sm text-faint animate-pulse-soft">Loading…</div>;
  return <NewResume onDone={(id) => router.replace(`/career/resumes?doc=${id}`)} back={any ? { href: "/career/resumes", label: "Your resumes" } : undefined} />;
}

function fileName(doc: Doc, name: string) {
  const company = doc.role === "variant" ? (doc.target || doc.title).split(/[·,|]/)[0].trim() : "";
  return pdfFileName(careerConfig().pdfName, { name, company, variant: doc.role === "variant" ? doc.title : "" });
}

type Mode = "page" | "form" | "design" | "code";
function Editor({ doc: initial, kw, job, home }: { doc: Doc; kw: string | null; job: string | null; home: string }) {
  const router = useRouter(), path = usePathname();
  const doc = useDocs((s) => s.rows[initial.id]) ?? initial;
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const jobs = useApplications((s) => s.rows);
  const [mode, setMode] = useState<Mode>("page");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const content = doc.draft;
  const cfg = useCareerConfig();
  const set = useCallback((c: ResumeContent) => { const now = useDocs.getState().rows[initial.id]; if (now) updateDraft(now, c); }, [initial.id]);
  const state = useChecked(content, cfg.compileDelayMs), { out, error, busy } = state, pdf = out?.pdf ?? null;
  const target = doc.jobId ? jobs[doc.jobId] : undefined;
  const kws = useMemo(() => (target && !target.deleted ? jobKeywords(target, cfg.keywordMethod) : []), [target, cfg.keywordMethod]);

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

  const [saving, setSaving] = useState(false);
  const exportPdf = async () => {
    setSaving(true); const r = await compileResume(content); setSaving(false);
    if (!r.pdf) return toast(r.error ?? "Could not build the PDF.");
    downloadPdf(r.pdf, fileName(doc, content.header.name));
    snapshot(useDocs.getState().rows[doc.id], "auto");
  };
  const here = (q: string) => `${path}?${home === "/career/resumes" ? `doc=${doc.id}&` : ""}${q}`;
  const guide = <KeywordGuide docId={doc.id} preferJob={job} collapsible onPick={(t) => router.replace(here(`kw=${encodeURIComponent(t)}`), { scroll: false })} />;

  return (
    <div className="grid grid-cols-1 gap-3">
      {kw && <KeywordHint kw={kw} doc={doc} dismiss={() => router.replace(here(""), { scroll: false })} />}
      <PinnedNotice content={content} set={set} />
      {pendingBase > 0 && (
        <button onClick={() => openDrawer("Updates from the base resume", <BaseUpdatesPanel docId={doc.id} />, true)} className="tile is-on flex items-center gap-2 px-4 py-2.5 text-left text-[13px] text-hld [--tone:var(--color-hld)]">
          <RefreshCw size={14} />{pendingBase} update{pendingBase === 1 ? "" : "s"} from the base resume. Review and bring them in.
        </button>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <div className="seg flex gap-1 p-1" role="tablist" aria-label="How to edit">
          {([["page", "Page"], ["form", "Form"], ["design", "Design"], ["code", "Code"]] as const).map(([m, label]) => <button key={m} role="tab" aria-selected={mode === m} onClick={() => setMode(m)} className={cn("px-3 py-1 text-[13px]", m === "code" && "max-sm:hidden")}>{label}</button>)}
        </div>
        {mode !== "page" && <div className="flex gap-1 lg:hidden">
          {(["edit", "preview"] as const).map((p) => <button key={p} onClick={() => setPane(p)} aria-pressed={pane === p} className={cn("rounded-md px-3 py-1 text-[13px] capitalize", pane === p ? "bg-panel2 text-text" : "text-mute")}>{p}</button>)}
        </div>}
        <span className="text-[12.5px] text-faint max-md:hidden">{last ? `Version ${last.n}${doc.draftAt > (doc.versionedAt ?? 0) ? ", edited since" : ", saved"}` : ""}</span>
        <div className="ml-auto flex items-center gap-1.5">
          <DocMenu doc={doc} home={home} tailor />
          <Button size="sm" variant="primary" disabled={!pdf || saving} onClick={() => void exportPdf()}>{saving ? <Loader2 size={14} className="animate-spin" /> : <ArrowDownToLine size={14} />}Download</Button>
        </div>
      </div>

      {mode === "page" ? <PageEditor content={content} set={set} state={state} kws={kws} extra={guide} /> : (<>
        {guide}
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div className={cn("min-w-0", pane === "preview" && "hidden lg:block")}>
            {mode === "form" ? <FormEditor content={content} set={set} onAi={(sid, iid) => openDrawer("Improve bullets", <BulletAiPanel docId={doc.id} sectionId={sid} itemId={iid} />, true)} /> : mode === "design" ? <div className="card grid gap-6 p-5">{(content.pinned || content.design) && <OwnDesignPanel doc={doc} content={content} set={set} />}<DesignPanel content={content} set={set} /></div> : (
              <div className="grid gap-2">
                <p className="text-[12.5px] text-mute">The design in <a className="underline" href="https://typst.app/docs/" target="_blank" rel="noreferrer">Typst</a>. Your content still comes from the form (as <code>data</code>), so details stay editable there.
                  {content.templateSource && <button className="ml-2 text-accent hover:underline" onClick={async () => { if (await ask({ title: "Go back to the template?", body: "Your code changes are thrown away.", yes: "Throw away", danger: true })) set({ ...content, templateSource: undefined }); }}>Back to the template</button>}
                </p>
                <div className="plate overflow-hidden">
                  <CodeMirror value={sourceFor(content)} theme={tokyoNight} height="65vh" basicSetup={{ foldGutter: false }}
                    onChange={(v) => set({ ...content, templateSource: v })} />
                </div>
              </div>
            )}
          </div>
          <div className={cn("min-w-0 lg:sticky lg:top-4 lg:self-start", pane === "edit" && "hidden lg:block")}>
            <div className="mb-2 flex items-center gap-2 text-[12px] text-faint">
              {busy ? <><Loader2 size={12} className="animate-spin" />Updating…</> : out ? <span className={cn(out.look.pages > state.aim.limit && "text-warn")}>{out.look.pages} page{out.look.pages === 1 ? "" : "s"}{out.look.pages > state.aim.limit ? ` (aim for ${state.aim.limit})` : ""} · score {out.score.score}</span> : null}
            </div>
            {error && <div role="alert" className="notice is-bad mb-2 grid gap-1 px-3 py-2 text-[12.5px] text-bad"><span className="inline-flex items-center gap-1.5 font-medium"><AlertTriangle size={13} />The design has an error{out ? " (showing the last good version)" : ""}</span><span className="whitespace-pre-wrap font-mono text-[11.5px]">{error}</span></div>}
            <div className="plate max-h-[78vh] overflow-auto p-3">
              {pdf ? <PdfPreview pdf={pdf} /> : <div className="grid aspect-[1/1.41] place-items-center text-sm text-faint"><Loader2 className="animate-spin" /></div>}
            </div>
          </div>
        </div>
      </>)}
    </div>
  );
}

function DocMenu({ doc, home, tailor }: { doc: Doc; home: string; tailor?: boolean }) {
  const [open, setOpen] = useState(false), box = useRef<HTMLDivElement>(null);
  useEffect(() => { if (!open) return; const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) setOpen(false); }, esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false); }; document.addEventListener("pointerdown", out); document.addEventListener("keydown", esc); return () => { document.removeEventListener("pointerdown", out); document.removeEventListener("keydown", esc); }; }, [open]);
  const router = useRouter();
  const docs = useDocs((s) => s.rows);
  const del = async () => {
    const kids = resumesOf(docs).filter((d) => d.parentId === doc.id);
    if (!(await ask({ title: `Delete “${doc.title}”?`, body: `Its versions are deleted too.${kids.length ? ` Its ${kids.length} variant${kids.length === 1 ? "" : "s"} stay, without a base.` : ""}`, yes: "Delete", danger: true }))) return;
    for (const k of kids) setRole(k, "variant", undefined);
    removeDoc(doc);
    router.replace(home);
  };
  return (
    <div className="relative" ref={box}>
      <Button size="sm" aria-label="More" aria-haspopup="menu" aria-expanded={open} onClick={() => setOpen(!open)}><MoreHorizontal size={15} /></Button>
      {open && (
        <div role="menu" className="pop absolute right-0 z-30 mt-1 grid w-56 gap-0.5">
          {([...(tailor ? [["Tailor with AI", Sparkles, () => openDrawer("Tailor with AI", <TailorPanel docId={doc.id} />, true)]] : []), ["Versions", History, () => openDrawer("Versions", <HistoryPanel docId={doc.id} />, true)], ["Rename", Pencil, () => openDrawer("Rename", <RenamePanel doc={doc} />)], [doc.role === "base" ? "Mark as a variant…" : "Mark as base or move…", GitBranch, () => openDrawer("Base or variant", <RolePanel doc={doc} />)]] as [string, typeof Pencil, () => void][]).map(([label, Icon, go]) => <button key={label} role="menuitem" className="flex items-center gap-2.5 px-3 text-left text-[13px]" onClick={() => { setOpen(false); go(); }}><Icon size={13} className="text-mute" />{label}</button>)}
          <button role="menuitem" className="flex items-center gap-2.5 px-3 text-left text-[13px] text-bad" onClick={() => { setOpen(false); void del(); }}><Trash2 size={13} />Delete</button>
        </div>
      )}
    </div>
  );
}

/** Arriving from the keyword grid (?kw=): what backs the keyword up, and a way to work it in. */
function KeywordHint({ kw, doc, dismiss }: { kw: string; doc: Doc; dismiss: () => void }) {
  const facts = useFacts((s) => s.facts);
  const entry = DICT.find((d) => d.aliases.some((a) => a.toLowerCase() === kw.toLowerCase()));
  const k = { term: kw, aliases: entry?.aliases ?? [kw], category: "other" as const, importance: "nice" as const, share: 0, count: 0, source: "you" as const };
  const ev = factEvidence(Object.values(facts), k, careerConfig());
  const present = mentions(docText(doc), k);
  return (
    <div className="plate is-on flex flex-wrap items-center gap-2 px-4 py-2.5 text-[13px] text-hld [--tone:var(--color-hld)]">
      <CircleDot size={14} />
      {present ? <span>“{kw}” is in this resume now.</span> : <span>Add “{kw}”. {ev.length ? <>Your details back it: {ev.slice(0, 3).map((e) => e.title).join(" · ")}. {doc.upload ? "Work it into those parts in your own file, then upload the new version." : "Click one of its lines on the page and work it in."}</> : "No proof in My details yet."}</span>}
      <span className="ml-auto flex gap-2">
        {!present && !doc.upload && <button className="underline" onClick={() => openDrawer("Tailor with AI", <TailorPanel docId={doc.id} />, true)}>Tailor with AI</button>}
        <button aria-label="Dismiss" onClick={dismiss}><X size={14} /></button>
      </span>
    </div>
  );
}

/** An uploaded resume: the file as it is (PDFs previewed), the text Ascent read from it, versions, and the keyword guide. */
function UploadedEditor({ doc: initial, kw, job, onSelect, home }: { doc: Doc; kw: string | null; job: string | null; onSelect: (id: string) => void; home: string }) {
  const path = usePathname(), here = (q: string) => `${path}?${home === "/career/resumes" ? `doc=${initial.id}&` : ""}${q}`;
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
      <KeywordGuide docId={doc.id} preferJob={job} collapsible onPick={(t) => router.replace(here(`kw=${encodeURIComponent(t)}`), { scroll: false })} />
      {kw && <KeywordHint kw={kw} doc={doc} dismiss={() => router.replace(here(""), { scroll: false })} />}
      <div className="plate is-on flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="min-w-0 flex-1 text-[13px] text-mute"><b className="text-text">Want to edit it here and make variants?</b> Then Ascent can also check it against the resume scorecard. It keeps your design: your PDF with each line set back in place, or your design rebuilt so text can move.</span>
        <Button size="sm" variant="primary" onClick={() => setImporting(true)}><Pencil size={13} />Edit in Ascent</Button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-1.5 text-[13px] text-mute"><FileUp size={14} className="text-accent" />{meta.name} · {fileSize(meta.size)} · uploaded {new Date(meta.at).toLocaleDateString()}</span>
        <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void replace(f); }} />
        <div className="ml-auto flex flex-wrap gap-1.5">
          <Button size="sm" variant="ghost" disabled={busy} onClick={() => input.current?.click()}>{busy ? <Loader2 size={13} className="animate-spin" /> : <FileUp size={13} />}Upload a new version</Button>
          <DocMenu doc={doc} home={home} />
        </div>
      </div>
      {err && <p role="alert" className="notice is-bad px-3 py-2 text-[13px] text-bad">{err}</p>}
      <div className="seg flex gap-1 self-start p-1" role="tablist" aria-label="View">
        <button role="tab" aria-selected={pane === "file"} onClick={() => setPane("file")} className="px-3 py-1 text-[13px]">The file</button>
        <button role="tab" aria-selected={pane === "text"} onClick={() => setPane("text")} className="px-3 py-1 text-[13px]">What Ascent reads</button>
      </div>
      {pane === "text" || !isPdf(meta) ? (
        <div className="grid gap-1.5">
          {!isPdf(meta) && pane === "file" && <p className="text-[12.5px] text-mute">Word files can&apos;t be shown here, so this is the text Ascent read from it. Download it to see the file itself.</p>}
          <p className="text-[12px] text-faint">Keywords are matched against this text. If something is missing here, an applicant tracking system may miss it too.</p>
          <pre className="plate max-h-[70vh] overflow-auto whitespace-pre-wrap px-4 py-3 font-sans text-[12.5px] leading-relaxed text-mute">{meta.text || "No text could be read from this file. If it's a scanned PDF, export it from your editor as a text PDF."}</pre>
        </div>
      ) : (
        <div className="plate max-h-[78vh] max-w-3xl overflow-auto p-3">
          {pdf ? <PdfPreview pdf={pdf} /> : missing ? <p className="p-6 text-sm text-mute">This file isn&apos;t on this device, and it couldn&apos;t be fetched from your account. Sign in, or open it on the device you uploaded it from.</p> : <div className="grid aspect-[1/1.41] place-items-center text-sm text-faint"><Loader2 className="animate-spin" /></div>}
        </div>
      )}
      <div className="pop sticky bottom-[128px] z-10 flex flex-wrap items-center gap-2 px-3 py-2 backdrop-blur lg:bottom-3">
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
