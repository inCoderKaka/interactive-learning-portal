"use client";
// Writes a portfolio from My details: with AI when a key is set (curator.ts), and always with a good version without it (curate.ts).
import { aiReady } from "@/lib/ai";
import { toast } from "@/lib/career/apply/actions";
import type { Fact } from "@/lib/career/types";
import { runTask } from "@/lib/interview/tasks";
import { useStore } from "@/lib/store";
import { curate } from "./curator";
import { seedFromFacts } from "./curate";
import type { PortfolioContent } from "./model";

export async function writePortfolio(facts: Fact[], onStage: (s: string) => void): Promise<PortfolioContent> {
  const s = useStore.getState().settings, o = { name: s.name };
  if (aiReady(s) && facts.some((f) => f.status === "active" && f.section === "experience")) {
    onStage("Reading your details");
    try { return (await curate(facts, (task, system, user) => runTask(s, task, system, [{ role: "user", content: user }]), { ...o, onStage })).content; }
    catch (e) { toast(`Written without AI: ${e instanceof Error ? e.message : String(e)}`); }
  }
  return seedFromFacts(facts, o);
}
