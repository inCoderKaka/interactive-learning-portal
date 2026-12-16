"use client";
// Editor drawers (req6 P1, P6, P7, P8): versions with compare and a change minimap, share links, variants with
// "bring in base updates", and updates from your profile. Each opens in the Career drawer (one at a time).
import { useEffect, useMemo, useState } from "react";
import { AtSign, Check, Copy, Eye, GitBranch, KeyRound, Link2, Loader2, Lock, Power, RefreshCw, RotateCcw, Trash2, X } from "lucide-react";
import { useDocs, useVersions } from "@/lib/career/docs";
import { useFacts } from "@/lib/career/store";
import { addFacts, applyBaseChanges, applyProfileUpdates, baseChanges, countItems, diffContent, profileUpdates, type PortfolioContent, type SectionDiff } from "@/lib/portfolio/model";
import { asP, createLink, deleteLink, deleteVersion, handleTaken, isLive, labelVersion, makeVariant, portfoliosOf, pVersionsOf, restoreVersion, setLinkHandle, setLinkPassword, setLinksOff, shareUrl, updateLink, type PDoc, type PVersion, type ShareLink } from "@/lib/portfolio/store";
import { titleOf } from "@/lib/career/forms";
import { Button, cn } from "@/components/ui";
import { closeDrawer, openDrawer } from "@/components/career/Drawer";
import { PortfolioView } from "./View";
import { handleProblem, handleUrl, normalizeHandle } from "@/lib/portfolio/handle";
import { ago, useLinks } from "./List";

const CAUSE: Record<string, string> = { manual: "Saved", seed: "Created", restore: "Restored", auto: "Auto", "base-update": "Base updates brought in" };
const STATUS_COLOR = { added: "var(--color-ok)", changed: "var(--color-warn)", removed: "var(--color-bad)" } as const;

// ---------------------------------------------------------------- versions
function Minimap({ diff, onPick }: { diff: SectionDiff[]; onPick: (d: SectionDiff) => void }) {
  return (
    <div className="flex w-3 shrink-0 flex-col gap-1 rounded-full bg-panel2 py-1" aria-label="Changes">
      {diff.map((d) => <button key={d.id + d.status} title={`${d.status}: ${d.title}`} onClick={() => onPick(d)} className="mx-auto h-4 w-1.5 rounded-full" style={{ background: STATUS_COLOR[d.status] }} />)}
    </div>
  );
}

function Compare({ v, current }: { v: PVersion; current: PortfolioContent }) {
  const diff = useMemo(() => diffContent(v.content, current), [v, current]);
  const pick = (d: SectionDiff) => { const el = [...document.querySelectorAll<HTMLElement>("[data-sec]")].find((x) => x.dataset.sec === d.id) ?? document.querySelector<HTMLElement>(`[id$="-${d.id}"]`); el?.scrollIntoView({ behavior: "smooth", block: "start" }); };
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">Version {v.n} compared with what you are editing now. Restoring would undo these changes.</p>
      {diff.length ? (
        <div className="flex gap-3">
          <Minimap diff={diff} onPick={pick} />
          <ul className="grid flex-1 gap-1">{diff.map((d) => <li key={d.id + d.status}><button onClick={() => pick(d)} className="flex w-full items-center gap-2 rounded-md px-2 py-1 text-left text-[13px] hover:bg-panel2"><span className="h-2 w-2 rounded-full" style={{ background: STATUS_COLOR[d.status] }} /><span className="flex-1">{d.title}</span><span className="text-[11.5px] text-faint">{d.status === "added" ? "added since" : d.status === "removed" ? "removed since" : "changed since"}</span></button></li>)}</ul>
        </div>
      ) : <p className="text-[13px] text-ok">Identical to what you are editing.</p>}
      <div className="overflow-y-auto rounded-xl border border-line" style={{ zoom: 0.6, height: `${420 / 0.6}px` }}><PortfolioView content={v.content} embedded motion={false} /></div>
    </div>
  );
}

