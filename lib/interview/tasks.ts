"use client";
// Every AI call is a named task with its own provider, model and parameters (docs: AI configuration §2-4).

import type { Settings } from "@/lib/types";
import { GEMINI_LIVE_DEFAULT, GEMINI_SMALL, GEMINI_STRONG, upgradeGeminiLiveModel } from "../models";
import { complete, stream, type GenParams, type Msg, type ProviderId } from "./providers/llm";
import { getKeys } from "./providers/keys";
import { NO_BUDGETS, type Budgets } from "./core/usage";
import type { Override, Overrides } from "./core/templates";
import { meterLlm } from "./meter";

export type TaskId =
  | "interviewer.turn" | "interviewer.judge" | "summarise" | "vision.describe" | "question.generate" | "scorecard"
  | "code.review" | "stage.grade" | "recall.grade" | "twists" | "hint"
  | "candidate.turn" | "reverse.grade" | "committee" | "reader.explain" | "selection.chat"
  | "notes.map" | "notes.extract" | "notes.dedup" | "notes.verify" | "notes.enrich" | "notes.coverage"
  | "paths.tag"
  | "career.extract" | "career.keywords" | "career.tailor" | "career.selection" | "career.profiles" | "career.answer"
  | "career.followup" | "career.review" | "career.outreach"
  | "profile.mistakes" | "portfolio.plan" | "portfolio.section" | "portfolio.stats" | "portfolio.summary";

