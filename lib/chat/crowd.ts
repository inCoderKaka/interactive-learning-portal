"use client";
// Crowdsourced chats (req4). Sharing copies the chat as it stands into `shared_chats`; the copy stays frozen until the
// owner presses Share again. Signed-in readers see a page's shared chats, vote on answers, comment, report, and can
// ask follow-ups: a follow-up forks the shared chat into the reader's own private chat (never shared) that keeps a
// reference to the original.
import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { uid } from "@/lib/notes/types";
import { promptFor } from "./prompts";
import { ask } from "./run";
import { useChats } from "./store";
import type { AiChat } from "./types";

export interface SharedChat {
  id: string;
  owner: string;
  page_route: string;
  mode: AiChat["mode"];
  selected_text: string;
  sel: AiChat["sel"];
  data: AiChat;
  turns: number;
  display_name: string | null;
  anonymous: boolean;
  shared_at: string;
  updated_at: string;
  hidden?: boolean;
  score: number;
  ups: number;
  downs: number;
  comments: number;
  reports: number;
}
export interface SharedComment { id: string; chat_id: string; user_id: string; body: string; display_name: string | null; anonymous: boolean; created_at: string }

interface CrowdState {
  page: string | null;
  list: SharedChat[];
  loading: boolean;
  viewing: string | null; // shared chat open in the panel
  myVotes: Record<string, 1 | -1>; // `${chat}:${turn}` → vote
  admin: boolean;
  panel: boolean; // the Community list is open
  passage: string | null; // the list shows one passage's chats
}
export const useCrowd = create<CrowdState>()(() => ({ page: null, list: [], loading: false, viewing: null, myVotes: {}, admin: false, panel: false, passage: null }));

const me = () => useStore.getState().user?.id;
const nameOf = () => useStore.getState().settings.name?.trim() || "A learner";

/** Load a page's shared chats (best first) and the reader's own votes on them. */
export async function loadShared(page: string) {
  const sb = supabase();
  if (!sb || !me()) { useCrowd.setState({ page, list: [] }); return; }
  useCrowd.setState({ page, loading: true });
  const { data, error } = await sb.from("shared_chats").select("*").eq("page_route", page).is("unshared_at", null).eq("hidden", false).limit(300);
  if (error || !data) { useCrowd.setState({ loading: false, list: [] }); return; }
  const ids = data.map((r) => r.id as string);
  const [stats, votes, admin] = await Promise.all([
    ids.length ? sb.from("shared_chat_stats").select("*").in("chat_id", ids) : Promise.resolve({ data: [] }),
    ids.length ? sb.from("shared_chat_votes").select("chat_id, turn_id, value").eq("user_id", me()!).in("chat_id", ids) : Promise.resolve({ data: [] }),
    sb.rpc("is_admin"),
  ]);
  const st = new Map(((stats.data ?? []) as { chat_id: string }[]).map((s) => [s.chat_id, s]));
  const list = data.map((r) => ({ ...(r as object), score: 0, ups: 0, downs: 0, comments: 0, reports: 0, ...(st.get(r.id as string) ?? {}) }) as SharedChat)
    .sort((a, b) => b.score - a.score || b.ups - a.ups || +new Date(b.updated_at) - +new Date(a.updated_at));
  const myVotes = Object.fromEntries(((votes.data ?? []) as { chat_id: string; turn_id: string; value: 1 | -1 }[]).map((v) => [`${v.chat_id}:${v.turn_id}`, v.value]));
  if (useCrowd.getState().page === page) useCrowd.setState({ list, myVotes, loading: false, admin: !!admin.data });
}

