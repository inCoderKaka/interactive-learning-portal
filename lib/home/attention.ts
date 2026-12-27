// "Needs you": everything that is waiting, from both mountains, in one list. The most pressing comes first: something with
// a date you can't move (an interview, an offer), then what is late, then what gets worse by waiting, then nudges. The job
// hunt's rows are added by components/home/HuntFeed.tsx, so Learn doesn't carry the career code. Pure module.
export type Mark = "interview" | "offer" | "step" | "pace" | "report" | "lead" | "streak" | "review" | "keep" | "retry" | "plan" | "weak" | "mistake" | "round" | "account";
/** at: lower is more pressing. hard: it has a date that won't move */
export interface Need { id: string; at: number; mark: Mark; title: string; sub: string; href: string; go: string; hard?: boolean }
export const AT = { interview: 0, offer: 8, late: 20, streak: 25, due: 30, plan: 35, keep: 38, review: 40, pace: 50, lead: 55, retry: 60, report: 65, weak: 70, mistake: 72, account: 75, round: 80 } as const;
export const inOrder = (rows: Need[]) => [...rows].sort((a, b) => a.at - b.at || a.id.localeCompare(b.id));

const s = (n: number) => (n === 1 ? "" : "s"), time = (m: number) => (m < 60 ? `${m} minutes` : `${Math.floor(m / 60)}h${m % 60 ? ` ${m % 60}m` : ""}`);
export interface LearnState {
  hour: number; streak: { cur: number; doneToday: boolean };
  /** cards due, how many fit one session, and how long the oldest has waited */ due: number; session: number; waited: number;
  retry: number; /** the plan's last day has passed with things still open */ planOver: boolean; /** the plan had to change, and you haven't been told */ planNews: boolean;
  weak: { title: string; why: string; href: string } | null; mistake: { title: string; times: number; href: string } | null;
  /** quick checks for today: revised things that would fade */ keep?: number;
  roundDone: boolean; roundStreak: number; /** finished things that exist only in this browser */ unsaved: number;
}
export function learnNeeds(o: LearnState): Need[] {
  const out: Need[] = [], n = Math.min(o.due, o.session);
  if (o.streak.cur >= 2 && !o.streak.doneToday && o.hour >= 17) out.push({ id: "streak", at: AT.streak, mark: "streak", title: `Keep your ${o.streak.cur}-day run going`, sub: "Ten minutes, or one finished stop, before midnight", href: "/play", go: "Play a round" });
  if (o.planOver) out.push({ id: "plan", at: AT.plan, mark: "plan", title: "Your plan has reached its last day", sub: "There is still material left. Give it more weeks, or start a new one", href: "/roadmap", go: "Change the plan" });
  else if (o.planNews) out.push({ id: "news", at: AT.plan, mark: "plan", title: "Your plan has changed", sub: "Some things were left over, and it has made room for them", href: "/learn/today", go: "See how" });
  if (o.keep) out.push({ id: "keep", at: AT.keep, mark: "keep", title: `${o.keep} quick check${s(o.keep)}, so what you revised doesn’t fade`, sub: `About ${o.keep === 1 ? "a minute" : `${o.keep} minutes`}. A short note and three easy questions each, or just listen`, href: "/review/quick", go: "Keep them" });
  if (n) out.push({ id: "review", at: AT.review, mark: "review", title: `${n} card${s(n)} to review`, sub: `About ${time(n * 3)}. Each one you remember moves you up the climb`, href: "/review", go: "Review" });
  if (o.retry) out.push({ id: "retry", at: AT.retry, mark: "retry", title: `${o.retry} question${s(o.retry)} you missed, ready to try again`, sub: "Get one right twice and it’s gone", href: "/play", go: "Try again" });
  if (o.weak) out.push({ id: "weak", at: AT.weak, mark: "weak", title: `${o.weak.title} needs another look`, sub: o.weak.why, href: o.weak.href, go: "Open it" });
  if (o.mistake) out.push({ id: "mistake", at: AT.mistake, mark: "mistake", title: `A mistake that keeps coming back: ${o.mistake.title.toLowerCase()}`, sub: `${o.mistake.times} times lately. A short round on it helps`, href: o.mistake.href, go: "Practise it" });
  if (o.unsaved >= 3) out.push({ id: "account", at: AT.account, mark: "account", title: "What you’ve finished is only in this browser", sub: "A free account keeps them, and lets you carry on from another device", href: "/login?new", go: "Create one" });
  if (!o.roundDone) out.push({ id: "round", at: AT.round, mark: "round", title: "Today’s quick round", sub: o.roundStreak ? `7 questions, 2 minutes. You’ve played ${o.roundStreak} day${s(o.roundStreak)} running` : "7 questions, 2 minutes", href: "/play", go: "Play" });
  return out;
}
