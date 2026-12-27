import type { Prefs as ReaderPrefs } from "./reader/narrator";
import type { NoteColor } from "./notes/types";
import type { SessionConfig } from "./interview/core/types";
import type { ImportConfig } from "./notes/import/pipeline";
import type { CareerPrefs } from "./career/config";
import type { ProfilePrefs } from "./profile/config";
import type { TrailLog } from "./trail";
export type Area = "dsa" | "hld" | "lld" | "craft" | "ai";
export type Tier = 1 | 2 | 3;

export interface Quiz {
  q: string;
  options: string[];
  answer: number;
  why: string;
}

export interface Ref {
  kind: "video" | "playlist" | "article" | "paper" | "book" | "course" | "tool";
  title: string;
  by: string; // channel, author or site
  url: string;
  yt?: string; // YouTube video id (videos only)
  featured?: boolean; // embedded as the one lead video of a topic
}

/** What kind of memory a flashcard trains. Untagged cards are plain concept recall. */
export type CardKind = "pattern" | "variation" | "pitfall";
/** A flashcard: [front, back, kind?]. The front must make sense with no topic header next to it. */
export type Card = [front: string, back: string, kind?: CardKind];

export interface Topic {
  id: string;
  area: Area;
  title: string;
  tier: Tier;
  est: number; // minutes
  blurb: string;
  signals: string[]; // "reach for this when…"
  lesson: string; // markdown
  template?: string; // code
  pitfalls: string[];
  viz?: string; // visualizer id
  quiz: Quiz[];
  cards?: Card[]; // flashcards, authored in content/cards/
  prereq?: string[];
  refs?: Ref[];
  chapter?: string; // set on subtopic pages: the chapter (original topic) they belong to
  notes?: string; // cheat-sheet lines shown collapsed under the revise sheet's recall items
  revise?: string; // concise revision sheet (markdown; "? prompt :: answer" lines become hidden-answer recall items)
  doubts?: [q: string, a: string][]; // common learner doubts, answered
  sources?: Ref[]; // primary sources: papers, textbook chapters, official docs
  widgets?: string[]; // visuals shown on the page (also usable inline as [[widget:id]])
  featured?: number[]; // LeetCode numbers the page discusses (some live on other pages)
  deepFile?: string; // subtopic pages: content file holding the body (loaded on demand)
  exercises?: Exercise[]; // write-then-reveal practice prompts (estimates, failure scenarios, trade-offs, mini designs)
}

/** estimate: work out numbers · break: what fails and why · choose: a trade-off under a constraint · design: a 5–10 minute component design */
export type ExerciseKind = "estimate" | "break" | "choose" | "design" | "say" | "plan" | "fix";
export type Exercise = [kind: ExerciseKind, prompt: string, answer: string];

export interface Approach {
  name: string;
  idea: string;
  time: string;
  space: string;
}

export interface Problem {
  id: string;
  topic: string;
  title: string;
  lc?: number;
  diff: "E" | "M" | "H";
  tier: Tier;
  statement: string;
  approaches: Approach[];
  clarify: string[];
  twists: string[]; // how an interviewer departs from the LeetCode version
  followUps: string[];
  hints: string[];
  url?: string; // direct LeetCode link
  premium?: boolean; // LeetCode subscription needed
  video?: Ref; // a walkthrough, shown only alongside the approaches
  custom?: boolean;
  sub?: string; // the subtopic page it belongs to (topic stays the chapter)
  extra?: boolean; // video-backed LeetCode page: outside the plan, no hand-written approaches
  slug?: string; // LeetCode slug (extra problems)
  company?: boolean;
  prep?: boolean; // from the learner's Google practice notes (content/prep-extra.ts), not a channel video // a coding problem reported at companies (content/companies/problems.ts): outside the plan, like extra
}

export interface Stage {
  key: string;
  title: string;
  ask: string; // what the learner should produce
  model: string; // markdown model answer
}

export interface ArchNode {
  id: string;
  label: string;
  kind: "client" | "edge" | "service" | "db" | "cache" | "queue" | "store" | "worker" | "ext";
  x: number;
  y: number;
  note: string; // what it does + what breaks if it dies
}
export interface ArchEdge {
  a: string;
  b: string;
  label?: string;
  async?: boolean;
}
export interface ClassBox {
  name: string;
  kind?: "class" | "interface" | "enum" | "abstract";
  fields?: string[];
  methods?: string[];
}
export interface ClassRel {
  a: string;
  b: string;
  type: "extends" | "implements" | "has" | "uses";
  label?: string;
}

