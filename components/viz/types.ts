/**
 * What a step player can draw. Every step is one frame: a picture (one or more of the shapes below), a short phrase
 * naming what just happened, a sentence that explains it, and the code line that is running.
 */
export type S = "cur" | "done" | "front" | "bad" | "dim" | "hit";
/** A row of boxes (an array). idx: print the position under each box. */
export interface Row { label?: string; cells: (string | number)[]; hi?: Record<number, S>; ptr?: Record<string, number>; range?: [number, number]; idx?: boolean }
export interface GNode { id: string; x: number; y: number; label?: string; sub?: string; s?: S }
export interface GEdge { a: string; b: string; w?: number | string; s?: S; dir?: boolean }
/** Values as bars standing on a line. box: a rectangle laid over them (water, the largest rectangle, a window). */
export interface Bars { vals: number[]; hi?: Record<number, S>; ptr?: Record<string, number>; base?: number; top?: (string | number)[]; below?: (string | number)[]; box?: { from: number; to: number; h?: number; s?: S; label?: string; mid?: boolean }[]; level?: { y: number; label: string } }
/** Ranges as bars on a time line. at: a vertical line sweeping over them. */
export interface Spans { min: number; max: number; lanes: { label?: string; items: { a: number; b: number; label?: string; s?: S }[] }[]; at?: { x: number; label: string } }
/** A container drawn as the thing it is: a stack you can only touch at the top, a queue with two ends, a bag, a lookup table. */
export interface Hold { kind: "stack" | "queue" | "bag" | "map"; name: string; items: { v: string | number; s?: S }[]; hint?: string }
/** Jumps along a number line. */
export interface Hops { n: number; cells?: (string | number)[]; hi?: Record<number, S>; hops: { a: number; b: number; label?: string; s?: S }[]; ptr?: Record<string, number> }
export interface Step {
  note: string;
  /** A few words that name what just happened: "Half thrown away". */
  tag?: [string, S?];
  /** Which code line runs: the word after #@ on that line (or several). */
  at?: string | string[];
  rows?: Row[];
  graph?: { nodes: GNode[]; edges: GEdge[] };
  grid?: { cells: (string | number)[][]; s?: (S | undefined)[][]; rowH?: string[]; colH?: string[]; arrows?: [[number, number], [number, number]][] };
  bars?: Bars;
  spans?: Spans;
  hops?: Hops;
  hold?: Hold[];
  vars?: Record<string, string | number>;
  /** Asked before moving past this step in predict mode: what happens next? The next step reveals it. */
  ask?: { q: string; options: string[]; answer: number; why?: string };
}
export interface Algo {
  title: string;
  about: string;
  /** Python. A line may end in "#@name", which steps point at with `at`. */
  code?: string;
  /** What the colours mean here. */
  key?: [S, string][];
  steps: () => Step[];
}

export const hi = (pairs: [number, S | undefined][]) => Object.fromEntries(pairs.filter(([, s]) => s)) as Record<number, S>;
export const span = (a: number, b: number, s: S) => hi(Array.from({ length: Math.max(0, b - a + 1) }, (_, i) => [a + i, s]));
/** Splits a code sample into its lines and the names the steps use for them. */
export const codeLines = (code: string) => code.replace(/^\n|\s+$/g, "").split("\n").map((l) => { const m = /^(.*?)\s*#@([\w-]+)$/.exec(l); return m ? { text: m[1], at: m[2] } : { text: l, at: undefined }; });
