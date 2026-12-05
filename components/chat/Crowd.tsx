"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { ArrowUp, EyeOff, Flag, Loader2, Share2, ThumbsDown, ThumbsUp, Trash2, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { addComment, deleteComment, forkAndAsk, hideShared, listComments, loadShared, report, shareChat, unshareChat, useCrowd, vote, type SharedChat, type SharedComment } from "@/lib/chat/crowd";
import { SEL_BLOCK, resolveSelection } from "@/lib/notes/selection";
import type { AiChat } from "@/lib/chat/types";
import { Md, cn } from "@/components/ui";
import { ago } from "@/components/notes/NoteCard";

type HL = { highlights?: Map<string, unknown> };
const reg = () => (globalThis as unknown as { CSS?: HL }).CSS?.highlights;
const HCtor = () => (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;
const passageKey = (s: AiChat["sel"]) => `${s.block.h}:${s.start}:${s.end}:${s.text.length}`;

export function useCrowdPrefs() {
  const chat = useStore((s) => s.settings.chat);
  const signedIn = useStore((s) => !!s.user);
  return { show: signedIn && (chat?.crowd ?? "show") === "show", view: chat?.crowdView ?? "inline", anonymous: !!chat?.anonymous, signedIn };
}

// ---------- sharing your own chat ----------

/** Under your own chat: share it as it stands, update the shared copy, or stop sharing. */
export function ShareBar({ chat }: { chat: AiChat }) {
  const { signedIn, anonymous: anonDefault } = useCrowdPrefs();
  const [anon, setAnon] = useState(chat.share?.anonymous ?? anonDefault);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");
  const answered = chat.turns.filter((t) => t.role === "assistant" && t.content && !t.error).length;
  if (chat.origin || !answered) return null;
  if (!signedIn) return <p className="px-4 pb-2 text-[11.5px] text-faint">Sign in to share this chat with other learners.</p>;
  const shared = chat.share && !chat.share.unshared;
  const goodTurns = chat.turns.filter((t) => !t.error && (t.role === "user" || t.content)).length;
  const stale = shared && goodTurns > chat.share!.turns;
  const run = async (f: () => Promise<string | null>) => { setBusy(true); setErr(""); const e = await f(); setBusy(false); if (e) setErr(e); };
  return (
    <div className="flex flex-wrap items-center gap-2 border-t border-line px-4 py-2 text-[12px]">
      <Share2 size={13} className={shared ? "text-ok" : "text-faint"} />
      {shared ? (
        <>
          <span className="text-mute">Shared{chat.share!.anonymous ? " anonymously" : ""}{stale ? ": new answers aren't in the shared copy" : ""}</span>
          <span className="ml-auto flex gap-1">
            {stale && <button disabled={busy} onClick={() => run(() => shareChat(chat, chat.share!.anonymous))} className="h-7 rounded-lg bg-accent px-2.5 font-semibold text-ink">Update shared copy</button>}
            <button disabled={busy} onClick={() => run(() => unshareChat(chat))} className="h-7 rounded-lg px-2.5 text-mute hover:bg-white/5 hover:text-text">Stop sharing</button>
          </span>
        </>
      ) : (
        <>
          <span className="text-mute">Share this chat as it is now?</span>
          <label className="inline-flex items-center gap-1 text-faint"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="accent-[var(--color-accent)]" />anonymous</label>
          <button disabled={busy} onClick={() => run(() => shareChat(chat, anon))} className="ml-auto h-7 rounded-lg border border-line px-2.5 text-text hover:border-accent/50">{busy ? <Loader2 size={12} className="animate-spin" /> : "Share"}</button>
        </>
      )}
      {err && <span className="w-full text-bad">{err}</span>}
    </div>
  );
}

// ---------- reading someone's shared chat ----------

export function SharedView({ s }: { s: SharedChat }) {
  const meId = useStore((st) => st.user?.id);
  const myVotes = useCrowd((st) => st.myVotes);
  const admin = useCrowd((st) => st.admin);
  const { anonymous } = useCrowdPrefs();
  const [comments, setComments] = useState<SharedComment[] | null>(null);
  const [c, setC] = useState("");
  const [anon, setAnon] = useState(anonymous);
  const [q, setQ] = useState("");
  const [reporting, setReporting] = useState(false);
  const [reason, setReason] = useState("");
  const [msg, setMsg] = useState("");
  const mine = s.owner === meId;
  useEffect(() => { void listComments(s.id).then(setComments); }, [s.id]);
  const reloadComments = () => listComments(s.id).then(setComments);
  return (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <div className="flex items-center gap-2 text-[11.5px] text-faint">
          <Users size={12} />{s.anonymous ? "Anonymous" : s.display_name ?? "A learner"}{mine && " (you)"} · shared {ago(+new Date(s.shared_at))}{s.updated_at !== s.shared_at && ` · updated ${ago(+new Date(s.updated_at))}`}
          <span className="ml-auto num">▲{s.ups} ▼{s.downs}</span>
        </div>
        <blockquote className="rounded-xl border-l-2 border-hld/60 bg-white/[0.02] px-3 py-2 text-[13px] leading-relaxed text-mute">{s.selected_text.trim().slice(0, 600)}</blockquote>
        {s.data.turns.map((t, i) => t.role === "user" ? (
          i === 0 && s.mode === "explain" && t.content === "Explain this." ? null : <div key={t.id} className="ml-8 rounded-2xl rounded-br-md bg-panel2 px-3.5 py-2 text-[13.5px] leading-relaxed">{t.content.replace(/^My doubt: /, "")}</div>
        ) : (
          <div key={t.id} className="space-y-1.5">
            <Md className="text-[13.5px] leading-relaxed">{t.content}</Md>
            <div className="flex items-center gap-1 text-[11.5px] text-faint">
              {!mine && (["up", "down"] as const).map((d) => {
                const v = d === "up" ? 1 : -1, on = myVotes[`${s.id}:${t.id}`] === v;
                return <button key={d} onClick={() => void vote(s.id, t.id, on ? 0 : v)} aria-pressed={on} aria-label={d === "up" ? "Helpful" : "Not helpful"} className={cn("grid h-6 w-6 place-items-center rounded-md hover:bg-white/5", on && (v === 1 ? "text-ok" : "text-bad"))}>{d === "up" ? <ThumbsUp size={12} /> : <ThumbsDown size={12} />}</button>;
              })}
              {t.vote && <span>{t.vote === 1 ? "The asker found this helpful" : "The asker found this unhelpful"}{t.comment ? `: “${t.comment}”` : ""}</span>}
              <span className="ml-auto">{t.model}</span>
            </div>
          </div>
        ))}
        <section className="space-y-2 border-t border-line pt-3">
          <div className="eyebrow">Comments{comments?.length ? ` · ${comments.length}` : ""}</div>
          {comments === null ? <Loader2 size={13} className="animate-spin text-faint" /> : comments.map((m) => (
            <div key={m.id} className="group text-[12.5px] leading-relaxed">
              <span className="font-medium text-mute">{m.anonymous ? "Anonymous" : m.display_name ?? "A learner"}</span> <span className="text-faint">· {ago(+new Date(m.created_at))}</span>
              {(m.user_id === meId || admin) && <button onClick={() => void deleteComment(m.id).then(reloadComments)} aria-label="Delete comment" className="ml-1 align-middle text-faint opacity-0 hover:text-bad group-hover:opacity-100"><Trash2 size={11} /></button>}
              <p className="text-text">{m.body}</p>
            </div>
          ))}
          <div className="flex gap-2">
            <input value={c} onChange={(e) => setC(e.target.value)} onKeyDown={async (e) => { if (e.key === "Enter" && c.trim()) { const err = await addComment(s.id, c.trim(), anon); if (!err) { setC(""); void reloadComments(); } else setMsg(err); } }} placeholder="Add a public comment…" className="h-8 flex-1 rounded-lg border border-line bg-bg px-2.5 text-[12.5px] outline-none focus:border-accent/60" />
            <label className="inline-flex items-center gap-1 text-[11.5px] text-faint"><input type="checkbox" checked={anon} onChange={(e) => setAnon(e.target.checked)} className="accent-[var(--color-accent)]" />anon</label>
          </div>
        </section>
        <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
          {!mine && !reporting && <button onClick={() => setReporting(true)} className="inline-flex items-center gap-1 text-faint hover:text-warn"><Flag size={11} />Report</button>}
          {reporting && <span className="flex w-full gap-2"><input autoFocus value={reason} onChange={(e) => setReason(e.target.value)} placeholder="What's wrong with it?" className="h-7 flex-1 rounded-lg border border-line bg-bg px-2 outline-none" /><button onClick={async () => { const e = await report(s.id, reason.trim() || "No reason given"); setReporting(false); setMsg(e ?? "Reported. Thanks: an admin will look at it."); }} className="h-7 rounded-lg bg-warn/80 px-2.5 font-semibold text-ink">Send</button></span>}
          {admin && <button onClick={async () => setMsg((await hideShared(s.id, true, "Hidden by an admin")) ?? "Hidden for everyone.")} className="inline-flex items-center gap-1 text-faint hover:text-bad"><EyeOff size={11} />Hide (admin){s.reports ? ` · ${s.reports} report${s.reports === 1 ? "" : "s"}` : ""}</button>}
          {msg && <span className="text-mute">{msg}</span>}
        </div>
      </div>
      <div className="border-t border-line p-3">
        <div className="flex items-end gap-2 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-accent/60">
          <textarea value={q} onChange={(e) => setQ(e.target.value)} rows={1} onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey && q.trim()) { e.preventDefault(); forkAndAsk(s, q.trim()); } }} placeholder="Ask a follow-up…" aria-label="Follow-up question"
            className="max-h-32 flex-1 resize-none bg-transparent text-[13.5px] outline-none placeholder:text-faint" />
          <button onClick={() => q.trim() && forkAndAsk(s, q.trim())} disabled={!q.trim()} aria-label="Send" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-accent text-ink disabled:opacity-40"><ArrowUp size={15} /></button>
        </div>
        <p className="mt-1.5 text-[11px] text-faint">Your follow-up uses your AI key and goes into your own chats with this one as its start. It isn&apos;t shared.</p>
      </div>
    </>
  );
}

