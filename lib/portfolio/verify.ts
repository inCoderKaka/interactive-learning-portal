// Practice-verified marks (req6 §4.4, P13): a small check on a skill when your profile shows it *strong* (with enough
// evidence) or its chapter has a gold medal. Worked out in the editor and written into the saved version, so the public
// page never reads your profile. Never shows weaknesses: a skill without proof simply has no mark.
import { topicById } from "@/content";
import { masteryOf } from "@/lib/mastery";
import type { PlayState } from "@/lib/play";
import { skillKeyForTopic } from "@/lib/profile/keys";
import type { ProfileModel } from "@/lib/profile/model";
import type { PortfolioContent, PSection } from "./model";

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** The learning page a skill name points to (its title names the skill), if any. */
export function topicForSkill(name: string): string | null {
  const n = name.trim().toLowerCase();
  if (n.length < 2) return null;
  const re = new RegExp(`(^|[^a-z0-9+#])${esc(n)}($|[^a-z0-9+#])`, "i");
  for (const t of topicById.values()) if (re.test(t.title)) return t.id;
  return null;
}

export function verifiedLine(name: string, model: ProfileModel, play: PlayState): string | undefined {
  const topic = topicForSkill(name);
  if (!topic) return undefined;
  const key = skillKeyForTopic(topic);
  if (!key) return undefined;
  const est = model.skill(key);
  const ev = model.evidenceFor(key);
  const chapter = topicById.get(topic)?.chapter ?? topic;
  const gold = masteryOf(play, chapter).level === 3;
  if (!(est.label === "strong" && est.n >= 10) && !gold) return undefined;
  const answers = ev.filter((e) => e.source !== "interview").length, mocks = new Set(ev.filter((e) => e.source === "interview").map((e) => e.ref)).size;
  return `Practised on Ascent: ${answers} answer${answers === 1 ? "" : "s"}${mocks ? `, ${mocks} mock interview${mocks === 1 ? "" : "s"}` : ""}${gold ? ", gold medal" : ""}`;
}

/** The content with each skill's mark set (or cleared). */
export function applyVerified(c: PortfolioContent, model: ProfileModel, play: PlayState): PortfolioContent {
  const walk = (s: PSection): PSection => ({ ...s, items: s.items.map((it) => (it.kind === "skill" ? { ...it, verified: verifiedLine(it.title, model, play) } : it)), subsections: s.subsections.map(walk) });
  return { ...c, sections: c.sections.map(walk) };
}
