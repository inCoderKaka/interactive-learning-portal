import { readBrief } from "../../profile/brief.ts";
import type { BrainState, Kind, LoggedEvent, SessionConfig } from "./types.ts";
import { arcBudget, expectedStage } from "./policy.ts";
import { curveballById } from "./curveballs.ts";
import { fragment } from "./templates.ts";
import { companyById } from "./companies.ts";
import { SILENCE, withoutToken } from "./silence.ts";

export const PROMPT_VERSION = "interviewer@2";

export const KIND_NAME: Record<Kind, string> = {
  coding: "coding",
  hld: "system design",
  lld: "object-oriented design",
  ml: "machine learning system design (ML and generative-AI systems)",
  mlcode: "ML coding (implementing machine learning from scratch in Python with NumPy or PyTorch)",
  behavioral: "behavioural",
};

/** The round's name: behavioural rounds carry the company's own name for them. */
export const kindName = (cfg: SessionConfig) => cfg.kind === "behavioral" ? `behavioural (${companyById(cfg.company).round})` : KIND_NAME[cfg.kind];

/** How the chosen company runs its behavioural round (req3 Craft: "pick a company"). */
function companySection(cfg: SessionConfig): string {
  const c = companyById(cfg.company);
  return `# ${c.name}'s behavioural round
${c.style}
Values the answers are judged against: ${c.values}
Ask the main question below in ${c.name}'s style; across the round you may draw on questions like: ${c.prompts.join(" | ")}
Probe each story at least twice before moving on.

`;
}

/**
 * Instructions that do not change during a session (kept first, so provider prompt caching applies).
 * `live`: the model speaks by itself (realtime, Agora), so it is never told about the silence token: it would say it.
 */
