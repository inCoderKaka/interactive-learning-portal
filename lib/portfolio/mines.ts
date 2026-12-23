// The mines game on the Old computer. Pure rules, so they can be tested: a field is a list of cells, row by row.
export const W = 9, H = 9, MINES = 10;
export interface Cell { mine: boolean; near: number; open: boolean; flag: boolean }
export interface Field { cells: Cell[]; laid: boolean; over: "won" | "lost" | null }
export const newField = (): Field => ({ cells: Array.from({ length: W * H }, () => ({ mine: false, near: 0, open: false, flag: false })), laid: false, over: null });
export const around = (i: number): number[] => { const x = i % W, y = Math.floor(i / W), out: number[] = []; for (let b = y - 1; b <= y + 1; b++) for (let a = x - 1; a <= x + 1; a++) if ((a !== x || b !== y) && a >= 0 && b >= 0 && a < W && b < H) out.push(b * W + a); return out; };

/** mines go down after the first click, so that it and the cells beside it are always free */
function lay(f: Field, first: number, random: () => number): Field {
  const safe = new Set([first, ...around(first)]), free = f.cells.map((_, i) => i).filter((i) => !safe.has(i)); for (let i = free.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [free[i], free[j]] = [free[j], free[i]]; }
  const at = new Set(free.slice(0, MINES)); return { ...f, laid: true, cells: f.cells.map((c, i) => ({ ...c, mine: at.has(i), near: around(i).filter((n) => at.has(n)).length })) };
}
export function dig(field: Field, i: number, random: () => number = Math.random): Field {
  if (field.over || field.cells[i].open || field.cells[i].flag) return field;
  const f = field.laid ? field : lay(field, i, random), cells = f.cells.map((c) => ({ ...c }));
  if (cells[i].mine) return { ...f, over: "lost", cells: cells.map((c) => (c.mine ? { ...c, open: true } : c)) };
  const next = [i]; while (next.length) { const k = next.pop()!, c = cells[k]; if (c.open || c.flag) continue; c.open = true; if (!c.near) next.push(...around(k)); }
  return { ...f, cells, over: cells.every((c) => c.open || c.mine) ? "won" : null };
}
export const flag = (f: Field, i: number): Field => (f.over || f.cells[i].open ? f : { ...f, cells: f.cells.map((c, k) => (k === i ? { ...c, flag: !c.flag } : c)) });
