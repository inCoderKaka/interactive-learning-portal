// How much an option's length gives the answer away, over every question with options (lesson and chapter quizzes,
// drills, games). A learner who always taps the longest option should do no better than one who guesses.
//   node scripts/ts.mjs scripts/audit-options.ts          the share per source, and the questions still giving it away
//   node scripts/ts.mjs scripts/audit-options.ts --json   those questions as JSON
import { DEEP } from "@/content/deep";
import { DRILLS } from "@/content/drills";
import { BIGO } from "@/content/games/bigo";
import { TRIVIA } from "@/content/games/trivia";
import { TOPICS } from "@/content";
import { lengthGap, telling } from "@/lib/options";
import type { Drill, Quiz } from "@/lib/types";

type Row = { src: string; page: string; q: string; options: string[]; answer: number; why: string };
const rows: Row[] = [];
const quiz = (src: string, page: string, qs: Quiz[] = []) => qs.forEach((q) => rows.push({ src, page, ...q }));
const drill = (src: string, page: string, d: Drill) => {
  if (d.kind === "pick") rows.push({ src, page, q: d.q, options: d.options, answer: d.answer, why: d.why });
  if (d.kind === "blank") rows.push({ src: `${src} blank`, page, q: d.text, options: d.options, answer: d.answer, why: d.why });
  if (d.kind === "odd") rows.push({ src: `${src} odd`, page, q: d.q, options: d.items, answer: d.odd, why: d.why });
};
for (const [id, d] of Object.entries(DEEP)) quiz("page quiz", id, d.quiz);
for (const t of TOPICS) if (!DEEP[t.id]) quiz("chapter quiz", t.id, t.quiz);
for (const [id, ds] of Object.entries(DRILLS)) ds.forEach((d) => drill("drill", id, d));
BIGO.forEach((d) => drill("big-o", "big-o", d));
TRIVIA.forEach(([id, d]) => drill("trivia", id, d));

const bad = rows.filter(telling);
if (process.argv.includes("--json")) console.log(JSON.stringify(bad));
else {
  const by = Map.groupBy(rows, (r) => r.src);
  for (const [src, rs] of by) {
    const longest = rs.filter((r) => lengthGap(r) > 0).length, chance = rs.reduce((n, r) => n + 1 / r.options.length, 0);
    console.log(`${src.padEnd(14)} ${String(rs.length).padStart(5)} questions, the answer is the longest option in ${Math.round((100 * longest) / rs.length)}% (guessing: ${Math.round((100 * chance) / rs.length)}%), gives it away: ${rs.filter(telling).length}`);
  }
  const four = rows.filter((r) => r.options.length === 4);
  console.log(`place of the answer among four options: ${[0, 1, 2, 3].map((k) => `${"ABCD"[k]} ${Math.round((100 * four.filter((r) => r.answer === k).length) / four.length)}%`).join(", ")}`);
  if (process.argv.includes("--list")) for (const r of bad) console.log(`\n${r.src} ${r.page}: ${r.q}\n${r.options.map((o, i) => `  ${i === r.answer ? "*" : " "} ${o}`).join("\n")}`);
}