export const TASKS: { id: TaskId; label: string; what: string; latency: "high" | "medium" | "low" }[] = [
  { id: "interviewer.turn", label: "Interviewer reply", what: "Each interviewer turn in text and Ascent Voice rounds.", latency: "high" },
  { id: "interviewer.judge", label: "Interrupt judge", what: "Decides whether a whiteboard problem is worth interrupting for.", latency: "medium" },
  { id: "summarise", label: "History summary", what: "Condenses older turns so long rounds stay within budget.", latency: "low" },
  { id: "vision.describe", label: "Diagram vision", what: "“Look at my diagram”: describes a whiteboard image.", latency: "medium" },
  { id: "question.generate", label: "New question", what: "Writes an out-of-curriculum question before the round.", latency: "low" },
  { id: "scorecard", label: "Hiring-committee scorecard", what: "Writes the evidence-based feedback after a mock.", latency: "low" },
  { id: "code.review", label: "Code review", what: "Reviews code on problem pages.", latency: "low" },
  { id: "stage.grade", label: "Design stage grading", what: "Grades design answers stage by stage.", latency: "low" },
  { id: "recall.grade", label: "Recall check", what: "Checks 3-minute recall drills in review.", latency: "medium" },
  { id: "twists", label: "Variations", what: "Generates new twists and follow-ups for a problem.", latency: "low" },
  { id: "hint", label: "Hints", what: "Smallest useful nudge on problem pages.", latency: "medium" },
  { id: "candidate.turn", label: "AI candidate (reverse mode)", what: "Each reply of the AI candidate you interview in reverse mode.", latency: "high" },
  { id: "reverse.grade", label: "Reverse-mode grading", what: "Compares your interviewer feedback with the planted mistakes.", latency: "low" },
  { id: "paths.tag", label: "Interview paths", what: "After a design mock, marks which interview paths the round covered.", latency: "low" },
  { id: "career.extract", label: "Career: read your details", what: "Sorts an imported resume, portfolio document, LinkedIn PDF or portfolio page into jobs, projects, skills and more, part by part for long documents.", latency: "low" },
  { id: "career.keywords", label: "Career: keywords from JDs", what: "Finds the keywords recruiters search for in the job descriptions of a target.", latency: "low" },
  { id: "career.tailor", label: "Career: tailor a resume", what: "Proposes edits that fit a resume to a target, using only your facts.", latency: "low" },
  { id: "career.selection", label: "Career: improve a bullet", what: "Rewrites one resume bullet: clearer, numbers first, shorter, or with a keyword.", latency: "medium" },
  { id: "career.profiles", label: "Career: profile text", what: "Drafts LinkedIn and Naukri sections from your facts.", latency: "low" },
  { id: "career.answer", label: "Career: application answers", what: "Drafts answers to job-form questions from your facts and saved answers.", latency: "medium" },
  { id: "career.outreach", label: "Career: referral asks", what: "Drafts a short message asking someone you know for a referral. You copy and send it yourself.", latency: "medium" },
  { id: "career.review", label: "Career: weekly review", what: "Writes three sentences about your application week from its numbers (never from job descriptions).", latency: "low" },
  { id: "career.followup", label: "Career: follow-up notes", what: "Drafts a short follow-up or thank-you note for a job you applied to. You copy and send it yourself.", latency: "medium" },
  { id: "portfolio.plan", label: "Portfolio: plan a chat edit", what: "Reads your request and decides which section to change, or which move, rename, merge or split to make.", latency: "medium" },
  { id: "portfolio.section", label: "Portfolio: edit one section", what: "Rewrites only the one section a chat edit targets, keeping everything else.", latency: "medium" },
  { id: "portfolio.summary", label: "Portfolio: summary versions", what: "Writes three versions of your one-line pitch and About paragraph to choose from.", latency: "low" },
  { id: "portfolio.stats", label: "Portfolio: proof numbers", what: "Suggests 3–4 numbers for the top of your portfolio from your experience.", latency: "low" },
  { id: "profile.mistakes", label: "Profile: name your mistakes", what: "Matches AI feedback and mock notes to the list of common mistakes, so repeats are counted together.", latency: "low" },
  { id: "committee", label: "Loop committee", what: "Reads every scorecard of a loop day and writes the final decision.", latency: "low" },
  { id: "selection.chat", label: "Explain and Doubt", what: "Answers Explain and Doubt chats about text you select in a lesson.", latency: "high" },
  { id: "reader.explain", label: "Article reader", what: "Explains code, tables and formulas aloud when the reader reaches them.", latency: "medium" },
  { id: "notes.map", label: "Import: map sections", what: "Files each section of an imported document under a topic page and suggests what to skip.", latency: "low" },
  { id: "notes.extract", label: "Import: write notes", what: "Turns each section into faithful, self-contained notes.", latency: "low" },
  { id: "notes.dedup", label: "Import: duplicate judge", what: "Decides whether two similar notes say the same thing.", latency: "low" },
  { id: "notes.verify", label: "Import: verify", what: "Checks every imported note reads well and matches its source.", latency: "low" },
  { id: "notes.enrich", label: "Import: enrich from the web", what: "Adds cited, up-to-date facts and flags claims sources contradict.", latency: "low" },
  { id: "notes.coverage", label: "Import: missing-content check", what: "Compares each section with its notes and recovers anything left out.", latency: "low" },
];

/** "" = the model chosen in Settings → AI reviewer. Tiers resolve per provider. */
export type ModelChoice = "" | "tier:small" | "tier:strong" | string;

export interface TaskProfile {
  provider: ProviderId | "";   // "" = the default provider
  model: ModelChoice;
  params: GenParams;
  timeoutMs: number;
  retries: number;
  samples?: number;            // self-consistency, scorecard only
}

export type PresetId = "recommended" | "budget" | "max" | "private";
export const PRESETS: { id: PresetId; label: string; what: string }[] = [
  { id: "recommended", label: "Recommended", what: "Realistic at a sensible cost: your model for the round, a strong model and three samples for the scorecard." },
  { id: "budget", label: "Budget", what: "Smallest models, one scorecard sample, free browser speech." },
  { id: "max", label: "Max quality", what: "Strong models everywhere, more reasoning, five scorecard samples." },
  { id: "private", label: "Private / local", what: "Only your local server. Pair with Ascent Voice for speech." },
];

const P = (provider: TaskProfile["provider"], model: ModelChoice, params: GenParams, extra: Partial<TaskProfile> = {}): TaskProfile => ({ provider, model, params, timeoutMs: 60000, retries: 1, ...extra });

