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
  | "notes.rules" | "notes.sort" | "notes.mistakes" | "notes.map" | "notes.extract" | "notes.dedup" | "notes.verify" | "notes.enrich" | "notes.coverage"
  | "paths.tag"
  | "career.extract" | "career.keywords" | "career.tailor" | "career.selection" | "career.profiles" | "career.answer"
  | "career.followup" | "career.review" | "career.outreach"
  | "career.tidy" | "profile.mistakes" | "career.basics" | "portfolio.curate" | "portfolio.judge" | "portfolio.suggest" | "portfolio.plan" | "portfolio.section" | "portfolio.stats" | "portfolio.summary" | "portfolio.previews";

/** The parts of the site AI works in. Each has its own preset (Learn settings and Career settings), so you can, say, keep the live
 *  interview fast and cheap while scorecards get the best model. */
export type AiSectionId = "mock-live" | "mock-feedback" | "practice" | "lessons" | "notes" | "career-details" | "career-apply" | "portfolio" | "profile";

export interface AiTask { id: TaskId; section: AiSectionId; label: string; what: string; latency: "high" | "medium" | "low" }

/** Every AI task, grouped by the part of the site it works in. `latency`: high = you are waiting mid-conversation. */
export const TASKS: AiTask[] = [
  // Mock interview: the live round
  { id: "question.generate", section: "mock-live", label: "Fresh question", what: "When you pick “New question (not in Ascent)”, writes a brand-new interview question before the round, with the interviewer's private notes: follow-ups, common mistakes and a reference answer.", latency: "low" },
  { id: "interviewer.turn", section: "mock-live", label: "Interviewer's replies", what: "Everything the interviewer says in text rounds and Ascent Voice rounds. Speed matters most here: a slow reply feels like an awkward pause. (Gemini Live and OpenAI Realtime rounds use the realtime voice settings instead.)", latency: "high" },
  { id: "interviewer.judge", section: "mock-live", label: "Should the interviewer step in?", what: "While you draw or code quietly, decides whether something is wrong enough for the interviewer to interrupt, the way a real interviewer would.", latency: "medium" },
  { id: "vision.describe", section: "mock-live", label: "Reading your whiteboard", what: "Turns a snapshot of your diagram into words, so the interviewer can follow what you drew.", latency: "medium" },
  { id: "summarise", section: "mock-live", label: "Memory for long rounds", what: "In long rounds, condenses the earlier conversation into a short summary, so the interviewer remembers it without resending every word.", latency: "low" },
  { id: "candidate.turn", section: "mock-live", label: "AI candidate (reverse mode)", what: "In reverse mode you are the interviewer: this plays the candidate, making planted mistakes for you to catch.", latency: "high" },
  // Mock interview: feedback and scores
  { id: "scorecard", section: "mock-feedback", label: "Round scorecard", what: "The feedback a hiring committee would read after your round: a hire or no-hire decision, a 1–4 rating per skill, and quotes from your transcript as evidence. It is written a few times and the middle result is kept, so one odd answer does not swing your score.", latency: "low" },
  { id: "committee", section: "mock-feedback", label: "Loop-day decision", what: "After a full loop day of several rounds, reads every round's scorecard and makes the final hiring decision, as a real committee does.", latency: "low" },
  { id: "reverse.grade", section: "mock-feedback", label: "Reverse-mode grading", what: "Compares the feedback you wrote as the interviewer with the mistakes the AI candidate made on purpose: which you caught and which you missed.", latency: "low" },
  { id: "paths.tag", section: "mock-feedback", label: "Topics the round covered", what: "After a design round, marks which follow-up directions the conversation really got into, so your progress shows what you have practised.", latency: "low" },
  // Practice problems
  { id: "code.review", section: "practice", label: "Check my code", what: "Reads your solution on a problem page, runs it in its head on normal and tricky inputs, and tells you whether it is correct, its time and memory cost, the edge cases it misses, and a score.", latency: "low" },
  { id: "stage.grade", section: "practice", label: "Check my design answer", what: "Grades your answer to each stage of a design or behavioural question against reference notes. Also compares a redone answer with your first try after a mock.", latency: "low" },
  { id: "recall.grade", section: "practice", label: "Recall drill check", what: "In Review, checks the approach you recall from memory in 3 minutes: would it work, and is the complexity right?", latency: "medium" },
  { id: "hint", section: "practice", label: "Hints", what: "The smallest nudge that gets you unstuck, without giving the answer away.", latency: "medium" },
  { id: "twists", section: "practice", label: "New variations", what: "Writes clarifying questions, twists and follow-ups for a problem, the way interviewers change a question you may have seen.", latency: "low" },
  // Lessons
  { id: "selection.chat", section: "lessons", label: "Explain and Doubt", what: "Select any text in a lesson: Explain says what it means and why it matters there, Doubt answers your own question about it. Replies appear as they are written.", latency: "high" },
  { id: "reader.explain", section: "lessons", label: "Read-aloud narration", what: "When the read-aloud narrator reaches code, a table or a formula, explains it in spoken words instead of reading symbols out.", latency: "medium" },
  // Notes import
  { id: "notes.rules", section: "notes", label: "Learn how a document is laid out", what: "Looks once at every kind of heading in your document and works out what marks a question, an attempt, a mistake or a concept.", latency: "low" },
  { id: "notes.sort", section: "notes", label: "File every piece", what: "Decides which lesson pages each piece of your notes belongs on, without changing a word.", latency: "low" },
  { id: "notes.mistakes", section: "notes", label: "Find the mistakes in your notes", what: "Reads your comments, compares attempts that failed with what worked, and names what went wrong.", latency: "low" },
  { id: "notes.map", section: "notes", label: "Sort sections into topics", what: "Decides which topic page each section of your document belongs on, and suggests what to skip, such as a table of contents.", latency: "low" },
  { id: "notes.extract", section: "notes", label: "Write the notes", what: "Turns each section into clean notes for its topic page, keeping every fact from your document.", latency: "low" },
  { id: "notes.dedup", section: "notes", label: "Spot repeated notes", what: "When a new note looks like one you already have, decides whether they say the same thing.", latency: "low" },
  { id: "notes.verify", section: "notes", label: "Check against the original", what: "Rereads every new note next to your original text and flags anything changed, lost or unclear.", latency: "low" },
  { id: "notes.enrich", section: "notes", label: "Add facts from the web", what: "Only when you turn it on: adds up-to-date facts from the web with links to their sources, and flags claims the sources disagree with.", latency: "low" },
  { id: "notes.coverage", section: "notes", label: "Missing-content check", what: "Compares each section with the notes made from it and brings back anything that was left out.", latency: "low" },
  // Career: your details and resumes
  { id: "career.extract", section: "career-details", label: "Read an import", what: "Reads a resume, portfolio document, LinkedIn PDF or web page and sorts everything into My details: jobs, projects, skills, education and more. Long documents are read in parts and checked line by line.", latency: "low" },
  { id: "career.tidy", section: "career-details", label: "Tidy your details", what: "After an import, finds the same job, project, skill or bullet saved twice in different words, and small details not worth keeping. It can only point at what you have, never write anything new, and you can undo it.", latency: "low" },
  { id: "career.basics", section: "career-details", label: "Headline, summary, open to", what: "Suggests three versions of your headline, summary or open to line, using only what is in My details. Nothing changes until you choose one.", latency: "low" },
  { id: "career.keywords", section: "career-details", label: "Keywords from job descriptions", what: "Finds the words recruiters and applicant-tracking systems search for in a job's description, so you can see whether your resume covers them.", latency: "low" },
  { id: "career.tailor", section: "career-details", label: "Tailor a resume to a job", what: "Suggests edits that fit a resume to one job, using only facts from My details. You accept or skip each edit.", latency: "low" },
  { id: "career.selection", section: "career-details", label: "Improve a bullet", what: "Rewrites one resume bullet when you ask: clearer, numbers first, shorter, or with a keyword worked in.", latency: "medium" },
  { id: "career.profiles", section: "career-details", label: "LinkedIn and Naukri text", what: "Drafts your LinkedIn About, role descriptions and Naukri summary from My details, in the tone you chose.", latency: "low" },
  // Career: applying
  { id: "career.answer", section: "career-apply", label: "Application answers", what: "Drafts answers to job-form questions, like “Why this company?”, from your details and earlier answers.", latency: "medium" },
  { id: "career.outreach", section: "career-apply", label: "Referral requests", what: "Drafts a short message asking someone you know for a referral. You copy and send it yourself.", latency: "medium" },
  { id: "career.followup", section: "career-apply", label: "Follow-ups and thank-yous", what: "Drafts a follow-up on an application, or a thank-you note after an interview. You copy and send it yourself.", latency: "medium" },
  { id: "career.review", section: "career-apply", label: "Weekly review", what: "Writes three sentences about your application week, from its numbers only.", latency: "low" },
  // Portfolio
  { id: "portfolio.curate", section: "portfolio", label: "Write a portfolio", what: "Chooses what shows you best from My details and words it for a visitor. Every number is checked against your details.", latency: "low" },
  { id: "portfolio.judge", section: "portfolio", label: "Judge a portfolio", what: "Reads the finished portfolio as a hiring manager would, scores it for strong results left out, repeats and clarity, and says what to fix before you see it.", latency: "low" },
  { id: "portfolio.suggest", section: "portfolio", label: "Suggest changes to a portfolio", what: "After a portfolio is written, and again when My details change, suggests what to add, remove or reword in each section. You accept each one.", latency: "low" },
  { id: "portfolio.plan", section: "portfolio", label: "Understand a chat edit", what: "Reads what you ask in the portfolio chat and decides what to change: which section to rewrite, or what to move, rename, merge or split.", latency: "medium" },
  { id: "portfolio.section", section: "portfolio", label: "Rewrite a section", what: "Rewrites the one section a chat edit targets and leaves everything else as it is.", latency: "medium" },
  { id: "portfolio.summary", section: "portfolio", label: "Pitch and About drafts", what: "Writes three versions of your one-line pitch and of your About paragraph to choose from.", latency: "low" },
  { id: "portfolio.previews", section: "portfolio", label: "Previews of a project", what: "Reads a project's README, docs and results and writes previews from them, such as system design pages with drawings. Numbers, commands and addresses that aren't in those sources are taken out before you see it.", latency: "low" },
  { id: "portfolio.stats", section: "portfolio", label: "Proof numbers", what: "Suggests 3 or 4 numbers for the top of your portfolio, like “7+ years” or “12M payments a day”, taken from your experience.", latency: "low" },
  // Your profile
  { id: "profile.mistakes", section: "profile", label: "Name your mistakes", what: "Reads the feedback from your practice and mock rounds and names the mistake behind each line, like “off-by-one”, so repeats are counted together on your profile.", latency: "low" },
];

