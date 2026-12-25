/** Options of a question: neither their length nor their place may give the answer away. See scripts/audit-options.ts. */
type Opts = { options: string[]; answer: number };
/** What is read, not typed: markdown marks and TeX commands don't count. */
const len = (s: string) => s.replace(/[`*$\\{}]/g, "").trim().length;

/** How many characters longer the right option is than the longest wrong one (negative when it isn't the longest). */
export const lengthGap = ({ options, answer }: Opts) => len(options[answer]) - Math.max(...options.filter((_, i) => i !== answer).map(len));

/** The right option stands out by its length alone: clearly longer than every wrong one. */
export const telling = (q: Opts) => {
  const gap = lengthGap(q), right = len(q.options[q.answer]);
  return gap > 6 && gap / right > 0.18;
};

const hash = (s: string) => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; return Math.imul(h, 2246822507) >>> 0; };
/** Options that only make sense after the others: "Both", "All of them", "None". */
const LAST = /^\*?(both|all of (them|these|the above)|none( of (them|these|the above))?|neither|either)\b\W*$/i;
/**
 * Options in a mixed order that is the same on every visit and doesn't depend on the order they were written in
 * (writers put the right one second far too often). The right option carries a leading "*", which is removed.
 */
export function mix(question: string, marked: string[]): { options: string[]; answer: number } {
  const bare = (o: string) => o.replace(/^\*/, "");
  const at = (o: string) => (LAST.test(o) ? Infinity : hash(`${question}\n${bare(o)}`));
  const xs = [...marked].sort((a, b) => { const x = at(a), y = at(b); return x === y ? 0 : x - y; });
  return { options: xs.map(bare), answer: xs.findIndex((o) => o.startsWith("*")) };
}
