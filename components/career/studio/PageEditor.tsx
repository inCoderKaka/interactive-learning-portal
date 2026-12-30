"use client";
// The resume as it will be sent, edited where it is printed (req11). Click any line to change it. What the scorecard finds
// stays quiet: one small mark in the margin per line, soft blanks for what only you know, and the reasons on the right. A line
// is tinted, and its rule opens, only while you point at one or the other; one switch hides every mark.
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { AlertTriangle, Check, ChevronDown, Loader2, Plus, ScanSearch, Sparkles, Trash2, Undo2, X } from "lucide-react";
import { aiReady } from "@/lib/ai";
import { improveBullet } from "@/lib/career/ai";
import { addFact } from "@/lib/career/merge";
import { useFacts } from "@/lib/career/store";
import { refKey, type Anchor, type Box, type Ref } from "@/lib/career/resume/anchor";
import { addPoint, dataAt, factAt, fieldName, getField, setField } from "@/lib/career/resume/edit";
import { activeFacts, aimFor, check, factLines, refit, tidyLines, type Checked } from "@/lib/career/resume/make";
import type { ResumeContent } from "@/lib/career/resume/model";
import { GROUP_LABEL, type Finding } from "@/lib/career/resume/scorecard";
import { bringIn, gone, leftOut, mend, type Spare } from "@/lib/career/resume/select";
import { honest } from "@/lib/career/resume/words";
import type { Keyword } from "@/lib/career/keywords/extract";
import { EMPLOYMENT } from "@/lib/career/types";
import { careerConfig } from "@/lib/career/config";
import { useStore } from "@/lib/store";
import { toast } from "@/lib/toast";
import { Button, cn } from "@/components/ui";
import { openDrawer } from "../Drawer";
import { AtsPanel } from "./Panels";

const HIDE = "ascent:career:marks-off", MARKS = 7;
const pct = (n: number, of: number) => `${(n / of) * 100}%`;
const mustFix = (f: Finding) => f.points >= 4;

/** print and check a resume shortly after each change; the last good page stays up meanwhile */
export function useChecked(content: ResumeContent, delay: number) {
  const facts = useFacts((s) => s.facts), aim = useMemo(() => aimFor(activeFacts(facts)), [facts]);
  const [out, setOut] = useState<Checked | null>(null), [error, setError] = useState<string | null>(null), [busy, setBusy] = useState(true), kept = useRef<Checked | null>(null);
  useEffect(() => {
    let live = true; setBusy(true);
    const t = setTimeout(() => check(content, aim, { preview: true }).then((r) => { if (!live) return void r.doc.loadingTask.destroy(); const old = kept.current; kept.current = r; setOut(r); setError(null); setBusy(false); if (old) setTimeout(() => void old.doc.loadingTask.destroy(), 1500); }, (e: unknown) => { if (live) { setError(e instanceof Error ? e.message : String(e)); setBusy(false); } }), kept.current ? delay : 0);
    return () => { live = false; clearTimeout(t); };
  }, [content, aim, delay]);
  useEffect(() => () => void kept.current?.doc.loadingTask.destroy(), []);
  return { out, error, busy, aim };
}

