"use client";
// Start an Explain or Doubt chat from a text selection (req4).
import { useStore } from "@/lib/store";
import { hash } from "@/lib/drills";
import { uid } from "@/lib/notes/types";
import type { SelectionRef } from "@/lib/notes/selection";
import { buildContext } from "./context";
import { promptFor, type ChatMode } from "./prompts";
import { ask, firstQuestion } from "./run";
import { useChats } from "./store";
import type { AiChat } from "./types";

export function startChat(mode: ChatMode, text: string, ref: SelectionRef | null, range: Range, path: string) {
  const main = document.querySelector("main");
  if (!main) return;
  const { settings, progress, user } = useStore.getState();
  const { context, where } = buildContext(range, main, path, progress);
  const p = promptFor(settings, mode);
  const now = Date.now();
  const c: AiChat = {
    id: uid(), mode, ...(user?.id ? { user: user.id } : {}), page: path, title: where.title, area: where.area, chapter: where.chapter, article: where.article,
    sel: ref ?? { block: { i: -1, h: 0 }, start: 0, end: text.length, text, prefix: "", suffix: "", occurrence: 0 },
    context, pageHash: hash(main.textContent ?? ""), system: p.text, systemVersion: p.version, lang: settings.lang, turns: [], created: now, updated: now,
  };
  useChats.getState().setDraft(c);
  if (mode === "explain") void ask(c.id, firstQuestion("explain"));
}
