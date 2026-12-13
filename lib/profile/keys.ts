// Facet keys (req6 plan §1, §3.3): a path from general to specific, so every prefix is a level that can be added up.
//   skill:<area>                      all of an area (DSA, HLD…)
//   skill:<area>.<chapter>            a chapter of the topic tree
//   skill:<area>.<chapter>.<page>     a page inside a chapter (subtopic pages, and problems on that page)
//   skill:interview.<kind>.<dim>      a mock-interview dimension (coding.communication, hld.tradeoffs…)
import { AREAS, itemById, problemById, topicById } from "@/content";
import type { Area } from "@/lib/types";

export function skillKeyForTopic(topicId: string): string | null {
  const t = topicById.get(topicId);
  if (!t) return null;
  return t.chapter ? `skill:${t.area}.${t.chapter}.${t.id}` : `skill:${t.area}.${t.id}`;
}

export function skillKeyForItem(itemId: string): string | null {
  if (itemId.startsWith("t-")) return skillKeyForTopic(itemId.slice(2));
  const it = itemById.get(itemId);
  if (!it || it.kind === "checkpoint" || it.kind === "mock") {
    const p = problemById.get(itemId);
    return p ? (p.sub && topicById.has(p.sub) ? skillKeyForTopic(p.sub) : skillKeyForTopic(p.topic)) : null;
  }
  if (it.kind === "problem") {
    const p = problemById.get(itemId);
    if (p?.sub && topicById.get(p.sub)?.chapter === it.topic) return skillKeyForTopic(p.sub);
  }
  return topicById.has(it.topic) ? skillKeyForTopic(it.topic) : `skill:${it.area}.${it.topic}`;
}

export const interviewKey = (kind: string, dim: string) => `skill:interview.${kind}.${dim.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`;

const KIND_LABEL: Record<string, string> = { coding: "Coding rounds", hld: "System design rounds", lld: "Object design rounds", ml: "ML design rounds", mlcode: "ML coding rounds", behavioral: "Behavioural rounds" };

/** A plain title for a facet key ("skill:dsa.graphs" → "Graphs"). */
export function facetTitle(key: string): string {
  const [, path = ""] = key.split(":");
  const parts = path.split(".");
  if (parts[0] === "interview") {
    if (parts.length === 1) return "Mock interviews";
    if (parts.length === 2) return KIND_LABEL[parts[1]] ?? parts[1];
    return parts[2].replace(/-/g, " ").replace(/^\w/, (c) => c.toUpperCase());
  }
  if (parts.length === 1) return AREAS.find((a) => a.id === parts[0])?.name ?? parts[0];
  return topicById.get(parts[parts.length - 1])?.title ?? parts[parts.length - 1];
}

export const areaOfKey = (key: string): Area | null => {
  const a = key.split(":")[1]?.split(".")[0];
  return AREAS.some((x) => x.id === a) ? (a as Area) : null;
};

/** The learning page a skill key points to (for "practise this"). */
export function hrefOfKey(key: string): string | null {
  const parts = key.split(":")[1]?.split(".") ?? [];
  const last = parts[parts.length - 1];
  return parts.length >= 2 && topicById.has(last) ? `/learn/${last}` : null;
}
