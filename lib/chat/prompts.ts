// Default system prompts for Explain and Doubt chats (req4). Editable in Learn settings, one per mode, with "Reset to
// default". The version id is stored with every chat so a shared chat says which prompt produced it.
import { readBrief } from "../profile/brief";
import { hash } from "@/lib/drills";
import type { Settings } from "@/lib/types";

export type ChatMode = "explain" | "doubt";

const COMMON = `You help a software engineer who is preparing for technical interviews understand a passage from the lesson they are reading.

How to answer:
- Answer in the first sentence. No preamble, and don't restate the question or the passage.
- Use plain words. Be concise and to the point: about 150 words unless the learner asks for more.
- Add one small, concrete example when it helps. Write any code in {lang}.
- Stay on the selected passage and the lesson around it.
- You are told which pages the learner has finished and which come next. Build on what they have finished. If the answer needs an idea from a later page, say so in a few words (for example: "you'll meet this in Consistent hashing, later in this chapter") instead of teaching it in full.
- Say when you are unsure. Never invent facts, numbers, quotes or sources.
- Format with short paragraphs. Markdown is fine: bold the key idea, use code blocks for code.`;

export const DEFAULT_PROMPTS: Record<ChatMode, string> = {
  explain: `${COMMON}

The learner selected a passage and asked you to explain it. Explain what it means and why it matters here.`,
  doubt: `${COMMON}

The learner selected a passage and has a doubt about it. Answer their exact question. If the question shows a misconception, name it in one line and correct it.`,
};
/** Bump when a default prompt changes, so old chats keep saying which default they used. */
export const DEFAULT_VERSION = "default-1";

export function promptFor(s: Settings, mode: ChatMode): { text: string; version: string } {
  const custom = s.chat?.[mode]?.trim();
  const raw = custom || DEFAULT_PROMPTS[mode];
  const lang = { cpp: "C++", java: "Java", python: "Python", javascript: "JavaScript" }[s.lang] ?? "Python";
  // Profile → Privacy → "AI summary of you in prompts" (req6 U10): off by default; empty unless switched on
  const brief = readBrief();
  const text = raw.replaceAll("{lang}", lang) + (brief ? `\n\nAbout this learner (from their practice; use it to pitch the answer, don't mention it): ${brief}` : "");
  return { text, version: custom ? `custom-${hash(custom).toString(36)}` : DEFAULT_VERSION };
}