type Notes = Record<Exclude<PresetId, "private">, string>;
export interface AiSection { id: AiSectionId; title: string; where: string; what: string; notes: Notes }

/** What each part of the site is, and what each preset changes there, in plain words. */
export const AI_SECTIONS: AiSection[] = [
  { id: "mock-live", title: "Mock interview: the live round", where: "Mock → during a round",
    what: "The AI interviewer you talk to, and the helpers that work behind it while you speak, draw and code.",
    notes: {
      budget: "Small, fast models throughout. The cheapest rounds; follow-up questions can be less sharp.",
      recommended: "Your own model for the interviewer and the AI candidate, small models for the helpers, a strong model to write fresh questions.",
      max: "Strong models for the helpers and for fresh questions. The interviewer keeps your model, so replies stay quick.",
    } },
  { id: "mock-feedback", title: "Mock interview: feedback and scores", where: "Mock → after a round",
    what: "What you get after a round: the scorecard, the final decision of a loop day, and reverse-mode grading. Nobody is waiting on a live reply here, so stronger models pay off.",
    notes: {
      budget: "Small model, the scorecard written once with little thinking. Fine for a quick read, but scores can swing between runs.",
      recommended: "Strong model with some thinking; the scorecard is written three times and the middle result kept.",
      max: "Strong model with deep thinking; the scorecard is written five times. The most consistent scores; slower and costs the most.",
    } },
  { id: "practice", title: "Practice problems", where: "Problem pages and Review",
    what: "Checking your code and design answers, hints, recall drills and new variations of a problem.",
    notes: {
      budget: "Small model with light thinking. Cheap, but subtle bugs can slip through.",
      recommended: "Your model, with time to trace your code on tricky inputs before it judges.",
      max: "Strong model with more thinking: the most reliable verdicts on hard problems.",
    } },
  { id: "lessons", title: "Lessons", where: "Learn → any lesson or article",
    what: "Explain and Doubt on text you select, and the read-aloud narrator's explanations of code, tables and formulas.",
    notes: {
      budget: "Small model for both: quick, shorter answers.",
      recommended: "Your model for Explain and Doubt, a small model for narration.",
      max: "Strong model for both: deeper answers, a little slower to start.",
    } },
  { id: "notes", title: "Notes import", where: "Notes → Import",
    what: "Bringing your own notes (Markdown, Word, PDF or Google Docs) into the topic pages. It runs in the background, and a big document makes many calls, so the preset matters for cost.",
    notes: {
      budget: "Small models for every step. The cheapest import; read the new notes more carefully.",
      recommended: "Small models for sorting and the checks, your model for writing and verifying the notes.",
      max: "Strong models for every step: the most faithful notes, at several times the cost on a big document.",
    } },
  { id: "career-details", title: "Career: your details and resumes", where: "Career → My details, Resumes, Online profiles",
    what: "Reading your resume or documents into My details, and writing resumes and profiles from them. It only uses facts you have, and you approve every change.",
    notes: {
      budget: "Small model everywhere. Imports may put a few items in the wrong section; you still review each one.",
      recommended: "A strong model with some thinking to read imports and tailor resumes; quicker models for short rewrites and keywords.",
      max: "Strong model everywhere, with more thinking for imports and tailoring.",
    } },
  { id: "career-apply", title: "Career: applying", where: "Career → Find jobs, Applications",
    what: "Short drafts that help you apply and follow up. Ascent never sends anything: you copy and send it yourself.",
    notes: {
      budget: "Small model for every draft: the cheapest.",
      recommended: "Your model for application answers, a small model for messages and the weekly review.",
      max: "Strong model for every draft.",
    } },
  { id: "portfolio", title: "Portfolio", where: "Career → Portfolio",
    what: "The portfolio editor's chat edits, pitch and About drafts, and the proof numbers at the top.",
    notes: {
      budget: "Small model for planning and rewriting. Cheapest, but complex requests are followed less well.",
      recommended: "Your model plans each chat edit and a strong model rewrites the section.",
      max: "Strong model for everything.",
    } },
  { id: "profile", title: "Your profile", where: "Profile",
    what: "How Ascent turns feedback from your practice and mocks into the mistakes listed on your profile.",
    notes: {
      budget: "Same as Recommended: this already uses a small model.",
      recommended: "Small model: labelling feedback lines is a simple job.",
      max: "Strong model: a little more precise when feedback is vague.",
    } },
];

