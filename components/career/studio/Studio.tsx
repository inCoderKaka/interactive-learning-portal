"use client";
// Career → Resumes (req5 C7–C11, Typst engine): one base resume built from My details, variants for jobs and teams,
// form mode by default and a Typst code mode for the design, a live PDF preview, versions, and an ATS check.

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import { useRouter, useSearchParams } from "next/navigation";
import { tokyoNight } from "@uiw/codemirror-theme-tokyo-night";
import { AlertTriangle, ArrowDownToLine, CircleDot, Code2, FileText, GitBranch, History, Loader2, MoreHorizontal, Palette, Plus, RefreshCw, ScanSearch, Sparkles, Trash2, X } from "lucide-react";
import { careerConfig } from "@/lib/career/config";
import { useFacts } from "@/lib/career/store";
import { buildFromFacts, templateData, type ResumeContent, type TemplateId } from "@/lib/career/resume/model";
import { TEMPLATES, TEMPLATE_FONTS, templateSource } from "@/lib/career/resume/templates";
import { baseChanges } from "@/lib/career/resume/merge";
import { compileTypst, warmTypst, type CompileResult } from "@/lib/career/typst/engine";
import { createDoc, initDocs, latestVersion, removeDoc, snapshot, updateDraft, useDocs, useVersions, versionDue, type Doc } from "@/lib/career/docs";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { FormEditor } from "./FormEditor";
import { PdfPreview } from "./Preview";
import { AtsPanel, BaseUpdatesPanel, DesignPanel, HistoryPanel, NewVariantPanel, RenamePanel } from "./Panels";
import { BulletAiPanel, TailorPanel } from "./AiPanels";
import { factEvidence } from "@/lib/career/keywords/evidence";
import { DICT } from "@/lib/career/keywords/dict";
import { mentions } from "@/lib/career/keywords/extract";
import { resumeLines } from "@/lib/career/resume/diff";

const CodeMirror = dynamic(() => import("@uiw/react-codemirror"), { ssr: false, loading: () => <div className="h-[60vh] animate-pulse-soft rounded-xl bg-[#1a1b26]" /> });

export function Studio() {
  const docsReady = useDocs((s) => s.ready);
  const factsReady = useFacts((s) => s.ready);
  const docs = useDocs((s) => s.rows);
  const params = useSearchParams();
  const router = useRouter();
  useEffect(() => { initDocs(); useFacts.getState().init(); warmTypst(); }, []);

  const resumes = useMemo(() => Object.values(docs).filter((d) => d.kind === "resume" && !d.deleted).sort((a, b) => (a.role === b.role ? a.created - b.created : a.role === "base" ? -1 : 1)), [docs]);
  const base = resumes.find((d) => d.role === "base");
  const selected = resumes.find((d) => d.id === params.get("doc")) ?? base ?? resumes[0];
  const select = (id: string) => router.replace(`/career/resumes?doc=${id}`, { scroll: false });

  if (!docsReady || !factsReady) return <div className="grid h-60 place-items-center text-sm text-faint animate-pulse-soft">Loading your resumes…</div>;
  if (!selected) return <StartBase onCreated={select} />;

  return (
    <div className="grid gap-4">
      <div className="flex flex-wrap items-center gap-1.5">
        {resumes.map((d) => (
          <button key={d.id} onClick={() => select(d.id)} className={cn("inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-[13px] transition", d.id === selected.id ? "border-accent/50 bg-accent/10 text-text" : "border-line text-mute hover:text-text")}>
            {d.role === "base" ? <FileText size={13} /> : <GitBranch size={13} />}{d.role === "base" ? "Base" : d.title}
          </button>
        ))}
        {base && <Button size="sm" variant="ghost" onClick={() => openDrawer("New variant", <NewVariantPanel base={base} onCreate={(title, target) => {
          const v = latestVersion(useVersions.getState().rows, base.id) ?? snapshot(base, "manual");
          const d = createDoc(structuredClone(base.draft), { title, target: target || undefined, role: "variant", parentId: base.id, basedOn: v?.id });
          select(d.id);
          import("../Drawer").then((m) => m.closeDrawer());
        }} />)}><Plus size={13} />New variant</Button>}
      </div>
      <Editor key={selected.id} doc={selected} kw={params.get("kw")} />
    </div>
  );
}

function StartBase({ onCreated }: { onCreated: (id: string) => void }) {
  const facts = useFacts((s) => s.facts);
  const [template, setTemplate] = useState<TemplateId>("classic");
  const active = Object.values(facts).filter((f) => f.status === "active");
  const cfg = careerConfig();
  return (
    <div className="card max-w-3xl px-6 py-7">
      <h2 className="display text-xl font-semibold">Make your base resume</h2>
      <p className="mt-1 text-sm text-mute">Your one main resume, holding everything true about you. It starts from My details ({active.length} item{active.length === 1 ? "" : "s"}); you then choose what shows, and make variants for each job.</p>
      {active.length < 3 && <p className="mt-3 rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[13px] text-warn">My details is nearly empty. Import your resume or LinkedIn there first for a head start, or start blank and fill it in here.</p>}
      <div className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TEMPLATES.map((t) => (
          <button key={t.id} onClick={() => setTemplate(t.id)} className={cn("rounded-xl border px-3 py-2.5 text-left transition", template === t.id ? "border-accent/60 bg-accent/10" : "border-line hover:border-[#3a4160]")}>
            <span className="block text-sm font-medium">{t.name}</span><span className="text-[11.5px] text-mute">{t.hint}</span>
          </button>
        ))}
      </div>
      <Button className="mt-5" variant="primary" onClick={() => { const d = createDoc(buildFromFacts(active, { template, page: cfg.pageSize, dateStyle: cfg.dateDisplay }), { title: "Base resume" }); onCreated(d.id); }}>Create base resume</Button>
    </div>
  );
}

