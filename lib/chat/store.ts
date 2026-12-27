"use client";
// Explain / Doubt chats: kept in this browser (works signed out) and mirrored to Supabase `ai_chats` when signed in.
// Newest `updated` wins on merge; deletions are tombstones. Signing out clears this device's copy.
import { newerRows, sharedKey } from "@/lib/tabs";
import { create } from "zustand";
import { supabase } from "@/lib/supabase";
import { useStore } from "@/lib/store";
import { saveCloud } from "@/lib/cloud-retry";
import type { AiChat } from "./types";

const KEY = "ascent:chats:v1";
const MAX_LOCAL = 400;

interface ChatState {
  chats: Record<string, AiChat>;
  open: string | null; // chat shown in the panel
  draft: AiChat | null; // a new chat not yet asked
  list: boolean; // the panel shows My chats
  cloudMissing: boolean;
  init: () => void;
  upsert: (c: AiChat) => void;
  remove: (id: string) => void;
  setOpen: (id: string | null) => void;
  setDraft: (c: AiChat | null) => void;
}

let file: ReturnType<typeof sharedKey> | undefined;
function persist(chats: Record<string, AiChat>) {
  try {
    const list = Object.values(chats).sort((a, b) => b.updated - a.updated).slice(0, MAX_LOCAL);
    if (file) file.save(JSON.stringify(list)); else localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* quota or private mode */ }
}

const queue = new Map<string, AiChat>();
let timer: ReturnType<typeof setTimeout> | undefined;
function schedulePush(cs: AiChat[]) {
  for (const c of cs) queue.set(c.id, c);
  clearTimeout(timer);
  timer = setTimeout(() => saveCloud("chats", flush), 800);
}
async function flush() {
  const sb = supabase(), u = useStore.getState().user?.id;
  if (!sb || !u || useChats.getState().cloudMissing) return;
  const batch = [...queue.values()];
  const rows = batch.map((c) => ({ user_id: u, id: c.id, data: { ...c, user: u }, updated_at: new Date(c.updated).toISOString() }));
  queue.clear();
  if (!rows.length) return;
  const { error } = await sb.from("ai_chats").upsert(rows);
  if (error) {
    if (/ai_chats|relation|schema cache/i.test(error.message)) useChats.setState({ cloudMissing: true });
    else { for (const c of batch) if (!queue.has(c.id)) queue.set(c.id, c); return { error }; }
  }
}
async function sync() {
  const sb = supabase(), u = useStore.getState().user?.id;
  if (!sb || !u) return;
  const { data, error } = await sb.from("ai_chats").select("id, data").eq("user_id", u);
  if (error) { if (/ai_chats|relation|schema cache/i.test(error.message)) useChats.setState({ cloudMissing: true }); return; }
  const local = { ...useChats.getState().chats };
  const remote = new Map((data ?? []).map((r) => [r.id as string, r.data as AiChat]));
  for (const [id, r] of remote) if (!local[id] || r.updated > local[id].updated) local[id] = r;
  const toPush = Object.values(local).filter((c) => !remote.has(c.id) || remote.get(c.id)!.updated < c.updated);
  useChats.setState({ chats: local });
  persist(local);
  if (toPush.length) schedulePush(toPush);
}

let started = false;
export const useChats = create<ChatState>()((set, get) => ({
  chats: {},
  open: null,
  draft: null,
  list: false,
  cloudMissing: false,
  init() {
    if (started || typeof window === "undefined") return;
    started = true;
    try { const list = JSON.parse(localStorage.getItem(KEY) || "[]") as AiChat[]; set({ chats: Object.fromEntries(list.map((c) => [c.id, c])) }); } catch { /* corrupt: start empty */ }
    file = sharedKey(KEY, (raw) => {
      try { const list = JSON.parse(raw || "[]") as AiChat[], have = get().chats; const more = newerRows(raw ? have : {}, list); if (more || !raw) set({ chats: more ?? {} }); } catch { /* unreadable: keep ours */ }
    });
    let prev = useStore.getState().user?.id;
    if (prev) setTimeout(sync, 0);
    useStore.subscribe((s) => {
      const cur = s.user?.id;
      if (cur === prev) return;
      if (cur) setTimeout(sync, 0);
      else if (prev) { queue.clear(); set({ chats: {}, open: null, draft: null }); try { localStorage.removeItem(KEY); } catch {} }
      prev = cur;
    });
  },
  upsert(c) {
    set((s) => { const chats = { ...s.chats, [c.id]: c }; persist(chats); return { chats }; });
    schedulePush([c]);
  },
  remove(id) {
    const c = get().chats[id];
    if (c) get().upsert({ ...c, deleted: Date.now(), updated: Date.now() });
    if (get().open === id) set({ open: null });
  },
  setOpen(id) { set({ open: id, draft: null, list: false }); },
  setDraft(c) { set({ draft: c, open: null, list: false }); },
}));

export const liveChats = (cs: Record<string, AiChat>) => Object.values(cs).filter((c) => !c.deleted);
