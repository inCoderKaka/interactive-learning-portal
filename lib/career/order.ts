// The order people read a career in: what you do now first, then back in time. Used by My details, resumes and portfolios.
// Pure module (no aliases) so `node --test` can run it.
import { normDate } from "./identity.ts";

type Dated = { start?: string; end?: string; date?: string };
const key = (d: string | undefined) => { const n = normDate(d); return n === "present" ? "9999-99" : /^\d{4}$/.test(n) ? `${n}-00` : /^\d{4}-\d{2}$/.test(n) ? n : ""; };

/** Newest first: current ones, then by end date, then by start date. Undated ones keep their order at the end. */
export function newestFirst(a: Dated, b: Dated): number {
  const ea = key(a.end ?? a.date) || key(a.start), eb = key(b.end ?? b.date) || key(b.start);
  if (ea !== eb) return !ea ? 1 : !eb ? -1 : eb.localeCompare(ea);
  return key(b.start).localeCompare(key(a.start));
}