const RECOMMENDED: Record<TaskId, TaskProfile> = {
  "interviewer.turn": P("", "", { temperature: 0.6, topP: 0.95, maxOutputTokens: 320, reasoning: "off", promptCaching: true }, { timeoutMs: 20000, retries: 0 }),
  "interviewer.judge": P("", "tier:small", { temperature: 0.1, maxOutputTokens: 160, reasoning: "off", json: true }, { timeoutMs: 10000, retries: 0 }),
  summarise: P("", "tier:small", { temperature: 0.2, maxOutputTokens: 300, reasoning: "off" }),
  // Every profile names its reasoning: left unset, Gemini thinks as long as it likes (eating the output budget),
  // OpenAI defaults to medium and Claude to low, so one setting meant three behaviours.
  "vision.describe": P("", "", { temperature: 0.2, maxOutputTokens: 500, reasoning: "low" }, { timeoutMs: 30000 }),
  "question.generate": P("", "tier:strong", { temperature: 0.9, maxOutputTokens: 2500, json: true, reasoning: "medium" }, { timeoutMs: 90000 }),
  scorecard: P("", "tier:strong", { temperature: 0.2, maxOutputTokens: 3000, json: true, reasoning: "medium" }, { timeoutMs: 120000, samples: 3 }),
  // graders trace code and weigh answers: some thinking, low temperature, JSON mode (their answers are JSON)
  "code.review": P("", "", { temperature: 0.2, maxOutputTokens: 2500, json: true, reasoning: "medium" }, { timeoutMs: 90000 }),
  "stage.grade": P("", "", { temperature: 0.2, maxOutputTokens: 2500, json: true, reasoning: "medium" }, { timeoutMs: 90000 }),
  "recall.grade": P("", "", { temperature: 0.2, maxOutputTokens: 1200, json: true, reasoning: "low" }),
  twists: P("", "", { temperature: 0.8, maxOutputTokens: 1200, json: true, reasoning: "off" }),
  hint: P("", "", { temperature: 0.4, maxOutputTokens: 300, reasoning: "low" }, { timeoutMs: 30000 }),
  "candidate.turn": P("", "", { temperature: 0.8, topP: 0.95, maxOutputTokens: 400, reasoning: "off", promptCaching: true }, { timeoutMs: 20000, retries: 0 }),
  "reverse.grade": P("", "tier:strong", { temperature: 0.2, maxOutputTokens: 1600, json: true, reasoning: "low" }),
  committee: P("", "tier:strong", { temperature: 0.2, maxOutputTokens: 1400, json: true, reasoning: "medium" }, { timeoutMs: 120000 }),
  // follow-up questions resend the same lesson context: cache it (Claude)
  "selection.chat": P("", "", { temperature: 0.4, maxOutputTokens: 1000, reasoning: "off", promptCaching: true }, { timeoutMs: 45000, retries: 0 }),
  "reader.explain": P("", "tier:small", { temperature: 0.3, maxOutputTokens: 900, json: true, reasoning: "off" }, { timeoutMs: 25000, retries: 0 }),
  "notes.map": P("", "tier:small", { temperature: 0.1, maxOutputTokens: 4000, json: true, reasoning: "off" }, { timeoutMs: 90000 }),
  "notes.extract": P("", "", { temperature: 0.2, maxOutputTokens: 8000, json: true, reasoning: "off", promptCaching: true }, { timeoutMs: 180000, retries: 2 }),
  "notes.dedup": P("", "tier:small", { temperature: 0, maxOutputTokens: 1500, json: true, reasoning: "off" }, { timeoutMs: 60000 }),
  "notes.verify": P("", "", { temperature: 0, maxOutputTokens: 6000, json: true, reasoning: "off", promptCaching: true }, { timeoutMs: 180000, retries: 2 }),
  "notes.enrich": P("", "", { temperature: 0.3, maxOutputTokens: 3000, reasoning: "off" }, { timeoutMs: 180000 }),
  "notes.coverage": P("", "tier:small", { temperature: 0, maxOutputTokens: 4000, json: true, reasoning: "off" }, { timeoutMs: 120000 }),
  // "covered only if the candidate gave a substantive answer" over a long transcript: a little thinking
  "paths.tag": P("", "", { temperature: 0, maxOutputTokens: 1200, json: true, reasoning: "low" }, { timeoutMs: 90000 }),
  // Long documents are read in ~8k-character parts; an answer copies its part verbatim, so 16k tokens leaves headroom.
  // The strong tier: sorting a long document into the right sections by a long rule list is where small models slip,
  // and an import is rare (a whole portfolio is ~25k tokens in, ~15k out). Light reasoning helps the routing without
  // eating the output budget (Gemini counts thinking tokens against it). Temperature 0 and no penalties: copy verbatim.
  "career.extract": P("", "tier:strong", { temperature: 0, maxOutputTokens: 16000, json: true, reasoning: "low", promptCaching: true }, { timeoutMs: 180000, retries: 2 }),
  "career.keywords": P("", "tier:small", { temperature: 0.1, maxOutputTokens: 3000, json: true, reasoning: "off" }, { timeoutMs: 90000 }),
  "career.tailor": P("", "tier:strong", { temperature: 0.3, maxOutputTokens: 4000, json: true, reasoning: "medium" }, { timeoutMs: 120000 }),
  "career.selection": P("", "", { temperature: 0.5, maxOutputTokens: 300, reasoning: "off" }, { timeoutMs: 30000, retries: 0 }),
  "career.profiles": P("", "", { temperature: 0.5, maxOutputTokens: 1500, reasoning: "off" }, { timeoutMs: 60000 }),
  "career.answer": P("", "", { temperature: 0.5, maxOutputTokens: 600, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.outreach": P("", "tier:small", { temperature: 0.5, maxOutputTokens: 450, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.review": P("", "tier:small", { temperature: 0.4, maxOutputTokens: 300, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.followup": P("", "tier:small", { temperature: 0.5, maxOutputTokens: 500, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  // a wrong plan edits the wrong section; a little thinking is cheap next to that
  "portfolio.plan": P("", "", { temperature: 0.2, maxOutputTokens: 1500, json: true, reasoning: "low" }, { timeoutMs: 60000, retries: 1 }),
  // the whole section comes back: an experience section from a long portfolio can pass 5k tokens
  "portfolio.section": P("", "tier:strong", { temperature: 0.3, maxOutputTokens: 12000, json: true, reasoning: "low" }, { timeoutMs: 150000, retries: 1 }),
  "portfolio.summary": P("", "", { temperature: 0.8, maxOutputTokens: 1500, json: true, reasoning: "off" }, { timeoutMs: 60000 }),
  "portfolio.stats": P("", "", { temperature: 0.3, maxOutputTokens: 800, json: true, reasoning: "off" }, { timeoutMs: 60000 }),
  "profile.mistakes": P("", "tier:small", { temperature: 0, maxOutputTokens: 3000, json: true, reasoning: "off" }, { timeoutMs: 90000, retries: 1 }),
};

function presetProfiles(id: PresetId): Record<TaskId, TaskProfile> {
  const r = structuredClone(RECOMMENDED);
  if (id === "budget") {
    for (const t of Object.keys(r) as TaskId[]) {
      r[t].model = "tier:small";
      if (r[t].params.reasoning === "medium" || r[t].params.reasoning === "high") r[t].params.reasoning = "low"; // thinking is billed as output
    }
    r.scorecard.samples = 1;
    r.scorecard.params.reasoning = "off";
  } else if (id === "max") {
    const slow = new Set(TASKS.filter((t) => t.latency === "low").map((t) => t.id));
    for (const t of Object.keys(r) as TaskId[]) {
      if (t !== "interviewer.turn" && t !== "interviewer.judge" && t !== "candidate.turn") r[t].model = "tier:strong";
      // more thinking where nobody is waiting on a reply: one step up for tasks that already think
      const rz = r[t].params.reasoning;
      if (slow.has(t) && (rz === "low" || rz === "medium")) r[t].params.reasoning = rz === "low" ? "medium" : "high";
    }
    r["interviewer.turn"].params.temperature = 0.5;
    r.scorecard.samples = 5;
    r.scorecard.params.reasoning = "high";
  } else if (id === "private") {
    for (const t of Object.keys(r) as TaskId[]) { r[t].provider = "local"; r[t].model = ""; }
    r.scorecard.samples = 1;
  }
  return r;
}

export const TIERS: Record<Exclude<ProviderId, "local">, { small: string; strong: string }> = {
  gemini: { small: GEMINI_SMALL, strong: GEMINI_STRONG },
  claude: { small: "claude-haiku-5-5", strong: "claude-opus-5-5" },
  openai: { small: "gpt-5-nano", strong: "gpt-5" },
};

// ---- voice and session settings ----

export interface SpeechSettings {
  stt: "webspeech" | "webspeech-local" | "whisper-local" | "openai"; // *-local: on-device, privacy mode (MI-X-6)
  tts: "browser" | "browser-local" | "openai";                       // browser-local: on-device voices only
  whisperModel: string;
  ttsVoice: string;       // browser voice name or OpenAI voice
  rate: number;
  endOfSpeechMs: number;  // 0 = from the pressure setting
  bargeIn: boolean;
  bargeInMs: number;
  lang: string;
  keyterms: boolean;
}
export interface RealtimeSettings {
  provider: "gemini" | "openai";
  geminiModel: string;
  openaiModel: string;
  geminiVoice: string;
  openaiVoice: string;
  vad: "semantic" | "server";
}
export interface CostGuard {
  enforce: boolean;      // switch to a cheaper engine when a budget is spent (else only warn)
  cheapNearLimit: boolean; // from 80 % of a budget, run the round on the small model
}
export interface AiSettings {
  devMode: boolean;
  preset: PresetId;
  tasks: Partial<Record<TaskId, Partial<TaskProfile> & { params?: GenParams }>>;
  speech: SpeechSettings;
  realtime: RealtimeSettings;
  budgetUsd: number; // legacy single budget; read as budgets.total
  budgets: Budgets;
  costGuard: CostGuard;
  prompts: Overrides;                       // developer-mode prompt overrides (MI-DEV-4)
  promptHistory: Record<string, Override[]>; // earlier versions, newest first
}

export const DEFAULT_AI: AiSettings = {
  devMode: false,
  preset: "recommended",
  tasks: {},
  speech: { stt: "webspeech", tts: "browser", whisperModel: "Xenova/whisper-base.en", ttsVoice: "", rate: 1, endOfSpeechMs: 0, bargeIn: true, bargeInMs: 250, lang: "en-US", keyterms: true },
  realtime: { provider: "gemini", geminiModel: GEMINI_LIVE_DEFAULT, openaiModel: "gpt-realtime", geminiVoice: "Charon", openaiVoice: "cedar", vad: "semantic" },
  budgetUsd: 0,
  budgets: NO_BUDGETS,
  costGuard: { enforce: true, cheapNearLimit: true },
  prompts: {},
  promptHistory: {},
};

export function getAi(s: Settings): AiSettings {
  const a = (s.ai ?? {}) as Partial<AiSettings>;
  const rt = { ...DEFAULT_AI.realtime, ...(a.realtime ?? {}) };
  return {
    ...DEFAULT_AI,
    ...a,
    tasks: (a.tasks ?? {}) as AiSettings["tasks"],
    speech: { ...DEFAULT_AI.speech, ...(a.speech ?? {}) },
    realtime: { ...rt, geminiModel: upgradeGeminiLiveModel(rt.geminiModel) },
    budgets: { ...NO_BUDGETS, total: a.budgetUsd ?? 0, ...(a.budgets ?? {}) },
    costGuard: { ...DEFAULT_AI.costGuard, ...(a.costGuard ?? {}) },
    prompts: (a.prompts ?? {}) as Overrides,
    promptHistory: (a.promptHistory ?? {}) as Record<string, Override[]>,
  };
}

/** Prompt overrides in force: developer mode only, so turning it off restores every default. */
export function activePrompts(s: Settings): Overrides | undefined {
  const ai = getAi(s);
  return ai.devMode && Object.keys(ai.prompts).length ? ai.prompts : undefined;
}

/** The effective profile for a task: preset, then developer-mode overrides. */
export function profileFor(s: Settings, task: TaskId): TaskProfile {
  const ai = getAi(s);
  const base = presetProfiles(ai.preset)[task];
  const o = ai.devMode ? ai.tasks[task] : undefined;
  if (!o) return base;
  return { ...base, ...o, params: { ...base.params, ...(o.params ?? {}) } };
}

export function defaultModel(s: Settings, provider: ProviderId): string {
  return provider === "gemini" ? s.geminiModel : provider === "claude" ? s.claudeModel : provider === "openai" ? s.openaiModel : s.localModel;
}

export function resolveModel(s: Settings, provider: ProviderId, choice: ModelChoice): string {
  if (!choice) return defaultModel(s, provider);
  if (choice.startsWith("tier:")) return provider === "local" ? s.localModel : TIERS[provider][choice === "tier:small" ? "small" : "strong"];
  return choice;
}

export function providerReady(s: Settings, p: ProviderId): boolean {
  const k = getKeys();
  return p === "local" ? !!s.localUrl && !!s.localModel : !!k[p];
}

export function resolved(s: Settings, task: TaskId) {
  const prof = profileFor(s, task);
  const provider: ProviderId = prof.provider && providerReady(s, prof.provider) ? prof.provider : s.provider;
  return { ...prof, provider, model: resolveModel(s, provider, prof.model) };
}

const charsOf = (system: string, messages: Msg[]) => system.length + messages.reduce((a, m) => a + m.content.length, 0);

export interface TaskOpts { signal?: AbortSignal; params?: GenParams; cheap?: boolean }

/** Run a task, retrying and then falling back to your default model if a tier model is unavailable. */
export async function runTask(s: Settings, task: TaskId, system: string, messages: Msg[], opts: TaskOpts = {}): Promise<string> {
  const r = resolved(s, task);
  const model = opts.cheap ? resolveModel(s, r.provider, "tier:small") : r.model;
  const req = { provider: r.provider, model, system, messages, params: { ...r.params, ...opts.params }, timeoutMs: r.timeoutMs };
  const inChars = charsOf(system, messages);
  let lastErr: unknown;
  for (let i = 0; i <= r.retries; i++) {
    try {
      const out = await complete(req, s, opts.signal);
      meterLlm(r.provider, model, inChars, out.length);
      return out;
    } catch (e) {
      lastErr = e;
      if (opts.signal?.aborted) throw e;
      if (i < r.retries) await new Promise((ok) => setTimeout(ok, 600 * 2 ** i));
    }
  }
  const fallback = defaultModel(s, r.provider);
  if (fallback && fallback !== model && /\b(?:404|400|not[_ ]found|model)\b/i.test(String(lastErr))) {
    const out = await complete({ ...req, model: fallback }, s, opts.signal);
    meterLlm(r.provider, fallback, inChars, out.length);
    return out;
  }
  throw lastErr;
}

export async function* streamTask(s: Settings, task: TaskId, system: string, messages: Msg[], signal?: AbortSignal, opts: { cheap?: boolean } = {}): AsyncGenerator<string> {
  const r = resolved(s, task);
  const model = opts.cheap ? resolveModel(s, r.provider, "tier:small") : r.model;
  let out = 0;
  try {
    for await (const c of stream({ provider: r.provider, model, system, messages, params: r.params, timeoutMs: r.timeoutMs }, s, signal)) {
      out += c.length;
      yield c;
    }
  } finally {
    meterLlm(r.provider, model, charsOf(system, messages), out);
  }
}
