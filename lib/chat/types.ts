// Explain / Doubt chats about selected text (req4). One chat = one selection and its follow-ups. Everything needed to
// trace an answer is kept: who asked, which model and system prompt, what context was sent, where the passage is,
// timings, tokens and cost, and the learner's feedback.
import type { Area } from "@/lib/types";
import type { SelectionRef } from "@/lib/notes/selection";
import type { ChatMode } from "./prompts";

export interface ChatTurn {
  id: string;
  role: "user" | "assistant";
  content: string;
  at: number;
  by?: string; // user id of whoever asked (follow-ups on someone else's chat)
  // assistant turns
  provider?: string;
  model?: string;
  ms?: number; // response time
  inTok?: number; // estimated tokens in / out
  outTok?: number;
  usd?: number; // estimated cost
  error?: string;
  vote?: 1 | -1; // the asker's thumbs up / down
  comment?: string;
}

export interface ChatShare {
  at: number; // first shared
  updated: number; // last time Share copied the chat (the shared copy is frozen at this many turns)
  turns: number;
  anonymous: boolean;
  name?: string; // display name at share time, unless anonymous
  unshared?: number; // when sharing was stopped
}

export interface AiChat {
  id: string;
  mode: ChatMode;
  user?: string; // owner, set when synced
  page: string; // route
  title: string; // page title
  area: Area | null;
  chapter: string | null;
  article: string | null;
  sel: SelectionRef & { changed?: boolean };
  context: string; // the lesson context sent with the first question (headings, nearby paragraphs, progress)
  pageHash: number; // hash of the page's text when the chat started
  system: string; // system prompt text
  systemVersion: string;
  lang: string;
  turns: ChatTurn[];
  share?: ChatShare; // req4 crowdsourcing
  origin?: { id: string; owner: string; turns: number }; // a follow-up chat on someone else's shared chat
  created: number;
  updated: number;
  deleted?: number;
}