export interface Design {
  id: string;
  area: Area;
  topic: string;
  title: string;
  tier: Tier;
  est: number;
  prompt: string;
  stages: Stage[];
  steer: [string, string][]; // [direction the interviewer pushes, what a strong answer covers]
  pitfalls: string[];
  arch?: { nodes: ArchNode[]; edges: ArchEdge[] };
  classes?: { boxes: ClassBox[]; rels: ClassRel[] };
  level?: string; // what separates L4 from L5 on this question
  refs?: Ref[];
  words?: string; // markdown "Words you'll meet" for first-time learners
  flow?: string; // markdown: how the 45 minutes of the interview go
  variants?: [string, string][]; // [a variation the interviewer may switch to, what changes]
  prereqs?: string[]; // course pages whose concepts this interview needs; it unlocks after the last one
  paths?: PathNode[]; // every direction the interviewer can steer into, as a tree
  extra?: boolean; // a company question (session 11): practice sections only, never a tree node or checkpoint
}

/** One branch of an interview: a variation, a deep-dive direction or a failure scenario, with follow-ups below it. */
export interface PathNode {
  id: string;
  kind: "deep" | "variation" | "failure";
  label: string; // what the interviewer asks or changes
  expect: string; // what a strong answer covers
  children?: PathNode[];
}

export type ItemKind = "topic" | "problem" | "design" | "mock" | "checkpoint";
export interface Item {
  id: string;
  kind: ItemKind;
  area: Area;
  topic: string;
  title: string;
  tier: Tier;
  est: number;
  href: string;
  optional?: boolean; // reachable and tracked, but outside the study plan (e.g. interview questions beyond a checkpoint's one)
  page?: string; // problems: the lesson page it sits on
  refresher?: boolean; // a lesson known from notes, kept short in the plan (lib/stage.ts)
  overview?: boolean; // a folder page (chapter with subtopic pages): done when its pages are, never rated or reviewed
}

export type Rating = 0 | 1 | 2 | 3; // again, hard, good, easy
export interface Progress {
  status: "todo" | "doing" | "done";
  rating?: Rating;
  conf?: number; // predicted confidence 1-5 before the attempt
  score?: number; // 0-100, AI or quiz score
  due?: string; // ISO date of next review
  ivl?: number; // days
  ease?: number;
  reps?: number;
  lapses?: number;
  time?: number; // seconds spent
  paths?: string[]; // interview questions: ids of interview-path nodes covered across mock attempts
  mocks?: number; // interview questions: completed mock interviews
  doneOn?: string; // ISO date the item was first finished: keeps it on that day's trail instead of pulling a new one in
  from?: "notes"; // finished before Ascent, and known from an imported document (lib/stage.ts)
  revisedOn?: string | null; // ISO date it was last gone over here; null = it was, and then blanked in a review
  heldTo?: string; // ISO date a quick check made its revision last to (lib/keep.ts)
  checkedOn?: string; // ISO date of its last quick check
  log?: string[]; // every time it was gone over, oldest first: "2026-12-27:2" (a rating), ":pass", ":read" or ":miss" (a quick check). What FSRS will learn from
  refreshed?: string; // ISO date a lesson known from notes was first gone over here: keeps it on that day's trail
  updated: number;
}
export interface Note {
  body: string;
  updated: number;
}
export interface DayLog {
  min: number;
  xp: number;
  done: number;
}
export interface Settings {
  name: string;
  weeks: number;
  hoursPerDay: number; // on weekdays, and on weekends too unless weekendHours is set
  weekendHours?: number; // Saturday and Sunday
  startDate: string;
  daysPerWeek: number;
  lang: "cpp" | "java" | "python" | "javascript";
  provider: "gemini" | "claude" | "openai" | "local";
  geminiModel: string;
  claudeModel: string;
  openaiModel: string;
  localModel: string;
  localUrl: string;
  focusMin: number;
  breakMin: number;
  blind: boolean; // hide topic tags while practising
  visuals?: VisualPrefs; // which visuals, animations and interactions to show
  glossary?: boolean; // hover definitions on technical words (default on)
  aim?: "date" | "all"; // when time is short: keep the last day and leave things out, or keep everything and move the last day (lib/plan-fit.ts)
  planSeen?: string; // the day on which the notice about a changed plan was closed
  trail?: TrailLog; // the last planned day and what was left over from it (lib/trail.ts)
  areas: Record<Area, boolean>;
  companies?: string[]; // company focus (req4): undefined = every company; see lib/focus.ts
  play?: PlayPrefs; // play tab filters (req4)
  chat?: { explain?: string; doubt?: string; crowd?: "show" | "hide"; crowdView?: "inline" | "separate"; anonymous?: boolean }; // req4: custom system prompts (lib/chat/prompts.ts) and community-chat display
  ai?: AiSettingsPatch; // developer mode and voice; merged with defaults by getAi()
  mockBookings?: MockBooking[]; // scheduled mocks (MI-X-4); synced with the profile
  reader?: Partial<ReaderPrefs>; // read-aloud narrator: voice, speed, follow, quiz handling
  ui?: UiPrefs; // small remembered layout choices
  mockPresets?: MockPreset[]; // saved mock-interview setups (newest first, at most 8)
  importConfig?: Partial<ImportConfig>; // document import: which steps, approvals and checkpoints to use
  career?: CareerPrefs; // Career settings approved 2026-12-12 (lib/career/config.ts resolves them over the defaults)
  profile?: ProfilePrefs; // Profile → Privacy settings (lib/profile/config.ts)
}
// Every key above is one row of the user_prefs table: register new keys in lib/prefs/registry.ts.