export function PageEditor({ content, set, state, kws, extra }: { content: ResumeContent; set: (c: ResumeContent) => void; state: ReturnType<typeof useChecked>; kws: Keyword[]; /** what goes under the checks: the job's keywords */ extra?: React.ReactNode }) {
  const { out, error, busy, aim } = state, rows = useFacts((s) => s.facts), facts = useMemo(() => activeFacts(rows), [rows]), settings = useStore((s) => s.settings);
  const [active, setActive] = useState<{ id: string; key?: string } | null>(null), [pinned, setPinned] = useState<string | null>(null), [open, setOpen] = useState<Ref | null>(null), [off, setOff] = useState(false), [working, setWorking] = useState("");
  const past = useRef<ResumeContent[]>([]), [undos, setUndos] = useState(0), live = useRef(content); useEffect(() => { live.current = content; });
  useEffect(() => { try { setOff(localStorage.getItem(HIDE) === "1"); } catch { /* private mode */ } }, []);
  const hide = (v: boolean) => { setOff(v); setActive(null); setPinned(null); try { localStorage.setItem(HIDE, v ? "1" : "0"); } catch { /* private mode */ } };
  const change = useCallback((n: ResumeContent) => { if (JSON.stringify(n) === JSON.stringify(live.current)) return; past.current = [...past.current.slice(-40), live.current]; setUndos(past.current.length); set(n); }, [set]);
  const undo = useCallback(() => { const p = past.current.pop(); setUndos(past.current.length); if (p) set(p); }, [set]);
  useEffect(() => { const k = (e: KeyboardEvent) => { if ((e.metaKey || e.ctrlKey) && !e.shiftKey && e.key === "z" && !(e.target as HTMLElement).closest("input, textarea, [contenteditable]") && past.current.length) { e.preventDefault(); undo(); } }; window.addEventListener("keydown", k); return () => window.removeEventListener("keydown", k); }, [undo]);

  const findings = useMemo(() => out?.score.findings ?? [], [out]);
  // one mark per line, the lines that matter most; what only the person knows is a blank on the page instead
  const marks = useMemo(() => { const m = new Map<string, Finding[]>(); for (const f of [...findings].filter((x) => !x.ask).sort((a, b) => b.points - a.points)) for (const r of f.refs) { const k = refKey(r); if (m.has(k)) m.get(k)!.push(f); else if (m.size < MARKS) m.set(k, [f]); } return m; }, [findings]);
  const shown = active ?? (pinned ? { id: pinned } : null), now = findings.find((f) => f.id === shown?.id), lit = useMemo(() => new Set(now ? (active?.key ? [active.key] : now.refs.map(refKey)) : []), [now, active]);
  const point = useCallback((id: string, key?: string) => setActive({ id, key }), []), leave = useCallback(() => setActive(null), []);

  /** what only the person knows is true everywhere, so it is kept in My details too */
  const remember = (r: Ref, value: string, was: string) => {
    if (r.k === "header" && (r.f === "email" || r.f === "phone")) { const f = facts.find((x) => x.section === "basics" && (x.data as { field: string }).field === r.f); useFacts.getState().write([f ? { ...f, data: { ...(f.data as object), value } as never, updated: Date.now() } : addFact("basics", { field: r.f, value } as never)]); return true; }
    if (r.k === "header" && r.f === "link") { useFacts.getState().write([addFact("link", { label: "LinkedIn", url: value } as never)]); return true; }
    const id = factAt(live.current, r), f = id ? useFacts.getState().facts[id] : undefined; if (r.k !== "item" || !f || f.status !== "active") return false;
    const d = structuredClone(f.data) as unknown as Record<string, unknown>;
    if (r.f === "bullet") { const l = (d.bullets as string[] | undefined) ?? [], at = l.indexOf(was); if (was) { if (at < 0) return false; l[at] = value; } else l.push(value); d.bullets = l; }
    else if (r.f === "dates") { const x = dataAt(setField(live.current, r, value), r)!; d.start = x.start; d.end = x.end; } else d[r.f] = value;
    useFacts.getState().write([{ ...f, data: d as never, updated: Date.now() }]); return true;
  };
  const save = (r: Ref, value: string, keep: boolean) => {
    const was = getField(live.current, r), fresh = r.k === "item" && r.f === "bullet" && !was;
    const next = r.k === "header" && r.f === "link" && !was ? { ...live.current, header: { ...live.current.header, links: [{ label: "LinkedIn", url: value.trim() }, ...live.current.header.links] } } : fresh ? addPoint(live.current, r as Extract<Ref, { k: "item" }>, value) : setField(live.current, r, value);
    if (value.trim() === was) return; const kept = keep && value.trim() ? remember(r, value.trim(), was) : false; change(next); if (kept) toast("Saved here and in your details");
  };
  const run = async (what: string, f: () => Promise<ResumeContent>, say: (before: ResumeContent, after: ResumeContent) => string) => {
    setWorking(what); const before = live.current; try { const n = await f(); if (live.current !== before) return; change(n); toast(say(before, n), () => set(before)); } catch (e) { toast(e instanceof Error ? e.message : String(e)); } finally { setWorking(""); }
  };
  const add = (x: Spare) => run(x.id, async () => refit(bringIn(live.current, facts, x, aim.years), facts, kws, { must: [x.factId], held: [x.text] }), (a, b) => { const g = gone(a, b); return g.length ? `Added. To keep to ${aim.limit === 1 ? "one page" : "two pages"}, ${g.length === 1 ? `“${short(g[0])}” came off` : `${g.length} weaker things came off`}.` : "Added"; });
  const fix = (f: Finding) => {
    const quick = mend(live.current, f, aim.years); if (quick) { const before = live.current; change(quick); toast("Fixed", () => set(before)); setPinned(null); return; }
    void run(f.id, () => (f.id === "length" ? refit(live.current, facts, kws) : f.id === "bottom" ? refit(live.current, facts, kws, { fill: true }) : tidyLines(live.current, facts, kws)), (a, b) => { const g = gone(a, b); return JSON.stringify(a) === JSON.stringify(b) ? "Nothing better to swap in. Click the line to change it yourself." : g.length ? `Done. ${g.length === 1 ? `“${short(g[0])}” came off` : `${g.length} things changed`}.` : "Done"; });
  };
  const spare = useMemo(() => leftOut(facts, content, kws).filter((x) => x.w > 0), [facts, content, kws]);

  return (
    <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[minmax(0,1fr)_330px] xl:grid-cols-[minmax(0,1fr)_370px]">
      <div className="grid min-w-0 gap-2">
        <div className="flex min-h-8 flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-mute">
          <span className="max-sm:hidden">Click any line to change it.</span>
          <span className="sm:hidden">Tap any line to change it.</span>
          {busy && out && <Loader2 size={12} className="animate-spin text-faint" aria-label="Updating" />}
          <span className="ml-auto flex items-center gap-3">
            <button onClick={undo} disabled={!undos} className="inline-flex items-center gap-1 text-mute hover:text-text disabled:opacity-40"><Undo2 size={13} />Undo</button>
            <label className="flex cursor-pointer items-center gap-2">Marks<button type="button" role="switch" aria-checked={!off} aria-label="Show marks on the page" onClick={() => hide(!off)} className="switch small"><i /></button></label>
          </span>
        </div>
        {error && <p role="alert" className="notice is-bad flex gap-2 px-3 py-2 text-[12.5px] text-bad"><AlertTriangle size={14} className="mt-0.5 shrink-0" />{error}{out ? " This is the last page that worked." : ""}</p>}
        {out ? <Paper out={out} render={(p, w, h, scale) => (
          <Layer key={p} page={p} w={w} h={h} scale={scale} anchors={out.look.anchors} marks={off ? NONE : marks} blanks={off ? [] : findings.filter((f) => f.ask)} lit={lit} tone={now && mustFix(now) ? "#c2410c" : "#b7791f"} open={open} setOpen={setOpen} point={point} leave={leave} pin={(id) => setPinned((x) => (x === id ? null : id))}
            editor={(a, style, sheet) => <LineEditor key={refKey(a.ref)} r={a.ref} value={getField(content, a.ref)} style={style} sheet={sheet} size={(a.boxes[0]?.size ?? 10) * scale} ask={findings.find((f) => f.ask && f.refs.some((r) => refKey(r) === a.key))} close={() => setOpen(null)} save={(v, keep) => { save(a.ref, v, keep); setOpen(null); }}
              rewrite={aiReady(settings) && a.ref.k === "item" && a.ref.f === "bullet" ? async (t) => { const d = dataAt(content, a.ref), n = await improveBullet(settings, t, "rewrite", { role: String(d?.role ?? d?.name ?? "") }); if (careerConfig().truthGuard !== "off" && !honest(t, n, factLines(facts).join("\n"))) throw new Error("The AI added something your details don't back up, so it wasn't used. Try again."); return n; } : undefined} />} />
        )} /> : !error && <div className="grid aspect-[1/1.41] place-items-center rounded-md bg-white/90 text-[#667]"><Loader2 className="animate-spin" /></div>}
      </div>

      <aside className="grid min-w-0 content-start gap-4 lg:sticky lg:top-4 lg:max-h-[calc(100vh-2rem)] lg:overflow-y-auto lg:pb-4 lg:pr-1" aria-label="Checks">
        {out && <Checks out={out} limit={aim.limit} shown={shown?.id ?? null} pin={(id) => { setPinned((x) => (x === id ? null : id)); }} point={(id) => !off && point(id)} leave={leave} fix={fix} spare={spare.length > 0} working={working} answer={(f) => { const r = f.refs[0]; if (r) setOpen(f.ask!.kind === "linkedin" ? { k: "header", f: "link", i: -1 } : f.ask!.kind === "phone" || f.ask!.kind === "email" ? { k: "header", f: f.ask!.kind } : f.ask!.kind === "type" ? { ...(r as Extract<Ref, { k: "item" }>), f: "type" } : f.ask!.kind === "dates" ? { ...(r as Extract<Ref, { k: "item" }>), f: "dates" } : f.ask!.kind === "points" ? { ...(r as Extract<Ref, { k: "item" }>), f: "bullet", i: 99 } : r); }} />}
        {extra}
        {out && spare.length > 0 && <LeftOut spare={spare} add={add} working={working} />}
      </aside>
    </div>
  );
}
const NONE = new Map<string, Finding[]>();
const short = (s: string) => (s.length > 48 ? `${s.slice(0, 46).trimEnd()}…` : s);

