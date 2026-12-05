"use client";
// Ask a question in an Explain / Doubt chat and stream the answer into the store, recording model, timing, tokens and
// cost on the answer turn.
import { useStore } from "@/lib/store";
import { aiReady } from "@/lib/ai";
import { resolved, streamTask } from "@/lib/interview/tasks";
import { llmCostUsd, tokensOf } from "@/lib/interview/core/usage";
import { uid } from "@/lib/notes/types";
import type { Msg } from "@/lib/interview/providers/llm";
import { useChats } from "./store";
import type { AiChat, ChatTurn } from "./types";

/** The model messages for a chat: lesson context and the passage go with the first question. */
export function messagesOf(c: AiChat, upTo = c.turns.length): Msg[] {
  const turns = c.turns.slice(0, upTo).filter((t) => !t.error);
  return turns.map((t, i) => {
    if (i > 0 || t.role !== "user") return { role: t.role, content: t.content };
    return { role: "user", content: `Lesson context:\n${c.context}\n\nSelected passage:\n"""\n${c.sel.text.trim()}\n"""\n\n${t.content}` };
  });
}

export const firstQuestion = (mode: AiChat["mode"], q?: string) => (mode === "explain" ? (q?.trim() || "Explain this.") : `My doubt: ${q?.trim()}`);

let ctrl: AbortController | null = null;
export const stopAnswer = () => ctrl?.abort();

/** Add the learner's question (unless it is already the last turn) and stream the reply. */
export async function ask(chatId: string, question?: string) {
  const s = useStore.getState().settings;
  const get = () => useChats.getState().chats[chatId] ?? (useChats.getState().draft?.id === chatId ? useChats.getState().draft! : undefined);
  let c = get();
  if (!c) return;
  const me = useStore.getState().user?.id;
  if (question !== undefined) {
    const q: ChatTurn = { id: uid(), role: "user", content: question, at: Date.now(), ...(me ? { by: me } : {}) };
    c = { ...c, turns: [...c.turns, q], updated: Date.now() };
    useChats.getState().upsert(c);
    if (useChats.getState().draft?.id === chatId) useChats.setState({ draft: null, open: chatId });
  }
  const r = resolved(s, "selection.chat");
  const answer: ChatTurn = { id: uid(), role: "assistant", content: "", at: Date.now(), provider: r.provider, model: r.model };
  const msgs = messagesOf(c);
  const base = c;
  const put = (a: ChatTurn) => useChats.getState().upsert({ ...base, turns: [...base.turns, a], updated: Date.now() });
  if (!aiReady(s)) { put({ ...answer, error: "Set up an AI provider in Settings to get answers." }); return; }
  ctrl?.abort();
  ctrl = new AbortController();
  const t0 = performance.now();
  let out = "", last = 0;
  try {
    for await (const chunk of streamTask(s, "selection.chat", c.system, msgs, ctrl.signal)) {
      out += chunk;
      if (performance.now() - last > 120) { last = performance.now(); useChats.setState((st) => ({ chats: { ...st.chats, [chatId]: { ...base, turns: [...base.turns, { ...answer, content: out }] } } })); }
    }
  } catch (e) {
    if (!ctrl.signal.aborted) { put({ ...answer, content: out, error: e instanceof Error ? e.message : String(e) }); return; }
  }
  const inChars = c.system.length + msgs.reduce((n, m) => n + m.content.length, 0);
  const inTok = tokensOf(inChars), outTok = tokensOf(out.length);
  put({ ...answer, content: out || "(no answer)", ms: Math.round(performance.now() - t0), inTok, outTok, usd: llmCostUsd(r.provider, r.model, inTok, outTok) });
}
