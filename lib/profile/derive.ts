// Evidence worked out from data Ascent already stores and syncs (req6 plan §3.9 "backfill"): review ratings and quiz
// scores (progress), AI-graded attempts, and mock-interview scorecards. Read fresh each time, so nothing is counted
// twice and nothing needs copying. Play answers are the exception: play history lives only on the device, so they are
// stored as profile events (lib/profile/store.ts).
import type { Attempt, Progress } from "@/lib/types";
import type { SessionRecord } from "@/lib/interview/results";
import type { PlayState } from "@/lib/play";
import { interviewKey, skillKeyForItem, skillKeyForTopic } from "./keys";
import type { Evidence } from "./types";

const RATING_OUTCOME = [0, 0.4, 0.8, 1] as const;
const RATING_WORD = ["again", "hard", "good", "easy"] as const;

export function fromProgress(progress: Record<string, Progress>): Evidence[] {
  const out: Evidence[] = [];
  for (const [id, p] of Object.entries(progress)) {
    const facet = skillKeyForItem(id);
    if (!facet) continue;
    if (p.rating !== undefined) out.push({ id: `rv:${id}`, at: p.updated, source: "review", ref: id, facet, outcome: RATING_OUTCOME[p.rating], weight: 1, origin: "observed", label: `Review: you rated it “${RATING_WORD[p.rating]}”${p.reps ? ` (${p.reps} review${p.reps === 1 ? "" : "s"}${p.lapses ? `, forgot ${p.lapses}×` : ""})` : ""}` });
    if (id.startsWith("t-") && typeof p.score === "number") out.push({ id: `qz:${id}`, at: p.updated, source: "quiz", ref: id, facet, outcome: p.score / 100, weight: 1, origin: "observed", label: `Page quiz: ${Math.round(p.score)}%` });
  }
  return out;
}

export function fromAttempts(attempts: Attempt[]): Evidence[] {
  return attempts.filter((a) => typeof a.score === "number").flatMap((a) => {
    const facet = skillKeyForItem(a.item);
    if (!facet) return [];
    const v = a.feedback?.verdict;
    return [{ id: `at:${a.id}`, at: a.at, source: "attempt" as const, ref: a.item, facet, outcome: (a.score ?? 0) / 100, weight: 2, origin: "observed" as const, label: `AI-graded ${a.kind}: ${a.score}/100${v ? ` (${v})` : ""}` }];
  });
}

export function fromInterviews(records: SessionRecord[]): Evidence[] {
  const out: Evidence[] = [];
  for (const r of records) {
    const sc = r.scorecard;
    if (!sc?.ratings?.length) continue;
    const kind = r.cfg.kind;
    for (const x of sc.ratings) out.push({ id: `iv:${r.id}:${x.dimension}`, at: r.endedAt ?? r.at, source: "interview", ref: r.id, facet: interviewKey(kind, x.dimension), outcome: (Math.min(4, Math.max(1, x.score)) - 1) / 3, weight: 3, origin: "observed", label: `Mock “${r.question.title}”: ${x.dimension} ${x.score}/4` });
    const topic = r.question.topic ? skillKeyForTopic(r.question.topic) : null;
    if (topic) {
      const avg = sc.ratings.reduce((n, x) => n + x.score, 0) / sc.ratings.length;
      out.push({ id: `iv:${r.id}`, at: r.endedAt ?? r.at, source: "interview", ref: r.id, facet: topic, outcome: (avg - 1) / 3, weight: 3, origin: "observed", label: `Mock “${r.question.title}”: ${sc.decision.replace(/_/g, " ")}, average ${avg.toFixed(1)}/4` });
    }
  }
  return out;
}

/** One-time import of a device's play history: each question's tallies become up to 3 right and 3 wrong answers. */
export function fromPlaySeen(seen: PlayState["seen"]): Evidence[] {
  const out: Evidence[] = [];
  for (const [q, [right, wrong, last]] of Object.entries(seen)) {
    const facet = skillKeyForTopic(q.split("~")[0]);
    if (!facet) continue;
    const at = new Date(`${last}T12:00:00`).getTime();
    for (let i = 0; i < Math.min(3, right); i++) out.push({ id: `bf:${q}:r${i}`, at, source: "drill", ref: q, facet, outcome: 1, weight: 1, origin: "observed", label: "Quick-play answer: right (from your play history)" });
    for (let i = 0; i < Math.min(3, wrong); i++) out.push({ id: `bf:${q}:w${i}`, at, source: "drill", ref: q, facet, outcome: 0, weight: 1, origin: "observed", label: "Quick-play answer: wrong (from your play history)" });
  }
  return out;
}