function fileName(doc: Doc, name: string) {
  const company = doc.role === "variant" ? (doc.target || doc.title).split(/[·,|]/)[0].trim() : "";
  const raw = careerConfig().pdfName.replace("{name}", name || "Resume").replace("{company}", company).replace("{role}", "").replace("{date}", new Date().toISOString().slice(0, 10)).replace("{variant}", doc.role === "variant" ? doc.title : "");
  return `${raw.replace(/[^\w\-. ]+/g, "").replace(/\s+/g, "_").replace(/_+$/, "").replace(/_+/g, "_") || "Resume"}.pdf`;
}

function Editor({ doc: initial, kw }: { doc: Doc; kw: string | null }) {
  const doc = useDocs((s) => s.rows[initial.id]) ?? initial;
  const docs = useDocs((s) => s.rows);
  const versions = useVersions((s) => s.rows);
  const [mode, setMode] = useState<"form" | "design" | "code">(doc.draft.templateSource ? "code" : "form");
  const [pane, setPane] = useState<"edit" | "preview">("edit");
  const [result, setResult] = useState<CompileResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [pages, setPages] = useState(0);
  const content = doc.draft;
  const cfg = careerConfig();
  const lastGood = useRef<Uint8Array | null>(null);

  const set = useCallback((c: ResumeContent) => { updateDraft(useDocs.getState().rows[initial.id] ?? doc, c); }, [initial.id, doc]);

  // compile shortly after each change; only the latest result is shown
  useEffect(() => {
    let live = true;
    setBusy(true);
    const t = setTimeout(async () => {
      const src = content.templateSource ?? templateSource(content.template);
      const r = await compileTypst("/main.typ", { "/main.typ": src, "/data.json": new TextEncoder().encode(JSON.stringify(templateData(content))) }, TEMPLATE_FONTS[content.template]);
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
      {kw && <KeywordHint kw={kw} doc={doc} />}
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
          {mode === "form" ? <FormEditor content={content} set={set} onAi={(sid, iid) => openDrawer("Improve bullets", <BulletAiPanel docId={doc.id} sectionId={sid} itemId={iid} />, true)} /> : mode === "design" ? <div className="card p-5"><DesignPanel content={content} set={set} /></div> : (
            <div className="grid gap-2">
              <p className="text-[12.5px] text-mute">The design in <a className="underline" href="https://typst.app/docs/" target="_blank" rel="noreferrer">Typst</a>. Your content still comes from the form (as <code>data</code>), so details stay editable there.
                {content.templateSource && <button className="ml-2 text-accent hover:underline" onClick={() => { if (confirm("Throw away your code changes and go back to the template?")) set({ ...content, templateSource: undefined }); }}>Back to the template</button>}
              </p>
              <div className="overflow-hidden rounded-xl border border-line">
                <CodeMirror value={content.templateSource ?? templateSource(content.template)} theme={tokyoNight} height="65vh" basicSetup={{ foldGutter: false }}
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
  return (
    <div className="relative">
      <Button size="sm" variant="ghost" aria-label="More" aria-expanded={open} onClick={() => setOpen(!open)}><MoreHorizontal size={15} /></Button>
      {open && (
        <div className="absolute right-0 z-20 mt-1 grid w-52 gap-0.5 rounded-xl border border-line bg-panel p-1 shadow-xl" onMouseLeave={() => setOpen(false)}>
          <button className="rounded-lg px-3 py-1.5 text-left text-[13px] hover:bg-panel2" onClick={() => { openDrawer("Rename", <RenamePanel doc={doc} />); setOpen(false); }}>Rename</button>
          {doc.role === "variant" && (
            <button className="inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-left text-[13px] text-bad hover:bg-bad/10" onClick={() => { if (confirm(`Delete the variant “${doc.title}”? Its versions are deleted too.`)) { removeDoc(doc); router.replace("/career/resumes"); } setOpen(false); }}><Trash2 size={13} />Delete variant</button>
          )}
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
  const present = mentions(resumeLines(doc.draft).join("\n"), k);
  const dismiss = () => router.replace(`/career/resumes?doc=${doc.id}`, { scroll: false });
  return (
    <div className="flex flex-wrap items-center gap-2 rounded-xl border border-hld/30 bg-hld/10 px-4 py-2.5 text-[13px] text-hld">
      <CircleDot size={14} />
      {present ? <span>“{kw}” is in this resume now.</span> : <span>Add “{kw}”. {ev.length ? <>Your details back it: {ev.slice(0, 3).map((e) => e.title).join(" · ")}. Work it into one of those items (pencil or ✨ on the item).</> : "No proof in My details yet."}</span>}
      <span className="ml-auto flex gap-2">
        {!present && <button className="underline" onClick={() => openDrawer("Tailor with AI", <TailorPanel docId={doc.id} />, true)}>Tailor with AI</button>}
        <button aria-label="Dismiss" onClick={dismiss}><X size={14} /></button>
      </span>
    </div>
  );
}