export function VersionsPanel({ docId, onRestore }: { docId: string; onRestore: (c: PortfolioContent) => void }) {
  const doc = asP(useDocs((s) => s.rows[docId]));
  const current = doc?.draft;
  const all = useVersions((s) => s.rows);
  const vs = useMemo(() => pVersionsOf(all, docId), [all, docId]);
  const [open, setOpen] = useState<string | null>(null);
  const [name, setName] = useState<Record<string, string>>({});
  if (!doc) return null;
  return (
    <div className="grid gap-2">
      <p className="text-[12.5px] text-mute">Press Save to make a version. The published version (●) is what your share links show. Restoring makes that version the published one again; it doesn&apos;t delete anything.</p>
      <ul className="grid gap-1.5">
        {vs.map((v) => {
          const pub = doc.activeVersion ? v.id === doc.activeVersion : v === vs[0];
          return (
            <li key={v.id} className={cn("rounded-xl border px-3 py-2", pub ? "border-accent/50" : "border-line")}>
              <div className="flex flex-wrap items-center gap-2">
                <span className="num text-[13px] font-semibold">v{v.n}</span>
                <input aria-label={`Name version ${v.n}`} placeholder={CAUSE[v.cause] ?? v.cause} value={name[v.id] ?? v.label ?? ""} onChange={(e) => setName({ ...name, [v.id]: e.target.value })} onBlur={() => name[v.id] !== undefined && labelVersion(v, name[v.id])}
                  className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-mute" />
                {pub && <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[11px] text-accent">● published</span>}
                {v.frozen && <span title={v.frozen.note} className="inline-flex items-center gap-1 rounded-full bg-panel2 px-2 py-0.5 text-[11px] text-mute"><Lock size={10} />frozen</span>}
              </div>
              <div className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-faint">
                <span title={new Date(v.created).toLocaleString()}>{ago(v.created)} · {countItems(v.content)} items · {v.content.theme.layout ?? "no layout"}</span>
                <span className="ml-auto flex gap-1">
                  <button onClick={() => setOpen(open === v.id ? null : v.id)} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-panel2 hover:text-text"><Eye size={12} />{open === v.id ? "Close" : "View and compare"}</button>
                  {!pub && <button onClick={() => { const d = restoreVersion(doc, v); onRestore(d.draft); }} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-panel2 hover:text-text"><RotateCcw size={12} />Restore</button>}
                  {!pub && !v.frozen && <button onClick={() => { if (confirm(`Delete version ${v.n} for good?`)) void deleteVersion(doc, v); }} className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 hover:bg-panel2 hover:text-bad"><Trash2 size={12} />Delete</button>}
                </span>
              </div>
              {open === v.id && current && <div className="mt-2"><Compare v={v} current={current} /></div>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

// ---------------------------------------------------------------- share links
const isoDate = (s: string | null) => (s ? s.slice(0, 10) : "");

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return <Button size="sm" onClick={async () => { await navigator.clipboard.writeText(text).catch(() => {}); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? <Check size={13} /> : <Copy size={13} />}{copied ? "Copied" : "Copy"}</Button>;
}

/** The link's custom address (/u/<handle>, req6 P16): add, change or remove it; availability is checked as you type. */
function HandleRow({ l, reload }: { l: ShareLink; reload: () => void }) {
  const [edit, setEdit] = useState<string | null>(null);
  const [state, setState] = useState<{ h: string; taken?: boolean; checking?: boolean }>({ h: "" });
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const h = edit === null ? "" : normalizeHandle(edit);
  const problem = edit === null || !h ? null : handleProblem(h);
  useEffect(() => {
    if (edit === null || !h || problem || h === l.handle) return;
    let gone = false;
    setState({ h, checking: true });
    const t = setTimeout(() => { handleTaken(h).then((taken) => !gone && setState({ h, taken })).catch(() => !gone && setState({ h })); }, 350);
    return () => { gone = true; clearTimeout(t); };
  }, [edit, h, problem, l.handle]);
  const save = async (v: string | null) => {
    setBusy(true); setErr(null);
    try { await setLinkHandle(l.id, v); setEdit(null); reload(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); }
  };
  if (edit === null) {
    if (!l.handle) return <button onClick={() => { setEdit(""); setErr(null); }} className="inline-flex w-fit items-center gap-1 rounded-md border border-line px-2 py-0.5 text-[12px] text-mute hover:text-text"><AtSign size={12} />Add a custom address</button>;
    return (
      <div className="flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded-md bg-panel2 px-2 py-1 text-[12px] text-mute" title="Custom address">{handleUrl(l.handle)}</code>
        <CopyButton text={handleUrl(l.handle)} />
        <button onClick={() => { setEdit(l.handle ?? ""); setErr(null); }} className="rounded-md px-1.5 py-0.5 text-[12px] text-mute hover:text-text">Change</button>
        <button onClick={() => { if (confirm(`Remove ${handleUrl(l.handle!)}? It stops working, and someone else could take the name.`)) void save(null); }} className="rounded-md px-1.5 py-0.5 text-[12px] text-mute hover:text-bad">Remove</button>
      </div>
    );
  }
  const checked = state.h === h && !state.checking;
  const status = !h ? "Pick a short name, like your own (arun-k)." : problem ?? (h === l.handle ? "This is the current address." : !checked ? "Checking…" : state.taken ? "That address is taken. Try another." : "Available");
  const ok = !!h && !problem && h !== l.handle && checked && state.taken === false;
  return (
    <form onSubmit={(e) => { e.preventDefault(); if (ok) void save(h); }} className="grid gap-1">
      <div className="flex items-center gap-1.5">
        <label className="flex min-w-0 flex-1 items-center rounded-md border border-line bg-panel2 px-2 py-0.5 text-[12.5px] focus-within:border-accent">
          <span className="shrink-0 text-faint">{handleUrl("").replace(/^https?:\/\//, "")}</span>
          <input autoFocus aria-label="Custom address" value={edit} maxLength={40} onChange={(e) => setEdit(e.target.value)} spellCheck={false} autoCapitalize="none" style={{ outline: "none" }} className="min-w-0 flex-1 bg-transparent" />
        </label>
        <Button size="sm" type="submit" disabled={!ok || busy}>{busy ? <Loader2 size={13} className="animate-spin" /> : "Save"}</Button>
        <button type="button" onClick={() => setEdit(null)} className="text-faint" aria-label="Cancel"><X size={12} /></button>
      </div>
      <p role="status" className={cn("text-[11.5px]", err || (checked && state.taken) || problem ? "text-bad" : ok ? "text-ok" : "text-faint")}>{err ?? (h && !problem && h !== edit.trim() ? `${status} · it will be saved as “${h}”` : status)}</p>
      <p className="text-[11.5px] text-faint">It opens this same link, so its password, expiry and on/off still apply.</p>
    </form>
  );
}

function LinkRow({ l, doc, others, reload }: { l: ShareLink; doc: PDoc; others: PDoc[]; reload: () => void }) {
  const [busy, setBusy] = useState(false);
  const [pw, setPw] = useState<string | null>(null);
  const run = async (f: () => Promise<unknown>) => { setBusy(true); try { await f(); reload(); } catch (e) { alert(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const live = isLive(l, doc);
  return (
    <li className="grid gap-2 rounded-xl border border-line p-3">
      <div className="flex items-center gap-2">
        <span className={cn("h-2 w-2 shrink-0 rounded-full", live ? "bg-ok" : "bg-faint")} title={live ? "Live" : "Not live"} />
        <input aria-label="Link label" defaultValue={l.label ?? ""} placeholder="Label (e.g. Sent to Razorpay)" onBlur={(e) => e.target.value !== (l.label ?? "") && run(() => updateLink(l.id, { label: e.target.value || null }))} className="min-w-0 flex-1 bg-transparent text-[13px] outline-none placeholder:text-faint" />
        <span className="num text-[11.5px] text-faint">{l.views} view{l.views === 1 ? "" : "s"}</span>
      </div>
      <div className="flex items-center gap-1.5">
        <code className="min-w-0 flex-1 truncate rounded-md bg-panel2 px-2 py-1 text-[12px] text-mute">{shareUrl(l.token)}</code>
        <CopyButton text={shareUrl(l.token)} />
      </div>
      <HandleRow l={l} reload={reload} />
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[12px] text-mute">
        <select aria-label="Visibility" value={l.visibility} onChange={(e) => run(() => updateLink(l.id, { visibility: e.target.value as ShareLink["visibility"] }))} className="rounded-md border border-line bg-panel2 px-1.5 py-0.5"><option value="unlisted">Unlisted (hidden from search engines)</option><option value="public">Public (search engines may list it)</option></select>
        <label className="inline-flex items-center gap-1">Expires <input type="date" aria-label="Expiry date" value={isoDate(l.expires_at)} onChange={(e) => run(() => updateLink(l.id, { expires_at: e.target.value ? new Date(`${e.target.value}T23:59:59`).toISOString() : null }))} className="rounded-md border border-line bg-panel2 px-1.5 py-0.5 [color-scheme:dark]" /></label>
        {others.length > 1 && <label className="inline-flex items-center gap-1">Shows <select aria-label="Portfolio this link shows" value={l.document_id} onChange={(e) => run(() => updateLink(l.id, { document_id: e.target.value }))} className="max-w-40 rounded-md border border-line bg-panel2 px-1.5 py-0.5">{others.map((o) => <option key={o.id} value={o.id}>{o.title}</option>)}</select></label>}
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[12px]">
        {pw === null ? <button onClick={() => setPw("")} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-mute hover:text-text"><KeyRound size={12} />{l.has_password ? "Change password" : "Add a password"}</button>
          : <span className="inline-flex items-center gap-1"><input type="password" autoFocus aria-label="New password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password (empty removes it)" className="w-44 rounded-md border border-line bg-panel2 px-2 py-0.5" /><Button size="sm" disabled={busy} onClick={() => run(async () => { await setLinkPassword(l.id, pw); setPw(null); })}>Set</Button><button onClick={() => setPw(null)} className="text-faint"><X size={12} /></button></span>}
        {l.has_password && <span className="inline-flex items-center gap-1 text-faint"><Lock size={11} />password set</span>}
        <button onClick={() => run(() => updateLink(l.id, { disabled: !l.disabled }))} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-mute hover:text-text"><Power size={12} />{l.disabled ? "Turn on" : "Turn off"}</button>
        <button onClick={() => { if (confirm("Give this link a new address? The old address stops working.")) run(() => updateLink(l.id, { newToken: true })); }} className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-0.5 text-mute hover:text-text"><RefreshCw size={12} />New address</button>
        <button onClick={() => { if (confirm("Delete this link? Anyone with it loses access.")) run(() => deleteLink(l.id)); }} className="ml-auto inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-mute hover:text-bad"><Trash2 size={12} />Delete</button>
        {busy && <Loader2 size={13} className="animate-spin text-faint" />}
      </div>
    </li>
  );
}

export function SharePanel({ docId, dirty }: { docId: string; dirty: boolean }) {
  const doc = asP(useDocs((s) => s.rows[docId]));
  const docs = useDocs((s) => s.rows);
  const others = useMemo(() => portfoliosOf(docs), [docs]);
  const { links, err, reload, signedIn } = useLinks();
  const [busy, setBusy] = useState(false);
  const [label, setLabel] = useState("");
  const [vis, setVis] = useState<ShareLink["visibility"]>("unlisted");
  const [pw, setPw] = useState("");
  if (!doc) return null;
  if (!signedIn) return <p className="text-[13px] text-mute">Sign in to share: links are stored in your account so other people can open them. Everything else works signed out.</p>;
  const mine = (links ?? []).filter((l) => l.document_id === docId);
  const empty = countItems(doc.draft) === 0;
  const create = async () => { setBusy(true); try { await createLink(docId, { label, visibility: vis, password: pw || undefined }); setLabel(""); setPw(""); reload(); } catch (e) { alert(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  return (
    <div className="grid gap-4">
      {dirty && <p className="rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[12.5px] text-warn">You have unsaved changes. Links show the last saved version until you press Save.</p>}
      {empty && <p className="rounded-lg border border-warn/30 bg-warn/5 px-3 py-2 text-[12.5px] text-warn">This portfolio is empty: visitors will see a “still being written” page.</p>}
      {err && <p className="text-[12.5px] text-bad">{err}</p>}
      <div className="grid gap-2 rounded-xl border border-line p-3">
        <div className="text-[13px] font-semibold">New link</div>
        <input value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Label, e.g. “Razorpay application”" className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px]" />
        <div className="flex flex-wrap gap-2">
          <select aria-label="New link visibility" value={vis} onChange={(e) => setVis(e.target.value as ShareLink["visibility"])} className="rounded-lg border border-line bg-panel2 px-2 py-1.5 text-[13px]"><option value="unlisted">Unlisted</option><option value="public">Public</option></select>
          <input type="password" aria-label="Optional password" value={pw} onChange={(e) => setPw(e.target.value)} placeholder="Password (optional)" className="min-w-0 flex-1 rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px]" />
          <Button variant="primary" disabled={busy} onClick={create}>{busy ? <Loader2 size={14} className="animate-spin" /> : <Link2 size={14} />}Create link</Button>
        </div>
      </div>
      {links === null ? <p className="text-[13px] text-faint">Loading links…</p> : mine.length ? <ul className="grid gap-2">{mine.map((l) => <LinkRow key={l.id} l={l} doc={doc} others={others} reload={reload} />)}</ul> : <p className="text-[13px] text-faint">No links yet.</p>}
      <label className="flex items-start gap-2.5 rounded-xl border border-line p-3 text-[13px]">
        <input type="checkbox" checked={!!doc.linksOff} onChange={(e) => setLinksOff(doc, e.target.checked)} className="mt-1 accent-[var(--color-bad)]" />
        <span><span className="font-semibold">Switch off every link to this portfolio</span><span className="block text-[12px] text-mute">A kill switch: all links stop working at once, and come back when you untick it.</span></span>
      </label>
    </div>
  );
}

// ---------------------------------------------------------------- variants and base updates
export function VariantsPanel({ docId, onCreated }: { docId: string; onCreated: (id: string) => void }) {
  const doc = asP(useDocs((s) => s.rows[docId]));
  const docs = useDocs((s) => s.rows);
  const [title, setTitle] = useState("");
  const [target, setTarget] = useState("");
  if (!doc) return null;
  const base = doc.role === "variant" && doc.parentId ? asP(docs[doc.parentId]) : doc;
  const variants = portfoliosOf(docs).filter((d) => d.parentId === base?.id);
  return (
    <div className="grid gap-4">
      <p className="text-[12.5px] text-mute">A variant is a copy of your base portfolio adjusted for one purpose (“Backend”, “ML infra”, “For Razorpay”). It remembers the base version it came from, so later changes to the base can be brought in section by section.</p>
      {base && <div className="grid gap-2 rounded-xl border border-line p-3">
        <div className="text-[13px] font-semibold">New variant of “{base.title}”</div>
        <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Name, e.g. Backend" className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px]" />
        <input value={target} onChange={(e) => setTarget(e.target.value)} placeholder="For (optional), e.g. Razorpay · Backend SDE 2" className="rounded-lg border border-line bg-panel2 px-2.5 py-1.5 text-[13px]" />
        <div><Button variant="primary" disabled={!title.trim()} onClick={() => { const v = makeVariant(base, title.trim(), target.trim() || undefined); closeDrawer(); onCreated(v.id); }}><GitBranch size={14} />Make variant</Button></div>
      </div>}
      {variants.length > 0 && <div><div className="eyebrow mb-1.5">Variants</div><ul className="grid gap-1">{variants.map((v) => <li key={v.id}><a href={`/career/portfolio/${v.id}`} className="text-[13px] hover:text-accent">{v.title}{v.target && <span className="text-faint"> · {v.target}</span>}</a></li>)}</ul></div>}
    </div>
  );
}

export function useBaseChanges(doc: PDoc | undefined, current: PortfolioContent) {
  const docs = useDocs((s) => s.rows);
  const all = useVersions((s) => s.rows);
  return useMemo(() => {
    if (!doc || doc.role !== "variant" || !doc.parentId) return null;
    const base = asP(docs[doc.parentId]);
    const then = doc.basedOn ? (all[doc.basedOn] as unknown as PVersion | undefined) : undefined;
    const vs = base ? pVersionsOf(all, base.id) : [];
    const now = vs.find((v) => v.id === base?.activeVersion) ?? vs[0];
    if (!base || !then || !now || now.id === then.id) return { base, now, changes: [] };
    return { base, now, changes: baseChanges(then.content, now.content, current) };
  }, [doc, docs, all, current]);
}

export function BaseUpdatesPanel({ docId, onApply }: { docId: string; onApply: (c: PortfolioContent, basedOn: string) => void }) {
  const doc = asP(useDocs((s) => s.rows[docId]));
  const current = doc?.draft as PortfolioContent;
  const r = useBaseChanges(doc, current);
  const [take, setTake] = useState<Record<string, boolean>>({});
  if (!r?.changes.length || !r.now) return <p className="text-sm text-mute">Up to date with the base portfolio.</p>;
  return (
    <div className="grid gap-3">
      <p className="text-[12.5px] text-mute">“{r.base?.title}” changed since this variant was made (now v{r.now.n}). Sections you haven&apos;t touched here are ticked. Where you edited the same section, pick which one to keep.</p>
      <ul className="grid gap-1.5">
        {r.changes.map((c) => (
          <li key={c.id} className="rounded-xl border border-line px-3 py-2 text-[13px]">
            {c.conflict ? (
              <div className="grid gap-1.5">
                <div className="font-medium">{c.title} <span className="text-[11.5px] text-warn">edited in both</span></div>
                <div className="flex gap-2">
                  {([[false, "Keep mine"], [true, c.status === "removed" ? "Remove it (as in the base)" : "Use the base's"]] as const).map(([v, t]) => <button key={t} onClick={() => setTake({ ...take, [c.id]: v })} className={cn("rounded-md border px-2 py-1 text-[12px]", (take[c.id] ?? false) === v ? "border-accent/60 bg-accent/10" : "border-line text-mute")}>{t}</button>)}
                </div>
              </div>
            ) : (
              <label className="flex items-center gap-2"><input type="checkbox" checked={take[c.id] ?? true} onChange={(e) => setTake({ ...take, [c.id]: e.target.checked })} className="accent-[var(--color-accent)]" /><span className="flex-1">{c.title}</span><span className="text-[11.5px] text-faint">{c.status} in the base</span></label>
            )}
          </li>
        ))}
      </ul>
      <div><Button variant="primary" onClick={() => { onApply(applyBaseChanges(current, r.changes, take, r.now!.content), r.now!.id); closeDrawer(); }}><Check size={14} />Bring in the ticked changes</Button></div>
    </div>
  );
}

// ---------------------------------------------------------------- updates from your profile
export function useProfileUpdates(current: PortfolioContent | undefined) {
  const facts = useFacts((s) => s.facts);
  useEffect(() => { useFacts.getState().init(); }, []);
  return useMemo(() => (current ? profileUpdates(current, Object.values(facts)) : { updates: [], added: [] }), [current, facts]);
}

export function ProfileUpdatesPanel({ docId, onApply }: { docId: string; onApply: (c: PortfolioContent) => void }) {
  const current = asP(useDocs((s) => s.rows[docId]))?.draft as PortfolioContent;
  const { updates, added } = useProfileUpdates(current);
  const [skip, setSkip] = useState<Record<string, boolean>>({});
  const [addSel, setAddSel] = useState<Record<string, boolean>>({});
  return (
    <div className="grid gap-4">
      <p className="text-[12.5px] text-mute">Items here came from your details in Career. When those details change, the change shows up here so you decide whether the portfolio follows. Your own wording of the one-line description is kept.</p>
      {updates.length > 0 && <ul className="grid gap-1.5">{updates.map((u) => (
        <li key={u.itemId} className="rounded-xl border border-line px-3 py-2 text-[13px]">
          <label className="flex items-start gap-2"><input type="checkbox" checked={!skip[u.itemId]} onChange={(e) => setSkip({ ...skip, [u.itemId]: !e.target.checked })} className="mt-1 accent-[var(--color-accent)]" />
            <span className="flex-1"><span className="font-medium">{u.title}</span> <span className="text-faint">in {u.sectionTitle}</span><span className="block text-[12px] text-mute">{u.kind === "removed" ? "Removed from your details: remove it here too." : `Now: ${u.next?.title}${u.next?.subtitle ? ` · ${u.next.subtitle}` : ""}`}</span></span>
          </label>
        </li>
      ))}</ul>}
      {added.length > 0 && <div className="grid gap-1.5"><div className="eyebrow">New in your details</div>{added.map((f) => <label key={f.id} className="flex items-center gap-2 text-[13px]"><input type="checkbox" checked={!!addSel[f.id]} onChange={(e) => setAddSel({ ...addSel, [f.id]: e.target.checked })} className="accent-[var(--color-accent)]" /><span className="flex-1">{titleOf(f.section, f.data)}</span><span className="text-[11.5px] text-faint">{f.section}</span></label>)}</div>}
      {!updates.length && !added.length && <p className="text-sm text-mute">Your portfolio matches your details.</p>}
      {(updates.length > 0 || added.length > 0) && <div><Button variant="primary" onClick={() => { let c = applyProfileUpdates(current, updates.filter((u) => !skip[u.itemId])); c = addFacts(c, added.filter((f) => addSel[f.id])); onApply(c); closeDrawer(); }}><Check size={14} />Apply</Button></div>}
    </div>
  );
}

export const openPanel = (title: string, node: React.ReactNode, wide = true) => openDrawer(title, node, wide);
