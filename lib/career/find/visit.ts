// "New since your last visit": a visit ends after four quiet hours, so a reload or a second tab doesn't make everything old.
const KEY = "ascent:career:visit", GAP = 4 * 3_600_000;
export interface Visit { /** when the visit before this one ended; 0 on the first */ last: number; /** the latest moment of this one */ now: number }
export const nextVisit = (v: Visit | null, at: number): Visit => (!v ? { last: 0, now: at } : at - v.now > GAP ? { last: v.now, now: at } : { last: v.last, now: Math.max(at, v.now) });
let mine: Visit | null = null;
/** marks this moment as part of a visit; returns when the last one ended */
export function visit(): number {
  if (typeof localStorage === "undefined") return 0;
  let v: Visit | null = mine; try { v = JSON.parse(localStorage.getItem(KEY) ?? "null") ?? mine; } catch { /* unreadable: start again */ }
  mine = nextVisit(v, Date.now()); try { localStorage.setItem(KEY, JSON.stringify(mine)); } catch { /* storage full or blocked */ }
  return mine.last;
}
/** "Monday", "yesterday", "12 Nov": when that was, said the way people say it */
export function sinceLabel(last: number, now = Date.now()): string {
  const day = (t: number) => new Date(new Date(t).toDateString()).getTime(), d = Math.round((day(now) - day(last)) / 86_400_000);
  return d <= 0 ? "earlier today" : d === 1 ? "yesterday" : d < 7 ? new Date(last).toLocaleDateString("en-IN", { weekday: "long" }) : new Date(last).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}
