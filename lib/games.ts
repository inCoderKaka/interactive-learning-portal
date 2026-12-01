/**
 * Arcade games (session 11): quick, themed rounds built on the drill engine.
 *   bigo     Big-O blitz: snippet → complexity, 60 seconds
 *   pattern  Pattern spotter: a problem in plain words → the technique, three lives
 *   numbers  Numbers & estimation: latency, powers of two, capacity maths, 10 sliders
 *   terms    Term match: glossary terms ↔ meanings, 60 seconds
 *   trivia   Company trivia: levels, values and loop facts, 10 questions
 * Pure functions over content; the arcade page runs them through QuickPlay.
 */
import { GLOSSARY, type Gloss } from "@/content/glossary";
import { PROBLEMS, topicById } from "@/content";
import { BIGO } from "@/content/games/bigo";
import { NUMBERS } from "@/content/games/numbers";
import { TRIVIA } from "@/content/games/trivia";
import { shuffle } from "./drills";
import type { Entry } from "./play";
import type { Area, Drill } from "./types";

export type GameId = "bigo" | "pattern" | "numbers" | "terms" | "trivia";
export interface GameDef { id: GameId; title: string; blurb: string; mode: "lightning" | "survival" | "topic"; color: string; build: (area?: Area) => Entry[] }

const firstSentence = (s: string, max = 150) => { const t = s.split(/(?<=[.!?])\s/)[0]; return t.length > max ? t.slice(0, max - 1).trimEnd() + "…" : t; };

/** Pattern spotter: each curated problem's own (hand-written) statement → its technique page, with three wrong pages. */
export function patternDrills(): Entry[] {
  const withPage = PROBLEMS.filter((p) => p.statement && p.sub && topicById.get(p.sub));
  const pages = [...new Set(withPage.map((p) => p.sub!))];
  return withPage.map((p) => {
    const right = topicById.get(p.sub!)!;
    const others = shuffle(pages.filter((x) => x !== p.sub && topicById.get(x)!.chapter !== right.chapter)).slice(0, 3).map((x) => topicById.get(x)!.title);
    const options = shuffle([right.title, ...others]);
    const d: Drill = { kind: "pick", q: `Which technique fits? "${firstSentence(p.statement, 220)}"`, options, answer: options.indexOf(right.title), why: `${p.title}: ${right.title}. ${right.blurb ? firstSentence(right.blurb, 140) : ""}`.trim() };
    return { d, topic: right.id };
  });
}

/** Term match: four glossary terms of one area against short definitions. */
export function termDrills(area?: Area, rounds = 30): Entry[] {
  const fits = (g: Gloss) => (!area || g.area === area || (!g.area && area === "hld")) && g.t.length <= 28;
  const pool = shuffle(GLOSSARY.filter(fits));
  const topicFor: Record<Area, string> = { dsa: "complexity", hld: "hld-framework", lld: "lld-framework", ai: "ai-ml-basics", craft: "craft-hiring" };
  const out: Entry[] = [];
  for (let i = 0; i + 4 <= pool.length && out.length < rounds; i += 4) {
    const four = pool.slice(i, i + 4);
    const defs = four.map((g) => firstSentence(g.d, 90));
    if (new Set(defs).size < 4 || new Set(four.map((g) => g.t.toLowerCase())).size < 4) continue;
    const a = four[0].area ?? "hld";
    out.push({ d: { kind: "match", q: "Match each term to its meaning", pairs: four.map((g, k) => [g.t, defs[k]] as [string, string]) }, topic: topicFor[a] });
  }
  return out.length < 3 && area ? termDrills(undefined, rounds) : out;
}

export const GAMES: GameDef[] = [
  { id: "bigo", title: "Big-O blitz", blurb: "Read the snippet, call its complexity. 60 seconds.", mode: "lightning", color: "var(--color-dsa)", build: () => BIGO.map((d) => ({ d, topic: "big-o" })) },
  { id: "pattern", title: "Pattern spotter", blurb: "A problem in plain words: which technique cracks it? Three lives.", mode: "survival", color: "var(--color-accent)", build: () => patternDrills() },
  { id: "numbers", title: "Numbers & estimation", blurb: "Latency numbers, powers of two, back-of-envelope maths. Get the order of magnitude.", mode: "topic", color: "var(--color-hld)", build: () => shuffle(NUMBERS).slice(0, 10).map((d) => ({ d, topic: "latency-numbers" })) },
  { id: "terms", title: "Term match", blurb: "Pair the words with what they mean, four at a time. 60 seconds.", mode: "lightning", color: "var(--color-ai)", build: (area) => termDrills(area) },
  { id: "trivia", title: "Company trivia", blurb: "Levels, values and loop quirks from 45 companies. 10 questions.", mode: "topic", color: "var(--color-craft)", build: () => shuffle(TRIVIA).slice(0, 10).map(([topic, d]) => ({ d, topic })) },
];
export const gameById = new Map(GAMES.map((g) => [g.id, g]));
