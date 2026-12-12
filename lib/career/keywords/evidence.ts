"use client";
// Proof behind a keyword (req5 C13/C14, req6 R5/R6): facts in My details that mention it (work evidence), and Ascent
// pages on it that you've studied (learning evidence: "practised, not used at work"). Pages you haven't studied yet are
// where "learn it" points.

import { topicById } from "@/content";
import type { Progress } from "@/lib/types";
import type { CareerConfig } from "../config";
import type { Fact, FactSection } from "../types";
import { titleOf } from "../forms";
import { mentions, type Keyword } from "./extract";

export interface Evidence { factId: string; section: FactSection; title: string }
export interface Learning { topicId: string; title: string; href: string; studied: boolean }

const WORK: FactSection[] = ["experience", "project", "achievement", "certification", "skill", "basics"];
const factText = (f: Fact) => JSON.stringify(f.data).replace(/[{}"[\]]/g, " ").replace(/\b(org|role|start|end|location|bullets|tech|name|description|url|stars|category|level|text|issuer|date|grade|field|value|school|degree|label)\b\s*:/g, " ");

export function factEvidence(facts: Fact[], kw: Keyword, cfg: Pick<CareerConfig, "evidence">): Evidence[] {
  const sections = cfg.evidence === "work" ? WORK : [...WORK, "education" as FactSection];
  return facts.filter((f) => f.status === "active" && sections.includes(f.section) && mentions(factText(f), kw))
    .map((f) => ({ factId: f.id, section: f.section, title: titleOf(f.section, f.data) }));
}

let topicsCache: { id: string; title: string }[] | null = null;
const topics = () => (topicsCache ??= [...topicById.values()].map((t) => ({ id: t.id, title: t.title })));

export function learningEvidence(kw: Keyword, progress: Record<string, Progress>): Learning[] {
  return topics().filter((t) => mentions(t.title, kw)).slice(0, 6).map((t) => {
    const p = progress[`t-${t.id}`];
    return { topicId: t.id, title: t.title, href: `/learn/${t.id}`, studied: p?.status === "done" || (p?.score ?? 0) >= 60 };
  });
}