/** the printed pages, drawn sharp at whatever width there is. A new print replaces the old in one go, so nothing flickers */
function Paper({ out, render }: { out: Checked; render: (page: number, w: number, h: number, scale: number) => React.ReactNode }) {
  const box = useRef<HTMLDivElement>(null), canvases = useRef<(HTMLCanvasElement | null)[]>([]), [width, setWidth] = useState(0), pages = out.printed.pages;
  useLayoutEffect(() => { const el = box.current; if (!el) return; setWidth(Math.round(el.clientWidth)); const ro = new ResizeObserver(([e]) => setWidth(Math.round(e.contentRect.width))); ro.observe(el); return () => ro.disconnect(); }, []);
  useEffect(() => {
    if (!width) return; let live = true;
    void (async () => { for (let p = 0; p < out.printed.pages.length; p++) { const page = await out.doc.getPage(p + 1), dpr = Math.min(2.5, window.devicePixelRatio || 1), vp = page.getViewport({ scale: (width / out.printed.pages[p].w) * dpr }), c = document.createElement("canvas"); c.width = Math.floor(vp.width); c.height = Math.floor(vp.height); await page.render({ canvas: c, viewport: vp }).promise; const to = canvases.current[p]; if (!live || !to) return; to.width = c.width; to.height = c.height; to.getContext("2d")!.drawImage(c, 0, 0); } })().catch(() => { /* a newer print took over */ });
    return () => { live = false; };
  }, [out, width]);
  return <div ref={box} className="grid min-w-0 gap-4">{pages.map((p, i) => <div key={i} className="relative rounded-md bg-white shadow-[0_14px_44px_-18px_rgba(0,0,0,.65)]" style={{ aspectRatio: `${p.w} / ${p.h}` }}><canvas ref={(el) => { canvases.current[i] = el; }} role="img" aria-label={`Resume, page ${i + 1} of ${pages.length}`} className="absolute inset-0 h-full w-full rounded-md" />{width > 0 && render(i, p.w, p.h, width / p.w)}</div>)}</div>;
}