/** Share the chat as it stands now (or update the shared copy). */
export async function shareChat(c: AiChat, anonymous: boolean): Promise<string | null> {
  const sb = supabase(), u = me();
  if (!sb || !u) return "Sign in to share chats.";
  const turns = c.turns.filter((t) => !t.error && (t.role === "user" || t.content));
  const frozen: AiChat = { ...c, turns, share: undefined };
  const name = anonymous ? null : nameOf();
  const now = new Date().toISOString();
  const row = { id: c.id, owner: u, page_route: c.page, area: c.area, chapter: c.chapter, article: c.article, mode: c.mode, selected_text: c.sel.text, sel: c.sel, data: frozen, turns: turns.length, display_name: name, anonymous, updated_at: now, unshared_at: null };
  const { error } = await sb.from("shared_chats").upsert(row);
  if (error) return error.message;
  const t = Date.now();
  useChats.getState().upsert({ ...c, share: { at: c.share?.at && !c.share.unshared ? c.share.at : t, updated: t, turns: turns.length, anonymous, ...(name ? { name } : {}) }, updated: t });
  void loadShared(c.page);
  return null;
}

/** Stop sharing: the chat disappears for others; their own follow-up chats stay with them. */
export async function unshareChat(c: AiChat): Promise<string | null> {
  const sb = supabase();
  if (!sb || !me()) return "Sign in first.";
  const { error } = await sb.from("shared_chats").update({ unshared_at: new Date().toISOString() }).eq("id", c.id);
  if (error) return error.message;
  if (c.share) useChats.getState().upsert({ ...c, share: { ...c.share, unshared: Date.now() }, updated: Date.now() });
  void loadShared(c.page);
  return null;
}

export async function vote(chatId: string, turnId: string, value: 1 | -1 | 0) {
  const sb = supabase(), u = me();
  if (!sb || !u) return;
  const key = `${chatId}:${turnId}`;
  useCrowd.setState((s) => { const v = { ...s.myVotes }; if (value) v[key] = value; else delete v[key]; return { myVotes: v }; });
  if (value) await sb.from("shared_chat_votes").upsert({ chat_id: chatId, user_id: u, turn_id: turnId, value });
  else await sb.from("shared_chat_votes").delete().match({ chat_id: chatId, user_id: u, turn_id: turnId });
}

export async function listComments(chatId: string): Promise<SharedComment[]> {
  const sb = supabase();
  if (!sb) return [];
  const { data } = await sb.from("shared_chat_comments").select("id, chat_id, user_id, body, display_name, anonymous, created_at").eq("chat_id", chatId).order("created_at");
  return (data ?? []) as SharedComment[];
}
export async function addComment(chatId: string, body: string, anonymous: boolean) {
  const sb = supabase(), u = me();
  if (!sb || !u) return "Sign in to comment.";
  const { error } = await sb.from("shared_chat_comments").insert({ chat_id: chatId, user_id: u, body, anonymous, display_name: anonymous ? null : nameOf() });
  return error?.message ?? null;
}
export async function deleteComment(id: string) {
  const sb = supabase();
  if (sb) await sb.from("shared_chat_comments").delete().eq("id", id);
}
export async function report(chatId: string, reason: string) {
  const sb = supabase(), u = me();
  if (!sb || !u) return "Sign in to report.";
  const { error } = await sb.from("shared_chat_reports").upsert({ chat_id: chatId, user_id: u, reason });
  return error?.message ?? null;
}
export async function hideShared(chatId: string, hide: boolean, reason?: string) {
  const sb = supabase();
  if (!sb) return "Not connected.";
  const { error } = await sb.rpc("hide_shared_chat", { chat: chatId, hide, reason: reason ?? null });
  if (!error) { const p = useCrowd.getState().page; if (p) void loadShared(p); }
  return error?.message ?? null;
}

/**
 * Ask a follow-up on someone else's shared chat: the whole shared chat becomes the start of a new private chat of
 * yours (on your own AI key), linked to the original. These chats are never shared.
 */
export function forkAndAsk(s: SharedChat, question: string) {
  const { settings } = useStore.getState();
  const p = promptFor(settings, s.mode);
  const now = Date.now();
  const turns = s.data.turns.map((t) => ({ ...t, vote: undefined, comment: undefined }));
  const c: AiChat = { ...s.data, id: uid(), user: me(), system: p.text, systemVersion: p.version, lang: settings.lang, turns, share: undefined, origin: { id: s.id, owner: s.owner, turns: turns.length }, created: now, updated: now, deleted: undefined };
  useChats.getState().upsert(c);
  useChats.getState().setOpen(c.id);
  useCrowd.setState({ viewing: null });
  void ask(c.id, question);
}
