// The AI summary of you (req6 U10): a short, plain brief (under 300 words) added to AI explanations and the mock
// interviewer, only while Profile → Privacy → "AI summary of you in prompts" is on. Never includes salary, notice
// period, work authorisation or anything from wellbeing. Built where the profile is computed and kept on this device,
// so prompts can read it without recomputing.
import type { ProfileModel } from "./model";
import type { MistakeRow } from "./useProfile";
import type { CareerSummary } from "./career";

const KEY = "ascent:profile:brief";

export function buildBrief(model: ProfileModel, mistakes: MistakeRow[], career: CareerSummary | null, lang: string): string {
  const lines: string[] = [];
  if (career?.roles.length) lines.push(`Experience: ${career.years} years${career.seniority ? `, ${career.seniority.level.toLowerCase()} level` : ""}${career.roles[0] ? `, currently ${career.roles[0].role} at ${career.roles[0].org}` : ""}.`);
  lines.push(`Codes in ${lang}.`);
  if (model.strengths.length) lines.push(`Strong at: ${model.strengths.slice(0, 5).map((n) => n.title).join(", ")}.`);
  if (model.gaps.length) lines.push(`Needs work: ${model.gaps.slice(0, 5).map((n) => n.title).join(", ")}.`);
  const common = mistakes.filter((m) => m.status.state === "common" && m.origin !== "guessed").slice(0, 5);
  if (common.length) lines.push(`Mistakes that keep coming back: ${common.map((m) => m.title.toLowerCase()).join("; ")}.`);
  const dims = model.chapters.filter((n) => n.area === "interview" && n.depth === 3 && n.est.n >= 2).sort((a, b) => a.est.estimate - b.est.estimate).slice(0, 3);
  if (dims.length) lines.push(`Weakest mock-interview dimensions: ${dims.map((d) => d.title.toLowerCase()).join(", ")}.`);
  return lines.join(" ").split(/\s+/).slice(0, 280).join(" ");
}

export function storeBrief(on: boolean, text: string) {
  try { if (on && text) localStorage.setItem(KEY, text); else localStorage.removeItem(KEY); } catch { /* private mode */ }
}

/** The brief for prompts, or "" when the setting is off or nothing is known yet. */
export function readBrief(): string {
  try { return typeof window === "undefined" ? "" : localStorage.getItem(KEY) ?? ""; } catch { return ""; }
}
