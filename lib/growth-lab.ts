/** Work done by the usual complexity classes, as log10 of the number of steps (2ⁿ would overflow otherwise). */
export const SIZES = [10, 20, 100, 1000, 10_000, 100_000, 1_000_000];
export type Cls = "log" | "n" | "nlogn" | "n2" | "n3" | "2n" | "fact";
export const CLASSES: { id: Cls; name: string; say: string; example: string }[] = [
  { id: "log", name: "O(log n)", say: "log n", example: "binary search: halve what is left" },
  { id: "n", name: "O(n)", say: "n", example: "look at every item once" },
  { id: "nlogn", name: "O(n log n)", say: "n log n", example: "sorting" },
  { id: "n2", name: "O(n²)", say: "n squared", example: "compare every pair" },
  { id: "n3", name: "O(n³)", say: "n cubed", example: "try every group of three" },
  { id: "2n", name: "O(2ⁿ)", say: "2 to the n", example: "try every subset" },
  { id: "fact", name: "O(n!)", say: "n factorial", example: "try every order" },
];
const L = Math.log10;
export function steps(c: Cls, n: number): number {
  if (c === "log") return L(Math.log2(n));
  if (c === "n") return L(n);
  if (c === "nlogn") return L(n * Math.log2(n));
  if (c === "n2") return 2 * L(n);
  if (c === "n3") return 3 * L(n);
  if (c === "2n") return n * L(2);
  let s = 0; for (let i = 2; i <= n; i++) s += L(i); return s;
}
const r = (x: number) => (x < 10 ? Math.round(x * 10) / 10 : Math.round(x)).toLocaleString("en");
/** log10 of the steps → a time a person can picture, at 10⁸ steps a second. */
export function timeWords(log: number): string {
  const sec = log - 8;
  if (sec > 17.6) return "longer than the universe is old";
  const t = 10 ** sec;
  if (t < 1e-6) return "under a microsecond"; if (t < 1e-3) return `${r(t * 1e6)} microseconds`; if (t < 1) return `${r(t * 1e3)} ms`;
  if (t < 60) return `${r(t)} s`; if (t < 3600) return `${r(t / 60)} minutes`; if (t < 86400) return `${r(t / 3600)} hours`; if (t < 3.156e7) return `${r(t / 86400)} days`;
  const y = t / 3.156e7; return y < 1e6 ? `${r(y)} years` : y < 1e9 ? `${r(y / 1e6)} million years` : `${r(y / 1e9)} billion years`;
}