/** The Community list: this page's shared chats (or one passage's), best first. */
export function CommunityList({ passage }: { passage: string | null }) {
  const list = useCrowd((s) => s.list);
  const loading = useCrowd((s) => s.loading);
  const meId = useStore((s) => s.user?.id);
  const shown = passage ? list.filter((s) => passageKey(s.sel) === passage) : list;
  const open = (s: SharedChat) => {
    useCrowd.setState({ viewing: s.id, panel: false });
    const main = document.querySelector("main");
    const r = main && resolveSelection(s.sel, main);
    r?.range.startContainer.parentElement?.scrollIntoView({ block: "center", behavior: "smooth" });
  };
  return (
    <div className="flex-1 overflow-y-auto p-2">
      {loading && <Loader2 size={14} className="m-4 animate-spin text-faint" />}
      {!loading && !shown.length && <p className="px-3 py-8 text-center text-[13px] text-faint">No shared chats on this page yet. Ask about a passage and share the chat to start one.</p>}
      <ul>
        {shown.map((s) => (
          <li key={s.id}>
            <button onClick={() => open(s)} className="w-full rounded-xl px-3 py-2 text-left hover:bg-white/[0.03]">
              <span className="block truncate text-[13px] text-text">“{s.selected_text.replace(/\s+/g, " ").trim().slice(0, 80)}”</span>
              <span className="block truncate text-[11.5px] text-faint">{s.mode === "explain" ? "Explain" : "Doubt"} · {s.anonymous ? "Anonymous" : s.display_name}{s.owner === meId ? " (you)" : ""} · ▲{s.ups} ▼{s.downs}{s.comments ? ` · ${s.comments} comment${s.comments === 1 ? "" : "s"}` : ""}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}

// ---------- on the page ----------

/**
 * Loads the page's shared chats and shows them as the learner chose: inline (a faint dotted underline on each passage
 * with a small count in the margin; nothing else until clicked) or separate (a Community button that lists them).
 * Hidden entirely when the learner turns community chats off or is signed out.
 */
export function CrowdLayer() {
  const path = usePathname();
  const { show, view } = useCrowdPrefs();
  const list = useCrowd((s) => s.list);
  const viewing = useCrowd((s) => s.viewing);
  const meId = useStore((s) => s.user?.id);
  const [marks, setMarks] = useState<{ key: string; n: number; top: number; left: number }[]>([]);
  const ranges = useRef<{ key: string; range: Range }[]>([]);
  const on = /^\/(learn|problem|design)\/./.test(path);

  useEffect(() => { useCrowd.setState({ viewing: null, panel: false, list: [], page: null }); if (on && show) void loadShared(path); }, [path, on, show]);

  const groups = useMemo(() => {
    const m = new Map<string, SharedChat[]>();
    for (const s of list) if (s.owner !== meId) m.set(passageKey(s.sel), [...(m.get(passageKey(s.sel)) ?? []), s]);
    return m;
  }, [list, meId]);

  useEffect(() => {
    const H = HCtor(), r = reg();
    if (!H || !r) return;
    const paint = () => {
      const main = document.querySelector("main");
      if (!main) return;
      const cur = viewing ? list.find((s) => s.id === viewing) : null;
      const curR = cur ? resolveSelection(cur.sel, main)?.range : null;
      if (curR) r.set("crowd-sel", new H(curR)); else r.delete("crowd-sel");
      if (!show || view !== "inline") { r.delete("crowd"); ranges.current = []; setMarks([]); return; }
      ranges.current = [...groups].flatMap(([key, ss]) => { const hit = resolveSelection(ss[0].sel, main); return hit ? [{ key, range: hit.range }] : []; });
      r.set("crowd", new H(...ranges.current.map((x) => x.range)));
      // a badge sits in the margin left of the passage's paragraph; badges on the same line stack leftwards
      const seen = new Map<number, number>();
      setMarks(ranges.current.map(({ key, range }) => {
        const b = range.getClientRects()[0] ?? range.getBoundingClientRect();
        const host = range.startContainer.parentElement?.closest(SEL_BLOCK) ?? range.startContainer.parentElement;
        const left = (host?.getBoundingClientRect().left ?? b.left) + window.scrollX - 8;
        const top = Math.round(b.top + window.scrollY), k = seen.get(top) ?? 0;
        seen.set(top, k + 1);
        return { key, n: groups.get(key)!.length, top: top + 1, left: left - k * 24 };
      }));
    };
    const t = setTimeout(paint, 900);
    window.addEventListener("resize", paint);
    return () => { clearTimeout(t); window.removeEventListener("resize", paint); r.delete("crowd"); r.delete("crowd-sel"); };
  }, [groups, show, view, viewing, list]);

  const openPassage = useCallback((key: string) => {
    const g = groups.get(key) ?? [];
    if (g.length === 1) useCrowd.setState({ viewing: g[0].id, panel: false });
    else useCrowd.setState({ panel: true, viewing: null, passage: key });
  }, [groups]);

  // clicking an underlined passage opens its chat (or the list, when several people asked about it)
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ranges.current.length || !window.getSelection()?.isCollapsed || (e.target as Element)?.closest?.("a, button, input, textarea")) return;
      const doc = document as Document & { caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null; caretRangeFromPoint?: (x: number, y: number) => Range | null };
      const p = doc.caretPositionFromPoint?.(e.clientX, e.clientY), cr = p ? null : doc.caretRangeFromPoint?.(e.clientX, e.clientY);
      const node = p?.offsetNode ?? cr?.startContainer, off = p?.offset ?? cr?.startOffset ?? 0;
      if (!node) return;
      const hit = ranges.current.find((x) => { try { return x.range.isPointInRange(node, off); } catch { return false; } });
      if (hit) openPassage(hit.key);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, [openPassage]);


  if (!on || !show) return null;
  return (
    <>
      <style>{"::highlight(crowd){text-decoration:underline dotted rgb(122 167 255 / .6);text-underline-offset:3px}::highlight(crowd-sel){background-color:rgb(122 167 255 / .2)}"}</style>
      {view === "inline" && typeof document !== "undefined" && createPortal(
        <div data-select-skip>
          {marks.map((m) => (
            <button key={m.key} onClick={() => openPassage(m.key)} title={`${m.n} shared chat${m.n === 1 ? "" : "s"} about this passage`}
              className="absolute z-20 grid h-5 min-w-5 -translate-x-full place-items-center rounded-full border border-hld/40 bg-panel px-1 text-[10.5px] font-semibold text-hld hover:bg-hld hover:text-ink" style={{ top: m.top, left: m.left }}>{m.n}</button>
          ))}
        </div>, document.body)}
      {view === "separate" && list.length > 0 && (
        <button onClick={() => useCrowd.setState({ panel: true, viewing: null, passage: null })} className="fixed bottom-24 right-4 z-[60] inline-flex h-9 items-center gap-1.5 rounded-full border border-hld/40 bg-panel px-3 text-[12.5px] font-medium text-hld shadow-xl hover:bg-hld hover:text-ink lg:bottom-6 lg:right-20">
          <Users size={14} />Community · {list.length}
        </button>
      )}
    </>
  );
}
