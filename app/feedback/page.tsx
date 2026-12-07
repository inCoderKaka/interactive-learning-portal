"use client";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ChevronRight, ExternalLink, Loader2, MessageSquarePlus, Search } from "lucide-react";
import { useStore } from "@/lib/store";
import { cloudEnabled } from "@/lib/supabase";
import {
  COMPONENTS, KINDS, SEVERITIES, STATUSES, feedbackEvents, isAdmin, listFeedback, openFeedback, outboxCount, statusOf, triage,
  type FeedbackEvent, type FeedbackRow, type FeedbackStatus, type Priority, type TriagePatch,
} from "@/lib/feedback";
import { Button, Empty, PageHead, Pill, Tabs, cn } from "@/components/ui";

const kindLabel = (k: string) => KINDS.find((x) => x.id === k)?.label ?? k;
const when = (iso: string) => new Date(iso).toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" });

function StatusPill({ s }: { s: FeedbackStatus }) {
  const st = statusOf(s);
  return <Pill color={st.color}>{st.label}</Pill>;
}

/** Your reports and their status; admins also get every report with triage controls. */
export default function FeedbackPage() {
  const user = useStore((s) => s.user);
  const [tab, setTab] = useState<"mine" | "all">("mine");
  const [admin, setAdmin] = useState(false);
  const [rows, setRows] = useState<FeedbackRow[] | null>(null);
  const [loading, setLoading] = useState(false);
  const [queued] = useState(() => (typeof window === "undefined" ? 0 : outboxCount()));

  useEffect(() => { void isAdmin().then(setAdmin); }, [user]);
  const load = useCallback(async () => {
    setLoading(true);
    setRows(await listFeedback(tab === "all"));
    setLoading(false);
  }, [tab]);
  useEffect(() => { if (user) void load(); }, [user, load]);

  return (
    <div className="mx-auto max-w-4xl">
      <PageHead eyebrow="Help us improve" title="Feedback"
        sub="Bugs, content problems and ideas you've sent, and what happened to them. Ratings of AI answers live in the chat panel, not here."
        right={<Button variant="primary" onClick={() => openFeedback()}><MessageSquarePlus size={16} />New report</Button>} />
      {queued > 0 && <div className="mb-4 rounded-xl border border-warn/30 bg-warn/10 px-4 py-2 text-[13px] text-warn">{queued} report{queued === 1 ? "" : "s"} saved on this device will be sent when the connection is back.</div>}
      {!cloudEnabled || !user ? (
        <Empty title={cloudEnabled ? "Sign in to follow your reports" : "Local mode"}>
          You can send feedback without signing in. {cloudEnabled && <>To see your reports and their status here, <Link href="/login" className="text-accent hover:underline">sign in</Link>.</>}
        </Empty>
      ) : (
        <>
          {admin && <div className="mb-4"><Tabs tabs={[{ id: "mine", label: "My reports" }, { id: "all", label: "All reports (triage)" }]} value={tab} onChange={(t) => { setRows(null); setTab(t); }} /></div>}
          {loading && !rows ? <div className="grid h-40 place-items-center text-faint"><Loader2 className="animate-spin" size={18} /></div>
            : rows === null ? <Empty title="Couldn't load reports">Check your connection and try again.</Empty>
            : tab === "all" ? <Triage rows={rows} reload={load} />
            : rows.length === 0 ? <Empty title="No reports yet">Spot something off? Use the Feedback button at the top, or select text on a lesson and pick Feedback.</Empty>
            : <div className="space-y-2">{rows.map((r) => <MyRow key={r.id} r={r} />)}</div>}
        </>
      )}
    </div>
  );
}

function MyRow({ r }: { r: FeedbackRow }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="card p-4">
      <button onClick={() => setOpen((o) => !o)} className="flex w-full items-start gap-3 text-left">
        <ChevronRight size={15} className={cn("mt-1 shrink-0 text-faint transition", open && "rotate-90")} />
        <div className="min-w-0 flex-1">
          <div className="font-medium">{r.summary}</div>
          <div className="mt-1 text-[12px] text-faint">{kindLabel(r.kind)} · {r.component}{r.feature ? ` › ${r.feature}` : ""} · {when(r.created_at)}</div>
        </div>
        <StatusPill s={r.status} />
      </button>
      {open && <Body r={r} />}
      {r.resolution && <div className="ml-7 mt-3 rounded-lg border border-line bg-bg/50 px-3 py-2 text-[13px]"><span className="text-faint">Reply: </span>{r.resolution}</div>}
    </div>
  );
}