interface LayerProps { page: number; w: number; h: number; scale: number; anchors: Anchor[]; marks: Map<string, Finding[]>; blanks: Finding[]; lit: Set<string>; tone: string; open: Ref | null; setOpen: (r: Ref | null) => void; point: (id: string, key?: string) => void; leave: () => void; pin: (id: string) => void; editor: (a: Anchor, style: CSSProperties, sheet: boolean) => React.ReactNode }
/** everything that lies over one printed page: lines you can click, the marks, the blanks and the open field */
function Layer({ page, w, h, scale, anchors, marks, blanks, lit, tone, open, setOpen, point, leave, pin, editor }: LayerProps) {
  const here = useMemo(() => anchors.map((a) => ({ a, boxes: a.boxes.filter((b) => b.page === page) })).filter((x) => x.boxes.length), [anchors, page]);
  const place = (b: Box, grow = 0): CSSProperties => ({ left: pct(b.x - 2 - grow, w), top: pct(b.y - b.size * 0.98, h), width: pct(b.w + 4 + grow * 2, w), height: pct(b.size * 1.3, h) });
  const left = Math.min(...here.flatMap((x) => x.boxes.map((b) => b.x)), w * 0.1), right = Math.max(...here.flatMap((x) => x.boxes.map((b) => b.x + b.w)), w * 0.9);
  /** the end of what is printed on a line, from a box onwards: a blank goes after it */
  const after = (b: Box) => { let x = b.x + b.w; for (const o of here.flatMap((y) => y.boxes).filter((y) => Math.abs(y.y - b.y) < 3 && y.x >= b.x).sort((m, n) => m.x - n.x)) if (o.x - x < 14) x = Math.max(x, o.x + o.w); return x; };
  // where the field being edited is: on its own line, or beside the line it belongs to when nothing is printed for it yet
  const target = useMemo((): Anchor | null => {
    if (!open) return null; const k = refKey(open), own = here.find((x) => x.a.key === k); if (own) return { ...own.a, boxes: own.boxes };
    if (anchors.some((a) => a.key === k)) return null;
    const near = open.k === "item" ? here.filter((x) => x.a.ref.k === "item" && x.a.ref.iid === open.iid) : open.k === "header" ? here.filter((x) => x.a.ref.k === "header") : [], base = open.k === "item" && open.f === "type" ? near[0] : near.at(-1); if (!base) return null;
    const b = base.boxes.at(-1)!; return { ref: open, key: k, text: "", boxes: [{ ...b, y: b.y + b.size * 1.5, size: Math.min(b.size, 11) }] };
  }, [open, here, anchors]);
  const sheet = typeof window !== "undefined" && window.innerWidth < 640, wide = target?.ref.k === "item" && ["bullet", "text", "description", "tech"].includes(target.ref.f);
  const box = target?.boxes[0], need = box ? Math.max(wide ? right - box.x : box.w, 240 / scale) : 0, x = box ? Math.max(6, Math.min(box.x, w - need - 8)) : 0;
  return (
    <>
      {here.map(({ a, boxes }) => boxes.map((b, i) => (
        <button key={`${a.key}-${i}`} type="button" tabIndex={i ? -1 : 0} aria-hidden={i ? true : undefined} aria-label={i ? undefined : `Change ${fieldName(a.ref).toLowerCase()}: ${a.text}`} onClick={() => setOpen(a.ref)} data-line={a.key}
          className="absolute cursor-text rounded-[3px] transition-colors duration-150 hover:bg-[#3b6fb614] focus-visible:bg-[#3b6fb61f] focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#3b6fb6]"
          style={{ ...place(b), ...(lit.has(a.key) ? { background: `${tone}21`, boxShadow: `inset 0 -1.5px 0 ${tone}66` } : {}) }} />
      )))}
      {here.filter(({ a }) => marks.has(a.key)).map(({ a, boxes }) => { const fs = marks.get(a.key)!, b = boxes[0], serious = fs.some(mustFix), size = Math.max(11, Math.min(19, 13 * scale)); return (
        <button key={`m${a.key}`} type="button" aria-label={`${fs.map((f) => f.title).join(". ")}: ${a.text.slice(0, 80)}`} onPointerEnter={(e) => e.pointerType === "mouse" && point(fs[0].id, a.key)} onPointerLeave={leave} onFocus={() => point(fs[0].id, a.key)} onBlur={leave} onClick={() => pin(fs[0].id)}
          className="absolute grid -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full opacity-65 transition-opacity before:absolute before:-inset-2 before:content-[''] hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-2" style={{ left: `max(${size / 2 + 2}px, ${pct(left - (a.ref.k === "item" && a.ref.f === "bullet" ? 24 : 16), w)})`, top: pct(b.y - b.size * 0.34, h), width: size, height: size, color: serious ? "#c2410c" : "#b7791f" }}>
          {serious ? <X size={size - 3} strokeWidth={2.6} /> : <AlertTriangle size={size - 3} strokeWidth={2.2} />}
        </button>); })}
      {blanks.flatMap((f) => f.refs.slice(0, 3).map((r) => ({ f, r }))).map(({ f, r }) => { const hit = here.find((y) => y.a.key === refKey(r)); if (!hit) return null;
        const kind = f.ask!.kind, header = r.k === "header", last = header ? here.filter((y) => y.a.ref.k === "header" && y.a.ref.f !== "name" && y.a.ref.f !== "headline").at(-1)?.boxes.at(-1) ?? hit.boxes.at(-1)! : hit.boxes.at(-1)!;
        const say = { number: "number", type: "full-time?", dates: "dates", phone: "phone", email: "email", linkedin: "LinkedIn", points: "what you did" }[kind], to: Ref = kind === "linkedin" ? { k: "header", f: "link", i: -1 } : kind === "phone" || kind === "email" ? { k: "header", f: kind } : kind === "number" ? r : { ...(r as Extract<Ref, { k: "item" }>), f: kind === "points" ? "bullet" : kind, ...(kind === "points" ? { i: 99 } : {}) };
        const size = Math.max(9.5, 7.6 * scale), wide2 = (size * 0.56 * (say.length + 2) + 12) / scale, end = after(last), x2 = Math.min(end + 5, w - wide2 - 3);
        return <button key={`b${f.id}${refKey(r)}`} type="button" onPointerEnter={(e) => e.pointerType === "mouse" && point(f.id, refKey(r))} onPointerLeave={leave} onClick={() => setOpen(to)} aria-label={`${f.title}: add ${say}`} className="absolute flex -translate-y-1/2 items-center whitespace-nowrap rounded-[4px] border border-dashed border-[#9a7b3c88] bg-[#fbf6e9] px-1 leading-none text-[#7a5c1e] transition-colors before:absolute before:-inset-1.5 before:content-[''] hover:border-[#9a7b3c] hover:bg-[#f7ecd0]" style={{ left: pct(x2, w), top: pct((header && end + 5 > x2 ? last.y + last.size * 1.35 : last.y) - last.size * 0.34, h), fontSize: size, height: size * 1.55 }}>+ {say}</button>; })}
      {target && box && editor(target, { left: pct(x, w), top: pct(box.y - box.size * 1.15, h), width: pct(Math.min(need + 6, w - x - 4), w) }, sheet)}
    </>
  );
}

