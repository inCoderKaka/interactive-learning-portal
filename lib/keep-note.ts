// What a quick check shows and asks, put together from what is already written: a lesson's revise sheet and quiz, a problem's
// approaches, a design's follow-up questions. No AI, so it is instant and free. The same day gives the same check; `turn` a new one.
import { PROBLEMS, problemById, topicById } from "@/content";
import { qid, quizDrill, recallLines } from "./bank";
import { loadDeepFile } from "./deep";
import { loadDesign, loadDesigns } from "./designs";
import type { Focus } from "./focus";
import { dice, factMulti, factPick, plain, type Fact } from "./keep";
import { shuffle } from "./drills";
import type { Entry } from "./play";
import type { Approach, Design, Drill, Item, Problem, Quiz } from "./types";

export interface Check {
  /** what is asked, above the note */ lead?: string;
  /** the note: a short label and what to remember */ facts: Fact[];
  trap?: string; math: boolean;
  /** what is read aloud, one part at a time: the opening, each fact, then the trap */ say: string[];
  qs: Entry[];
}
const NOTE = 6;

/** the facts and quiz of a lesson page */
async function lesson(id: string, f: Focus): Promise<{ facts: Fact[]; quiz: Quiz[]; traps: string[] } | null> {
  const t = topicById.get(id); if (!t) return null;
  const d = t.deepFile ? (await loadDeepFile(t.deepFile))[id] : undefined, revise = d?.revise ?? t.revise;
  const facts = revise ? recallLines(revise, f).flatMap((x): Fact[] => (x.kind === "recall" ? [[x.q, x.a]] : [])) : [];
  return { facts: facts.length >= 3 ? facts : [...facts, ...(t.cards ?? []).map(([q, a]): Fact => [q, a])], quiz: d?.quiz ?? t.quiz, traps: d?.pitfalls ?? t.pitfalls };
}
const compact = <T,>(l: (T | null | undefined)[]) => l.filter((x): x is T => x != null);

/** three questions on a lesson, and the note that answers them */
function fromLesson(l: NonNullable<Awaited<ReturnType<typeof lesson>>>, r: () => number): { facts: Fact[]; ds: Drill[]; trap?: string } {
  const mixed = shuffle(l.facts, r), quiz = shuffle(l.quiz, r).map(quizDrill), asked = mixed.find((f) => factPick(f, l.facts.filter((x) => x !== f), dice("try")));
  // the note holds what is asked about first, then fills up; it keeps the order of the sheet, which is the order of the lesson
  const one = asked && factPick(asked, l.facts.filter((x) => x !== asked), r), pool = mixed.filter((f) => f !== asked), many = factMulti(pool.slice(0, NOTE - 1), r) ?? factMulti(pool, r);
  const keep = new Set(compact([asked, ...pool]).slice(0, NOTE)), ds = compact([quiz[0], one, many]);
  for (const q of quiz.slice(1)) if (ds.length < 3) ds.push(q);
  return { facts: l.facts.filter((f) => keep.has(f)), ds, trap: l.traps.length ? l.traps[Math.floor(r() * l.traps.length)] : undefined };
}

const cost = (a: Approach) => /^O\(.+\)$/.test(a.time.trim());
const COSTS = ["O(1)", "O(log n)", "O(n)", "O(n log n)", "O(n²)", "O(2ⁿ)"];
const tight = (s: string) => s.replace(/\s/g, "").replace(/\^2/g, "²").toLowerCase();
/** which technique, which idea, what it costs */
function problemQs(p: Problem, r: () => number): Drill[] {
  const best = p.approaches[0], home = p.sub ? topicById.get(p.sub) : undefined, others = shuffle(PROBLEMS.filter((x) => x.id !== p.id && x.sub && x.approaches.length), r), out: Drill[] = [];
  if (home && p.statement) {
    const titles = [...new Set(others.flatMap((x) => { const t = topicById.get(x.sub!); return t && t.chapter !== home.chapter ? [t.title] : []; }))].slice(0, 3), options = shuffle([home.title, ...titles], r);
    if (titles.length === 3) out.push({ kind: "pick", q: "Which technique cracks it?", options, answer: options.indexOf(home.title), why: "" });
  }
  if (best?.idea) { const idea = factPick(["What is the main idea?", best.idea], others.filter((x) => topicById.get(x.sub!)?.chapter !== home?.chapter).slice(0, 30).map((x) => ["", x.approaches[0].idea] as Fact), r); if (idea) out.push(idea); }
  if (best && cost(best)) { const right = plain(best.time), wrong = shuffle(COSTS.filter((c) => tight(c) !== tight(right)), r).slice(0, 3), options = shuffle([right, ...wrong], r); out.push({ kind: "pick", q: `How long does “${plain(best.name)}” take?`, options, answer: options.indexOf(right), why: "" }); }
  return out;
}
function designQs(d: Design, all: Design[], r: () => number): Drill[] {
  const steer = shuffle(d.steer, r), more = shuffle(all.filter((x) => x.area === d.area && x.id !== d.id && x.topic !== d.topic), r).slice(0, 12).flatMap((x) => x.steer), many = factMulti(steer, r);
  const picks = compact(steer.map((s) => factPick(s, [...d.steer.filter((x) => x !== s), ...(d.steer.length < 4 ? more : [])], r))); return [...picks.slice(0, many ? 2 : 3), ...(many ? [many] : [])];
}

export async function checkOf(item: Item, custom: Problem[], today: string, turn = 0, f: Focus = null): Promise<Check> {
  const r = dice(`${item.id}:${today}:${turn}`), design = item.kind === "design" ? await loadDesign(item.id) : undefined, problem = item.kind === "problem" ? custom.find((x) => x.id === item.id) ?? problemById.get(item.id) : undefined;
  let lead: string | undefined, facts: Fact[] = [], trap: string | undefined, ds: Drill[] = [], page = item.kind === "topic" ? item.id.slice(2) : problem?.sub ?? item.page ?? item.topic;
  if (design) { lead = design.prompt; facts = design.steer; trap = design.pitfalls[0]; ds = designQs(design, await loadDesigns(), r); page = design.topic; }
  else {
    if (problem) {
      lead = problem.statement ? problem.statement.split("\n\n")[0] : undefined; ds = problemQs(problem, r);
      facts = problem.approaches.slice(0, 3).map((a): Fact => [a.name, `${a.idea}${/[.!?]$/.test(a.idea) ? "" : "."}${cost(a) ? ` ${a.time} time, ${a.space} space.` : ""}`]);
      if (problem.twists[0]) facts.push(["A twist to expect", problem.twists[0]]);
    }
    if (ds.length < 3) { // a lesson, or a problem without a write-up of its own: ask about its technique
      const l = await lesson(page, f) ?? await lesson(item.topic, f);
      if (l) { const x = fromLesson(l, r); if (!facts.length) { facts = x.facts; trap = x.trap; } ds = [...ds, ...x.ds].slice(0, 3); }
    }
  }
  const t = topicById.get(page), ch = t?.chapter ?? t?.id ?? item.topic, bit = ([q, a]: Fact) => `${plain(q)}${/[?:.!]$/.test(plain(q)) ? "" : "."} ${a}`;
  return { lead, facts, trap, math: item.area === "ai", say: [`${item.title}. ${lead ?? ""}`.trim(), ...facts.map(bit), ...(trap ? [`One trap: ${trap}`] : [])], qs: ds.map((d) => ({ d, topic: t?.id ?? item.topic, chapter: ch, id: qid(t?.id ?? item.topic, d), src: "quiz" as const })) };
}