function Body({ r }: { r: FeedbackRow }) {
  return (
    <div className="ml-7 mt-3 space-y-2 text-[13px]">
      {r.selected_text && <blockquote className="border-l-2 border-accent/60 pl-3 italic text-mute">{r.selected_text}</blockquote>}
      {r.details && <p className="whitespace-pre-wrap text-mute">{r.details}</p>}
      <Link href={r.page_route} className="inline-flex items-center gap-1 text-[12px] text-accent hover:underline">{r.page_title ?? r.page_route}<ExternalLink size={11} /></Link>
    </div>
  );
}

type Filter = "open" | "closed" | "all" | FeedbackStatus;

function Triage({ rows, reload }: { rows: FeedbackRow[]; reload: () => void }) {
  const [filter, setFilter] = useState<Filter>("open");
  const [kind, setKind] = useState<string>("");
  const [comp, setComp] = useState<string>("");
  const [q, setQ] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const shown = useMemo(() => rows.filter((r) => {
    const st = statusOf(r.status);
    if (filter === "open" ? !st.open : filter === "closed" ? st.open : filter !== "all" && r.status !== filter) return false;
    if (kind && r.kind !== kind) return false;
    if (comp && r.component !== comp) return false;
    const t = q.trim().toLowerCase();
    return !t || [r.summary, r.details, r.selected_text, r.page_route, r.reporter_email, r.feature].some((x) => x?.toLowerCase().includes(t));
  }), [rows, filter, kind, comp, q]);
  const counts = useMemo(() => Object.fromEntries(STATUSES.map((s) => [s.id, rows.filter((r) => r.status === s.id).length])), [rows]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2 text-[13px]">
        <select value={filter} onChange={(e) => setFilter(e.target.value as Filter)} className="h-9 rounded-lg border border-line bg-panel px-2">
          <option value="open">Open ({rows.filter((r) => statusOf(r.status).open).length})</option>
          <option value="closed">Closed</option>
          <option value="all">All ({rows.length})</option>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label} ({counts[s.id]})</option>)}
        </select>
        <select value={kind} onChange={(e) => setKind(e.target.value)} className="h-9 rounded-lg border border-line bg-panel px-2">
          <option value="">Any type</option>{KINDS.map((k) => <option key={k.id} value={k.id}>{k.label}</option>)}
        </select>
        <select value={comp} onChange={(e) => setComp(e.target.value)} className="h-9 rounded-lg border border-line bg-panel px-2">
          <option value="">Any part</option>{COMPONENTS.map((c) => <option key={c}>{c}</option>)}
        </select>
        <label className="flex h-9 min-w-[180px] flex-1 items-center gap-2 rounded-lg border border-line bg-panel px-2">
          <Search size={14} className="text-faint" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search" className="w-full bg-transparent outline-none" />
        </label>
        <Button size="sm" onClick={reload}>Refresh</Button>
      </div>
      {shown.length === 0 ? <Empty title="Nothing here">No reports match these filters.</Empty> : shown.map((r) => (
        <div key={r.id} className="card p-4">
          <button onClick={() => setSel(sel === r.id ? null : r.id)} className="flex w-full items-start gap-3 text-left">
            <ChevronRight size={15} className={cn("mt-1 shrink-0 text-faint transition", sel === r.id && "rotate-90")} />
            <div className="min-w-0 flex-1">
              <div className="font-medium">{r.priority && <span className="mr-2 rounded bg-bad/15 px-1.5 text-[11px] font-semibold uppercase text-bad">{r.priority}</span>}{r.summary}</div>
              <div className="mt-1 text-[12px] text-faint">
                {kindLabel(r.kind)}{r.kind === "bug" && r.severity !== "normal" ? ` (${SEVERITIES.find((s) => s.id === r.severity)?.label})` : ""} · {r.component}{r.feature ? ` › ${r.feature}` : ""} · {r.reporter_name ?? r.reporter_email ?? "Signed out"} · {when(r.created_at)}
              </div>
            </div>
            <StatusPill s={r.status} />
          </button>
          {sel === r.id && <TriagePanel r={r} onSaved={reload} />}
        </div>
      ))}
    </div>
  );
}