function LineEditor({ r, value, style, sheet, size, ask, save, close, rewrite }: { r: Ref; value: string; style: CSSProperties; sheet: boolean; size: number; ask?: Finding; save: (v: string, keep: boolean) => void; close: () => void; rewrite?: (t: string) => Promise<string> }) {
  const [v, setV] = useState(value), [busy, setBusy] = useState(false), [err, setErr] = useState(""), area = useRef<HTMLTextAreaElement>(null), box = useRef<HTMLDivElement>(null), done = useRef(false);
  const long = r.k === "item" && ["bullet", "text", "description", "tech"].includes(r.f), type = r.k === "item" && r.f === "type", dates = r.k === "item" && r.f === "dates";
  // what only they can tell us is worth keeping for the next resume; a change of wording is for this one
  const keep = !value || !!ask || type || dates, finish = (t = v) => { if (done.current) return; done.current = true; if (t.trim() === value) close(); else save(t, keep); };
  const latest = useRef(finish); useEffect(() => { latest.current = finish; });
  useEffect(() => { const el = area.current; el?.focus(); if (el) el.setSelectionRange(el.value.length, el.value.length); const out = (e: PointerEvent) => { if (!box.current?.contains(e.target as Node)) latest.current(); }; const t = setTimeout(() => document.addEventListener("pointerdown", out), 0); return () => { clearTimeout(t); document.removeEventListener("pointerdown", out); }; }, []);
  useLayoutEffect(() => { const el = area.current; if (el) { el.style.height = "0"; el.style.height = `${el.scrollHeight}px`; } }, [v]);
  const go = async () => { setBusy(true); setErr(""); try { setV(await rewrite!(v)); area.current?.focus(); } catch (e) { setErr(e instanceof Error ? e.message : String(e)); } finally { setBusy(false); } };
  const hint = !ask ? (dates ? "Jun 2022 – Present" : r.k === "header" && r.f === "link" ? "linkedin.com/in/you" : r.k === "item" && r.f === "bullet" ? "What you did, how much, and how" : "") : "";
  return (
    <div ref={box} role="dialog" aria-label={`Change ${fieldName(r).toLowerCase()}`} onKeyDown={(e) => { if (e.key === "Escape") { e.stopPropagation(); done.current = true; close(); } }} className={cn("z-20", sheet ? "sheet fixed inset-x-0 bottom-0 z-[60] grid gap-2 rounded-b-none p-4 pb-[max(1rem,env(safe-area-inset-bottom))]" : "absolute")} style={sheet ? undefined : style}>
      {sheet && <span className="text-[12.5px] text-mute">{fieldName(r)}</span>}
      <div className={cn("bg-white text-[#16181d]", sheet ? "rounded-lg p-2" : "rounded-[5px] shadow-[0_0_0_1.5px_#3b6fb6,0_14px_34px_-12px_rgba(0,0,0,.5)]")}>
        {type ? <div role="group" aria-label="Employed as" className="flex flex-wrap gap-1 p-1.5">{EMPLOYMENT.map((x) => <button key={x} type="button" onClick={() => finish(x)} className={cn("rounded-md px-2.5 py-1.5 text-[12.5px] leading-none", value === x ? "bg-[#1f4e79] text-white" : "bg-[#eef1f5] hover:bg-[#dfe5ed]")}>{x}</button>)}{value && <button type="button" onClick={() => finish("")} className="rounded-md px-2 py-1.5 text-[12.5px] leading-none text-[#777] hover:text-[#111]">Leave out</button>}</div>
          : <textarea ref={area} rows={1} value={v} placeholder={hint} aria-label={fieldName(r)} onChange={(e) => setV(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); finish(); } }} className="block w-full resize-none overflow-hidden bg-transparent px-1.5 py-1 leading-[1.35] !outline-none" style={{ fontSize: sheet ? 16 : Math.max(12.5, size) }} />}
      </div>
      {!type && <div className={cn("flex flex-wrap items-center gap-1.5", !sheet && "pop mt-1.5 w-max max-w-[min(420px,80vw)] px-2 py-1.5")}>
        <Button size="sm" variant="primary" onClick={() => finish()}>Save</Button>
        <Button size="sm" variant="ghost" onClick={() => { done.current = true; close(); }}>Cancel</Button>
        {rewrite && value && <Button size="sm" variant="ghost" disabled={busy || !v.trim()} onClick={() => void go()}>{busy ? <Loader2 size={13} className="animate-spin" /> : <Sparkles size={13} />}Rewrite</Button>}
        {long && value && <Button size="sm" variant="ghost" aria-label="Take it off the resume" title="Take it off the resume" onClick={() => finish("")}><Trash2 size={13} /></Button>}
        {(err || ask?.ask?.kind === "number") && <span className={cn("basis-full text-[12px] leading-snug", err ? "text-bad" : "text-mute")}>{err || "How many, how much faster, or how much saved? Only you know. A rough figure you can explain is fine."}</span>}
      </div>}
    </div>
  );
}