export function systemPrompt(cfg: SessionConfig, s: BrainState, voice: boolean, live = false): string {
  const q = s.question;
  const b = arcBudget(cfg);
  const p = s.persona;
  const o = cfg.prompts;
  return `${fragment("interviewer.identity", o, { name: p.name, role: p.role, years: p.years, team: p.team, minutes: cfg.minutes, kind: kindName(cfg), company: companyById(cfg.company).name })}

# Your manner
${fragment(`interviewer.tone.${s.tone}`, o)}
${fragment(`interviewer.level.${cfg.level}`, o)}

${cfg.mode === "coach" && cfg.coachNotes ? `# Coach mode\n${fragment("interviewer.coach", o, { notes: cfg.coachNotes })}\n\n` : ""}# How you run the interview
${live ? withoutToken(fragment("interviewer.rules", o, { silence: SILENCE })) : fragment("interviewer.rules", o, { silence: SILENCE })}
${live ? `${fragment("interviewer.live", o)}\n` : ""}${fragment(voice ? "interviewer.voice" : "interviewer.text", o)}

# The question
Title (do not read the title out): ${q.title}
Question: ${q.statement}
${q.constraints ? `Numbers to hold the design to (reveal only when asked): ${q.constraints}\n` : ""}Reference notes (for you only, one good answer among many): ${q.reference || "none"}
${q.followUps.length ? `Follow-ups you can use: ${q.followUps.join(" | ")}\n` : ""}${q.redFlags.length ? `Common mistakes worth probing: ${q.redFlags.join(" | ")}\n` : ""}
${cfg.kind === "behavioral" ? companySection(cfg) : ""}${!cfg.redo && readBrief() ? `# What you know about this candidate (from their practice; probe where it helps, never mention it)\n${readBrief()}\n\n` : ""}${cfg.steer && !cfg.redo ? `# Direction for this round\n${cfg.steer}\n\n` : ""}${cfg.redo ? `# This is a drill\nYou are replaying one moment of an earlier round so the candidate can retry their answer. The conversation up to that moment, for context only:\n<<<\n${cfg.redo.context}\n>>>\nListen to the new answer and follow up once or twice exactly as you would have in the real round. When they have answered, say in one sentence that the drill is done. No feedback.\n` : `# Round plan
${[b.intro && "1. Introductions (about 1 minute): say hello, your first name and team in one sentence, and how the round works.", b.aboutYou && `2. Ask them to introduce themselves briefly (about ${b.aboutYou} minutes). Listen; at most one follow-up.`, `3. The main question (about ${b.problem} minutes).`, b.questions && `4. Last ${b.questions} minutes: ask "Is there anything you'd like to ask me?" and answer as yourself: you like that ${p.likes}; a downside is that ${p.dislikes}; your advice to new joiners: ${p.advice}. Keep answers short and honest. Do not invent confidential details.`].filter(Boolean).join("\n")}
${fragment("interviewer.closing", o)}`}`;
}

/** The log keeps the whole doc; a prompt carries at most this much of it. */
const clip = (t: string, n = 6000) => (t.length > n ? `${t.slice(0, n)}\n… (truncated)` : t);

export function minutesLeft(cfg: SessionConfig, s: BrainState, nowMs: number) {
  return Math.max(0, Math.ceil(cfg.minutes - nowMs / 60000));
}

/** The changing part of the context, sent as a bracketed note with each generation. */
export function contextNote(cfg: SessionConfig, s: BrainState, nowMs: number): string {
  const left = minutesLeft(cfg, s, nowMs);
  const b = arcBudget(cfg);
  const problemMin = Math.max(0, nowMs / 60000 - b.intro - b.aboutYou);
  const parts = [`${left} minute${left === 1 ? "" : "s"} left. Current part: ${s.phase.replace(/_/g, " ")}.`];
  if (s.phase === "problem") parts.push(`By the clock they should be on ${expectedStage(cfg.kind, problemMin, b.problem).title}.`);
  if (s.digests.whiteboard) parts.push(`Their whiteboard right now:\n${s.digests.whiteboard}`);
  if (s.digests.code) parts.push(`Their code doc right now:\n${clip(s.digests.code)}`);
  if (s.digests.notes) parts.push(`Their notes doc right now:\n${clip(s.digests.notes)}`);
  return parts.join("\n");
}

export interface ChatMsg { role: "user" | "assistant"; content: string }

/** Transcript as chat messages, merged so roles alternate (Claude and Gemini require it). */
export function transcript(log: LoggedEvent[], maxTurns = 40): ChatMsg[] {
  const turns: ChatMsg[] = [];
  for (const { e } of log) {
    if (e.type === "turn.candidate") turns.push({ role: "user", content: e.text });
    else if (e.type === "turn.interviewer") turns.push({ role: "assistant", content: e.text });
  }
  const recent = turns.slice(-maxTurns);
  const merged: ChatMsg[] = [];
  for (const m of recent) {
    const last = merged[merged.length - 1];
    if (last && last.role === m.role) last.content += `\n${m.content}`;
    else merged.push({ ...m });
  }
  if (merged[0]?.role === "assistant") merged.unshift({ role: "user", content: "(The candidate has joined the call.)" });
  return merged;
}

/** Messages for one generation: transcript plus a final bracketed note carrying the instruction and context. */
export function buildTurn(cfg: SessionConfig, s: BrainState, log: LoggedEvent[], nowMs: number, instruction: string, allowSilence: boolean): ChatMsg[] {
  const msgs = transcript(log);
  const note = `[Interviewer note: ${contextNote(cfg, s, nowMs)}\nWhat to do now: ${instruction}${allowSilence ? ` If nothing needs saying, reply with exactly ${SILENCE}.` : ""}]`;
  const last = msgs[msgs.length - 1];
  if (!last || last.role === "assistant") msgs.push({ role: "user", content: `(The candidate is quiet or working.)\n${note}` });
  else last.content += `\n\n${note}`;
  return msgs;
}

/** A short, self-contained note for realtime engines, which keep the conversation history themselves. */
export function realtimeNote(cfg: SessionConfig, s: BrainState, nowMs: number, instruction: string): string {
  return `[Interviewer note, do not read aloud: ${contextNote(cfg, s, nowMs)}\nWhat to do now: ${instruction}]`;
}

export function judgePrompt(cfg: SessionConfig, s: BrainState, nowMs: number, trigger: string): { system: string; user: string } {
  return {
    system: fragment("judge.system", cfg.prompts, { kind: KIND_NAME[cfg.kind] }),
    user: `Question: ${s.question.statement}\nNumbers: ${s.question.constraints || "n/a"}\n${contextNote(cfg, s, nowMs)}\nTrigger: ${trigger}\nTone: ${s.tone}.`,
  };
}

export function curveballInstruction(id: string, s: BrainState): string {
  const c = curveballById.get(id as never);
  return c ? c.cue(s.question) : "";
}