function TriagePanel({ r, onSaved }: { r: FeedbackRow; onSaved: () => void }) {
  const [p, setP] = useState<TriagePatch>({ status: r.status, priority: r.priority, resolution: r.resolution, admin_note: r.admin_note, fixed_in: r.fixed_in, duplicate_of: r.duplicate_of, component: r.component });
  const [events, setEvents] = useState<FeedbackEvent[]>([]);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => { void feedbackEvents(r.id).then(setEvents); }, [r.id, r.status]);
  const field = "w-full rounded-lg border border-line bg-bg px-2 py-1.5 outline-none focus:border-accent/60";
  const save = async () => {
    setBusy(true); setErr(null);
    const clean: TriagePatch = { ...p, resolution: p.resolution?.trim() || null, admin_note: p.admin_note?.trim() || null, fixed_in: p.fixed_in?.trim() || null, duplicate_of: p.duplicate_of?.trim() || null };
    const e = await triage(r.id, clean);
    setBusy(false);
    if (e) setErr(e); else onSaved();
  };
  return (
    <div className="ml-7 mt-3 space-y-4">
      <Body r={r} />
      <div className="grid gap-x-6 gap-y-1 rounded-lg border border-line bg-bg/40 p-3 text-[12px] text-faint sm:grid-cols-2">
        <div>Reporter: {r.reporter_name ?? "—"} {r.reporter_email && <>· {r.reporter_email}</>} {r.contact_ok ? "· OK to contact" : "· no contact"}</div>
        <div>Build: {r.app_build ?? "—"} · Viewport: {r.viewport ?? "—"}</div>
        <div className="truncate sm:col-span-2" title={r.user_agent ?? ""}>Browser: {r.user_agent ?? "—"}</div>
        <div className="sm:col-span-2">Id: <code className="select-all">{r.id}</code></div>
      </div>
      <div className="grid gap-3 text-[13px] sm:grid-cols-3">
        <label><span className="mb-1 block text-faint">Status</span>
          <select value={p.status} onChange={(e) => setP({ ...p, status: e.target.value as FeedbackStatus })} className={field}>{STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}</select></label>
        <label><span className="mb-1 block text-faint">Priority</span>
          <select value={p.priority ?? ""} onChange={(e) => setP({ ...p, priority: (e.target.value || null) as Priority | null })} className={field}><option value="">—</option>{["p0", "p1", "p2", "p3"].map((x) => <option key={x} value={x}>{x.toUpperCase()}</option>)}</select></label>
        <label><span className="mb-1 block text-faint">Part of the portal</span>
          <select value={p.component} onChange={(e) => setP({ ...p, component: e.target.value })} className={field}>{[...new Set([...COMPONENTS, r.component])].map((c) => <option key={c}>{c}</option>)}</select></label>
        <label className="sm:col-span-3"><span className="mb-1 block text-faint">Reply to the reporter (they see this)</span>
          <textarea rows={2} value={p.resolution ?? ""} onChange={(e) => setP({ ...p, resolution: e.target.value })} className={field} /></label>
        <label className="sm:col-span-3"><span className="mb-1 block text-faint">Internal note</span>
          <textarea rows={2} value={p.admin_note ?? ""} onChange={(e) => setP({ ...p, admin_note: e.target.value })} className={field} /></label>
        <label><span className="mb-1 block text-faint">Fixed in (build / PR)</span>
          <input value={p.fixed_in ?? ""} onChange={(e) => setP({ ...p, fixed_in: e.target.value })} className={field} /></label>
        <label className="sm:col-span-2"><span className="mb-1 block text-faint">Duplicate of (report id)</span>
          <input value={p.duplicate_of ?? ""} onChange={(e) => setP({ ...p, duplicate_of: e.target.value })} className={field} /></label>
      </div>
      <div className="flex items-center gap-3">
        <Button variant="primary" size="sm" onClick={save} disabled={busy}>{busy && <Loader2 size={13} className="animate-spin" />}Save</Button>
        {err && <span className="text-[12px] text-bad">{err}</span>}
      </div>
      {events.length > 0 && (
        <ol className="space-y-1 border-l border-line pl-3 text-[12px] text-faint">
          {events.map((e) => <li key={e.id}>{when(e.at)} · {e.from_status ? `${statusOf(e.from_status as FeedbackStatus).label} → ` : ""}{statusOf(e.to_status as FeedbackStatus).label}{e.note ? ` · “${e.note}”` : ""}</li>)}
        </ol>
      )}
    </div>
  );
}