function Checks({ out, limit, shown, pin, point, leave, fix, answer, working, spare }: { out: Checked; spare: boolean; limit: number; shown: string | null; pin: (id: string) => void; point: (id: string) => void; leave: () => void; fix: (f: Finding) => void; answer: (f: Finding) => void; working: string }) {
  const s = out.score, l = out.look, yours = s.findings.filter((f) => f.ask), rest = s.findings.filter((f) => !f.ask), [all, setAll] = useState(false), tone = s.score >= 90 ? "var(--color-ok)" : s.score >= 75 ? "var(--color-hld)" : "var(--color-warn)", full = Math.round(l.filled * 100);
  const row = (f: Finding) => { const on = shown === f.id, busy = working === f.id; return (
    <li key={f.id} id={`rule-${f.id}`} onPointerEnter={(e) => e.pointerType === "mouse" && point(f.id)} onPointerLeave={leave} className={cn("rounded-xl transition-colors", on && "bg-text/[0.055]")}>
      <button type="button" aria-expanded={on} onClick={() => pin(f.id)} className="flex w-full items-start gap-2.5 px-2.5 py-2 text-left">
        <span className={cn("mt-[3px] shrink-0", f.ask ? "text-mute" : mustFix(f) ? "text-bad" : "text-warn")}>{f.ask ? <Plus size={14} /> : mustFix(f) ? <X size={14} /> : <AlertTriangle size={13} />}</span>
        <span className="min-w-0 flex-1 text-[13px] leading-snug">{f.say}</span>
        <ChevronDown size={13} className={cn("mt-1 shrink-0 text-faint transition-transform", on && "rotate-180")} />
      </button>
      {on && <div className="grid gap-2 px-2.5 pb-2.5 pl-[34px]"><p className="text-[12.5px] leading-relaxed text-mute">{f.why}</p>{f.ask ? <Button size="sm" className="w-fit" onClick={() => answer(f)}>Add it</Button> : f.id === "bottom" && !spare ? <span className="text-[12.5px] text-mute">Everything you&apos;ve told Ascent is already here. <Link href="/career" className="text-accent hover:underline">Add more to your details</Link></span> : !f.id.startsWith("ats-") && !["form", "names", "dates", "colours", "fonts", "small-caps"].includes(f.id) ? <Button size="sm" className="w-fit" disabled={!!working} onClick={() => fix(f)}>{busy && <Loader2 size={13} className="animate-spin" />}{FIX[f.id] ?? "Fix it"}</Button> : f.refs.length > 0 ? <span className="text-[12px] text-faint">Click a tinted line on the page to change it.</span> : null}</div>}
    </li>); };
  return (
    <section className="card grid gap-3 p-4">
      <div className="flex items-center gap-3">
        <span className="num display text-[34px] font-semibold leading-none" style={{ color: tone }}>{s.score}</span>
        <span className="min-w-0"><span className="block text-[13.5px] font-medium">{s.band}</span><span className={cn("block text-[12px]", l.pages > limit ? "text-bad" : "text-mute")}>{l.pages > limit ? `${l.pages} pages, ${l.pages - limit} too many` : l.pages > 1 ? `${l.pages} pages` : `One page, ${full}% full`}</span></span>
      </div>
      <div className="bar h-1.5" role="meter" aria-label="Score" aria-valuemin={0} aria-valuemax={100} aria-valuenow={s.score}><div className="h-full rounded-full transition-[width] duration-700" style={{ width: `${s.score}%`, background: tone }} /></div>
      {yours.length > 0 && <div className="grid gap-0.5"><h3 className="px-2.5 text-[12px] font-medium text-mute">Only you can add these</h3><ul>{yours.map(row)}</ul></div>}
      {rest.length > 0 && <div className="grid gap-0.5"><h3 className="px-2.5 text-[12px] font-medium text-mute">Worth fixing</h3><ul>{rest.map(row)}</ul></div>}
      {!s.findings.length && <p className="text-[13px] text-mute">Every rule is met. Read it once aloud, then send it.</p>}
      <div className="grid gap-1.5 border-t border-line/60 pt-2.5">
        <button type="button" aria-expanded={all} onClick={() => setAll(!all)} className="flex items-center gap-2 px-2.5 text-left text-[12.5px] text-mute hover:text-text"><Check size={13} className="text-ok" />{s.passed.length} checks passed<ChevronDown size={13} className={cn("ml-auto transition-transform", all && "rotate-180")} /></button>
        {all && <ul className="grid gap-1 px-2.5 text-[12.5px] text-mute">{s.passed.map((p) => <li key={p.id} className="flex gap-2"><Check size={12} className="mt-[3px] shrink-0 text-ok" /><span className="flex-1">{p.title}</span><span className="text-[11.5px] text-faint">{GROUP_LABEL[p.group]}</span></li>)}<li className="pt-1 text-faint">Spelling isn&apos;t checked here. Read it through yourself.</li></ul>}
        <button type="button" onClick={() => openDrawer("What software reads", <AtsPanel pdf={out.pdf} />, true)} className="flex items-center gap-2 px-2.5 text-left text-[12.5px] text-mute hover:text-text"><ScanSearch size={13} />What hiring software reads</button>
      </div>
    </section>
  );
}
const FIX: Record<string, string> = { length: "Fit it to the page", bottom: "Use the space", "short-line": "Tidy these lines", long: "Swap for a shorter one", opening: "Take the summary off", "basic-certs": "Take them off", "many-certs": "Keep the first three", "unshown-skills": "Take off the ones not shown", newest: "Put them in order", sections: "Put them in order", small: "Set it to 10", me: "Swap these points" };

