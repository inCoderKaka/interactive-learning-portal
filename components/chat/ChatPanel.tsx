"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, CircleHelp, History, Loader2, MessageSquare, RotateCcw, Sparkles, Square, ThumbsDown, ThumbsUp, Trash2, Users, X } from "lucide-react";
import { useChats, liveChats } from "@/lib/chat/store";
import { ask, firstQuestion, stopAnswer } from "@/lib/chat/run";
import { resolveSelection } from "@/lib/notes/selection";
import { aiReady } from "@/lib/ai";
import { useStore } from "@/lib/store";
import type { AiChat, ChatTurn } from "@/lib/chat/types";
import { Md, cn } from "@/components/ui";
import { unshareChat, useCrowd } from "@/lib/chat/crowd";
import { CommunityList, CrowdLayer, ShareBar, SharedView } from "./Crowd";

type HL = { highlights?: Map<string, unknown> };
const css = () => (globalThis as unknown as { CSS?: HL }).CSS?.highlights;
const HighlightCtor = () => (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight;

/**
 * The Explain / Doubt chat (req4): docked on the right (a bottom sheet on small screens). The passage stays highlighted
 * while the chat is open. Follow-ups continue the same chat. Each answer can be rated with a thumb and a comment.
 * "My chats" lists your chats, this page's first; passages you've chatted about get a dotted underline you can click.
 */
export function ChatPanel() {
  const path = usePathname();
  const init = useChats((s) => s.init);
  const open = useChats((s) => s.open);
  const draft = useChats((s) => s.draft);
  const chats = useChats((s) => s.chats);
  const list = useChats((s) => s.list);
  const setList = (f: boolean | ((b: boolean) => boolean)) => useChats.setState((s) => ({ list: typeof f === "function" ? f(s.list) : f }));
  useEffect(() => init(), [init]);
  const chat = open ? chats[open] : draft;
  const viewing = useCrowd((s) => s.viewing);
  const shared = useCrowd((s) => (s.viewing ? s.list.find((x) => x.id === s.viewing) ?? null : null));
  const community = useCrowd((s) => s.panel);
  const passage = useCrowd((s) => s.passage);
  const visible = !!chat || list || !!shared || community;
  const close = () => { stopAnswer(); useChats.setState({ open: null, draft: null }); setList(false); useCrowd.setState({ viewing: null, panel: false, passage: null }); };
  // one thing at a time: opening your chat closes a community view and vice versa
  useEffect(() => { if (chat || list) useCrowd.setState({ viewing: null, panel: false }); }, [chat?.id, list]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => { if (viewing || community) useChats.setState({ open: null, draft: null, list: false }); }, [viewing, community]);
  // on wide screens the page makes room for the panel, so the passage stays visible beside it
  useEffect(() => {
    document.body.toggleAttribute("data-chat-open", visible);
    const t = setTimeout(() => window.dispatchEvent(new Event("resize")), 60);
    return () => clearTimeout(t);
  }, [visible]);

  return (
    <>
      <ChatMarks path={path} current={chat?.page === path ? chat : null} />
      <CrowdLayer />
      <AnimatePresence>
        {visible && (
          <motion.aside key="chat" data-chat-panel data-select-skip initial={{ x: 40, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 40, opacity: 0 }} transition={{ duration: 0.18 }}
            className="fixed inset-x-0 bottom-0 z-[75] flex h-[72vh] flex-col rounded-t-2xl border border-line bg-panel shadow-2xl lg:inset-x-auto lg:bottom-3 lg:right-3 lg:top-[68px] lg:h-auto lg:w-[430px] lg:rounded-2xl">
            <header className="flex items-center gap-2 border-b border-line px-4 py-3">
              {shared || community ? <><Users size={15} className="text-hld" /><span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">Community{shared ? (shared.mode === "explain" ? " · Explain" : " · Doubt") : ""}</span><span className="block truncate text-[11.5px] text-faint">{shared ? shared.data.title : passage ? "Chats about this passage" : "Shared chats on this page"}</span></span>{shared && <button onClick={() => useCrowd.setState({ viewing: null, panel: true })} className="h-8 rounded-lg px-2 text-[12px] text-mute hover:bg-text/5 hover:text-text">All</button>}</>
                : list || !chat ? <><History size={15} className="text-accent" /><span className="flex-1 text-[14px] font-semibold">My chats</span></>
                : <>{chat.mode === "explain" ? <Sparkles size={15} className="text-accent" /> : <CircleHelp size={15} className="text-accent" />}
                  <span className="min-w-0 flex-1"><span className="block text-[14px] font-semibold">{chat.mode === "explain" ? "Explain" : "Doubt about this"}</span><span className="block truncate text-[11.5px] text-faint">{chat.title}</span></span></>}
              <button onClick={() => setList((l) => !l)} aria-pressed={list} title="My chats" className={cn("grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-text/5 hover:text-text", list && "bg-text/5 text-text")}><History size={15} /></button>
              <button onClick={close} aria-label="Close chat" className="grid h-8 w-8 place-items-center rounded-lg text-mute hover:bg-text/5 hover:text-text"><X size={16} /></button>
            </header>
            {shared ? <SharedView key={shared.id} s={shared} /> : community ? <CommunityList passage={passage} /> : list || !chat ? <ChatList path={path} chats={chats} onPick={() => setList(false)} /> : <ChatView key={chat.id} chat={chat} draft={!open} />}
          </motion.aside>
        )}
      </AnimatePresence>
    </>
  );
}

function ChatList({ path, chats, onPick }: { path: string; chats: Record<string, AiChat>; onPick: () => void }) {
  const router = useRouter();
  const all = liveChats(chats).sort((a, b) => b.updated - a.updated);
  const here = all.filter((c) => c.page === path), rest = all.filter((c) => c.page !== path);
  const row = (c: AiChat) => (
    <li key={c.id} className="group flex items-start gap-2 rounded-xl px-3 py-2 hover:bg-text/[0.03]">
      <button onClick={() => { useChats.getState().setOpen(c.id); onPick(); if (c.page !== path) router.push(c.page); }} className="min-w-0 flex-1 text-left">
        <span className="block truncate text-[13px] text-text">“{c.sel.text.replace(/\s+/g, " ").trim().slice(0, 70)}”</span>
        <span className="block truncate text-[11.5px] text-faint">{c.mode === "explain" ? "Explain" : "Doubt"} · {c.title} · {c.turns.filter((t) => t.role === "user").length} question{c.turns.filter((t) => t.role === "user").length === 1 ? "" : "s"}</span>
      </button>
      <button onClick={() => { if (c.share && !c.share.unshared) void unshareChat(c); useChats.getState().remove(c.id); }} aria-label="Delete chat" className="grid h-7 w-7 shrink-0 place-items-center rounded-lg text-faint opacity-0 hover:text-bad group-hover:opacity-100"><Trash2 size={13} /></button>
    </li>
  );
  return (
    <div className="flex-1 overflow-y-auto p-2">
      {!all.length && <p className="px-3 py-8 text-center text-[13px] text-faint">No chats yet. Select text in a lesson and choose Explain or Doubt about this.</p>}
      {here.length > 0 && <><div className="eyebrow px-3 pb-1 pt-2">On this page</div><ul>{here.map(row)}</ul></>}
      {rest.length > 0 && <><div className="eyebrow px-3 pb-1 pt-3">Everywhere else</div><ul>{rest.map(row)}</ul></>}
    </div>
  );
}

function ChatView({ chat, draft }: { chat: AiChat; draft: boolean }) {
  const settings = useStore((s) => s.settings);
  const [q, setQ] = useState("");
  const [full, setFull] = useState(false);
  const end = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const last = chat.turns.at(-1);
  const streaming = useChats((s) => s.chats[chat.id]?.turns.at(-1)?.role === "assistant" && s.chats[chat.id]?.turns.at(-1)?.ms === undefined && !s.chats[chat.id]?.turns.at(-1)?.error);
  const waiting = last?.role === "user";
  useEffect(() => { end.current?.scrollIntoView({ block: "end" }); }, [chat.turns.length, last?.content.length]);
  useEffect(() => { if (draft) input.current?.focus(); }, [draft]);
  const send = () => {
    const t = q.trim();
    if (!t || streaming || waiting) return;
    setQ("");
    void ask(chat.id, chat.turns.length ? t : firstQuestion(chat.mode, t));
  };
  const long = chat.sel.text.length > 280;
  return (
    <>
      <div className="flex-1 space-y-4 overflow-y-auto px-4 py-4">
        <blockquote className="rounded-xl border-l-2 border-accent/60 bg-text/[0.03] px-3 py-2 text-[13px] leading-relaxed text-mute">
          {long && !full ? chat.sel.text.slice(0, 280).trim() + "…" : chat.sel.text.trim()}
          {long && <button onClick={() => setFull((f) => !f)} className="ml-1 text-[12px] text-faint hover:text-text">{full ? "less" : "more"}</button>}
        </blockquote>
        {chat.turns.map((t, i) => <Turn key={t.id} chat={chat} t={t} first={i === 0} />)}
        {waiting && <div className="flex items-center gap-2 text-[12.5px] text-faint"><Loader2 size={13} className="animate-spin" />Thinking…</div>}
        <div ref={end} />
      </div>
      {!streaming && !waiting && <ShareBar chat={chat} />}
      <div className="border-t border-line p-3">
        {!aiReady(settings) && <p className="mb-2 text-[12px] text-warn">Answers need an AI key. <Link href="/settings#ai" className="underline">Set one up in Settings</Link>.</p>}
        <div className="flex items-end gap-2 rounded-xl border border-line bg-bg px-3 py-2 focus-within:border-accent/60">
          <textarea ref={input} value={q} onChange={(e) => setQ(e.target.value)} rows={Math.min(5, Math.max(1, q.split("\n").length))}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={chat.turns.length ? "Ask a follow-up…" : "What's your doubt about this passage?"} aria-label="Your question"
            className="max-h-32 flex-1 resize-none bg-transparent text-[13.5px] leading-relaxed outline-none placeholder:text-faint" />
          {streaming ? <button onClick={stopAnswer} aria-label="Stop" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-panel2 text-text"><Square size={12} fill="currentColor" /></button>
            : <button onClick={send} disabled={!q.trim() || waiting} aria-label="Send" className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-fill text-onfill disabled:opacity-40"><ArrowUp size={15} /></button>}
        </div>
      </div>
    </>
  );
}

function Turn({ chat, t, first }: { chat: AiChat; t: ChatTurn; first: boolean }) {
  const [commenting, setCommenting] = useState(false);
  const [note, setNote] = useState(t.comment ?? "");
  const me = useStore((s) => s.user?.id);
  const mine = !chat.user || chat.user === me;
  const set = (p: Partial<ChatTurn>) => useChats.getState().upsert({ ...chat, turns: chat.turns.map((x) => (x.id === t.id ? { ...x, ...p } : x)), updated: Date.now() });
  if (t.role === "user") {
    if (first && chat.mode === "explain" && t.content === "Explain this.") return null;
    return <div className="ml-8 rounded-2xl rounded-br-md bg-panel2 px-3.5 py-2 text-[13.5px] leading-relaxed">{t.content.replace(/^My doubt: /, "")}</div>;
  }
  const done = t.ms !== undefined || !!t.error;
  return (
    <div className="space-y-1.5">
      {t.content && <Md className="text-[13.5px] leading-relaxed">{t.content}</Md>}
      {t.error && <p className="flex items-center gap-2 text-[12.5px] text-bad">{t.error}<button onClick={() => { useChats.getState().upsert({ ...chat, turns: chat.turns.filter((x) => x.id !== t.id) }); void ask(chat.id); }} className="inline-flex items-center gap-1 text-mute hover:text-text"><RotateCcw size={11} />Retry</button></p>}
      {done && !t.error && mine && (
        <div className="flex flex-wrap items-center gap-1 text-[11.5px] text-faint">
          <button onClick={() => set({ vote: t.vote === 1 ? undefined : 1 })} aria-pressed={t.vote === 1} aria-label="Helpful" className={cn("grid h-6 w-6 place-items-center rounded-md hover:bg-text/5", t.vote === 1 && "text-ok")}><ThumbsUp size={12} /></button>
          <button onClick={() => set({ vote: t.vote === -1 ? undefined : -1 })} aria-pressed={t.vote === -1} aria-label="Not helpful" className={cn("grid h-6 w-6 place-items-center rounded-md hover:bg-text/5", t.vote === -1 && "text-bad")}><ThumbsDown size={12} /></button>
          <button onClick={() => setCommenting((c) => !c)} className="inline-flex h-6 items-center gap-1 rounded-md px-1.5 hover:bg-text/5 hover:text-text"><MessageSquare size={11} />{t.comment ? "Edit comment" : "Comment"}</button>
          <span className="ml-auto" title={`${t.provider} · ${t.model}${t.inTok ? ` · ~${t.inTok} in / ${t.outTok} out tokens` : ""}${t.usd ? ` · ~$${t.usd.toFixed(4)}` : ""}`}>{t.model}{t.ms ? ` · ${(t.ms / 1000).toFixed(1)}s` : ""}</span>
        </div>
      )}
      {t.comment && !commenting && <p className="text-[12px] italic text-mute">Your comment: {t.comment}</p>}
      {commenting && (
        <div className="flex gap-2">
          <input autoFocus value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter") { set({ comment: note.trim() || undefined }); setCommenting(false); } }} placeholder="What was good or wrong about this answer?" className="h-8 flex-1 rounded-lg border border-line bg-bg px-2.5 text-[12.5px] outline-none focus:border-accent/60" />
          <button onClick={() => { set({ comment: note.trim() || undefined }); setCommenting(false); }} className="h-8 rounded-lg bg-fill px-3 text-[12px] font-semibold text-onfill">Save</button>
        </div>
      )}
    </div>
  );
}

/**
 * Passages on this page that you've chatted about get a faint dotted underline; clicking one reopens its chat. The
 * open chat's passage is highlighted while the panel is open.
 */
function ChatMarks({ path, current }: { path: string; current: AiChat | null }) {
  const chats = useChats((s) => s.chats);
  const mine = useMemo(() => liveChats(chats).filter((c) => c.page === path && c.turns.length), [chats, path]);
  const ranges = useRef<{ id: string; range: Range }[]>([]);
  useEffect(() => {
    const H = HighlightCtor(), reg = css();
    if (!H || !reg) return;
    const paint = () => {
      const main = document.querySelector("main");
      if (!main) return;
      ranges.current = mine.flatMap((c) => { const r = resolveSelection(c.sel, main); return r ? [{ id: c.id, range: r.range }] : []; });
      reg.set("my-chat", new H(...ranges.current.map((r) => r.range)));
      const cur = current ? (ranges.current.find((r) => r.id === current.id)?.range ?? resolveSelection(current.sel, main)?.range) : null;
      if (cur) reg.set("chat-sel", new H(cur)); else reg.delete("chat-sel");
    };
    const t = setTimeout(paint, 900);
    return () => { clearTimeout(t); reg.delete("chat-sel"); reg.delete("my-chat"); };
  }, [mine, current]);
  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (!ranges.current.length || !window.getSelection()?.isCollapsed) return;
      const doc = document as Document & { caretRangeFromPoint?: (x: number, y: number) => Range | null; caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null };
      const p = doc.caretPositionFromPoint?.(e.clientX, e.clientY);
      const node = p?.offsetNode ?? doc.caretRangeFromPoint?.(e.clientX, e.clientY)?.startContainer, off = p?.offset ?? doc.caretRangeFromPoint?.(e.clientX, e.clientY)?.startOffset ?? 0;
      if (!node || (e.target as Element)?.closest?.("a, button, input, textarea")) return;
      const hit = ranges.current.find((r) => { try { return r.range.isPointInRange(node, off); } catch { return false; } });
      if (hit) useChats.getState().setOpen(hit.id);
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);
  return <style>{"@media (min-width:1280px){body[data-chat-open] main{padding-right:450px}}::highlight(chat-sel){background-color:color-mix(in srgb, var(--color-accent) 22%, transparent)}::highlight(my-chat){text-decoration:underline dotted color-mix(in srgb, var(--color-accent) 55%, transparent);text-underline-offset:3px}"}</style>;
}
