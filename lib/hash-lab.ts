/** The arithmetic behind the hash table lab: a hash small enough to check in your head. */
export const letterValue = (c: string) => c.toLowerCase().charCodeAt(0) - 96;
export const clean = (s: string) => s.toLowerCase().replace(/[^a-z]/g, "").slice(0, 8);
export type Rule = "sum" | "first" | "length";
export const hashOf = (name: string, rule: Rule = "sum") =>
  rule === "length" ? name.length : rule === "first" ? letterValue(name) : [...name].reduce((s, c) => s + letterValue(c), 0);
export const lockersFor = (names: string[], m: number, rule: Rule = "sum") => {
  const l: string[][] = Array.from({ length: m }, () => []);
  for (const n of names) l[hashOf(n, rule) % m].push(n);
  return l;
};
/** Names compared when you look for each stored name once: 1 for the first in a locker, 2 for the second, and so on. */
export const averageLook = (l: string[][]) => {
  const n = l.reduce((s, x) => s + x.length, 0);
  return n ? l.reduce((s, x) => s + (x.length * (x.length + 1)) / 2, 0) / n : 0;
};
export const MAX_LOAD = 0.75;
/** Five of these fit without sharing, then Amy meets Gus; the seventh name pushes 8 lockers over the limit. */
export const FEW = ["ben", "kim", "gus", "pia"];
export const SEVEN = ["ben", "kim", "gus", "amy", "pia", "ana", "dee"];
export const MANY = ["ben", "kim", "gus", "amy", "pia", "ana", "dee", "rob", "cy", "hal", "joe", "ned", "tim", "sam", "eve", "leo", "una", "max", "ola", "zoe", "ivy", "fay", "tom", "lia"];