const IN_CAREER = new Set<AiSectionId>(["career-details", "career-apply", "portfolio"]);
/** the parts of the site in Learn, or in Career */
export const partsOf = (place: "learn" | "career") => AI_SECTIONS.filter((s) => IN_CAREER.has(s.id) === (place === "career"));
const SECTION_OF = new Map(TASKS.map((t) => [t.id, t.section]));
export const sectionOf = (t: TaskId): AiSectionId => SECTION_OF.get(t) ?? "mock-live";
export const tasksIn = (id: AiSectionId) => TASKS.filter((t) => t.section === id);

/** "" = the model chosen in Settings → AI. Tiers resolve per provider. */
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
  { id: "budget", label: "Cost-effective", what: "Small, fast models and little thinking. The cheapest; answers are a little less careful." },
  { id: "recommended", label: "Recommended", what: "The balance Ascent is tuned for: quick models where you wait on a reply, stronger ones where accuracy matters most." },
  { id: "max", label: "Best results", what: "The strongest models, and more thinking wherever nobody is waiting on a reply. As close to perfect as the models get; slower, and costs more." },
  { id: "private", label: "Private / local", what: "Only your own local AI server: nothing leaves your machine. Quality depends on the model you run. Pair with Ascent Voice for speech." },
];
export const presetLabel = (id: PresetId) => PRESETS.find((p) => p.id === id)?.label ?? id;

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
  "notes.rules": P("", "", { temperature: 0, maxOutputTokens: 12000, json: true, reasoning: "low" }, { timeoutMs: 180000, retries: 2 }),
  "notes.sort": P("", "", { temperature: 0, maxOutputTokens: 6000, json: true, reasoning: "off" }, { timeoutMs: 180000, retries: 2 }),
  "notes.mistakes": P("", "", { temperature: 0, maxOutputTokens: 8000, json: true, reasoning: "low" }, { timeoutMs: 180000, retries: 2 }),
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
  "career.tidy": P("", "tier:strong", { temperature: 0, maxOutputTokens: 6000, json: true, reasoning: "low" }, { timeoutMs: 150000, retries: 1 }),
  "career.basics": P("", "tier:strong", { temperature: 0.7, maxOutputTokens: 4000, json: true, reasoning: "low" }, { timeoutMs: 90000, retries: 1 }),
  "portfolio.suggest": P("", "tier:strong", { temperature: 0.2, maxOutputTokens: 7000, json: true, reasoning: "low" }, { timeoutMs: 120000, retries: 1 }),
  "portfolio.curate": P("", "tier:strong", { temperature: 0.4, maxOutputTokens: 16000, json: true, reasoning: "medium" }, { timeoutMs: 240000, retries: 1 }),
  "portfolio.judge": P("", "tier:strong", { temperature: 0, maxOutputTokens: 4000, json: true, reasoning: "low" }, { timeoutMs: 90000, retries: 1 }),
  "career.keywords": P("", "tier:small", { temperature: 0.1, maxOutputTokens: 3000, json: true, reasoning: "off" }, { timeoutMs: 90000 }),
  "career.tailor": P("", "tier:strong", { temperature: 0.3, maxOutputTokens: 4000, json: true, reasoning: "medium" }, { timeoutMs: 120000 }),
  "career.selection": P("", "", { temperature: 0.5, maxOutputTokens: 300, reasoning: "off" }, { timeoutMs: 30000, retries: 0 }),
  "career.profiles": P("", "", { temperature: 0.5, maxOutputTokens: 1500, reasoning: "off" }, { timeoutMs: 60000 }),
  "career.answer": P("", "", { temperature: 0.5, maxOutputTokens: 600, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.outreach": P("", "tier:small", { temperature: 0.5, maxOutputTokens: 450, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.review": P("", "tier:small", { temperature: 0.4, maxOutputTokens: 300, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  "career.followup": P("", "tier:small", { temperature: 0.5, maxOutputTokens: 500, reasoning: "off" }, { timeoutMs: 45000, retries: 0 }),
  // a wrong plan edits the wrong section; a little thinking is cheap next to that
  "portfolio.previews": P("", "tier:strong", { temperature: 0.3, maxOutputTokens: 16000, json: true, reasoning: "low" }, { timeoutMs: 240000, retries: 1 }),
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
  /** a preset per part of the site; a part not listed follows `preset` */
  sections: Partial<Record<AiSectionId, PresetId>>;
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
  sections: {},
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
    sections: (a.sections ?? {}) as AiSettings["sections"],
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

/** The preset a task runs under: its part of the site's own preset, else the overall one. */
export function presetFor(s: Settings, task: TaskId): PresetId {
  const ai = getAi(s);
  return ai.sections[sectionOf(task)] ?? ai.preset;
}

/** What a preset would run a task with (before developer-mode overrides), with the model resolved for your provider. */
export function presetPreview(s: Settings, task: TaskId, preset: PresetId) {
  const prof = presetProfiles(preset)[task];
  const provider: ProviderId = prof.provider && providerReady(s, prof.provider) ? prof.provider : s.provider;
  return { ...prof, provider, model: resolveModel(s, provider, prof.model) };
}

/** The effective profile for a task: its preset (per part of the site), then developer-mode overrides. */
export function profileFor(s: Settings, task: TaskId): TaskProfile {
  const ai = getAi(s);
  const base = presetProfiles(presetFor(s, task))[task];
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

/** The provider does not know this model: a retired name, a typo, or one your key can't use. Asking again won't help. */
const missing = (e: unknown) => /\b404\b|not[_ ]found|does not exist/i.test(String(e));
/** What to try when a model fails: your default model, then (if the name is unknown) the provider's small one, which always exists. */
const backups = (s: Settings, p: ProviderId, model: string, e: unknown) =>
  [...new Set([/\b400\b|\bmodel\b/i.test(String(e)) || missing(e) ? defaultModel(s, p) : "", missing(e) && p !== "local" ? TIERS[p].small : ""])].filter((m) => m && m !== model);

/** Run a task, retrying and then falling back to a model that works if the chosen one is unavailable. */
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
      if (missing(e)) break;
      if (i < r.retries) await new Promise((ok) => setTimeout(ok, 600 * 2 ** i));
    }
  }
  for (const fallback of backups(s, r.provider, model, lastErr)) {
    try {
      const out = await complete({ ...req, model: fallback }, s, opts.signal);
      meterLlm(r.provider, fallback, inChars, out.length);
      return out;
    } catch (e) { if (opts.signal?.aborted || !missing(e)) throw e; }
  }
  throw lastErr;
}

export async function* streamTask(s: Settings, task: TaskId, system: string, messages: Msg[], signal?: AbortSignal, opts: { cheap?: boolean } = {}): AsyncGenerator<string> {
  const r = resolved(s, task);
  let model = opts.cheap ? resolveModel(s, r.provider, "tier:small") : r.model, next: string[] | null = null;
  for (;;) {
    let out = 0;
    try {
      for await (const c of stream({ provider: r.provider, model, system, messages, params: r.params, timeoutMs: r.timeoutMs }, s, signal)) {
        out += c.length;
        yield c;
      }
      return;
    } catch (e) {
      next ??= backups(s, r.provider, model, e);
      if (out || signal?.aborted || !missing(e) || !next.length) throw e;
      model = next.shift()!;
    } finally {
      if (out) meterLlm(r.provider, model, charsOf(system, messages), out);
    }
  }
}
