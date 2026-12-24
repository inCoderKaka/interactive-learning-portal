"use client";
// Writes a portfolio from My details: with AI when a key is set (curator.ts), and always with a good version without it
// (curate.ts). The AI's suggestions for each section are made in the same go (suggest.ts), and again when My details change.
import { aiReady } from "@/lib/ai";
import { toast } from "@/lib/career/apply/actions";
import type { Fact } from "@/lib/career/types";
import { runTask } from "@/lib/interview/tasks";
import { useStore } from "@/lib/store";
import { curate } from "./curator";
import { seedFromFacts } from "./curate";
import type { IdeaStore } from "./ideas";
import type { PortfolioContent } from "./model";
import { carryShows } from "./shows/model";
import { asP } from "./store";
import { useDocs } from "@/lib/career/docs";
import { suggestIdeas } from "./suggest";

/** A page written afresh keeps the previews its projects have in this person's other portfolios, the newest first. */
const withPreviews = (c: PortfolioContent) => carryShows(c, Object.values(useDocs.getState().rows).flatMap((r) => { const d = asP(r); return d && !d.deleted ? [d] : []; }).sort((a, b) => b.updated - a.updated).map((d) => d.draft as PortfolioContent));

export async function writePortfolio(facts: Fact[], onStage: (s: string) => void): Promise<{ content: PortfolioContent; ideas?: IdeaStore }> {
  const s = useStore.getState().settings, o = { name: s.name };
  if (aiReady(s) && facts.some((f) => f.status === "active" && f.section === "experience")) {
    onStage("Reading your details");
    try {
      const { content } = await curate(facts, (task, system, user) => runTask(s, task, system, [{ role: "user", content: user }]), { ...o, onStage });
      onStage("Looking for what else could go in");
      return { content: withPreviews(content), ideas: await freshIdeas(content, facts).catch(() => undefined) }; // the page is worth having without them
    } catch (e) { toast(`Written without AI: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return { content: withPreviews(seedFromFacts(facts, o)) };
}

/** Asks the AI for suggestions on this page. What the owner dismissed before stays dismissed. */
export async function freshIdeas(c: PortfolioContent, facts: Fact[], dropped: string[] = []): Promise<IdeaStore> {
  const s = useStore.getState().settings;
  return suggestIdeas(c, facts, (system, user) => runTask(s, "portfolio.suggest", system, [{ role: "user", content: user }]), dropped);
}
