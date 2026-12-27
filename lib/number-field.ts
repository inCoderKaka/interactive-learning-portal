// What a typed number means, while typing and on leaving the field (components/NumberField.tsx). Pure module.

const read = (t: string, decimal?: boolean) => { const n = t.trim() === "" ? NaN : Number(t); return Number.isFinite(n) ? (decimal ? n : Math.round(n)) : null; };
/** Safe to save while still typing: a number inside the limits, else null ("8" on the way to "800"). */
export const typedNumber = (t: string, min: number, max: number, decimal?: boolean) => { const n = read(t, decimal); return n !== null && n >= min && n <= max ? n : null; };
/** On leaving the field: the nearest allowed number, or null when it was left empty. */
export const settleNumber = (t: string, min: number, max: number, decimal?: boolean) => { const n = read(t, decimal); return n === null ? null : Math.min(max, Math.max(min, n)); };
