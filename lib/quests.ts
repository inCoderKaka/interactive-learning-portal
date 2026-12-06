/**
 * Weekly quests (req4 #20): three small goals each week (Monday to Sunday), the same three for everyone in a given
 * week. Each finished quest pays XP once; finishing all three adds a bonus and the week's badge.
 */
import { hash } from "./drills";
import { getPlay, thisWeek, updatePlay, type PlayState, type Week } from "./play";

export interface Quest { id: string; title: string; target: number; xp: number; of: (w: Week) => number }
const Q: Record<string, Quest> = {
  days5: { id: "days5", title: "Play on 5 different days", target: 5, xp: 25, of: (w) => w.days.length },
  daily4: { id: "daily4", title: "Finish the daily round 4 times", target: 4, xp: 25, of: (w) => w.daily },
  good3: { id: "good3", title: "Score 80%+ on 3 different topics", target: 3, xp: 30, of: (w) => w.good.length },
  warm3: { id: "warm3", title: "Do 3 fresh warm-ups", target: 3, xp: 25, of: (w) => w.warmups },
  clear10: { id: "clear10", title: "Clear 10 from your mistakes deck", target: 10, xp: 30, of: (w) => w.cleared },
  answer150: { id: "answer150", title: "Answer 150 questions", target: 150, xp: 30, of: (w) => w.answered },
};
const SLOTS = [["days5", "daily4"], ["good3", "warm3"], ["clear10", "answer150"]];
export const BONUS_XP = 50;

/** The week's three quests. */
export const questsFor = (week: string): Quest[] => SLOTS.map((s, i) => Q[s[hash(`${week}:${i}`) % s.length]]);

export interface QuestView extends Quest { n: number; done: boolean }
export function questView(s: PlayState): { week: Week; list: QuestView[]; all: boolean; badge: boolean } {
  const week = thisWeek(s);
  const list = questsFor(week.id).map((q) => { const n = Math.min(q.target, q.of(week)); return { ...q, n, done: n >= q.target }; });
  return { week, list, all: list.every((q) => q.done), badge: s.badges.includes(week.id) };
}

/** Pay out any finished, unclaimed quests (and the badge). Returns what was paid so the caller can celebrate. */
export function claimQuests(addXp: (n: number, why?: string) => void): { quests: Quest[]; badge: boolean } {
  const v = questView(getPlay()); // fresh state, so a repeated call (e.g. a re-run effect) can't pay twice
  const fresh = v.list.filter((q) => q.done && !v.week.claimed.includes(q.id));
  const badge = v.all && !v.badge;
  if (!fresh.length && !badge) return { quests: [], badge: false };
  updatePlay((p) => {
    const w = thisWeek(p);
    return { ...p, week: { ...w, claimed: [...w.claimed, ...fresh.map((q) => q.id)] }, badges: badge ? [...p.badges, w.id] : p.badges };
  });
  for (const q of fresh) addXp(q.xp, `Weekly quest: ${q.title}`);
  if (badge) addXp(BONUS_XP, "Weekly quests: all three done");
  return { quests: fresh, badge };
}