const KIND: Record<Spare["kind"], string> = { bullet: "", project: "Project", job: "Job", skill: "Skill", certification: "Certificate", achievement: "Achievement" };
function LeftOut({ spare, add, working }: { spare: Spare[]; add: (x: Spare) => void; working: string }) {
  const [all, setAll] = useState(false), work = spare.filter((x) => x.kind !== "skill"), list = all ? spare : work.slice(0, 4); if (!list.length && !spare.length) return null;
  return (
    <section className="card grid gap-2 p-4">
      <div><h3 className="text-[13.5px] font-medium">Left out</h3><p className="text-[12.5px] text-mute">In your details, but not on this page. Add one and the weakest line makes room.</p></div>
      <ul className="grid gap-0.5">{list.slice(0, 40).map((x) => (
        <li key={x.id} className="flex items-start gap-2 rounded-lg px-1 py-1.5">
          <span className="min-w-0 flex-1 text-[12.5px] leading-snug"><span className={all ? "" : "line-clamp-2"}>{x.text}</span><span className="block truncate text-[11.5px] text-faint">{x.kind === "bullet" ? x.under : KIND[x.kind]}</span></span>
          <button type="button" aria-label={`Add: ${x.text.slice(0, 80)}`} disabled={!!working} onClick={() => add(x)} className="chip shrink-0 px-2.5 py-1 text-[12px]">{working === x.id ? <Loader2 size={12} className="animate-spin" /> : "Add"}</button>
        </li>))}</ul>
      {spare.length > list.length || all ? <button type="button" onClick={() => setAll(!all)} className="w-fit text-[12.5px] text-mute hover:text-text">{all ? "Show fewer" : `Show all ${Math.min(40, spare.length)}`}</button> : null}
    </section>
  );
}