export interface UiPrefs {
  treeRail?: boolean; // contents rail beside lessons (default shown)
  notesHidden?: boolean; // sticky notes hidden on pages
  noteColor?: NoteColor; // colour of the next new sticky note
  theme?: "dark" | "light" | "device" | "sun"; // night, day, what the device is set to, or day from sunrise to sunset (default night)
  home?: string; // which home page, an id from lib/looks/catalogue.ts (default: the one set on the admin page)
  look?: string; // the site look, an id from lib/looks/catalogue.ts (default: the one set on the admin page)
  finish?: string; // how buttons, cards and fields are made, an id from lib/looks/catalogue.ts (default: the one set on the admin page)
  accent?: import("./looks/palettes").Accent; // the colour of the light, or a whole palette (lib/looks/palettes.ts)
  pane?: "open" | "auto"; // the menu: pinned open, or tucked away until you reach for it
}
export interface MockPreset { name: string; cfg: SessionConfig }

/** Play tab filters (req4): which areas, and whether to ask only about pages you've covered. */
export interface PlayPrefs {
  sound?: boolean; // game sound effects (default on)
  areas?: Area[]; // undefined = the areas you study (settings.areas)
  scope?: "covered" | "all"; // default "covered": pages marked done or in progress
  board?: "name" | "anon"; // daily leaderboard (req4 #20): opted in, under your name or anonymously; undefined = not joined
}

/** Visual preferences: a global level plus per-visual overrides (ids are widget ids). */
export interface VisualPrefs {
  mode: "all" | "collapsed" | "off"; // show visuals, show them folded, or hide them everywhere
  motion: "auto" | "reduced"; // auto follows the OS reduced-motion setting
  hidden: string[]; // visuals the learner hid one by one
}

/** A booked mock round; the full shape lives in lib/interview/core/booking.ts. */
export interface MockBooking { id: string; at: number; title: string; cfg: unknown; outOfCurriculum?: boolean; createdAt: number; startedAt?: number }

/** Stored shape of AI settings: anything missing falls back to the defaults in lib/interview/tasks.ts. */
export interface AiSettingsPatch {
  devMode?: boolean;
  preset?: string;
  tasks?: object;
  speech?: object;
  realtime?: object;
  budgetUsd?: number;
}

export interface Feedback {
  verdict: "correct" | "partial" | "incorrect";
  score: number;
  summary: string;
  bugs: string[];
  edgeCases: string[];
  complexity?: { time: string; space: string; optimal: boolean; note?: string };
  strengths: string[];
  improvements: string[];
  rubric?: Record<string, number>; // 1-4 each
  followUp?: string;
  level?: "brute" | "better" | "optimal"; // how good a correct approach is; the verdict is only about correctness
  nextStep?: string; // what to try next when a faster way exists
}
export interface Attempt {
  id: string;
  item: string;
  kind: string;
  input: string;
  feedback: Feedback | null;
  score: number | null;
  at: number;
}

/**
 * A quick-play drill: a 10–30 second micro-challenge. Authored in content/drills/, keyed by topic id.
 *   tf     true or false
 *   pick   fast multiple choice (chips)
 *   order  put the steps in order (authored in the correct order, shuffled at play time)
 *   match  tap-to-pair terms with their partners
 *   odd    odd one out
 *   blank  fill the ___ in a sentence
 *   bug    tap the buggy line of a snippet
 *   guess  estimate a number on a slider; within the tolerance counts
 *   recall say the answer in your head, reveal it, and grade yourself (revise-sheet prompts and flashcards; lib/bank.ts)
 */
export type Drill =
  | { kind: "tf"; s: string; t: boolean; why: string }
  | { kind: "pick"; q: string; options: string[]; answer: number; why: string; code?: string }
  | { kind: "order"; q: string; steps: string[]; why?: string }
  | { kind: "match"; q: string; pairs: [string, string][]; why?: string }
  | { kind: "odd"; q: string; items: string[]; odd: number; why: string }
  | { kind: "blank"; text: string; options: string[]; answer: number; why: string }
  | { kind: "bug"; q: string; code: string[]; line: number; why: string }
  | { kind: "guess"; q: string; min: number; max: number; answer: number; tol: number; unit?: string; log?: boolean; why: string }
  | { kind: "multi"; q: string; options: string[]; right: number[]; why: string } // tick every right one
  | { kind: "recall"; q: string; a: string };
export type DrillKind = Drill["kind"];
