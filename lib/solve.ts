// What a reviewed solution means for a problem. A correct answer solves it, however slow it is: how good the approach is
// is a separate question, with its own words and its own next step. Pure, so it can be tested.
import type { Attempt, Feedback, Progress, Rating } from "./types";
import { addDays, nextReview, todayISO } from "./srs.ts";

export type Level = "brute" | "better" | "optimal";

/** Kinds of attempt that hold code: one you had reviewed, and the final code of a mock interview. */
export const CODE_KINDS = ["code", "mock-code"];
const SPLIT = "\n/* EXPLANATION */\n";
export const packCode = (code: string, explanation: string) => `${code}${SPLIT}${explanation}`;
export const codeOf = (input: string) => { const [code, explanation = ""] = input.split(SPLIT); return { code, explanation: explanation.trim() }; };

/** Reviews from before levels existed only say whether the approach was the best known one. */
export const levelOf = (f: Feedback): Level => f.level ?? (f.complexity && !f.complexity.optimal ? "better" : "optimal");

export function verdictOf(f: Feedback): { label: string; next?: string } {
  if (f.verdict === "partial") return { label: "Nearly there" };
  if (f.verdict === "incorrect") return { label: "Not correct yet" };
  const l = levelOf(f);
  if (l === "optimal") return { label: f.complexity ? "Correct, and as fast as it gets" : "Correct" };
  return l === "brute"
    ? { label: "You got the brute force correct", next: f.nextStep || "Now try a faster way. What does this version work out again and again that it could remember?" }
    : { label: "Correct, and there is an even better way", next: f.nextStep || f.complexity?.note };
}

/** The self-rating a review points to. Brute force only comes back soon, so the better approach gets practised too. */
export function ratingFor(f: Feedback): Rating {
  if (f.verdict === "correct") { const l = levelOf(f); return l === "brute" ? 1 : l === "optimal" && f.score >= 90 ? 3 : 2; }
  return f.score >= 45 ? 1 : 0;
}

const solvedBy = (a: Attempt) => a.kind === "code" && a.feedback?.verdict === "correct";
export const isSolved = (id: string, p: Progress | undefined, attempts: Attempt[]) => p?.status === "done" || attempts.some((a) => a.item === id && solvedBy(a));

/** Problems whose latest reviewed code is correct but which were left "in progress" (the review used not to tick them). */
export function solvedButOpen(progress: Record<string, Progress>, attempts: Attempt[]): Record<string, Partial<Progress>> {
  const out: Record<string, Partial<Progress>> = {}, seen = new Set<string>();
  for (const a of [...attempts].sort((x, y) => y.at - x.at)) {
    if (a.kind !== "code" || !a.feedback || seen.has(a.item)) continue;
    seen.add(a.item);
    if (!solvedBy(a) || progress[a.item]?.status !== "doing") continue;
    const day = todayISO(new Date(a.at)), r = nextReview(progress[a.item], ratingFor(a.feedback));
    out[a.item] = { status: "done", doneOn: day, score: a.feedback.score, ...r, due: addDays(day, r.ivl!) };
  }
  return out;
}
